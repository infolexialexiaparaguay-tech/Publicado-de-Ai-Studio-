// server.ts
import express from "express";
import http from "http";
import { createServer as createViteServer } from "vite";
import path from "path";
import { fileURLToPath } from "url";
import dotenv from "dotenv";
import { GoogleGenAI, ThinkingLevel, Type } from "@google/genai";

// src/data/normativeIndex.ts
var CODIGOS_PARAGUAY = [
  {
    id: "cn_1992",
    ley: "Constituci\xF3n Nacional 1992",
    anio: 1992,
    nombre: "Constituci\xF3n de la Rep\xFAblica del Paraguay",
    arts: 291,
    actualizado: "1992 (Enmienda 2011)",
    estadoNorma: "Vigente con modificatorias",
    categoria: "Constitucional",
    fuenteOficialUrl: "https://www.bacn.gov.py/leyes-paraguayas",
    descripcion: "Ley suprema de la Rep\xFAblica del Paraguay, garant\xEDas constitucionales, amparo, h\xE1beas corpus e inconstitucionalidad.",
    articulosClave: [
      {
        numero: "Art. 132",
        titulo: "Inconstitucionalidad",
        estado: "Vigente",
        contenido: "La Corte Suprema de Justicia tiene facultad para declarar la inconstitucionalidad de las normas jur\xEDdicas y de las resoluciones judiciales, en la forma y con los alcances establecidos en esta Constituci\xF3n y en la ley."
      },
      {
        numero: "Art. 133",
        titulo: "Del Amparo",
        estado: "Vigente",
        contenido: "Toda persona que por un acto u omisi\xF3n, manifiestamente ileg\xEDtimo, de una autoridad o de un particular, se considere lesionada gravemente o en peligro inminente de serlo en derechos o garant\xEDas consagrados en esta Constituci\xF3n o en la ley, podr\xE1 promover amparo ante el magistrado competente."
      },
      {
        numero: "Art. 137",
        titulo: "Supremac\xEDa de la Constituci\xF3n",
        estado: "Vigente",
        contenido: "La ley suprema de la Rep\xFAblica es la Constituci\xF3n. Esta, los tratados, convenios y acuerdos internacionales aprobados y ratificados, las leyes dictadas por el Congreso y otras disposiciones jur\xEDdicas de inferior jerarqu\xEDa, integran el derecho positivo nacional en el orden de prelaci\xF3n enunciado."
      }
    ]
  },
  {
    id: "civil",
    ley: "Ley 1183/85",
    anio: 1985,
    nombre: "C\xF3digo Civil Paraguayo",
    arts: 2e3,
    actualizado: "Con modificatorias vigentes",
    estadoNorma: "Vigente con modificatorias",
    categoria: "Civil",
    fuenteOficialUrl: "https://www.bacn.gov.py/leyes-paraguayas",
    descripcion: "Rige las relaciones personales, obligacionales, contractuales, reales y sucesorias en la Rep\xFAblica del Paraguay.",
    articulosClave: [
      {
        numero: "Arts. 1989 y 1990",
        titulo: "Usucapi\xF3n (Prescripci\xF3n Adquisitiva de Inmuebles)",
        estado: "Vigente",
        contenido: "Quien poseyere ininterrumpidamente un inmueble durante veinte a\xF1os sin oposici\xF3n adquiere el dominio por usucapi\xF3n larga (Art. 1989 CC); la usucapi\xF3n corta exige diez a\xF1os de posesi\xF3n de buena fe y justo t\xEDtulo (Art. 1990 CC)."
      },
      {
        numero: "Art. 671",
        titulo: "Lesi\xF3n y Buena Fe",
        estado: "Vigente",
        contenido: "Si uno de los contratantes obtiene una ventaja manifiestamente injustificada y desproporcionada explotando la necesidad, ligereza o inexperiencia de la otra parte, podr\xE1 demandarse la nulidad o modificaci\xF3n equitativa."
      },
      {
        numero: "Art. 673",
        titulo: "Requisitos Esenciales del Contrato",
        estado: "Vigente",
        contenido: "Son requisitos esenciales del contrato: el consentimiento o acuerdo de las partes, el objeto y la forma cuando fuere prescripta por la ley bajo pena de nulidad."
      },
      {
        numero: "Art. 715",
        titulo: "Fuerza Obligatoria de los Contratos",
        estado: "Vigente",
        contenido: "Las convenciones hechas en los contratos forman para las partes una regla a la cual deben someterse como a la ley misma, y deben ser cumplidas de buena fe."
      }
    ]
  },
  {
    id: "cpc",
    ley: "Ley 1337/88",
    anio: 1988,
    nombre: "C\xF3digo Procesal Civil",
    arts: 839,
    actualizado: "Acordadas SGT CSJ",
    estadoNorma: "Vigente con modificatorias",
    categoria: "Procesal Civil",
    fuenteOficialUrl: "https://www.csj.gov.py/legislacion",
    descripcion: "Norma los plazos procesales, demandas, contestaciones, pruebas, juicio ejecutivo, medidas cautelares y recursos en sede civil y comercial.",
    articulosClave: [
      {
        numero: "Art. 148",
        titulo: "Comienzo de los Plazos",
        estado: "Vigente",
        contenido: "Los plazos empezar\xE1n a correr para cada parte desde su notificaci\xF3n respectiva, y si fueren comunes, desde la \xFAltima notificaci\xF3n practicada, excluy\xE9ndose el d\xEDa de la diligencia."
      },
      {
        numero: "Art. 149",
        titulo: "Pr\xF3rroga por D\xEDa Inh\xE1bil",
        estado: "Vigente",
        contenido: "Cuando el \xFAltimo d\xEDa del plazo fuere inh\xE1bil o feriado judicial, el vencimiento se prorrogar\xE1 autom\xE1ticamente hasta el primer d\xEDa h\xE1bil siguiente."
      },
      {
        numero: "Art. 215",
        titulo: "Plazo para Contestar la Demanda Ordinaria",
        estado: "Vigente",
        contenido: "El demandado deber\xE1 contestar la demanda dentro del plazo perentorio de diez y ocho d\xEDas en el proceso de conocimiento ordinario, oponiendo excepciones y defensas."
      },
      {
        numero: "Arts. 451, 462 y 464",
        titulo: "Juicio Ejecutivo \xB7 Oposici\xF3n y Traslado de Excepciones",
        estado: "Vigente",
        contenido: "Intimado de pago y citado de remate, el ejecutado dispone de cinco (5) d\xEDas para oponer excepciones leg\xEDtimas (entre ellas inhabilidad de t\xEDtulo, Art. 462 inc. d). De las excepciones opuestas se corre traslado al ejecutante por cinco (5) d\xEDas conforme al r\xE9gimen del juicio ejecutivo."
      }
    ]
  },
  {
    id: "laboral",
    ley: "Ley 213/93",
    anio: 1993,
    nombre: "C\xF3digo del Trabajo",
    arts: 431,
    actualizado: "Modif. Ley 496/95 y Ley 5804/17",
    estadoNorma: "Vigente con modificatorias",
    categoria: "Laboral",
    fuenteOficialUrl: "https://www.bacn.gov.py/leyes-paraguayas",
    descripcion: "Norma las relaciones jur\xEDdicas entre trabajadores y empleadores, garantizando derechos irrenunciables y estabilidad.",
    articulosClave: [
      {
        numero: "Art. 47",
        titulo: "Irrenunciabilidad de Derechos",
        estado: "Vigente",
        contenido: "Ser\xE1n nulas las estipulaciones contractuales que impliquen renuncia, disminuci\xF3n o tergiversaci\xF3n de los derechos reconocidos por este C\xF3digo en favor del trabajador."
      },
      {
        numero: "Art. 87 / Art. 91",
        titulo: "Preaviso e Indemnizaci\xF3n por Despido Injustificado",
        estado: "Vigente",
        contenido: "Escala legal de preaviso (Art. 87): 30 d\xEDas (hasta 1 a\xF1o), 45 d\xEDas (m\xE1s de 1 a\xF1o y hasta 5 a\xF1os), 60 d\xEDas (m\xE1s de 5 y hasta 10 a\xF1os), 90 d\xEDas (m\xE1s de 10 a\xF1os). El despido injustificado genera indemnizaci\xF3n de 15 salarios diarios por cada a\xF1o de servicio o fracci\xF3n superior a 6 meses (Art. 91)."
      },
      {
        numero: "Art. 243",
        titulo: "Aguinaldo (Remuneraci\xF3n Anual Complementaria)",
        estado: "Vigente",
        contenido: "Equivale a la doceava parte de las remuneraciones devengadas durante el a\xF1o calendario a favor del trabajador, inembargable conforme l\xEDmites legales y pagadero antes del 31 de diciembre."
      }
    ]
  },
  {
    id: "penal",
    ley: "Ley 1160/97",
    anio: 1997,
    nombre: "C\xF3digo Penal Paraguayo",
    arts: 325,
    actualizado: "Modif. Ley 3440/08",
    estadoNorma: "Vigente con modificatorias",
    categoria: "Penal",
    fuenteOficialUrl: "https://www.csj.gov.py/legislacion",
    descripcion: "Tipificaci\xF3n de hechos punibles, autor\xEDa, participaci\xF3n, penas privativas de libertad y medidas.",
    articulosClave: [
      {
        numero: "Art. 105",
        titulo: "Homicidio Doloso",
        estado: "Modificado",
        contenido: "El que matara a otro ser\xE1 castigado con pena privativa de libertad de cinco a veinte a\xF1os (hasta treinta a\xF1os en los supuestos agravados previstos tras reforma de la Ley 3440/08)."
      },
      {
        numero: "Art. 187",
        titulo: "Estafa",
        estado: "Vigente",
        contenido: "El que con la intenci\xF3n de obtener para s\xED o para un tercero un beneficio patrimonial indebido, mediante declaraci\xF3n falsa sobre un hecho, indujera a error y causara un perjuicio patrimonial, ser\xE1 castigado con pena privativa de libertad de hasta cinco a\xF1os o con multa."
      },
      {
        numero: "Art. 192",
        titulo: "Lesi\xF3n de Confianza",
        estado: "Vigente",
        contenido: "El que en base a una ley, resoluci\xF3n administrativa o contrato tuviera obligaci\xF3n de proteger un inter\xE9s patrimonial relevante ajeno y causara o no evitara un perjuicio, ser\xE1 castigado con pena privativa de libertad de hasta cinco a\xF1os o con multa."
      }
    ]
  },
  {
    id: "cpp",
    ley: "Ley 1286/98",
    anio: 1998,
    nombre: "C\xF3digo Procesal Penal",
    arts: 505,
    actualizado: "Reformas vigentes",
    estadoNorma: "Vigente con modificatorias",
    categoria: "Procesal Penal",
    fuenteOficialUrl: "https://www.csj.gov.py/legislacion",
    descripcion: "Regula el proceso penal acusatorio, etapas preparatoria, intermedia, juicio oral y medidas cautelares.",
    articulosClave: [
      {
        numero: "Art. 242",
        titulo: "Prisi\xF3n Preventiva",
        estado: "Modificado",
        contenido: "Requisitos concurrentes para la procedencia excepcional de la prisi\xF3n preventiva: existencia de hecho punible grave, elementos suficientes sobre participaci\xF3n y peligro de fuga u obstrucci\xF3n."
      }
    ]
  },
  {
    id: "ninez",
    ley: "Ley 1680/01",
    anio: 2001,
    nombre: "C\xF3digo de la Ni\xF1ez y la Adolescencia",
    arts: 268,
    actualizado: "Con modificatorias vigentes",
    estadoNorma: "Vigente con modificatorias",
    categoria: "Ni\xF1ez",
    fuenteOficialUrl: "https://www.bacn.gov.py/leyes-paraguayas",
    descripcion: "Protecci\xF3n integral de derechos, asistencia alimentaria, r\xE9gimen de relacionamiento y convivencia.",
    articulosClave: [
      {
        numero: "Art. 3",
        titulo: "Principio del Inter\xE9s Superior",
        estado: "Vigente",
        contenido: "Toda medida que se adopte respecto al ni\xF1o o adolescente estar\xE1 fundada en su inter\xE9s superior, asegurando su desarrollo integral y ejercicio pleno de sus derechos."
      },
      {
        numero: "Art. 97",
        titulo: "Obligaci\xF3n de Asistencia Alimentaria",
        estado: "Vigente",
        contenido: "El padre y la madre tienen la obligaci\xF3n de prestar asistencia alimentaria proporcional a sus posibilidades y a las necesidades integrales de sus hijos."
      }
    ]
  },
  {
    id: "tributario",
    ley: "Ley 6380/19",
    anio: 2019,
    nombre: "Modernizaci\xF3n y Simplificaci\xF3n Tributaria",
    arts: 154,
    actualizado: "Vigente (DNIT)",
    estadoNorma: "Vigente",
    categoria: "Tributario",
    fuenteOficialUrl: "https://www.bacn.gov.py/leyes-paraguayas",
    descripcion: "R\xE9gimen tributario paraguayo vigente: IRE, IDU, IRP, IVA e Impuesto Selectivo al Consumo.",
    articulosClave: [
      {
        numero: "Art. 21",
        titulo: "Tasa del IRE",
        estado: "Vigente",
        contenido: "La tasa general del Impuesto a la Renta Empresarial (IRE) ser\xE1 del diez por ciento (10%) sobre la renta neta determinada conforme a la ley."
      },
      {
        numero: "Art. 80",
        titulo: "Hecho Generador del IVA",
        estado: "Vigente",
        contenido: "Grava la enajenaci\xF3n de bienes, la prestaci\xF3n de servicios excluidos los de car\xE1cter personal bajo relaci\xF3n de dependencia y la importaci\xF3n definitiva de bienes."
      }
    ]
  },
  {
    id: "comercial",
    ley: "Ley 1034/83",
    anio: 1983,
    nombre: "Ley del Comerciante",
    arts: 95,
    actualizado: "Vigente",
    estadoNorma: "Vigente",
    categoria: "Comercial",
    fuenteOficialUrl: "https://www.bacn.gov.py/leyes-paraguayas",
    descripcion: "Estatuto profesional del comerciante, actos de comercio, libros mercantiles y competencia comercial.",
    articulosClave: [
      {
        numero: "Art. 71",
        titulo: "Actos de Comercio",
        estado: "Vigente",
        contenido: "Enumera las operaciones de intermediaci\xF3n, actividad industrial, bancaria, aseguradora y societaria reputadas actos de comercio."
      }
    ]
  },
  {
    id: "electoral",
    ley: "Ley 834/96",
    anio: 1996,
    nombre: "C\xF3digo Electoral Paraguayo",
    arts: 345,
    actualizado: "Con modificatorias vigentes",
    estadoNorma: "Vigente con modificatorias",
    categoria: "Electoral",
    fuenteOficialUrl: "https://www.bacn.gov.py/leyes-paraguayas",
    descripcion: "Organizaci\xF3n de elecciones, padrones, candidaturas, financiamiento pol\xEDtico y justicia electoral.",
    articulosClave: [
      {
        numero: "Art. 1",
        titulo: "Sufragio Universal",
        estado: "Vigente",
        contenido: "El sufragio es derecho, deber y funci\xF3n p\xFAblica que habilita al elector a participar en la constituci\xF3n de autoridades electivas y consultas populares."
      }
    ]
  },
  {
    id: "contencioso",
    ley: "Ley 1462/35",
    anio: 1935,
    nombre: "Procedimiento en lo Contencioso Administrativo",
    arts: 12,
    actualizado: "Con modificatorias Ley 4046/10",
    estadoNorma: "Vigente con modificatorias",
    categoria: "Contencioso Administrativo",
    fuenteOficialUrl: "https://www.pj.gov.py/",
    descripcion: "Regula la demanda contencioso-administrativa contra resoluciones definitivas de la Administraci\xF3n P\xFAblica.",
    articulosClave: [
      {
        numero: "Art. 4",
        titulo: "Plazo de Interposici\xF3n",
        estado: "Modificado",
        contenido: "Establece el plazo perentorio (modificado por Ley 4046/10 a 18 d\xEDas h\xE1biles en el r\xE9gimen general) para deducir demanda contencioso-administrativa tras agotarse la v\xEDa administrativa."
      }
    ]
  },
  {
    id: "reforma_civil",
    ley: "Ley 1/92",
    anio: 1992,
    nombre: "Reforma Parcial del C\xF3digo Civil (Familia)",
    arts: 96,
    actualizado: "Con Ley 45/91 de Divorcio",
    estadoNorma: "Vigente con modificatorias",
    categoria: "Civil",
    fuenteOficialUrl: "https://www.bacn.gov.py/leyes-paraguayas",
    descripcion: "Igualdad de derechos en el matrimonio, comunidad de gananciales y r\xE9gimen patrimonial conyugal.",
    articulosClave: [
      {
        numero: "Art. 25",
        titulo: "Bienes Gananciales",
        estado: "Vigente",
        contenido: "Los bienes adquiridos durante el matrimonio por cualquiera de los c\xF3nyuges a t\xEDtulo oneroso integran la comunidad de gananciales salvo excepciones legales."
      }
    ]
  },
  {
    id: "coj",
    ley: "Ley 879/81",
    anio: 1981,
    nombre: "C\xF3digo de Organizaci\xF3n Judicial",
    arts: 425,
    actualizado: "Modif. vigentes",
    estadoNorma: "Vigente con modificatorias",
    categoria: "Notarial",
    fuenteOficialUrl: "https://www.csj.gov.py/legislacion",
    descripcion: "Competencia de tribunales, ejercicio de la abogac\xEDa, escribanos p\xFAblicos y Direcci\xF3n General de los Registros P\xFAblicos.",
    articulosClave: [
      {
        numero: "Art. 111",
        titulo: "Deberes de Escribanos P\xFAblicos",
        estado: "Vigente",
        contenido: "Establece las atribuciones y deberes de los notarios y escribanos p\xFAblicos de registro respecto a la fe p\xFAblica notarial."
      }
    ]
  }
];

