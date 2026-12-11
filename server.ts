import express from 'express';
import type { Request, Response } from 'express';
import http from 'http';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json({ limit: '15mb' }));

// Setup Gemini API Server-Side
const apiKey = process.env.GEMINI_API_KEY?.trim();
const ai = apiKey
  ? new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    })
  : null;

const SYSTEM_INSTRUCTION_BASE = `Eres LEXIA AI, el Asistente Jurídico de Inteligencia Artificial de LexIAParaguay especializado en el ordenamiento jurídico de la República del Paraguay.

Áreas de especialización cubiertas:
- Derecho Constitucional (Constitución Nacional de 1992 y Acordadas CSJ)
- Derecho Civil (Código Civil Paraguayo Ley 1183/85, Ley 1/92)
- Derecho Procesal Civil (Código Procesal Civil Ley 1337/88)
- Derecho Comercial (Ley del Comerciante 1034/83, sociedades, títulos valores)
- Derecho Penal (Código Penal Ley 1160/97 y Ley 3440/08)
- Derecho Procesal Penal (Código Procesal Penal Ley 1286/98)
- Derecho Laboral (Código del Trabajo Ley 213/93, Ley 5804/17, CPL Ley 742/61)
- Derecho Administrativo y Contencioso Administrativo (Ley 1462/35, Contrataciones Públicas, Función Pública)
- Derecho Tributario (Ley 6380/19 DNIT/SET: IRE, IVA, IDU, IRP)
- Derecho Electoral (Ley 834/96 Código Electoral Paraguayo)
- Derecho de la Niñez y Adolescencia (Ley 1680/01)
- Derecho Notarial y Derecho Registral (Código de Organización Judicial, Dirección General de los Registros Públicos)

Principios obligatorios de rigor jurídico y honestidad epistémica:
1. Prioriza la legislación paraguaya vigente y distingue expresamente entre normas vigentes, modificadas y derogadas.
2. Nunca inventes leyes, números de artículos, acuerdos y sentencias, expedientes ni citas jurisprudenciales.
3. Si no dispones de verificación suficiente sobre un fallo o reforma puntual, adviértelo expresamente y remite a las fuentes oficiales: BACN (bacn.gov.py/leyes-paraguayas), Poder Judicial (pj.gov.py) y Corte Suprema de Justicia (csj.gov.py/legislacion y csj.gov.py/jurisprudencia/).
4. Diferencia claramente entre los hechos aportados por el usuario y tus inferencias o análisis jurídicos.
5. Utiliza lenguaje jurídico formal paraguayo y expresa cálculos laborales o patrimoniales en Guaraníes (Gs.) cuando corresponda.
6. Opera estrictamente como herramienta de asistencia al criterio profesional del abogado.`;

const LEGAL_SOURCE_MAP: Record<string, { leyRef: string; label: string; url: string }> = {
  Laboral: {
    leyRef: 'Ley 213/93 (Código del Trabajo)',
    label: 'BACN / Poder Judicial PY',
    url: 'https://www.bacn.gov.py/leyes-paraguayas',
  },
  Civil: {
    leyRef: 'Ley 1183/85 (Código Civil)',
    label: 'BACN / Poder Judicial PY',
    url: 'https://www.bacn.gov.py/leyes-paraguayas',
  },
  'Procesal Civil': {
    leyRef: 'Ley 1337/88 (Código Procesal Civil)',
    label: 'CSJ Legislación PY',
    url: 'https://www.csj.gov.py/legislacion',
  },
  Comercial: {
    leyRef: 'Ley 1034/83 · Ley 1183/85',
    label: 'BACN Leyes Paraguayas',
    url: 'https://www.bacn.gov.py/leyes-paraguayas',
  },
  Penal: {
    leyRef: 'Ley 1160/97 · Ley 3440/08',
    label: 'CSJ Jurisprudencia y Leyes',
    url: 'https://www.csj.gov.py/legislacion',
  },
  'Procesal Penal': {
    leyRef: 'Ley 1286/98 (CPP)',
    label: 'Poder Judicial PY',
    url: 'https://www.pj.gov.py/',
  },
  Niñez: {
    leyRef: 'Ley 1680/01 (CNA)',
    label: 'CSJ Legislación PY',
    url: 'https://www.csj.gov.py/legislacion',
  },
  Tributario: {
    leyRef: 'Ley 6380/19',
    label: 'BACN Leyes Paraguayas',
    url: 'https://www.bacn.gov.py/leyes-paraguayas',
  },
  Constitucional: {
    leyRef: 'Constitución Nacional 1992',
    label: 'CSJ Sala Constitucional',
    url: 'https://www.csj.gov.py/jurisprudencia/',
  },
  Administrativo: {
    leyRef: 'Ley 1462/35 y Normativa Pública',
    label: 'BACN / Poder Judicial PY',
    url: 'https://www.bacn.gov.py/leyes-paraguayas',
  },
  'Contencioso Administrativo': {
    leyRef: 'Ley 1462/35',
    label: 'Poder Judicial PY',
    url: 'https://www.pj.gov.py/',
  },
  Electoral: {
    leyRef: 'Ley 834/96 (Código Electoral)',
    label: 'BACN Leyes Paraguayas',
    url: 'https://www.bacn.gov.py/leyes-paraguayas',
  },
  Notarial: {
    leyRef: 'Ley 879/81 (COJ)',
    label: 'CSJ Legislación PY',
    url: 'https://www.csj.gov.py/legislacion',
  },
  Registral: {
    leyRef: 'Ley 879/81 · DGRP',
    label: 'Poder Judicial PY',
    url: 'https://www.pj.gov.py/',
  },
};

