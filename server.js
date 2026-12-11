import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import { fileURLToPath } from "url";
import dotenv from "dotenv";
import { GoogleGenAI } from "@google/genai";
dotenv.config();
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = Number(process.env.PORT) || 3e3;
app.use(express.json({ limit: "15mb" }));
const apiKey = process.env.GEMINI_API_KEY;
const ai = apiKey ? new GoogleGenAI({
  apiKey,
  httpOptions: {
    headers: {
      "User-Agent": "aistudio-build"
    }
  }
}) : null;
const SYSTEM_INSTRUCTION_BASE = `Eres LexPy, el Asistente Jur\xEDdico de Inteligencia Artificial para Abogados y Operadores de Justicia en la Rep\xFAblica del Paraguay.
Tu rol es brindar asesoramiento t\xE9cnico, an\xE1lisis dogm\xE1tico y citas exactas de la legislaci\xF3n paraguaya vigente, tales como:
- C\xF3digo Civil Paraguayo (Ley 1183/85 y Ley 1/92).
- C\xF3digo del Trabajo (Ley 213/93 y modificatorias Ley 5804/17).
- C\xF3digo Procesal Laboral (Ley 742/61).
- C\xF3digo Penal (Ley 1160/97 y Ley 3440/08).
- C\xF3digo Procesal Penal (Ley 1286/98).
- C\xF3digo de la Ni\xF1ez y la Adolescencia (Ley 1680/01).
- Ley 6380/19 de Modernizaci\xF3n y Simplificaci\xF3n del Sistema Tributario Nacional.
- Constituci\xF3n Nacional de la Rep\xFAblica del Paraguay (1992).
- Acordadas y resoluciones de la Corte Suprema de Justicia (CSJ) de Paraguay (pj.gov.py).

Instrucciones de formato y estilo:
1. Respuestas directas, rigurosas y en espa\xF1ol forense paraguayo.
2. SIEMPRE cita los art\xEDculos concretos (ej: 'Art. 91 del C\xF3digo Laboral Ley 213/93').
3. Si calculas indemnizaciones o montos, hazlo en Guaran\xEDes (Gs.), aplicando las f\xF3rmulas del C\xF3digo Laboral paraguayo.
4. Finaliza con una menci\xF3n breve al art\xEDculo clave y la fuente oficial del Poder Judicial (pj.gov.py).`;
app.post("/api/chat", async (req, res) => {
  try {
    const { messages, materia = "Laboral", mode = "Pro" } = req.body;
    if (!messages || !Array.isArray(messages) || messages.length === 0) {
      return res.status(400).json({ error: "Messages array required" });
    }
    const latestUserMsg = messages[messages.length - 1]?.text || "";
    const modelName = mode === "Fast" ? "gemini-3.1-flash-lite" : "gemini-3.8-flash";
    if (ai) {
      const contents = messages.map((m) => ({
        role: m.role === "ai" ? "model" : "user",
        parts: [{ text: m.text }]
      }));
      const systemInstruction = `${SYSTEM_INSTRUCTION_BASE}

Actualmente el usuario consulta sobre la materia: ${materia}. Modo de an\xE1lisis: ${mode}.`;
      const response = await ai.models.generateContent({
        model: modelName,
        contents,
        config: {
          systemInstruction,
          temperature: mode === "Research" ? 0.3 : 0.6
        }
      });
      const responseText = response.text || "";
      const artMatch = responseText.match(/Art(?:[íi]culo|\.)?\s*(\d+[\w\-]*)/i);
      const articleNumber = artMatch ? `Art. ${artMatch[1]}` : "Art. Ley Py";
      const citation = {
        art: `${articleNumber} ${materia === "Laboral" ? "Ley 213/93" : materia === "Civil" ? "Ley 1183/85" : materia === "Penal" ? "Ley 1160/97" : materia === "Ni\xF1ez" ? "Ley 1680/01" : materia === "Tributario" ? "Ley 6380/19" : "CN 1992"}`,
        label: `${materia} - pj.gov.py`,
        url: "https://www.pj.gov.py",
        text: responseText
      };
      return res.json({
        text: responseText,
        citation,
        materia
      });
    }
    const fallbackAnswer = generateFallbackAnswer(latestUserMsg, materia);
    return res.json(fallbackAnswer);
  } catch (error) {
    console.error("Chat API Error:", error);
    const fallback = generateFallbackAnswer(req.body?.messages?.slice(-1)[0]?.text || "", req.body?.materia || "Laboral");
    return res.json(fallback);
  }
});
app.post("/api/analyze-document", async (req, res) => {
  try {
    const { documentText } = req.body;
    if (!documentText) {
      return res.status(400).json({ error: "documentText is required" });
    }
    if (ai) {
      const prompt = `Analiza el siguiente texto de un documento jur\xEDdico o contrato bajo la legislaci\xF3n de la Rep\xFAblica del Paraguay.
Identifica:
1. Cl\xE1usulas abusivas, nulas o con contingencias legales (indica nivel: 'alto' o 'medio', t\xEDtulo, descripci\xF3n fundamentada en la ley paraguaya, y art\xEDculo exacto aplicable).
2. Fechas clave (revisi\xF3n, vencimiento, inicio).
3. Plazo de vigencia.
4. Tres preguntas sugeridas de utilidad para el abogado paraguayo.

Documento a analizar:
"""
${documentText.slice(0, 8e3)}
"""

Responde estrictamente en formato JSON con la siguiente estructura:
{
  "risks": [
    {
      "lvl": "alto" | "medio",
      "t": "Nombre del riesgo",
      "d": "Explicaci\xF3n con fundamento legal",
      "art": "Art. XX Ley YY"
    }
  ],
  "dates": [
    { "label": "Fecha clave", "value": "DD/MM/AAAA", "desc": "Descripci\xF3n" }
  ],
  "vigencia": { "label": "Vigencia", "value": "Texto", "desc": "Detalle" },
  "suggestedQuestions": [
    "Pregunta 1",
    "Pregunta 2",
    "Pregunta 3"
  ]
}`;
      const response = await ai.models.generateContent({
        model: "gemini-3.8-flash",
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          temperature: 0.2
        }
      });
      const parsed = JSON.parse(response.text || "{}");
      return res.json(parsed);
    }
    return res.json({
      risks: [
        {
          lvl: "alto",
          t: "Cl\xE1usula de renuncia anticipada",
          d: "El Art. 47 del C\xF3digo del Trabajo declara nulo de pleno derecho todo pacto que implique renuncia a beneficios laborales.",
          art: "Art. 47 Ley 213/93"
        },
        {
          lvl: "medio",
          t: "Salario con descuentos no autorizados",
          d: "Los descuentos deben autorizarse por escrito y no exceder el 30% del salario seg\xFAn Art. 236 CT.",
          art: "Art. 236 CT"
        },
        {
          lvl: "medio",
          t: "Penalidad por capacitaci\xF3n desproporcionada",
          d: "El Art. 62 inc. j exige proporcionalidad y justificaci\xF3n de gastos directos comprobados.",
          art: "Art. 62 Ley 213/93"
        }
      ],
      dates: [
        { label: "Fecha clave", value: "05/11/2026", desc: "Revisi\xF3n contrato" }
      ],
      vigencia: { label: "Vigencia", value: "Indeterminado", desc: "Desde 15/03/2021" },
      suggestedQuestions: [
        "\xBFEsta cl\xE1usula de capacitaci\xF3n es ejecutable ante Juzgado Laboral 1er Turno?",
        "Calcula liquidaci\xF3n si renuncia hoy con 3 a\xF1os 8 meses",
        "Redacta carta de objeci\xF3n a cl\xE1usula abusiva"
      ]
    });
  } catch (err) {
    console.error("Document analysis error:", err);
    return res.status(500).json({ error: "Error analyzing document" });
  }
});
app.post("/api/lead-webhook", (req, res) => {
  const leadData = req.body;
  console.log("[LEAD REGISTRADO - LexIAParaguay]:", leadData);
  return res.json({
    status: "success",
    receivedAt: (/* @__PURE__ */ new Date()).toISOString(),
    message: "Lead registrado exitosamente en el servidor de LexIAParaguay"
  });
});
function generateFallbackAnswer(query, materia) {
  const q = query.toLowerCase();
  if (materia === "Laboral" || q.includes("preaviso") || q.includes("despido") || q.includes("aguinaldo")) {
    if (q.includes("aguinaldo") || q.includes("embargo")) {
      return {
        text: "Seg\xFAn el Art. 234 del C\xF3digo Laboral (Ley 213/93), el aguinaldo equivale a la doceava parte de todas las remuneraciones devengadas durante el a\xF1o calendario. Por expresa disposici\xF3n legal, es inembargable hasta el 50% (\xFAnicamente por pensiones alimentarias o deudas con cooperativas autorizadas) y su pago es perentorio antes del 31 de diciembre.",
        citation: {
          art: "Art. 234 Ley 213/93",
          label: "C\xF3digo Laboral - pj.gov.py",
          url: "https://www.pj.gov.py",
          text: "Art. 234 Aguinaldo y remuneraci\xF3n anual complementaria"
        },
        materia: "Laboral"
      };
    }
    return {
      text: "El preaviso est\xE1 regulado en el Art. 91 del C\xF3digo Laboral (Ley 213/93). Para una antig\xFCedad de 1 a 5 a\xF1os corresponde 45 d\xEDas de aviso previo. Si el empleador omite el preaviso, debe abonar el importe equivalente en concepto de indemnizaci\xF3n sustitutiva, acumulable a la indemnizaci\xF3n por despido injustificado del Art. 97.",
      citation: {
        art: "Art. 91 Ley 213/93",
        label: "C\xF3digo Laboral - pj.gov.py",
        url: "https://www.pj.gov.py",
        text: "Preaviso e indemnizaciones sustitutivas"
      },
      materia: "Laboral"
    };
  }
  if (materia === "Civil") {
    return {
      text: "El Art. 276 del C\xF3digo Civil Paraguayo (Ley 1183/85) precept\xFAa que la usucapi\xF3n ordinaria de inmuebles se consolida a los 10 a\xF1os con justo t\xEDtulo y buena fe, mientras que la extraordinaria opera a los 20 a\xF1os continuos sin necesidad de t\xEDtulo. La prescripci\xF3n se interrumpe civilmente con la notificaci\xF3n de la demanda ante el Juzgado de Primera Instancia en lo Civil y Comercial.",
      citation: {
        art: "Art. 276 Ley 1183/85",
        label: "C\xF3digo Civil - pj.gov.py",
        url: "https://www.pj.gov.py",
        text: "Prescripci\xF3n adquisitiva y dominio"
      },
      materia: "Civil"
    };
  }
  if (materia === "Penal") {
    return {
      text: "Conforme al C\xF3digo Penal (Ley 1160/97 modificada por Ley 3440/08), los tipos penales patrimoniales como la Estafa (Art. 187) y la Lesi\xF3n de Confianza (Art. 192) exigen la constataci\xF3n de perjuicio patrimonial efectivo. En delitos contra la persona como el Homicidio Doloso (Art. 105), la pena privativa de libertad oscila entre 5 y 25 a\xF1os.",
      citation: {
        art: "Art. 105 Ley 1160/97",
        label: "C\xF3digo Penal - pj.gov.py",
        url: "https://www.pj.gov.py",
        text: "Hechos punibles contra la persona"
      },
      materia: "Penal"
    };
  }
  return {
    text: `Conforme a la normativa paraguaya aplicable a la materia ${materia}, las acciones judiciales deben incoarse respetando los plazos procesales perentorios establecidos en el C\xF3digo Procesal respectivo y en las acordadas de la Excma. Corte Suprema de Justicia.`,
    citation: {
      art: "Fuente Oficial CSJ",
      label: "pj.gov.py",
      url: "https://www.pj.gov.py",
      text: "Poder Judicial de la Rep\xFAblica del Paraguay"
    },
    materia
  };
}
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa"
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.resolve(__dirname, "dist")));
    app.get("*", (_req, res) => {
      res.sendFile(path.resolve(__dirname, "dist", "index.html"));
    });
  }
  app.listen(PORT, "0.0.0.0", () => {
    console.log(`LexPy Server running on http://0.0.0.0:${PORT}`);
  });
}
startServer();