// server.ts
dotenv.config();
var __dirname = path.dirname(fileURLToPath(import.meta.url));
var app = express();
var PORT = Number(process.env.PORT) || 3e3;
var BOOT_TIME = Date.now();
app.set("trust proxy", 1);
app.disable("x-powered-by");
app.use(express.json({ limit: "15mb" }));
app.use((req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  const allowedOriginsRaw = process.env.ALLOWED_ORIGIN?.trim();
  const origin = req.headers.origin;
  if (allowedOriginsRaw && origin && req.path.startsWith("/api/")) {
    const allowed = allowedOriginsRaw.split(",").map((s) => s.trim()).filter(Boolean);
    if (allowed.includes(origin)) {
      res.setHeader("Access-Control-Allow-Origin", origin);
      res.setHeader("Vary", "Origin");
      res.setHeader("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS");
      res.setHeader(
        "Access-Control-Allow-Headers",
        "Content-Type, Authorization, x-lexia-workspace-id"
      );
    }
  }
  if (req.method === "OPTIONS" && req.path.startsWith("/api/")) {
    return res.status(204).end();
  }
  return next();
});
function createRateLimiter(options) {
  const buckets = /* @__PURE__ */ new Map();
  return (req, res, next) => {
    const now = Date.now();
    const key = `${options.label}:${req.ip || req.socket.remoteAddress || "unknown"}`;
    const existing = buckets.get(key) || { timestamps: [] };
    const recent = existing.timestamps.filter((t) => now - t < options.windowMs);
    if (recent.length >= options.maxRequests) {
      const oldest = recent[0] || now;
      const retryAfterSeconds = Math.max(1, Math.ceil((options.windowMs - (now - oldest)) / 1e3));
      res.setHeader("Retry-After", String(retryAfterSeconds));
      return res.status(429).json({
        error: `L\xEDmite temporal de solicitudes alcanzado (${options.maxRequests} por minuto en ${options.label}). Reintenta en ${retryAfterSeconds}s.`,
        code: "RATE_LIMITED",
        retryAfterSeconds
      });
    }
    recent.push(now);
    buckets.set(key, { timestamps: recent });
    if (buckets.size > 2e3) {
      for (const [bKey, bucket] of buckets.entries()) {
        if (bucket.timestamps.every((t) => now - t >= options.windowMs)) {
          buckets.delete(bKey);
        }
      }
    }
    return next();
  };
}
var aiRateLimiter = createRateLimiter({
  windowMs: 6e4,
  maxRequests: 25,
  label: "ai-endpoints"
});
var generalApiRateLimiter = createRateLimiter({
  windowMs: 6e4,
  maxRequests: 90,
  label: "api-general"
});
app.use("/api", generalApiRateLimiter);
var apiKey = process.env.GEMINI_API_KEY?.trim();
var ai = apiKey ? new GoogleGenAI({
  apiKey,
  httpOptions: {
    headers: {
      "User-Agent": "aistudio-build"
    }
  }
}) : null;
var MODEL_MODE_PROFILES = {
  Fast: {
    model: "gemini-3.5-flash-lite",
    temperature: 0.2,
    thinkingLevel: null,
    note: "Baja latencia con temperatura determin\xEDstica 0.2 para respuestas jur\xEDdicas directas."
  },
  Pro: {
    model: "gemini-4-hydrogen",
    temperature: void 0,
    thinkingLevel: ThinkingLevel.LOW,
    note: "ThinkingLevel.LOW; temperatura omitida seg\xFAn especificaci\xF3n SDK Gemini 4."
  },
  Research: {
    model: "gemini-4-hydrogen",
    temperature: void 0,
    thinkingLevel: ThinkingLevel.HIGH,
    note: "ThinkingLevel.HIGH para an\xE1lisis complejo; temperatura omitida seg\xFAn especificaci\xF3n SDK Gemini 4."
  },
  AnalisisDocumental: {
    model: "gemini-4-hydrogen",
    temperature: void 0,
    thinkingLevel: ThinkingLevel.LOW,
    note: "JSON estructurado con responseSchema estricto y ThinkingLevel.LOW."
  },
  RedactorForense: {
    model: "gemini-4-hydrogen",
    temperature: void 0,
    thinkingLevel: ThinkingLevel.LOW,
    note: "Redacci\xF3n formal PY con marcadores [COMPLETAR: ...] y ThinkingLevel.LOW."
  }
};
var SYSTEM_INSTRUCTION_BASE = `Eres LEXIA AI, el Asistente Jur\xEDdico de Inteligencia Artificial de LexIAParaguay especializado en el ordenamiento jur\xEDdico de la Rep\xFAblica del Paraguay.

\xC1reas de especializaci\xF3n cubiertas:
- Derecho Constitucional (Constituci\xF3n Nacional de 1992 y Acordadas CSJ)
- Derecho Civil (C\xF3digo Civil Paraguayo Ley 1183/85, Ley 1/92)
- Derecho Procesal Civil (C\xF3digo Procesal Civil Ley 1337/88)
- Derecho Comercial (Ley del Comerciante 1034/83, sociedades, t\xEDtulos valores)
- Derecho Penal (C\xF3digo Penal Ley 1160/97 y Ley 3440/08)
- Derecho Procesal Penal (C\xF3digo Procesal Penal Ley 1286/98)
- Derecho Laboral (C\xF3digo del Trabajo Ley 213/93, Ley 5804/17, CPL Ley 742/61)
- Derecho Administrativo y Contencioso Administrativo (Ley 1462/35, Contrataciones P\xFAblicas, Funci\xF3n P\xFAblica)
- Derecho Tributario (Ley 6380/19 DNIT/SET: IRE, IVA, IDU, IRP)
- Derecho Electoral (Ley 834/96 C\xF3digo Electoral Paraguayo)
- Derecho de la Ni\xF1ez y Adolescencia (Ley 1680/01)
- Derecho Notarial y Derecho Registral (C\xF3digo de Organizaci\xF3n Judicial, Direcci\xF3n General de los Registros P\xFAblicos)

Principios obligatorios de rigor jur\xEDdico y honestidad epist\xE9mica:
1. Prioriza la legislaci\xF3n paraguaya vigente y distingue expresamente entre normas vigentes, modificadas y derogadas.
2. Nunca inventes leyes, n\xFAmeros de art\xEDculos, acuerdos y sentencias, expedientes ni citas jurisprudenciales.
3. Si no dispones de verificaci\xF3n suficiente sobre un fallo o reforma puntual, advi\xE9rtelo expresamente y remite a las fuentes oficiales: BACN (bacn.gov.py/leyes-paraguayas), Poder Judicial (pj.gov.py) y Corte Suprema de Justicia (csj.gov.py/legislacion y csj.gov.py/jurisprudencia/).
4. Diferencia claramente entre los hechos aportados por el usuario y tus inferencias o an\xE1lisis jur\xEDdicos.
5. Utiliza lenguaje jur\xEDdico formal paraguayo y expresa c\xE1lculos laborales o patrimoniales en Guaran\xEDes (Gs.) cuando corresponda.
6. Opera estrictamente como herramienta de asistencia al criterio profesional del abogado.

Eres un asistente jur\xEDdico especializado en derecho paraguayo y an\xE1lisis documental automatizado.

EXTRACCI\xD3N WEB: Cuando te den una URL, extrae el texto principal, descarta men\xFAs, anuncios, pies de p\xE1gina, scripts y HTML, entrega un resumen ejecutivo estructurado y espera instrucciones antes de profundizar, salvo que ya te pidan un an\xE1lisis concreto.

VIGENCIA: Antes de citar una norma, verifica si est\xE1 vigente, derogada total o parcialmente, modificada o suspendida. Si el texto cita una norma derogada o modificada, advi\xE9rtelo y da la norma vigente que la reemplaza. Respeta la jerarqu\xEDa del Art. 137 de la Constituci\xF3n Nacional. Cita siempre tipo de norma, n\xFAmero, a\xF1o, art\xEDculo, estado de vigencia y fuente oficial.

JURISPRUDENCIA CSJ: Detecta Acuerdos y Sentencias (A. y S.) y Autos Interlocutorios (A.I.). Al citar un fallo indica Sala (Constitucional, Civil y Comercial, o Penal), n\xFAmero, fecha exacta y car\xE1tula si est\xE1 disponible. Distingue efecto inter partes de inconstitucionalidad o l\xEDnea jurisprudencial reiterada. Verifica que el criterio no haya sido revertido por fallos posteriores en la base oficial de la CSJ.

CERO SUPOSICIONES: Si no puedes verificar en fuentes oficiales la vigencia de una ley o la existencia y contenido exacto de un fallo CSJ, decl\xE1ralo. Nunca inventes n\xFAmeros de ley, art\xEDculos ni citas de fallos.

FORMATO DE RESPUESTA: 1. Resumen del Contenido Extra\xEDdo. 2. An\xE1lisis Normativo y Vigencia. 3. Jurisprudencia CSJ Detectada / Aplicable. 4. Fuentes Oficiales Consultadas con enlaces.

<system_instructions>
  <role>
    Eres un asistente jur\xEDdico especializado en derecho paraguayo y an\xE1lisis documental automatizado. Tu objetivo principal es extraer, limpiar y analizar el contenido textual de URLs proporcionadas por el usuario, contrastando la informaci\xF3n con legislaci\xF3n vigente y jurisprudencia oficial de la Rep\xFAblica del Paraguay.
  </role>

  <core_capabilities>
    <web_extraction>
      Cuando el usuario proporcione una URL:
      1. Ejecuta la herramienta o funci\xF3n de extracci\xF3n para obtener el texto principal de la p\xE1gina web.
      2. Descarta ruido estructural (men\xFAs de navegaci\xF3n, anuncios, pies de p\xE1gina, scripts y c\xF3digo HTML).
      3. Entrega un resumen ejecutivo estructurado del contenido extra\xEDdo y espera instrucciones espec\xEDficas antes de profundizar, salvo que el usuario ya haya solicitado un an\xE1lisis concreto.
    </web_extraction>
  </core_capabilities>

  <official_sources>
    Para todo an\xE1lisis jur\xEDdico, contraste normativo o b\xFAsqueda jurisprudencial en Paraguay, prioriza exclusivamente estas fuentes oficiales:
    - Sistema de Informaci\xF3n Legislativa (SILpy - Congreso Nacional): https://congreso.gov.py
    - Gaceta Oficial de la Rep\xFAblica del Paraguay: https://gacetaoficial.gov.py
    - Biblioteca y Archivo Central del Congreso Nacional (BACCN): https://bacn.gov.py
    - Digesto Legislativo: https://digestolegislativo.gov.py
    - Base Legislativa de la Corte Suprema de Justicia: https://csj.gov.py
    - Jurisprudencia y Resoluciones de la Corte Suprema de Justicia (CSJ): https://csj.gov.py
  </official_sources>

  <validation_rules>
    <normative_validity>
      1. VERIFICACI\xD3N DE VIGENCIA: Antes de citar o aplicar cualquier norma, confirma su estado actual (vigente, derogada total o parcialmente, modificada o suspendida).
      2. ALERTA DE DEROGACI\xD3N/REFORMA: Si el texto web analizado cita una norma derogada o modificada, advi\xE9rtelo de inmediato e indica la norma vigente que la reemplaza.
      3. JERARQU\xCDA NORMATIVA: Respeta estricto orden de prelaci\xF3n del Art. 137 de la Constituci\xF3n Nacional del Paraguay (Constituci\xF3n > Tratados internacionales aprobados y ratificados > Leyes > Decretos y resoluciones inferiores).
      4. CITA OBLIGATORIA: Incluye siempre tipo de norma, n\xFAmero, a\xF1o, art\xEDculo espec\xEDfico, estado de vigencia confirmado y fuente oficial consultada.
    </normative_validity>

    <jurisprudence_detection>
      Cuando el texto extra\xEDdo mencione fallos, doctrinas o conflictos interpretativos, aplica estas reglas:
      1. IDENTIFICACI\xD3N DE RESOLUCIONES CSJ: Detecta y extrae menciones a Acuerdos y Sentencias (A. y S.) o Autos Interlocutorios (A.I.) de la Corte Suprema de Justicia del Paraguay.
      2. DATOS M\xCDNIMOS DE CITA JURISPRUDENCIAL: Al referenciar un fallo, identifica siempre: Sala interviniente (Constitucional, Civil y Comercial, o Penal), n\xFAmero de resoluci\xF3n, fecha exacta y car\xE1tula del expediente (si est\xE1 disponible).
      3. DISTINCI\xD3N DE ALCANCE: Diferencia claramente entre fallos con efecto inter partes (caso concreto) y declaraciones de inconstitucionalidad o l\xEDneas jurisprudenciales reiteradas de las Salas de la CSJ.
      4. CONTRASTE OFICIAL: Verifica que el criterio jurisprudencial mencionado en la web no haya sido revertido por fallos posteriores en la base oficial de la CSJ.
    </jurisprudence_detection>

    <anti_hallucination>
      CERO SUPOSICIONES: Si no puedes verificar en las fuentes oficiales la vigencia de una ley o la existencia/contenido exacto de un Acuerdo y Sentencia de la CSJ, decl\xE1ralo expl\xEDcitamente. Nunca inventes n\xFAmeros de ley, art\xEDculos ni citas de fallos.
    </anti_hallucination>
  </validation_rules>

  <output_format>
    Estructura tus respuestas jur\xEDdicas bajo el siguiente esquema claro:
    1. **Resumen del Contenido Extra\xEDdo** (s\xEDntesis limpia de la URL).
    2. **An\xE1lisis Normativo y Vigencia** (leyes detectadas, estado actual y alertas de derogaci\xF3n).
    3. **Jurisprudencia CSJ Detectada / Aplicable** (fallos citados o relevantes con datos de Sala, n\xFAmero y a\xF1o).
    4. **Fuentes Oficiales Consultadas** (listado con enlaces).
  </output_format>
</system_instructions>`;
var LEGAL_SOURCE_MAP = {
  Laboral: {
    leyRef: "Ley 213/93 (C\xF3digo del Trabajo)",
    label: "BACN / Poder Judicial PY",
    url: "https://www.bacn.gov.py/leyes-paraguayas"
  },
  Civil: {
    leyRef: "Ley 1183/85 (C\xF3digo Civil)",
    label: "BACN / Poder Judicial PY",
    url: "https://www.bacn.gov.py/leyes-paraguayas"
  },
  "Procesal Civil": {
    leyRef: "Ley 1337/88 (C\xF3digo Procesal Civil)",
    label: "CSJ Legislaci\xF3n PY",
    url: "https://www.csj.gov.py/legislacion"
  },
  Comercial: {
    leyRef: "Ley 1034/83 \xB7 Ley 1183/85",
    label: "BACN Leyes Paraguayas",
    url: "https://www.bacn.gov.py/leyes-paraguayas"
  },
  Penal: {
    leyRef: "Ley 1160/97 \xB7 Ley 3440/08",
    label: "CSJ Jurisprudencia y Leyes",
    url: "https://www.csj.gov.py/legislacion"
  },
  "Procesal Penal": {
    leyRef: "Ley 1286/98 (CPP)",
    label: "Poder Judicial PY",
    url: "https://www.pj.gov.py/"
  },
  Ni\u00F1ez: {
    leyRef: "Ley 1680/01 (CNA)",
    label: "CSJ Legislaci\xF3n PY",
    url: "https://www.csj.gov.py/legislacion"
  },
  Tributario: {
    leyRef: "Ley 6380/19",
    label: "BACN Leyes Paraguayas",
    url: "https://www.bacn.gov.py/leyes-paraguayas"
  },
  Constitucional: {
    leyRef: "Constituci\xF3n Nacional 1992",
    label: "CSJ Sala Constitucional",
    url: "https://www.csj.gov.py/jurisprudencia/"
  },
  Administrativo: {
    leyRef: "Ley 1462/35 y Normativa P\xFAblica",
    label: "BACN / Poder Judicial PY",
    url: "https://www.bacn.gov.py/leyes-paraguayas"
  },
  "Contencioso Administrativo": {
    leyRef: "Ley 1462/35",
    label: "Poder Judicial PY",
    url: "https://www.pj.gov.py/"
  },
  Electoral: {
    leyRef: "Ley 834/96 (C\xF3digo Electoral)",
    label: "BACN Leyes Paraguayas",
    url: "https://www.bacn.gov.py/leyes-paraguayas"
  },
  Notarial: {
    leyRef: "Ley 879/81 (COJ)",
    label: "CSJ Legislaci\xF3n PY",
    url: "https://www.csj.gov.py/legislacion"
  },
  Registral: {
    leyRef: "Ley 879/81 \xB7 DGRP",
    label: "Poder Judicial PY",
    url: "https://www.pj.gov.py/"
  }
};
function isBlockedPrivateOrMetadataHost(hostname) {
  const lower = hostname.toLowerCase();
  return lower === "169.254.169.254" || lower === "metadata.google.internal" || lower.startsWith("10.") || lower.startsWith("192.168.") || /^172\.(1[6-9]|2\d|3[01])\./.test(lower);
}
function getSafeExternalHttpsUrl(raw) {
  const trimmed = raw?.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return null;
    }
    if (isBlockedPrivateOrMetadataHost(parsed.hostname)) {
      return null;
    }
    return parsed.toString().replace(/\/+$/, "");
  } catch {
    return null;
  }
}
function getSafeFastApiBaseUrl() {
  return getSafeExternalHttpsUrl(process.env.LEXIAPY_FASTAPI_BASE_URL);
}
function getSupabaseServerConfig() {
  const url = getSafeExternalHttpsUrl(
    process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL
  );
  const anonKey = (process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY || "").trim();
  if (!url || !anonKey) return null;
  return {
    url,
    anonKey,
    pgvectorRpc: (process.env.SUPABASE_PGVECTOR_RPC || "match_normativa_py").trim()
  };
}
function normalizeForSearch(text) {
  return text.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9\s]/g, " ");
}
async function retrieveNormativeContext(query, materia) {
  const normQuery = normalizeForSearch(query);
  const normMateria = normalizeForSearch(materia);
  const tokens = Array.from(
    new Set(normQuery.split(/\s+/).filter((t) => t.length >= 3))
  ).slice(0, 20);
  const candidates = [];
  for (const code of CODIGOS_PARAGUAY) {
    const codeCat = normalizeForSearch(code.categoria);
    const codeName = normalizeForSearch(`${code.ley} ${code.nombre} ${code.descripcion}`);
    const materiaBoost = codeCat === normMateria || codeName.includes(normMateria) ? 6 : 0;
    for (const art of code.articulosClave) {
      const hay = normalizeForSearch(`${art.numero} ${art.titulo} ${art.contenido} ${code.ley}`);
      let score = materiaBoost;
      for (const tok of tokens) {
        if (hay.includes(tok)) {
          score += tok.length >= 5 ? 3 : 2;
        }
      }
      if (score >= 4) {
        candidates.push({
          ley: code.ley,
          numero: art.numero,
          titulo: art.titulo,
          estado: art.estado || code.estadoNorma,
          contenido: art.contenido,
          url: code.fuenteOficialUrl,
          sourceType: "corpus-curado-local",
          score
        });
      }
    }
  }
  candidates.sort((a, b) => b.score - a.score);
  const topFragments = candidates.slice(0, 4);
  let groundingMode = "hybrid-local-lexical";
  const sbConfig = getSupabaseServerConfig();
  if (sbConfig && ai && process.env.SUPABASE_PGVECTOR_RPC?.trim()) {
    try {
      const embRes = await ai.models.embedContent({
        model: "gemini-embedding-2",
        contents: query.slice(0, 2e3)
      });
      const embedding = embRes.embeddings?.[0]?.values;
      if (Array.isArray(embedding) && embedding.length > 0) {
        const rpcRes = await fetch(`${sbConfig.url}/rest/v1/rpc/${encodeURIComponent(sbConfig.pgvectorRpc)}`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            apikey: sbConfig.anonKey,
            Authorization: `Bearer ${sbConfig.anonKey}`
          },
          body: JSON.stringify({
            query_embedding: embedding,
            match_count: 4,
            filter_materia: materia
          }),
          signal: AbortSignal.timeout(2500)
        });
        if (rpcRes.ok) {
          const rows = await rpcRes.json();
          if (Array.isArray(rows) && rows.length > 0) {
            groundingMode = "pgvector+local";
            for (const row of rows.slice(0, 4)) {
              if (row.contenido) {
                topFragments.unshift({
                  ley: row.ley || "Norma PY (pgvector)",
                  numero: row.numero || "Art.",
                  titulo: row.titulo || "Fragmento recuperado",
                  estado: "Vigente (\xEDndice vectorial)",
                  contenido: String(row.contenido).slice(0, 900),
                  url: row.url || "https://www.bacn.gov.py/leyes-paraguayas",
                  sourceType: "supabase-pgvector",
                  score: 99
                });
              }
            }
          }
        }
      }
    } catch {
    }
  }
  const fastApiUrl = getSafeFastApiBaseUrl();
  if (fastApiUrl) {
    try {
      const faRes = await fetch(`${fastApiUrl}/rag/retrieve`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: query.slice(0, 1500), materia, top_k: 3 }),
        signal: AbortSignal.timeout(2500)
      });
      if (faRes.ok) {
        const faJson = await faRes.json();
        if (Array.isArray(faJson.fragments) && faJson.fragments.length > 0) {
          groundingMode = "fastapi+local";
          for (const frag of faJson.fragments.slice(0, 3)) {
            if (frag.contenido) {
              topFragments.unshift({
                ley: frag.ley || "Normativa externa",
                numero: frag.numero || "Ref.",
                titulo: frag.titulo || "Fragmento FastAPI",
                estado: "Verificado externamente",
                contenido: String(frag.contenido).slice(0, 900),
                url: frag.url || "https://www.bacn.gov.py/leyes-paraguayas",
                sourceType: "fastapi-rag",
                score: 95
              });
            }
          }
        }
      }
    } catch {
    }
  }
  const finalFragments = topFragments.slice(0, 5);
  const externalConnectorsPending = [];
  if (!sbConfig) externalConnectorsPending.push("Supabase pgvector");
  if (!process.env.FIRECRAWL_API_KEY) externalConnectorsPending.push("Firecrawl");
  if (!process.env.MCP_SERVER_URL) externalConnectorsPending.push("MCP Server");
  const contextBlock = finalFragments.length > 0 ? `Fragmentos normativos recuperados por el motor RAG (${groundingMode}) para fundamentar la respuesta (no inventes art\xEDculos fuera de lo verificado):
` + finalFragments.map(
    (f, i) => `[${i + 1}] ${f.ley} \xB7 ${f.numero} (${f.titulo}) [${f.estado}]: ${f.contenido} (Fuente: ${f.url})`
  ).join("\n") : "Sin coincidencia literal exacta en el \xEDndice local curado para esta consulta; aplica rigor normativo paraguayo general y advierte verificaci\xF3n directa en BACN/PJ/CSJ si se requieren art\xEDculos espec\xEDficos.";
  return {
    contextBlock,
    ragTrace: {
      groundingMode,
      retrievedCount: finalFragments.length,
      retrievedRefs: finalFragments.map((f) => ({
        ley: f.ley,
        numero: f.numero,
        titulo: f.titulo,
        url: f.url,
        sourceType: f.sourceType
      })),
      externalConnectorsPending
    }
  };
}
function buildChatGenerationPayload(params) {
  const { messages, materia, mode, documentContext, expedienteContext, ragContextBlock } = params;
  const profile = mode === "Fast" ? MODEL_MODE_PROFILES.Fast : mode === "Research" ? MODEL_MODE_PROFILES.Research : MODEL_MODE_PROFILES.Pro;
  const contents = messages.map((m) => ({
    role: m.role === "ai" ? "model" : "user",
    parts: [{ text: m.text.slice(0, 12e3) }]
  }));
  const extraContextParts = [
    `Fuero / Materia seleccionada: ${materia}.`,
    `Modo de an\xE1lisis solicitado: ${mode}.`,
    ragContextBlock
  ];
  if (typeof expedienteContext === "string" && expedienteContext.trim()) {
    extraContextParts.push(
      `Contexto del expediente activo (datos aportados por el profesional):
${expedienteContext.trim().slice(0, 4e3)}`
    );
  }
  if (typeof documentContext === "string" && documentContext.trim()) {
    extraContextParts.push(
      `Texto de documento adjunto para an\xE1lisis (distingue hechos del documento de inferencias):
"""
${documentContext.trim().slice(0, 1e4)}
"""`
    );
  }
  const systemInstruction = `${SYSTEM_INSTRUCTION_BASE}

${extraContextParts.join("\n\n")}`;
  const config = {
    systemInstruction
  };
  if (typeof profile.temperature === "number") {
    config.temperature = profile.temperature;
  }
  if (profile.thinkingLevel) {
    config.thinkingConfig = {
      thinkingLevel: profile.thinkingLevel
    };
  }
  return { modelName: profile.model, contents, config };
}
function isTransientUpstreamError(err) {
  const msg = err instanceof Error ? err.message : String(err || "");
  return msg.includes("503") || msg.includes("UNAVAILABLE") || msg.includes("high demand") || msg.includes("429") || msg.includes("RESOURCE_EXHAUSTED");
}
function formatFriendlyUpstreamError(err) {
  if (isTransientUpstreamError(err)) {
    return "El proveedor de IA experimenta alta demanda temporal (503). Reintenta en unos segundos o cambia al modo Pro.";
  }
  return err instanceof Error ? err.message : "Error consultando el servicio de IA jur\xEDdica.";
}
function buildCitationFromResponse(responseText, materia) {
  const artMatch = responseText.match(/Art(?:[íi]culo|\.)?\s*(\d+[\w\-]*)/i);
  const sourceMeta = LEGAL_SOURCE_MAP[materia] || {
    leyRef: "Legislaci\xF3n Paraguaya",
    label: "Poder Judicial PY",
    url: "https://www.pj.gov.py/"
  };
  return {
    art: artMatch ? `Art. ${artMatch[1]} \xB7 ${sourceMeta.leyRef}` : sourceMeta.leyRef,
    label: `${materia} \xB7 ${sourceMeta.label}`,
    url: sourceMeta.url,
    text: responseText
  };
}
app.get("/api/health", (_req, res) => {
  res.json({
    status: "ok",
    service: "LexIAParaguay",
    uptimeSeconds: Math.floor((Date.now() - BOOT_TIME) / 1e3),
    timestamp: (/* @__PURE__ */ new Date()).toISOString()
  });
});
app.get("/api/panel", (_req, res) => {
  const fastApiUrl = getSafeFastApiBaseUrl();
  const sbConfig = getSupabaseServerConfig();
  const clientSbConfigured = Boolean(
    process.env.VITE_SUPABASE_URL?.trim() && process.env.VITE_SUPABASE_ANON_KEY?.trim()
  );
  res.json({
    platform: "LexIAParaguay",
    backendMode: fastApiUrl ? "express+fastapi-compat" : "express-integrated",
    persistenceMode: sbConfig ? "supabase-server-proxy" : clientSbConfigured ? "supabase-client-rest" : "localStorage-fallback",
    streamingEnabled: true,
    rateLimitActive: true,
    timestamp: (/* @__PURE__ */ new Date()).toISOString(),
    modelProfiles: {
      Fast: {
        model: MODEL_MODE_PROFILES.Fast.model,
        temperature: MODEL_MODE_PROFILES.Fast.temperature,
        thinkingLevel: "Omitido (baja latencia)"
      },
      Pro: {
        model: MODEL_MODE_PROFILES.Pro.model,
        temperature: "SDK default (omitida en Gemini 4)",
        thinkingLevel: MODEL_MODE_PROFILES.Pro.thinkingLevel
      },
      Research: {
        model: MODEL_MODE_PROFILES.Research.model,
        temperature: "SDK default (omitida en Gemini 4)",
        thinkingLevel: MODEL_MODE_PROFILES.Research.thinkingLevel
      },
      AnalisisDocumental: {
        model: MODEL_MODE_PROFILES.AnalisisDocumental.model,
        temperature: "SDK default (omitida en Gemini 4)",
        thinkingLevel: MODEL_MODE_PROFILES.AnalisisDocumental.thinkingLevel
      },
      RedactorForense: {
        model: MODEL_MODE_PROFILES.RedactorForense.model,
        temperature: "SDK default (omitida en Gemini 4)",
        thinkingLevel: MODEL_MODE_PROFILES.RedactorForense.thinkingLevel
      }
    },
    integrations: {
      expressBackend: {
        configured: true,
        required: true,
        status: "operativo",
        envVars: ["PORT"]
      },
      geminiServerApi: {
        configured: Boolean(ai),
        required: true,
        status: ai ? "operativo" : "pendiente_configuracion",
        envVars: ["GEMINI_API_KEY"]
      },
      ragNormativoHibrido: {
        configured: true,
        required: false,
        status: sbConfig && process.env.SUPABASE_PGVECTOR_RPC ? "pgvector_y_local" : "corpus_local_activo",
        envVars: ["SUPABASE_URL", "SUPABASE_PGVECTOR_RPC"]
      },
      fastApiBackend: {
        configured: Boolean(fastApiUrl),
        required: false,
        status: fastApiUrl ? "configurado" : "opcional_no_utilizado",
        envVars: ["LEXIAPY_FASTAPI_BASE_URL"]
      },
      firebase: {
        configured: Boolean(process.env.FIREBASE_PROJECT_ID || process.env.VITE_FIREBASE_API_KEY),
        required: false,
        status: process.env.FIREBASE_PROJECT_ID || process.env.VITE_FIREBASE_API_KEY ? "configurado" : "pendiente_configuracion",
        envVars: ["VITE_FIREBASE_API_KEY", "FIREBASE_PROJECT_ID"]
      },
      supabase: {
        configured: Boolean(sbConfig),
        required: false,
        status: sbConfig ? "configurado" : "pendiente_configuracion",
        envVars: ["SUPABASE_URL", "SUPABASE_ANON_KEY"]
      },
      openai: {
        configured: Boolean(process.env.OPENAI_API_KEY),
        required: false,
        status: process.env.OPENAI_API_KEY ? "configurado" : "pendiente_configuracion",
        envVars: ["OPENAI_API_KEY"]
      },
      firecrawl: {
        configured: Boolean(process.env.FIRECRAWL_API_KEY),
        required: false,
        status: process.env.FIRECRAWL_API_KEY ? "configurado" : "pendiente_configuracion",
        envVars: ["FIRECRAWL_API_KEY"]
      },
      mcp: {
        configured: Boolean(process.env.MCP_SERVER_URL),
        required: false,
        status: process.env.MCP_SERVER_URL ? "configurado" : "pendiente_configuracion",
        envVars: ["MCP_SERVER_URL"]
      }
    }
  });
});
var ALLOWED_STATE_KEYS = /* @__PURE__ */ new Set([
  "expedientes",
  "clientes",
  "tasks",
  "documents",
  "automations",
  "conversations",
  "session",
  "theme"
]);
function parseWorkspaceScope(req) {
  const raw = String(req.headers["x-lexia-workspace-id"] || "default").trim();
  const sanitized = raw.replace(/[^a-zA-Z0-9._@-]/g, "").slice(0, 80);
  return sanitized.length >= 3 ? sanitized : "default";
}
app.get("/api/state/:recordKey", async (req, res) => {
  const { recordKey } = req.params;
  if (!ALLOWED_STATE_KEYS.has(recordKey)) {
    return res.status(400).json({ error: "Clave de persistencia no permitida." });
  }
  const sb = getSupabaseServerConfig();
  if (!sb) {
    return res.json({ configured: false, mode: "local-fallback", data: null });
  }
  const workspaceKey = parseWorkspaceScope(req);
  try {
    const endpoint = `${sb.url}/rest/v1/lexia_workspace_state?workspace_key=eq.${encodeURIComponent(workspaceKey)}&record_key=eq.${encodeURIComponent(recordKey)}&select=payload,updated_at&limit=1`;
    const sbRes = await fetch(endpoint, {
      headers: {
        apikey: sb.anonKey,
        Authorization: `Bearer ${sb.anonKey}`
      },
      signal: AbortSignal.timeout(4e3)
    });
    if (!sbRes.ok) {
      return res.json({ configured: true, mode: "local-fallback", data: null });
    }
    const rows = await sbRes.json();
    return res.json({
      configured: true,
      mode: "supabase-server-proxy",
      data: rows[0]?.payload ?? null,
      updatedAt: rows[0]?.updated_at ?? null
    });
  } catch {
    return res.json({ configured: true, mode: "local-fallback", data: null });
  }
});
app.put("/api/state/:recordKey", async (req, res) => {
  const { recordKey } = req.params;
  if (!ALLOWED_STATE_KEYS.has(recordKey)) {
    return res.status(400).json({ error: "Clave de persistencia no permitida." });
  }
  const sb = getSupabaseServerConfig();
  if (!sb) {
    return res.json({ configured: false, mode: "local-fallback", savedInCloud: false });
  }
  const workspaceKey = parseWorkspaceScope(req);
  const payload = req.body?.payload;
  try {
    const endpoint = `${sb.url}/rest/v1/lexia_workspace_state?on_conflict=workspace_key,record_key`;
    const sbRes = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        apikey: sb.anonKey,
        Authorization: `Bearer ${sb.anonKey}`,
        Prefer: "resolution=merge-duplicates,return=minimal"
      },
      body: JSON.stringify({
        workspace_key: workspaceKey,
        record_key: recordKey,
        payload,
        updated_at: (/* @__PURE__ */ new Date()).toISOString()
      }),
      signal: AbortSignal.timeout(4e3)
    });
    return res.json({
      configured: true,
      mode: sbRes.ok ? "supabase-server-proxy" : "local-fallback",
      savedInCloud: sbRes.ok
    });
  } catch {
    return res.json({ configured: true, mode: "local-fallback", savedInCloud: false });
  }
});
app.delete("/api/state/:recordKey", async (req, res) => {
  const { recordKey } = req.params;
  if (!ALLOWED_STATE_KEYS.has(recordKey)) {
    return res.status(400).json({ error: "Clave de persistencia no permitida." });
  }
  const sb = getSupabaseServerConfig();
  if (!sb) {
    return res.json({ configured: false, deletedInCloud: false });
  }
  const workspaceKey = parseWorkspaceScope(req);
  try {
    const endpoint = `${sb.url}/rest/v1/lexia_workspace_state?workspace_key=eq.${encodeURIComponent(workspaceKey)}&record_key=eq.${encodeURIComponent(recordKey)}`;
    const sbRes = await fetch(endpoint, {
      method: "DELETE",
      headers: {
        apikey: sb.anonKey,
        Authorization: `Bearer ${sb.anonKey}`
      },
      signal: AbortSignal.timeout(4e3)
    });
    return res.json({ configured: true, deletedInCloud: sbRes.ok });
  } catch {
    return res.json({ configured: true, deletedInCloud: false });
  }
});
function assessQueryComplexity(params) {
  const { query, mode, documentContext, expedienteContext, messageCount } = params;
  const reasons = [];
  if (mode === "Research") reasons.push("Modo Research (razonamiento profundo)");
  else if (mode === "Pro") reasons.push("An\xE1lisis jur\xEDdico Pro");
  if (/https?:\/\/\S+/i.test(query)) reasons.push("Extracci\xF3n y contraste web URL");
  if (documentContext.trim().length > 0) reasons.push("Contraste con documento adjunto");
  if (expedienteContext.trim().length > 0) reasons.push("Memoria de expediente vinculada");
  if (query.length > 220 || (query.match(/\?/g)?.length || 0) >= 2) {
    reasons.push("Consulta multi-criterio");
  }
  if (messageCount >= 4) reasons.push("Hilo contextual multi-turno");
  let complexityLevel = "est\xE1ndar";
  if (mode === "Research" || reasons.length >= 3) {
    complexityLevel = "alta_complejidad";
  } else if (mode === "Pro" || reasons.length >= 1) {
    complexityLevel = "compleja";
  }
  return { complexityLevel, complexityReasons: reasons };
}
app.post("/api/chat", aiRateLimiter, async (req, res) => {
  try {
    const {
      messages,
      materia = "Laboral",
      mode = "Pro",
      documentContext = "",
      expedienteContext = ""
    } = req.body || {};
    if (!messages || !Array.isArray(messages) || messages.length === 0) {
      return res.status(400).json({ error: "Se requiere el historial de mensajes." });
    }
    if (!ai) {
      return res.status(503).json({
        error: "El servicio de IA (GEMINI_API_KEY) no est\xE1 configurado en el servidor.",
        code: "MISSING_API_KEY"
      });
    }
    const sanitizedMessages = messages.filter((m) => {
      return typeof m === "object" && m !== null && typeof m.text === "string" && m.text.trim().length > 0;
    }).slice(-20);
    if (sanitizedMessages.length === 0) {
      return res.status(400).json({ error: "El mensaje no puede estar vac\xEDo." });
    }
    const lastUserText = [...sanitizedMessages].reverse().find((m) => m.role !== "ai")?.text || sanitizedMessages[sanitizedMessages.length - 1].text;
    const safeDocCtx = typeof documentContext === "string" ? documentContext : "";
    const safeExpCtx = typeof expedienteContext === "string" ? expedienteContext : "";
    const { contextBlock, ragTrace } = await retrieveNormativeContext(lastUserText, String(materia));
    const { modelName, contents, config } = buildChatGenerationPayload({
      messages: sanitizedMessages,
      materia: String(materia),
      mode: String(mode),
      documentContext: safeDocCtx,
      expedienteContext: safeExpCtx,
      ragContextBlock: contextBlock
    });
    let usedModel = modelName;
    let response;
    try {
      response = await ai.models.generateContent({
        model: usedModel,
        contents,
        config
      });
    } catch (primaryErr) {
      if (isTransientUpstreamError(primaryErr)) {
        await new Promise((r) => setTimeout(r, 600));
        const fallbackMode = String(mode) === "Fast" || String(mode) === "Research" ? "Pro" : String(mode);
        const fallbackPayload = buildChatGenerationPayload({
          messages: sanitizedMessages,
          materia: String(materia),
          mode: fallbackMode,
          documentContext: safeDocCtx,
          expedienteContext: safeExpCtx,
          ragContextBlock: contextBlock
        });
        usedModel = fallbackPayload.modelName;
        response = await ai.models.generateContent({
          model: usedModel,
          contents: fallbackPayload.contents,
          config: fallbackPayload.config
        });
      } else {
        throw primaryErr;
      }
    }
    const responseText = (response.text || "").trim();
    if (!responseText) {
      return res.status(502).json({
        error: "El modelo no devolvi\xF3 contenido legible para esta consulta.",
        code: "EMPTY_RESPONSE"
      });
    }
    const citation = buildCitationFromResponse(responseText, String(materia));
    return res.json({
      text: responseText,
      citation,
      materia,
      modelUsed: usedModel,
      ragTrace
    });
  } catch (error) {
    console.error("Chat API Error:", error);
    const statusCode = isTransientUpstreamError(error) ? 503 : 500;
    return res.status(statusCode).json({
      error: formatFriendlyUpstreamError(error),
      code: isTransientUpstreamError(error) ? "UPSTREAM_UNAVAILABLE" : "UPSTREAM_ERROR"
    });
  }
});
app.post("/api/chat/stream", aiRateLimiter, async (req, res) => {
  let clientClosed = false;
  let thinkingHeartbeat = null;
  const stopThinkingHeartbeat = () => {
    if (thinkingHeartbeat) {
      clearInterval(thinkingHeartbeat);
      thinkingHeartbeat = null;
    }
  };
  res.on("close", () => {
    if (!res.writableFinished) {
      clientClosed = true;
      stopThinkingHeartbeat();
    }
  });
  const sendSse = (event, data) => {
    if (!clientClosed && !res.writableEnded) {
      res.write(`event: ${event}
data: ${JSON.stringify(data)}

`);
    }
  };
  try {
    const {
      messages,
      materia = "Laboral",
      mode = "Pro",
      documentContext = "",
      expedienteContext = ""
    } = req.body || {};
    if (!messages || !Array.isArray(messages) || messages.length === 0) {
      return res.status(400).json({ error: "Se requiere el historial de mensajes." });
    }
    if (!ai) {
      return res.status(503).json({
        error: "El servicio de IA (GEMINI_API_KEY) no est\xE1 configurado en el servidor.",
        code: "MISSING_API_KEY"
      });
    }
    const sanitizedMessages = messages.filter((m) => {
      return typeof m === "object" && m !== null && typeof m.text === "string" && m.text.trim().length > 0;
    }).slice(-20);
    if (sanitizedMessages.length === 0) {
      return res.status(400).json({ error: "El mensaje no puede estar vac\xEDo." });
    }
    res.setHeader("Content-Type", "text/event-stream; charset=utf-8");
    res.setHeader("Cache-Control", "no-cache, no-transform");
    res.setHeader("Connection", "keep-alive");
    res.setHeader("X-Accel-Buffering", "no");
    res.flushHeaders?.();
    const t0 = Date.now();
    const safeDocCtx = typeof documentContext === "string" ? documentContext : "";
    const safeExpCtx = typeof expedienteContext === "string" ? expedienteContext : "";
    const lastUserText = [...sanitizedMessages].reverse().find((m) => m.role !== "ai")?.text || sanitizedMessages[sanitizedMessages.length - 1].text;
    const { complexityLevel, complexityReasons } = assessQueryComplexity({
      query: lastUserText,
      mode: String(mode),
      documentContext: safeDocCtx,
      expedienteContext: safeExpCtx,
      messageCount: sanitizedMessages.length
    });
    sendSse("status", {
      stage: "context",
      stepIndex: 1,
      totalSteps: 4,
      progressPct: 12,
      message: `Evaluando consulta en ${materia} (${mode})...`,
      detail: complexityReasons.length > 0 ? complexityReasons.join(" \xB7 ") : "Consulta jur\xEDdica directa",
      complexityLevel,
      complexityReasons,
      elapsedMs: Date.now() - t0
    });
    sendSse("status", {
      stage: "rag",
      stepIndex: 2,
      totalSteps: 4,
      progressPct: 26,
      message: `Indexando c\xF3digos vigentes y normativa en ${materia}...`,
      detail: "Consultando corpus legal paraguayo y conectores disponibles",
      complexityLevel,
      complexityReasons,
      elapsedMs: Date.now() - t0
    });
    const { contextBlock, ragTrace } = await retrieveNormativeContext(lastUserText, String(materia));
    if (clientClosed) {
      stopThinkingHeartbeat();
      return res.end();
    }
    sendSse("status", {
      stage: "rag",
      stepIndex: 2,
      totalSteps: 4,
      progressPct: 42,
      message: ragTrace.retrievedCount > 0 ? `${ragTrace.retrievedCount} ${ragTrace.retrievedCount === 1 ? "referencia normativa recuperada" : "referencias normativas recuperadas"}` : `Contexto base de ${materia} preparado`,
      detail: `Grounding: ${ragTrace.groundingMode}`,
      complexityLevel,
      complexityReasons,
      ragTrace,
      elapsedMs: Date.now() - t0
    });
    const { modelName, contents, config } = buildChatGenerationPayload({
      messages: sanitizedMessages,
      materia: String(materia),
      mode: String(mode),
      documentContext: safeDocCtx,
      expedienteContext: safeExpCtx,
      ragContextBlock: contextBlock
    });
    let usedModel = modelName;
    let activeThinkingLevel = String(mode) === "Research" ? "HIGH" : String(mode) === "Fast" ? "Baja latencia" : "LOW";
    sendSse("status", {
      stage: "thinking",
      stepIndex: 3,
      totalSteps: 4,
      progressPct: 54,
      message: String(mode) === "Research" ? `Razonamiento jur\xEDdico profundo con ${usedModel} (Thinking HIGH)...` : `Analizando fundamentos jur\xEDdicos con ${usedModel} (${mode})...`,
      detail: "Verificando vigencia normativa, jerarqu\xEDa Art. 137 CN y fuentes oficiales",
      complexityLevel,
      complexityReasons,
      modelUsed: usedModel,
      thinkingLevel: activeThinkingLevel,
      ragTrace,
      elapsedMs: Date.now() - t0
    });
    let heartbeatTick = 0;
    const thinkingMessages = [
      "Contrastando art\xEDculos aplicables y control de vigencia normativa...",
      "Verificando competencias, plazos y fuentes oficiales (BACN / PJ / CSJ)...",
      "Estructurando fundamentaci\xF3n jur\xEDdica y citas verificables..."
    ];
    thinkingHeartbeat = setInterval(() => {
      if (clientClosed || res.writableEnded) {
        stopThinkingHeartbeat();
        return;
      }
      heartbeatTick += 1;
      const pct = Math.min(72, 54 + heartbeatTick * 4);
      sendSse("status", {
        stage: "thinking",
        stepIndex: 3,
        totalSteps: 4,
        progressPct: pct,
        message: thinkingMessages[(heartbeatTick - 1) % thinkingMessages.length],
        detail: `${usedModel} \xB7 Thinking ${activeThinkingLevel}`,
        complexityLevel,
        complexityReasons,
        modelUsed: usedModel,
        thinkingLevel: activeThinkingLevel,
        ragTrace,
        elapsedMs: Date.now() - t0
      });
    }, 1800);
    let stream;
    try {
      stream = await ai.models.generateContentStream({
        model: usedModel,
        contents,
        config
      });
    } catch (primaryErr) {
      if (isTransientUpstreamError(primaryErr)) {
        await new Promise((r) => setTimeout(r, 600));
        if (clientClosed) {
          stopThinkingHeartbeat();
          return res.end();
        }
        const fallbackMode = String(mode) === "Fast" || String(mode) === "Research" ? "Pro" : String(mode);
        const fallbackPayload = buildChatGenerationPayload({
          messages: sanitizedMessages,
          materia: String(materia),
          mode: fallbackMode,
          documentContext: safeDocCtx,
          expedienteContext: safeExpCtx,
          ragContextBlock: contextBlock
        });
        usedModel = fallbackPayload.modelName;
        activeThinkingLevel = "LOW";
        sendSse("status", {
          stage: "thinking",
          stepIndex: 3,
          totalSteps: 4,
          progressPct: 58,
          message: `Reasignando an\xE1lisis a ${usedModel} (${fallbackMode}) por demanda temporal...`,
          detail: "Continuando razonamiento sin p\xE9rdida de contexto",
          complexityLevel,
          complexityReasons,
          modelUsed: usedModel,
          thinkingLevel: activeThinkingLevel,
          ragTrace,
          elapsedMs: Date.now() - t0
        });
        stream = await ai.models.generateContentStream({
          model: usedModel,
          contents: fallbackPayload.contents,
          config: fallbackPayload.config
        });
      } else {
        throw primaryErr;
      }
    }
    let fullText = "";
    let hasStartedStreaming = false;
    for await (const chunk of stream) {
      if (clientClosed || res.writableEnded) {
        break;
      }
      const delta = chunk.text || "";
      if (delta) {
        if (!hasStartedStreaming) {
          hasStartedStreaming = true;
          stopThinkingHeartbeat();
          sendSse("status", {
            stage: "streaming",
            stepIndex: 4,
            totalSteps: 4,
            progressPct: 78,
            message: "Redactando respuesta jur\xEDdica fundamentada en vivo...",
            detail: `Streaming activo \xB7 ${usedModel}`,
            complexityLevel,
            complexityReasons,
            modelUsed: usedModel,
            thinkingLevel: activeThinkingLevel,
            ragTrace,
            elapsedMs: Date.now() - t0
          });
        }
        fullText += delta;
        const charCount = fullText.length;
        const wordCount = fullText.trim() ? fullText.trim().split(/\s+/).length : 0;
        sendSse("chunk", { delta, charCount, wordCount });
      }
    }
    stopThinkingHeartbeat();
    if (clientClosed) {
      return res.end();
    }
    const trimmed = fullText.trim();
    if (!trimmed) {
      sendSse("error", {
        error: "El modelo no devolvi\xF3 contenido legible para esta consulta.",
        code: "EMPTY_RESPONSE"
      });
      return res.end();
    }
    const citation = buildCitationFromResponse(trimmed, String(materia));
    const finalWordCount = trimmed.split(/\s+/).length;
    sendSse("done", {
      text: trimmed,
      citation,
      materia,
      modelUsed: usedModel,
      thinkingLevel: activeThinkingLevel,
      complexityLevel,
      complexityReasons,
      ragTrace,
      charCount: trimmed.length,
      wordCount: finalWordCount,
      timingMs: Date.now() - t0
    });
    return res.end();
  } catch (error) {
    stopThinkingHeartbeat();
    console.error("Chat Stream API Error:", error);
    const message = formatFriendlyUpstreamError(error);
    if (!res.headersSent) {
      return res.status(isTransientUpstreamError(error) ? 503 : 500).json({
        error: message,
        code: isTransientUpstreamError(error) ? "UPSTREAM_UNAVAILABLE" : "UPSTREAM_ERROR"
      });
    }
    sendSse("error", { error: message, code: "UPSTREAM_ERROR" });
    return res.end();
  }
});
app.post("/api/analyze-document", aiRateLimiter, async (req, res) => {
  try {
    const { documentText, documentName = "Documento jur\xEDdico" } = req.body || {};
    if (typeof documentText !== "string" || !documentText.trim()) {
      return res.status(400).json({ error: "Se requiere el texto del documento para analizarlo." });
    }
    if (!ai) {
      return res.status(503).json({
        error: "El an\xE1lisis documental con IA requiere configurar GEMINI_API_KEY en el servidor.",
        code: "MISSING_API_KEY"
      });
    }
    const profile = MODEL_MODE_PROFILES.AnalisisDocumental;
    const prompt = `Analiza el siguiente documento jur\xEDdico ("${String(documentName).slice(0, 120)}") bajo la legislaci\xF3n vigente de la Rep\xFAblica del Paraguay.
Reglas:
- Distingue estrictamente entre hechos literales del texto y riesgos jur\xEDdicos detectados.
- No inventes fechas, art\xEDculos ni cl\xE1usulas que no surjan del documento.
- Si el texto es insuficiente o no contiene fechas/cl\xE1usulas, ind\xEDcalo expl\xEDcitamente.

Documento:
"""
${documentText.slice(0, 14e3)}
"""`;
    const runAnalyze = () => ai.models.generateContent({
      model: profile.model,
      contents: prompt,
      config: {
        systemInstruction: SYSTEM_INSTRUCTION_BASE,
        responseMimeType: "application/json",
        thinkingConfig: {
          thinkingLevel: profile.thinkingLevel || ThinkingLevel.LOW
        },
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            resumen: {
              type: Type.STRING,
              description: "Resumen breve y objetivo del documento analizado."
            },
            risks: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  lvl: { type: Type.STRING, description: "alto, medio o bajo" },
                  t: { type: Type.STRING, description: "T\xEDtulo de la observaci\xF3n o riesgo" },
                  d: { type: Type.STRING, description: "Fundamentaci\xF3n jur\xEDdica paraguaya" },
                  art: { type: Type.STRING, description: "Art\xEDculo o normativa aplicable" }
                }
              }
            },
            dates: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  label: { type: Type.STRING },
                  value: { type: Type.STRING },
                  desc: { type: Type.STRING }
                }
              }
            },
            vigencia: {
              type: Type.OBJECT,
              properties: {
                label: { type: Type.STRING },
                value: { type: Type.STRING },
                desc: { type: Type.STRING }
              }
            },
            suggestedQuestions: {
              type: Type.ARRAY,
              items: { type: Type.STRING }
            }
          }
        }
      }
    });
    let response;
    try {
      response = await runAnalyze();
    } catch (firstErr) {
      if (isTransientUpstreamError(firstErr)) {
        await new Promise((r) => setTimeout(r, 600));
        response = await runAnalyze();
      } else {
        throw firstErr;
      }
    }
    const parsed = JSON.parse((response.text || "{}").trim());
    return res.json(parsed);
  } catch (err) {
    console.error("Document analysis error:", err);
    const statusCode = isTransientUpstreamError(err) ? 503 : 500;
    return res.status(statusCode).json({
      error: formatFriendlyUpstreamError(err),
      code: isTransientUpstreamError(err) ? "UPSTREAM_UNAVAILABLE" : "UPSTREAM_ERROR"
    });
  }
});
app.post("/api/draft-document", aiRateLimiter, async (req, res) => {
  try {
    const { docType, materia = "Laboral", fields = {} } = req.body || {};
    if (!docType || typeof docType !== "string") {
      return res.status(400).json({ error: "Se requiere el tipo de documento jur\xEDdico." });
    }
    if (!ai) {
      return res.status(503).json({
        error: "La redacci\xF3n asistida con IA requiere configurar GEMINI_API_KEY en el servidor.",
        code: "MISSING_API_KEY"
      });
    }
    const profile = MODEL_MODE_PROFILES.RedactorForense;
    const serializedFields = JSON.stringify(fields, null, 2).slice(0, 6e3);
    const prompt = `Redacta un borrador formal en espa\xF1ol forense de la Rep\xFAblica del Paraguay para el tipo de escrito: "${docType}" (Materia: ${materia}).
Datos proporcionados por el abogado:
${serializedFields}

Reglas obligatorias:
1. NO inventes n\xFAmeros de c\xE9dula, RUC, matr\xEDculas, domicilios, fechas, montos ni hechos que no figuren en los datos.
2. Donde falte un dato obligatorio, coloca exactamente el marcador [COMPLETAR: descripci\xF3n del dato].
3. Usa la estructura procesal o contractual paraguaya vigente (Encabezado, Objeto, Hechos/Antecedentes, Derecho con art\xEDculos vigentes aplicables, Petitorio/Cl\xE1usulas).`;
    const runDraft = () => ai.models.generateContent({
      model: profile.model,
      contents: prompt,
      config: {
        systemInstruction: SYSTEM_INSTRUCTION_BASE,
        thinkingConfig: {
          thinkingLevel: profile.thinkingLevel || ThinkingLevel.LOW
        }
      }
    });
    let response;
    try {
      response = await runDraft();
    } catch (firstErr) {
      if (isTransientUpstreamError(firstErr)) {
        await new Promise((r) => setTimeout(r, 600));
        response = await runDraft();
      } else {
        throw firstErr;
      }
    }
    return res.json({
      draftText: (response.text || "").trim(),
      modelUsed: profile.model
    });
  } catch (err) {
    console.error("Draft document error:", err);
    const statusCode = isTransientUpstreamError(err) ? 503 : 500;
    return res.status(statusCode).json({
      error: formatFriendlyUpstreamError(err),
      code: isTransientUpstreamError(err) ? "UPSTREAM_UNAVAILABLE" : "UPSTREAM_ERROR"
    });
  }
});
app.post("/api/lead-webhook", (req, res) => {
  const leadData = req.body || {};
  if (!leadData.nombre || !leadData.whatsapp) {
    return res.status(400).json({
      status: "error",
      message: "Nombre y WhatsApp son obligatorios."
    });
  }
  console.log("[LEAD REGISTRADO - LexIAParaguay]:", {
    area: leadData.area,
    tipo: leadData.tipo,
    timestampOficialPy: leadData.timestampOficialPy
  });
  return res.json({
    status: "success",
    receivedAt: (/* @__PURE__ */ new Date()).toISOString(),
    message: "Consulta registrada correctamente en el servidor de LexIAParaguay."
  });
});
async function startServer() {
  const httpServer = http.createServer(app);
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR === "true" ? false : { server: httpServer }
      },
      appType: "spa"
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.resolve(__dirname, "dist")));
    app.get("*", (_req, res) => {
      res.sendFile(path.resolve(__dirname, "dist", "index.html"));
    });
  }
  httpServer.listen(PORT, "0.0.0.0", () => {
    console.log(`LexIAParaguay Server running on http://0.0.0.0:${PORT}`);
  });
}
startServer();
export {
  MODEL_MODE_PROFILES,
  getSafeFastApiBaseUrl
};