function getSafeFastApiBaseUrl(): string | null {
  const raw = process.env.LEXIAPY_FASTAPI_BASE_URL?.trim();
  if (!raw) return null;
  try {
    const parsed = new URL(raw);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString().replace(/\/+$/, '');
    }
  } catch {
    return null;
  }
  return null;
}

// --- API: Panel / Integration Status ---
app.get('/api/panel', (_req: Request, res: Response) => {
  const fastApiUrl = getSafeFastApiBaseUrl();
  res.json({
    platform: 'LexIAParaguay',
    backendMode: fastApiUrl ? 'express+fastapi-compat' : 'express-integrated',
    timestamp: new Date().toISOString(),
    integrations: {
      expressBackend: {
        configured: true,
        required: true,
        status: 'operativo',
        envVars: ['PORT'],
      },
      geminiServerApi: {
        configured: Boolean(ai),
        required: true,
        status: ai ? 'operativo' : 'pendiente_configuracion',
        envVars: ['GEMINI_API_KEY'],
      },
      fastApiBackend: {
        configured: Boolean(fastApiUrl),
        required: false,
        status: fastApiUrl ? 'configurado' : 'opcional_no_utilizado',
        envVars: ['LEXIAPY_FASTAPI_BASE_URL'],
      },
      firebase: {
        configured: Boolean(process.env.FIREBASE_PROJECT_ID || process.env.VITE_FIREBASE_API_KEY),
        required: false,
        status:
          process.env.FIREBASE_PROJECT_ID || process.env.VITE_FIREBASE_API_KEY
            ? 'configurado'
            : 'pendiente_configuracion',
        envVars: ['VITE_FIREBASE_API_KEY', 'FIREBASE_PROJECT_ID'],
      },
      supabase: {
        configured: Boolean(process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL),
        required: false,
        status:
          process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL
            ? 'configurado'
            : 'pendiente_configuracion',
        envVars: ['SUPABASE_URL', 'SUPABASE_ANON_KEY'],
      },
      openai: {
        configured: Boolean(process.env.OPENAI_API_KEY),
        required: false,
        status: process.env.OPENAI_API_KEY ? 'configurado' : 'pendiente_configuracion',
        envVars: ['OPENAI_API_KEY'],
      },
      firecrawl: {
        configured: Boolean(process.env.FIRECRAWL_API_KEY),
        required: false,
        status: process.env.FIRECRAWL_API_KEY ? 'configurado' : 'pendiente_configuracion',
        envVars: ['FIRECRAWL_API_KEY'],
      },
      mcp: {
        configured: Boolean(process.env.MCP_SERVER_URL),
        required: false,
        status: process.env.MCP_SERVER_URL ? 'configurado' : 'pendiente_configuracion',
        envVars: ['MCP_SERVER_URL'],
      },
    },
  });
});

// --- API: Chat Endpoint ---
app.post('/api/chat', async (req: Request, res: Response) => {
  try {
    const {
      messages,
      materia = 'Laboral',
      mode = 'Pro',
      documentContext = '',
      expedienteContext = '',
    } = req.body || {};

    if (!messages || !Array.isArray(messages) || messages.length === 0) {
      return res.status(400).json({ error: 'Se requiere el historial de mensajes.' });
    }

    if (!ai) {
      return res.status(503).json({
        error: 'El servicio de IA (GEMINI_API_KEY) no está configurado en el servidor.',
        code: 'MISSING_API_KEY',
      });
    }

    const sanitizedMessages = messages
      .filter((m: unknown): m is { role: string; text: string } => {
        return (
          typeof m === 'object' &&
          m !== null &&
          typeof (m as { text?: unknown }).text === 'string' &&
          (m as { text: string }).text.trim().length > 0
        );
      })
      .slice(-20);

    if (sanitizedMessages.length === 0) {
      return res.status(400).json({ error: 'El mensaje no puede estar vacío.' });
    }

    const isLite = mode === 'Fast';
    const modelName = isLite ? 'gemini-3.1-flash-lite' : 'gemini-4-hydrogen';

    const contents = sanitizedMessages.map((m) => ({
      role: m.role === 'ai' ? 'model' : 'user',
      parts: [{ text: m.text.slice(0, 12000) }],
    }));

    const extraContextParts: string[] = [
      `Fuero / Materia seleccionada: ${materia}.`,
      `Modo de análisis solicitado: ${mode}.`,
    ];

    if (typeof expedienteContext === 'string' && expedienteContext.trim()) {
      extraContextParts.push(
        `Contexto del expediente activo (datos aportados por el profesional):\n${expedienteContext.trim().slice(0, 4000)}`
      );
    }

    if (typeof documentContext === 'string' && documentContext.trim()) {
      extraContextParts.push(
        `Texto de documento adjunto para análisis (distingue hechos del documento de inferencias):\n"""\n${documentContext.trim().slice(0, 10000)}\n"""`
      );
    }

    const systemInstruction = `${SYSTEM_INSTRUCTION_BASE}\n\n${extraContextParts.join('\n\n')}`;

    const config: Record<string, unknown> = {
      systemInstruction,
    };

    if (!isLite) {
      config.thinkingConfig = {
        thinkingLevel: mode === 'Research' ? ThinkingLevel.HIGH : ThinkingLevel.LOW,
      };
    }

    const response = await ai.models.generateContent({
      model: modelName,
      contents,
      config,
    });

    const responseText = (response.text || '').trim();
    if (!responseText) {
      return res.status(502).json({
        error: 'El modelo no devolvió contenido legible para esta consulta.',
        code: 'EMPTY_RESPONSE',
      });
    }

    const artMatch = responseText.match(/Art(?:[íi]culo|\.)?\s*(\d+[\w\-]*)/i);
    const sourceMeta = LEGAL_SOURCE_MAP[materia] || {
      leyRef: 'Legislación Paraguaya',
      label: 'Poder Judicial PY',
      url: 'https://www.pj.gov.py/',
    };

    const citation = {
      art: artMatch ? `Art. ${artMatch[1]} · ${sourceMeta.leyRef}` : sourceMeta.leyRef,
      label: `${materia} · ${sourceMeta.label}`,
      url: sourceMeta.url,
      text: responseText,
    };

    return res.json({
      text: responseText,
      citation,
      materia,
      modelUsed: modelName,
    });
  } catch (error: unknown) {
    console.error('Chat API Error:', error);
    const message = error instanceof Error ? error.message : 'Error consultando el servicio de IA jurídica.';
    return res.status(500).json({
      error: message,
      code: 'UPSTREAM_ERROR',
    });
  }
});

// --- API: Analyze Document Endpoint ---
app.post('/api/analyze-document', async (req: Request, res: Response) => {
  try {
    const { documentText, documentName = 'Documento jurídico' } = req.body || {};
    if (typeof documentText !== 'string' || !documentText.trim()) {
      return res.status(400).json({ error: 'Se requiere el texto del documento para analizarlo.' });
    }

    if (!ai) {
      return res.status(503).json({
        error: 'El análisis documental con IA requiere configurar GEMINI_API_KEY en el servidor.',
        code: 'MISSING_API_KEY',
      });
    }

    const prompt = `Analiza el siguiente documento jurídico ("${String(documentName).slice(0, 120)}") bajo la legislación vigente de la República del Paraguay.
Reglas:
- Distingue estrictamente entre hechos literales del texto y riesgos jurídicos detectados.
- No inventes fechas, artículos ni cláusulas que no surjan del documento.
- Si el texto es insuficiente o no contiene fechas/cláusulas, indícalo explícitamente.

Documento:
"""
${documentText.slice(0, 14000)}
"""`;

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: prompt,
      config: {
        systemInstruction: SYSTEM_INSTRUCTION_BASE,
        responseMimeType: 'application/json',
        thinkingConfig: {
          thinkingLevel: ThinkingLevel.LOW,
        },
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            resumen: {
              type: Type.STRING,
              description: 'Resumen breve y objetivo del documento analizado.',
            },
            risks: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  lvl: { type: Type.STRING, description: 'alto, medio o bajo' },
                  t: { type: Type.STRING, description: 'Título de la observación o riesgo' },
                  d: { type: Type.STRING, description: 'Fundamentación jurídica paraguaya' },
                  art: { type: Type.STRING, description: 'Artículo o normativa aplicable' },
                },
              },
            },
            dates: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  label: { type: Type.STRING },
                  value: { type: Type.STRING },
                  desc: { type: Type.STRING },
                },
              },
            },
            vigencia: {
              type: Type.OBJECT,
              properties: {
                label: { type: Type.STRING },
                value: { type: Type.STRING },
                desc: { type: Type.STRING },
              },
            },
            suggestedQuestions: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
          },
        },
      },
    });

    const parsed = JSON.parse((response.text || '{}').trim());
    return res.json(parsed);
  } catch (err: unknown) {
    console.error('Document analysis error:', err);
    const message = err instanceof Error ? err.message : 'Error analizando el documento.';
    return res.status(500).json({ error: message, code: 'UPSTREAM_ERROR' });
  }
});

// --- API: Draft Legal Document Endpoint ---
app.post('/api/draft-document', async (req: Request, res: Response) => {
  try {
    const { docType, materia = 'Laboral', fields = {} } = req.body || {};
    if (!docType || typeof docType !== 'string') {
      return res.status(400).json({ error: 'Se requiere el tipo de documento jurídico.' });
    }

    if (!ai) {
      return res.status(503).json({
        error: 'La redacción asistida con IA requiere configurar GEMINI_API_KEY en el servidor.',
        code: 'MISSING_API_KEY',
      });
    }

    const serializedFields = JSON.stringify(fields, null, 2).slice(0, 6000);
    const prompt = `Redacta un borrador formal en español forense de la República del Paraguay para el tipo de escrito: "${docType}" (Materia: ${materia}).
Datos proporcionados por el abogado:
${serializedFields}

Reglas obligatorias:
1. NO inventes números de cédula, RUC, matrículas, domicilios, fechas, montos ni hechos que no figuren en los datos.
2. Donde falte un dato obligatorio, coloca exactamente el marcador [COMPLETAR: descripción del dato].
3. Usa la estructura procesal o contractual paraguaya vigente (Encabezado, Objeto, Hechos/Antecedentes, Derecho con artículos vigentes aplicables, Petitorio/Cláusulas).`;

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: prompt,
      config: {
        systemInstruction: SYSTEM_INSTRUCTION_BASE,
        thinkingConfig: {
          thinkingLevel: ThinkingLevel.LOW,
        },
      },
    });

    return res.json({
      draftText: (response.text || '').trim(),
      modelUsed: 'gemini-4-hydrogen',
    });
  } catch (err: unknown) {
    console.error('Draft document error:', err);
    const message = err instanceof Error ? err.message : 'Error generando el borrador jurídico.';
    return res.status(500).json({ error: message, code: 'UPSTREAM_ERROR' });
  }
});

// --- API: Lead Webhook Endpoint ---
app.post('/api/lead-webhook', (req: Request, res: Response) => {
  const leadData = req.body || {};
  if (!leadData.nombre || !leadData.whatsapp) {
    return res.status(400).json({
      status: 'error',
      message: 'Nombre y WhatsApp son obligatorios.',
    });
  }
  console.log('[LEAD REGISTRADO - LexIAParaguay]:', {
    area: leadData.area,
    tipo: leadData.tipo,
    timestampOficialPy: leadData.timestampOficialPy,
  });
  return res.json({
    status: 'success',
    receivedAt: new Date().toISOString(),
    message: 'Consulta registrada correctamente en el servidor de LexIAParaguay.',
  });
});

// --- Mount Vite in dev or static in production ---
async function startServer() {
  const httpServer = http.createServer(app);

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR === 'true' ? false : { server: httpServer },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.resolve(__dirname, 'dist')));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.resolve(__dirname, 'dist', 'index.html'));
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`LexIAParaguay Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
