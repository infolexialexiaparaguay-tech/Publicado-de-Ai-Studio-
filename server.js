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
  },
  {
    id: "eas_6480",
    ley: "Ley 6480/20",
    anio: 2020,
    nombre: "Empresas por Acciones Simplificadas (EAS)",
    arts: 40,
    actualizado: "Vigente (SUACE / MIC)",
    estadoNorma: "Vigente",
    categoria: "Comercial",
    fuenteOficialUrl: "https://www.bacn.gov.py/leyes-paraguayas",
    descripcion: "Crea el tipo societario EAS de constituci\xF3n \xE1gil digital para emprendimientos y sociedades comerciales.",
    articulosClave: [
      {
        numero: "Art. 1",
        titulo: "Naturaleza y Constituci\xF3n de la EAS",
        estado: "Vigente",
        contenido: "La Empresa por Acciones Simplificada (EAS) es una persona jur\xEDdica con fines de lucro cuyo capital est\xE1 representado en acciones y que puede constituirse por una o m\xE1s personas f\xEDsicas o jur\xEDdicas mediante el sistema unificado."
      }
    ]
  },
  {
    id: "contrataciones_7021",
    ley: "Ley 7021/22",
    anio: 2022,
    nombre: "Suministro y Contrataciones P\xFAblicas (DNCP)",
    arts: 151,
    actualizado: "Sustituye r\xE9gimen general Ley 2051/03",
    estadoNorma: "Vigente",
    categoria: "Administrativo",
    fuenteOficialUrl: "https://www.bacn.gov.py/leyes-paraguayas",
    descripcion: "Regula el Sistema Nacional de Suministro P\xFAblico, licitaciones, protestas y contratos administrativos ante la DNCP.",
    articulosClave: [
      {
        numero: "Art. 1",
        titulo: "Objeto y \xC1mbito de Aplicaci\xF3n",
        estado: "Vigente",
        contenido: "Establece las normas, principios y procedimientos de contrataci\xF3n de bienes, obras, servicios y consultor\xEDas financiados con recursos p\xFAblicos bajo rector\xEDa de la Direcci\xF3n Nacional de Contrataciones P\xFAblicas (DNCP)."
      }
    ]
  },
  {
    id: "firma_6822",
    ley: "Ley 6822/21",
    anio: 2021,
    nombre: "Servicios de Confianza, Documentos y Firma Electr\xF3nica",
    arts: 78,
    actualizado: "Reemplaza parcialmente Ley 4017/10",
    estadoNorma: "Vigente",
    categoria: "Notarial",
    fuenteOficialUrl: "https://www.bacn.gov.py/leyes-paraguayas",
    descripcion: "Regula los documentos electr\xF3nicos, firma electr\xF3nica simple y cualificada, sellos de tiempo y prestadores autorizados por MIC.",
    articulosClave: [
      {
        numero: "Art. 20",
        titulo: "Equivalencia Jur\xEDdica de la Firma Cualificada",
        estado: "Vigente",
        contenido: "La firma electr\xF3nica cualificada sustentada en certificado emitido por prestador acreditado tiene la misma validez jur\xEDdica y eficacia probatoria que la firma manuscrita salvo excepciones solemnes."
      }
    ]
  },
  {
    id: "datos_7593",
    ley: "Ley 7593/2025",
    anio: 2025,
    nombre: "Protecci\xF3n de Datos Personales en la Rep\xFAblica del Paraguay",
    arts: 80,
    actualizado: "Verificar entrada en vigor / reglamentaci\xF3n oficial en BACN y Gaceta Oficial",
    estadoNorma: "Vigente con modificatorias",
    categoria: "Constitucional",
    fuenteOficialUrl: "https://www.bacn.gov.py/leyes-paraguayas",
    descripcion: "Marco de protecci\xF3n de datos personales en Paraguay. Nota obligatoria de verificaci\xF3n: confirmar fecha oficial de entrada en vigor, autoridad de aplicaci\xF3n y plazos de adecuaci\xF3n en BACN/Gaceta Oficial antes de aplicar sanciones.",
    articulosClave: [
      {
        numero: "Nota de Vigencia",
        titulo: "Control de Entrada en Vigor y Reglamentaci\xF3n",
        estado: "Referencial",
        contenido: "Toda invocaci\xF3n operativa de la Ley 7593/2025 debe distinguir entre principios generales de protecci\xF3n de datos (Art. 135 CN H\xE1beas Data y Ley 1682/01 y modif.) y la verificaci\xF3n puntual de vigencia efectiva/reglamentaci\xF3n de la Ley 7593/2025 en fuentes oficiales (bacn.gov.py y gacetaoficial.gov.py)."
      }
    ]
  }
];

// server/agentsRegistry.ts
var PARAGUAY_PROFILES = [
  {
    code: "PY-1",
    title: "Derecho Civil y Comercial Paraguayo",
    fueros: ["Civil", "Comercial"],
    normativaBase: ["Ley 1183/85 (C\xF3digo Civil)", "Ley 1/92", "Ley 1034/83 (Comerciante)", "Ley 6480/20 (EAS)"],
    cautionNote: "Distinguir reglas de sociedades an\xF3nimas/SRL del CC frente a r\xE9gimen especial EAS (SUACE).",
    officialPortals: ["https://www.bacn.gov.py/leyes-paraguayas"]
  },
  {
    code: "PY-2",
    title: "Derecho Laboral y Seguridad Social (IPS)",
    fueros: ["Laboral"],
    normativaBase: ["Ley 213/93 (C\xF3digo del Trabajo)", "Ley 742/61 (CPL)", "Ley 5804/17"],
    cautionNote: "Expresar c\xE1lculos en Guaran\xEDes (Gs.) con car\xE1cter orientativo sujeto a verificaci\xF3n de planilla judicial.",
    officialPortals: ["https://www.bacn.gov.py/leyes-paraguayas", "https://www.pj.gov.py/"]
  },
  {
    code: "PY-3",
    title: "Derecho Penal y Procesal Penal",
    fueros: ["Penal", "Procesal Penal"],
    normativaBase: ["Ley 1160/97 y Ley 3440/08 (C\xF3digo Penal)", "Ley 1286/98 (CPP)"],
    cautionNote: "Exige tipicidad estricta, control de medidas cautelares y plazos de etapa preparatoria/intermedia.",
    officialPortals: ["https://www.csj.gov.py/legislacion", "https://www.csj.gov.py/jurisprudencia/"]
  },
  {
    code: "PY-4",
    title: "Derecho Administrativo y Contrataciones P\xFAblicas",
    fueros: ["Administrativo", "Contencioso Administrativo"],
    normativaBase: ["Ley 1462/35 (modif. Ley 4046/10)", "Ley 7021/22 (Contrataciones P\xFAblicas DNCP)"],
    cautionNote: "Verificar agotamiento de v\xEDa administrativa y plazos perentorios ante Tribunal de Cuentas / DNCP.",
    officialPortals: ["https://www.pj.gov.py/", "https://www.bacn.gov.py/leyes-paraguayas"]
  },
  {
    code: "PY-5",
    title: "Derecho Tributario (DNIT)",
    fueros: ["Tributario"],
    normativaBase: ["Ley 6380/19 (Modernizaci\xF3n Tributaria: IRE, IVA, IDU, IRP)", "Ley 125/91"],
    cautionNote: "Confirmar reglamentaciones y resoluciones generales vigentes de la DNIT.",
    officialPortals: ["https://www.bacn.gov.py/leyes-paraguayas"]
  },
  {
    code: "PY-6",
    title: "Derecho Constitucional, Ni\xF1ez y Electoral",
    fueros: ["Constitucional", "Ni\xF1ez", "Electoral"],
    normativaBase: ["Constituci\xF3n Nacional 1992 (Arts. 132-137)", "Ley 1680/01 (CNA)", "Ley 834/96 (TSJE)"],
    cautionNote: "Distinguir efecto inter partes de inconstitucionalidad (Art. 132 CN) e inter\xE9s superior del ni\xF1o.",
    officialPortals: ["https://www.csj.gov.py/jurisprudencia/", "https://www.csj.gov.py/legislacion"]
  },
  {
    code: "PY-7",
    title: "Derecho Notarial, Registral y Firma Electr\xF3nica",
    fueros: ["Notarial", "Registral"],
    normativaBase: ["Ley 879/81 (COJ)", "Ley 6822/21 (Firma Electr\xF3nica Cualificada)", "DGRP"],
    cautionNote: "La verificaci\xF3n registral en l\xEDnea ante DGRP requiere acceso/tr\xE1mite institucional autorizado.",
    officialPortals: ["https://www.csj.gov.py/legislacion", "https://www.pj.gov.py/"]
  },
  {
    code: "PY-8",
    title: "Procesal Civil y C\xF3mputo de Plazos CSJ 2026",
    fueros: ["Procesal Civil"],
    normativaBase: ["Ley 1337/88 (CPC Arts. 148-150, 215, 451, 464)", "Acordadas SGT CSJ"],
    cautionNote: "C\xF3mputo excluyendo s\xE1bados, domingos, feria y feriados judiciales CSJ 2026.",
    officialPortals: ["https://www.csj.gov.py/legislacion", "https://www.pj.gov.py/"]
  },
  {
    code: "PY-9",
    title: "Seguimiento Judicial y Jurisprudencia CSJ",
    fueros: ["Procesal Civil", "Procesal Penal", "Constitucional", "Laboral"],
    normativaBase: ["Portal PJ / SGT (apps.csj.gov.py)", "CSJ Jurisprudencia"],
    cautionNote: "La extracci\xF3n directa desde apps.csj.gov.py / SGT requiere credenciales/autorizaci\xF3n institucional.",
    officialPortals: ["https://www.csj.gov.py/jurisprudencia/", "https://www.pj.gov.py/"]
  },
  {
    code: "PY-10",
    title: "Vigilancia Normativa y Protecci\xF3n de Datos (Ley 7593/2025)",
    fueros: ["Constitucional", "Administrativo", "Comercial"],
    normativaBase: ["BACN", "Gaceta Oficial PY", "Ley 7593/2025 (verificar vigencia oficial)"],
    cautionNote: "Obligatorio confirmar fecha oficial de entrada en vigor y reglamentaci\xF3n de la Ley 7593/2025 en BACN / Gaceta Oficial antes de afirmar exigibilidad sancionatoria.",
    officialPortals: ["https://www.bacn.gov.py/leyes-paraguayas", "https://gacetaoficial.gov.py"]
  }
];
var AGENT_CATALOG_54 = [
  // GRUPO 1: Núcleo Jurídico e Investigación (10 agentes)
  {
    order: 1,
    catalogId: "#151",
    name: "Master Legal Orchestrator",
    englishRef: "Master Legal Orchestrator Agent",
    moduleGroup: "N\xFAcleo Jur\xEDdico e Investigaci\xF3n",
    priority: "P0",
    stage: "Etapa 1 \xB7 MVP Jur\xEDdico Confiable",
    implementationMode: "hybrid-service",
    status: "Operativo",
    backendEndpoint: "POST /api/chat/stream \xB7 POST /api/chat",
    uiModule: "ChatJuridicoView / Orquestador Central",
    paraguayProfile: "PY-1..PY-10",
    requiresHumanApproval: false,
    description: "Clasifica intenci\xF3n, fuero paraguayo, nivel de riesgo, selecciona sub-agentes activos y consolida trazabilidad."
  },
  {
    order: 2,
    catalogId: "#1",
    name: "Legal Research Agent",
    englishRef: "Legal Research Agent",
    moduleGroup: "N\xFAcleo Jur\xEDdico e Investigaci\xF3n",
    priority: "P0",
    stage: "Etapa 1 \xB7 MVP Jur\xEDdico Confiable",
    implementationMode: "real-ai",
    status: "Operativo",
    backendEndpoint: "POST /api/chat/stream \xB7 POST /api/chat",
    uiModule: "ChatJuridicoView \xB7 Investigaci\xF3n",
    paraguayProfile: "PY-1..PY-10",
    requiresHumanApproval: false,
    description: "Investigaci\xF3n jur\xEDdica estructurada en 14 fueros paraguayos con base RAG h\xEDbrida."
  },
  {
    order: 3,
    catalogId: "#2",
    name: "Legislation Finder Agent",
    englishRef: "Legislation Finder Agent",
    moduleGroup: "N\xFAcleo Jur\xEDdico e Investigaci\xF3n",
    priority: "P0",
    stage: "Etapa 1 \xB7 MVP Jur\xEDdico Confiable",
    implementationMode: "hybrid-service",
    status: "Operativo",
    backendEndpoint: "retrieveNormativeContext (/api/chat/stream)",
    uiModule: "Biblioteca Normativa + Chat RAG",
    paraguayProfile: "PY-1..PY-10",
    requiresHumanApproval: false,
    description: "Recupera c\xF3digos y art\xEDculos vigentes de Paraguay desde el \xEDndice curado y conectores vectoriales."
  },
  {
    order: 4,
    catalogId: "#3",
    name: "Jurisprudence Search Agent",
    englishRef: "Jurisprudence Search Agent",
    moduleGroup: "N\xFAcleo Jur\xEDdico e Investigaci\xF3n",
    priority: "P0",
    stage: "Etapa 1 \xB7 MVP Jur\xEDdico Confiable",
    implementationMode: "hybrid-service",
    status: "Parcialmente operativo",
    backendEndpoint: "POST /api/chat/stream (modo Research) \xB7 GET /api/normative/updates",
    uiModule: "Investigaci\xF3n y Salas CSJ",
    paraguayProfile: "PY-9",
    requiresHumanApproval: false,
    externalDependency: "FIRECRAWL_API_KEY / MCP_SERVER_URL para consulta en vivo csj.gov.py/jurisprudencia",
    description: "Detecta A. y S. / A.I., distingue efecto inter partes y remite a base oficial CSJ cuando falta texto literal."
  },
  {
    order: 5,
    catalogId: "#6",
    name: "Normative Interpretation Agent",
    englishRef: "Normative Interpretation Agent",
    moduleGroup: "N\xFAcleo Jur\xEDdico e Investigaci\xF3n",
    priority: "P0",
    stage: "Etapa 1 \xB7 MVP Jur\xEDdico Confiable",
    implementationMode: "real-ai",
    status: "Operativo",
    backendEndpoint: "POST /api/chat/stream",
    uiModule: "ChatJuridicoView",
    paraguayProfile: "PY-6 \xB7 Art. 137 CN",
    requiresHumanApproval: false,
    description: "Aplica jerarqu\xEDa normativa del Art. 137 CN, control de vigencia y lectura sistem\xE1tica."
  },
  {
    order: 6,
    catalogId: "#9",
    name: "Legal Citation Agent",
    englishRef: "Legal Citation Agent",
    moduleGroup: "N\xFAcleo Jur\xEDdico e Investigaci\xF3n",
    priority: "P0",
    stage: "Etapa 1 \xB7 MVP Jur\xEDdico Confiable",
    implementationMode: "deterministic-rule",
    status: "Operativo",
    backendEndpoint: "verifyLegalResponse (/api/chat/stream done)",
    uiModule: "Panel de Verificaci\xF3n en Chat",
    paraguayProfile: "PY-1..PY-10",
    requiresHumanApproval: false,
    description: "Extrae leyes, art\xEDculos y resoluciones citadas, verificando respaldo en fragmentos recuperados."
  },
  {
    order: 7,
    catalogId: "#154",
    name: "Source Verification Agent",
    englishRef: "Source Verification Agent",
    moduleGroup: "N\xFAcleo Jur\xEDdico e Investigaci\xF3n",
    priority: "P0",
    stage: "Etapa 1 \xB7 MVP Jur\xEDdico Confiable",
    implementationMode: "deterministic-rule",
    status: "Operativo",
    backendEndpoint: "verifyLegalResponse + ragTrace",
    uiModule: "Badge de Fuentes Verificadas en Chat",
    paraguayProfile: "PY-1..PY-10",
    requiresHumanApproval: false,
    description: "Contrasta afirmaciones y citas contra BACN, CSJ, corpus local y documentos privados indexados."
  },
  {
    order: 8,
    catalogId: "#153",
    name: "Hallucination Detection Agent",
    englishRef: "Hallucination Detection Agent",
    moduleGroup: "N\xFAcleo Jur\xEDdico e Investigaci\xF3n",
    priority: "P0",
    stage: "Etapa 1 \xB7 MVP Jur\xEDdico Confiable",
    implementationMode: "deterministic-rule",
    status: "Operativo",
    backendEndpoint: "verifyLegalResponse (hallucinationRisk)",
    uiModule: "Panel de Riesgo Epist\xE9mico en Chat",
    paraguayProfile: "PY-1..PY-10",
    requiresHumanApproval: false,
    description: "Eval\xFAa citas sin respaldo, calcula nivel de riesgo epist\xE9mico y separa hechos de inferencias."
  },
  {
    order: 9,
    catalogId: "#152",
    name: "Quality Control Agent",
    englishRef: "Quality Control Agent",
    moduleGroup: "N\xFAcleo Jur\xEDdico e Investigaci\xF3n",
    priority: "P0",
    stage: "Etapa 1 \xB7 MVP Jur\xEDdico Confiable",
    implementationMode: "deterministic-rule",
    status: "Operativo",
    backendEndpoint: "verifyLegalResponse + POST /api/documents/validate",
    uiModule: "Chat + Redactor Forense",
    paraguayProfile: "PY-1..PY-10",
    requiresHumanApproval: false,
    description: "Valida cumplimiento estructural, claridad de fuentes, ausencia de suposiciones y cautela profesional."
  },
  {
    order: 10,
    catalogId: "#8",
    name: "Legal Updates Agent",
    englishRef: "Legal Updates Agent",
    moduleGroup: "N\xFAcleo Jur\xEDdico e Investigaci\xF3n",
    priority: "P1",
    stage: "Etapa 2 \xB7 Especializaci\xF3n Procesal y Documental",
    implementationMode: "hybrid-service",
    status: "Parcialmente operativo",
    backendEndpoint: "GET /api/normative/updates",
    uiModule: "Centro Multiagente > Novedades PY",
    paraguayProfile: "PY-10",
    requiresHumanApproval: false,
    externalDependency: "FIRECRAWL_API_KEY / MCP_SERVER_URL para monitoreo autom\xE1tico diario de Gaceta Oficial y BACN",
    description: "Monitorea novedades normativas PY (incl. verificaci\xF3n de Ley 7593/2025, Ley 7021/22 y Acordadas CSJ)."
  },
  // GRUPO 2: Documentos, OCR y Evidencia (10 agentes)
  {
    order: 11,
    catalogId: "#101",
    name: "Legal OCR Agent",
    englishRef: "Legal OCR Agent",
    moduleGroup: "Documentos, OCR y Evidencia",
    priority: "P0",
    stage: "Etapa 1 \xB7 MVP Jur\xEDdico Confiable",
    implementationMode: "real-ai",
    status: "Operativo",
    backendEndpoint: "POST /api/documents/ocr-extract",
    uiModule: "DocumentosView (Subir PDF/Imagen)",
    paraguayProfile: "PY-8",
    requiresHumanApproval: false,
    description: "OCR multimodal real de PDFs escaneados, im\xE1genes JPG/PNG y texto plano v\xEDa Gemini Interactions."
  },
  {
    order: 12,
    catalogId: "#102",
    name: "Document Classification Agent",
    englishRef: "Document Classification Agent",
    moduleGroup: "Documentos, OCR y Evidencia",
    priority: "P0",
    stage: "Etapa 1 \xB7 MVP Jur\xEDdico Confiable",
    implementationMode: "real-ai",
    status: "Operativo",
    backendEndpoint: "POST /api/documents/ocr-extract",
    uiModule: "DocumentosView",
    paraguayProfile: "PY-1..PY-8",
    requiresHumanApproval: false,
    description: "Clasifica tipo documental (contrato, c\xE9dula, demanda, A.I., A. y S.) y fuero paraguayo aplicable."
  },
  {
    order: 13,
    catalogId: "#103",
    name: "Document Extraction Agent",
    englishRef: "Document Extraction Agent",
    moduleGroup: "Documentos, OCR y Evidencia",
    priority: "P0",
    stage: "Etapa 1 \xB7 MVP Jur\xEDdico Confiable",
    implementationMode: "real-ai",
    status: "Operativo",
    backendEndpoint: "POST /api/documents/ocr-extract",
    uiModule: "DocumentosView",
    paraguayProfile: "PY-1..PY-8",
    requiresHumanApproval: false,
    description: "Extrae partes, fechas cr\xEDticas, n\xFAmeros de expediente, montos en Gs. y obligaciones detectadas."
  },
  {
    order: 14,
    catalogId: "#104",
    name: "Document Summarization Agent",
    englishRef: "Document Summarization Agent",
    moduleGroup: "Documentos, OCR y Evidencia",
    priority: "P0",
    stage: "Etapa 1 \xB7 MVP Jur\xEDdico Confiable",
    implementationMode: "real-ai",
    status: "Operativo",
    backendEndpoint: "POST /api/documents/ocr-extract \xB7 POST /api/analyze-document",
    uiModule: "DocumentosView",
    paraguayProfile: "PY-1..PY-8",
    requiresHumanApproval: false,
    description: "Resumen ejecutivo estructurado distinguiendo hechos textuales de observaciones jur\xEDdicas."
  },
  {
    order: 15,
    catalogId: "#110",
    name: "Document Intelligence Agent (Q&A RAG)",
    englishRef: "Document Intelligence Agent",
    moduleGroup: "Documentos, OCR y Evidencia",
    priority: "P0",
    stage: "Etapa 1 \xB7 MVP Jur\xEDdico Confiable",
    implementationMode: "real-ai",
    status: "Operativo",
    backendEndpoint: "POST /api/documents/qa",
    uiModule: "DocumentosView > Q&A Documentos del Estudio",
    paraguayProfile: "PY-1..PY-8",
    requiresHumanApproval: false,
    description: "Q&A privado aislado por workspace sobre fragmentos indexados con citas [Archivo \xB7 Frag. X]."
  },
  {
    order: 16,
    catalogId: "#106",
    name: "Evidence Organization Agent",
    englishRef: "Evidence Organization Agent",
    moduleGroup: "Documentos, OCR y Evidencia",
    priority: "P1",
    stage: "Etapa 2 \xB7 Especializaci\xF3n Procesal y Documental",
    implementationMode: "real-ai",
    status: "Operativo",
    backendEndpoint: "POST /api/cases/analyze",
    uiModule: "ExpedientesView > An\xE1lisis Integral de Caso",
    paraguayProfile: "PY-8",
    requiresHumanApproval: false,
    description: "Organiza matriz hecho\u2013prueba\u2013fuente\u2013pertinencia procesal vinculada al expediente."
  },
  {
    order: 17,
    catalogId: "#37",
    name: "Evidence Analysis Agent",
    englishRef: "Evidence Analysis Agent",
    moduleGroup: "Documentos, OCR y Evidencia",
    priority: "P1",
    stage: "Etapa 2 \xB7 Especializaci\xF3n Procesal y Documental",
    implementationMode: "real-ai",
    status: "Operativo",
    backendEndpoint: "POST /api/cases/analyze",
    uiModule: "ExpedientesView > An\xE1lisis Integral de Caso",
    paraguayProfile: "PY-8",
    requiresHumanApproval: false,
    description: "Identifica vac\xEDos probatorios, fuerza acreditativa y medios probatorios faltantes."
  },
  {
    order: 18,
    catalogId: "#38",
    name: "Procedural Timeline Agent",
    englishRef: "Procedural Timeline Agent",
    moduleGroup: "Documentos, OCR y Evidencia",
    priority: "P1",
    stage: "Etapa 2 \xB7 Especializaci\xF3n Procesal y Documental",
    implementationMode: "real-ai",
    status: "Operativo",
    backendEndpoint: "POST /api/cases/analyze",
    uiModule: "ExpedientesView > An\xE1lisis Integral de Caso",
    paraguayProfile: "PY-8",
    requiresHumanApproval: false,
    description: "Construye cronolog\xEDa f\xE1ctica y procesal ordenada con referencia documental de origen."
  },
  {
    order: 19,
    catalogId: "#32",
    name: "Case Analysis Agent (Estrategia/Audiencia)",
    englishRef: "Case Analysis Agent",
    moduleGroup: "Documentos, OCR y Evidencia",
    priority: "P1",
    stage: "Etapa 2 \xB7 Especializaci\xF3n Procesal y Documental",
    implementationMode: "real-ai",
    status: "Operativo",
    backendEndpoint: "POST /api/cases/analyze",
    uiModule: "ExpedientesView > An\xE1lisis Integral de Caso",
    paraguayProfile: "PY-1..PY-8",
    requiresHumanApproval: true,
    description: "Diagn\xF3stico del caso: pretensiones, defensas, riesgos procesales, checklist de audiencia y estrategia."
  },
  {
    order: 20,
    catalogId: "#33",
    name: "Procedural Deadline Agent",
    englishRef: "Procedural Deadline Agent",
    moduleGroup: "Documentos, OCR y Evidencia",
    priority: "P0",
    stage: "Etapa 1 \xB7 MVP Jur\xEDdico Confiable",
    implementationMode: "deterministic-rule",
    status: "Operativo",
    backendEndpoint: "CalculadoraPlazos2026 (cliente) + POST /api/cases/analyze",
    uiModule: "Plazos 2026 y Liquidaci\xF3n",
    paraguayProfile: "PY-8",
    requiresHumanApproval: false,
    description: "C\xF3mputo exacto bajo Arts. 148-150 CPC excluyendo feriados judiciales CSJ 2026 y exportaci\xF3n .ics."
  },
  // GRUPO 3: Redacción, Validación y Contratos (10 agentes)
  {
    order: 21,
    catalogId: "#11",
    name: "Legal Drafting Agent",
    englishRef: "Legal Drafting Agent",
    moduleGroup: "Redacci\xF3n, Validaci\xF3n y Contratos",
    priority: "P0",
    stage: "Etapa 1 \xB7 MVP Jur\xEDdico Confiable",
    implementationMode: "real-ai",
    status: "Operativo",
    backendEndpoint: "POST /api/draft-document",
    uiModule: "RedactorView",
    paraguayProfile: "PY-1..PY-8",
    requiresHumanApproval: true,
    description: "Redacta borradores jur\xEDdicos con estructura forense paraguaya y marcadores [COMPLETAR: ...]."
  },
  {
    order: 22,
    catalogId: "#12",
    name: "Lawsuit Drafting Agent",
    englishRef: "Lawsuit Drafting Agent",
    moduleGroup: "Redacci\xF3n, Validaci\xF3n y Contratos",
    priority: "P1",
    stage: "Etapa 2 \xB7 Especializaci\xF3n Procesal y Documental",
    implementationMode: "real-ai",
    status: "Operativo",
    backendEndpoint: "POST /api/draft-document (docType: Demanda)",
    uiModule: "RedactorView",
    paraguayProfile: "PY-1 \xB7 PY-2 \xB7 PY-8",
    requiresHumanApproval: true,
    description: "Estructuraci\xF3n de demandas civiles, comerciales y laborales con petitorio y liquidaci\xF3n."
  },
  {
    order: 23,
    catalogId: "#13",
    name: "Defense / Response Drafting Agent",
    englishRef: "Defense / Response Drafting Agent",
    moduleGroup: "Redacci\xF3n, Validaci\xF3n y Contratos",
    priority: "P1",
    stage: "Etapa 2 \xB7 Especializaci\xF3n Procesal y Documental",
    implementationMode: "real-ai",
    status: "Operativo",
    backendEndpoint: "POST /api/draft-document (docType: Contestaci\xF3n)",
    uiModule: "RedactorView",
    paraguayProfile: "PY-8",
    requiresHumanApproval: true,
    description: "Borradores de contestaci\xF3n de demanda y oposici\xF3n de excepciones procesales."
  },
  {
    order: 24,
    catalogId: "#14",
    name: "Appeal Drafting Agent",
    englishRef: "Appeal Drafting Agent",
    moduleGroup: "Redacci\xF3n, Validaci\xF3n y Contratos",
    priority: "P1",
    stage: "Etapa 2 \xB7 Especializaci\xF3n Procesal y Documental",
    implementationMode: "real-ai",
    status: "Operativo",
    backendEndpoint: "POST /api/draft-document (docType: Recurso)",
    uiModule: "RedactorView",
    paraguayProfile: "PY-8",
    requiresHumanApproval: true,
    description: "Borradores de recursos de reposici\xF3n, apelaci\xF3n en subsidio y nulidad procesal."
  },
  {
    order: 25,
    catalogId: "#15",
    name: "Motion Drafting Agent",
    englishRef: "Motion Drafting Agent",
    moduleGroup: "Redacci\xF3n, Validaci\xF3n y Contratos",
    priority: "P1",
    stage: "Etapa 2 \xB7 Especializaci\xF3n Procesal y Documental",
    implementationMode: "real-ai",
    status: "Operativo",
    backendEndpoint: "POST /api/draft-document (docType: Escrito Judicial)",
    uiModule: "RedactorView",
    paraguayProfile: "PY-8",
    requiresHumanApproval: true,
    description: "Escritos judiciales incidentales, intimaciones extrajudiciales y solicitudes de tr\xE1mite."
  },
  {
    order: 26,
    catalogId: "#19",
    name: "Legal Style Agent",
    englishRef: "Legal Style Agent",
    moduleGroup: "Redacci\xF3n, Validaci\xF3n y Contratos",
    priority: "P1",
    stage: "Etapa 2 \xB7 Especializaci\xF3n Procesal y Documental",
    implementationMode: "real-ai",
    status: "Operativo",
    backendEndpoint: "POST /api/documents/validate",
    uiModule: "RedactorView > Validador y Estilo PY",
    paraguayProfile: "PY-1..PY-8",
    requiresHumanApproval: false,
    description: "Revisa tono forense paraguayo, precisi\xF3n terminol\xF3gica y congruencia entre hechos y petitorio."
  },
  {
    order: 27,
    catalogId: "#20",
    name: "Legal Document Validator Agent",
    englishRef: "Legal Document Validator Agent",
    moduleGroup: "Redacci\xF3n, Validaci\xF3n y Contratos",
    priority: "P0",
    stage: "Etapa 1 \xB7 MVP Jur\xEDdico Confiable",
    implementationMode: "hybrid-service",
    status: "Operativo",
    backendEndpoint: "POST /api/documents/validate",
    uiModule: "RedactorView > Validador Formal",
    paraguayProfile: "PY-8",
    requiresHumanApproval: true,
    description: "Verifica formalidades, campos [COMPLETAR: ...], domicilio procesal, matr\xEDcula y citas antes de aprobar."
  },
  {
    order: 28,
    catalogId: "#21",
    name: "Contract Analyzer Agent",
    englishRef: "Contract Analyzer Agent",
    moduleGroup: "Redacci\xF3n, Validaci\xF3n y Contratos",
    priority: "P0",
    stage: "Etapa 1 \xB7 MVP Jur\xEDdico Confiable",
    implementationMode: "real-ai",
    status: "Operativo",
    backendEndpoint: "POST /api/contracts/analyze \xB7 POST /api/analyze-document",
    uiModule: "DocumentosView > An\xE1lisis Contractual",
    paraguayProfile: "PY-1 \xB7 PY-2",
    requiresHumanApproval: true,
    description: "Extrae partes, objeto, vigencia, renovaci\xF3n autom\xE1tica, preaviso, penalidades y obligaciones."
  },
  {
    order: 29,
    catalogId: "#22",
    name: "Contract Drafting Agent",
    englishRef: "Contract Drafting Agent",
    moduleGroup: "Redacci\xF3n, Validaci\xF3n y Contratos",
    priority: "P1",
    stage: "Etapa 2 \xB7 Especializaci\xF3n Procesal y Documental",
    implementationMode: "real-ai",
    status: "Operativo",
    backendEndpoint: "POST /api/draft-document (docType: Contrato Privado)",
    uiModule: "RedactorView",
    paraguayProfile: "PY-1",
    requiresHumanApproval: true,
    description: "Genera borradores contractuales civiles y comerciales ajustados al C\xF3digo Civil Paraguayo."
  },
  {
    order: 30,
    catalogId: "#23",
    name: "Contract Risk Agent",
    englishRef: "Contract Risk Agent",
    moduleGroup: "Redacci\xF3n, Validaci\xF3n y Contratos",
    priority: "P0",
    stage: "Etapa 1 \xB7 MVP Jur\xEDdico Confiable",
    implementationMode: "real-ai",
    status: "Operativo",
    backendEndpoint: "POST /api/contracts/analyze",
    uiModule: "DocumentosView > Matriz de Riesgos",
    paraguayProfile: "PY-1 \xB7 PY-2",
    requiresHumanApproval: true,
    description: "Detecta cl\xE1usulas abusivas, renuncias prohibidas (CT/CC Art. 671) y contingencias por severidad."
  },
  // GRUPO 4: Gestión, Triage y Productividad (8 agentes)
  {
    order: 31,
    catalogId: "#112",
    name: "Client Intake Agent",
    englishRef: "Client Intake Agent",
    moduleGroup: "Gesti\xF3n, Triage y Productividad",
    priority: "P1",
    stage: "Etapa 3 \xB7 Operaci\xF3n del Estudio y Clientes",
    implementationMode: "real-ai",
    status: "Operativo",
    backendEndpoint: "POST /api/intake/triage",
    uiModule: "Centro Multiagente > Triage y Recepci\xF3n",
    paraguayProfile: "PY-1..PY-8",
    requiresHumanApproval: false,
    description: "Estructura relato inicial del potencial cliente y crea ficha CRM pre-validada."
  },
  {
    order: 32,
    catalogId: "#122",
    name: "Legal Triage Agent",
    englishRef: "Legal Triage Agent",
    moduleGroup: "Gesti\xF3n, Triage y Productividad",
    priority: "P1",
    stage: "Etapa 3 \xB7 Operaci\xF3n del Estudio y Clientes",
    implementationMode: "real-ai",
    status: "Operativo",
    backendEndpoint: "POST /api/intake/triage",
    uiModule: "Centro Multiagente > Triage y Recepci\xF3n",
    paraguayProfile: "PY-1..PY-8",
    requiresHumanApproval: false,
    description: "Clasifica materia competente (14 fueros), urgencia procesal, riesgo y prioridad de atenci\xF3n."
  },
  {
    order: 33,
    catalogId: "#128",
    name: "Document Collection Agent",
    englishRef: "Document Collection Agent",
    moduleGroup: "Gesti\xF3n, Triage y Productividad",
    priority: "P1",
    stage: "Etapa 3 \xB7 Operaci\xF3n del Estudio y Clientes",
    implementationMode: "real-ai",
    status: "Operativo",
    backendEndpoint: "POST /api/intake/triage",
    uiModule: "Centro Multiagente > Triage + Checklist",
    paraguayProfile: "PY-1..PY-8",
    requiresHumanApproval: false,
    description: "Genera checklist de documentos probatorios y poderes necesarios seg\xFAn el tipo de causa PY."
  },
  {
    order: 34,
    catalogId: "#116",
    name: "Task Manager Agent",
    englishRef: "Task Manager Agent",
    moduleGroup: "Gesti\xF3n, Triage y Productividad",
    priority: "P1",
    stage: "Etapa 3 \xB7 Operaci\xF3n del Estudio y Clientes",
    implementationMode: "hybrid-service",
    status: "Operativo",
    backendEndpoint: "POST /api/cases/analyze \xB7 POST /api/intake/triage \xB7 /api/state/tasks",
    uiModule: "ExpedientesView > Tareas del Estudio",
    paraguayProfile: "PY-8",
    requiresHumanApproval: false,
    description: "Convierte an\xE1lisis de casos, plazos contractuales y triage en tareas asignables del estudio."
  },
  {
    order: 35,
    catalogId: "#117",
    name: "Calendar & Deadline Agent",
    englishRef: "Calendar Agent",
    moduleGroup: "Gesti\xF3n, Triage y Productividad",
    priority: "P1",
    stage: "Etapa 3 \xB7 Operaci\xF3n del Estudio y Clientes",
    implementationMode: "deterministic-rule",
    status: "Operativo",
    backendEndpoint: "CalculadoraPlazos2026 (.ics) \xB7 POST /api/contracts/analyze",
    uiModule: "HerramientasView \xB7 AutomatizacionesView",
    paraguayProfile: "PY-8",
    requiresHumanApproval: false,
    description: "Calcula vencimientos h\xE1biles 2026, detecta fechas de renovaci\xF3n contractual y exporta recordatorios .ics."
  },
  {
    order: 36,
    catalogId: "#118",
    name: "Legal Billing / Calculator Integration Agent",
    englishRef: "Legal Billing / Fees Agent",
    moduleGroup: "Gesti\xF3n, Triage y Productividad",
    priority: "P2",
    stage: "Etapa 3 \xB7 Operaci\xF3n del Estudio y Clientes",
    implementationMode: "deterministic-rule",
    status: "Operativo",
    backendEndpoint: "HerramientasView (C\xE1lculo Gs. + traspaso a Redactor)",
    uiModule: "HerramientasView > Liquidaci\xF3n Gs.",
    paraguayProfile: "PY-2",
    requiresHumanApproval: false,
    description: "Liquidaciones laborales en Guaran\xEDes con transferencia directa de monto y hechos al Redactor Forense."
  },
  {
    order: 37,
    catalogId: "#119",
    name: "Client Portal Sync Agent",
    englishRef: "Client Portal Sync Agent",
    moduleGroup: "Gesti\xF3n, Triage y Productividad",
    priority: "P2",
    stage: "Etapa 3 \xB7 Operaci\xF3n del Estudio y Clientes",
    implementationMode: "hybrid-service",
    status: "Parcialmente operativo",
    backendEndpoint: "PUT/GET /api/state/:recordKey \xB7 POST /api/lead-webhook",
    uiModule: "ConfiguracionView \xB7 Contacto Tiempo Real",
    paraguayProfile: "PY-1..PY-8",
    requiresHumanApproval: false,
    externalDependency: "SUPABASE_URL y SUPABASE_ANON_KEY para sincronizaci\xF3n multi-dispositivo en la nube",
    description: "Sincroniza estado del workspace con Supabase cuando est\xE1 configurado o mantiene respaldo JSON port\xE1til."
  },
  {
    order: 38,
    catalogId: "#120",
    name: "Workflow Automation Agent",
    englishRef: "Workflow Automation Agent",
    moduleGroup: "Gesti\xF3n, Triage y Productividad",
    priority: "P2",
    stage: "Etapa 3 \xB7 Operaci\xF3n del Estudio y Clientes",
    implementationMode: "hybrid-service",
    status: "Parcialmente operativo",
    backendEndpoint: "POST /api/lead-webhook \xB7 /api/state/automations",
    uiModule: "AutomatizacionesView",
    paraguayProfile: "PY-8",
    requiresHumanApproval: false,
    description: "Ejecuta reglas de sem\xE1foro de plazos cr\xEDticos, exclusi\xF3n CSJ 2026 y despacho de leads prioritarios."
  },
  // GRUPO 5: Seguridad, Gobernanza y Privacidad (8 agentes)
  {
    order: 39,
    catalogId: "#155",
    name: "Confidentiality & Isolation Agent",
    englishRef: "Confidentiality Agent",
    moduleGroup: "Seguridad, Gobernanza y Privacidad",
    priority: "P0",
    stage: "Etapa 1 \xB7 MVP Jur\xEDdico Confiable",
    implementationMode: "deterministic-rule",
    status: "Operativo",
    backendEndpoint: "sanitizeWorkspaceScope + aislamiento RAG privado por workspaceId",
    uiModule: "ConfiguracionView \xB7 Centro Multiagente",
    paraguayProfile: "PY-10",
    requiresHumanApproval: false,
    description: "A\xEDsla documentos indexados, revisiones humanas y bit\xE1coras por workspaceId; proh\xEDbe cruce entre clientes."
  },
  {
    order: 40,
    catalogId: "#157",
    name: "Human Review Gate Agent",
    englishRef: "Human Review Agent",
    moduleGroup: "Seguridad, Gobernanza y Privacidad",
    priority: "P0",
    stage: "Etapa 1 \xB7 MVP Jur\xEDdico Confiable",
    implementationMode: "workflow-human-gate",
    status: "Operativo",
    backendEndpoint: "GET/POST /api/human-review \xB7 POST /api/human-review/:id/decision",
    uiModule: "Centro Multiagente > Revisi\xF3n Humana + RedactorView",
    paraguayProfile: "PY-1..PY-10",
    requiresHumanApproval: true,
    description: "Compuerta obligatoria antes de aprobar escritos, intimaciones, contratos y avisos legales definitivos."
  },
  {
    order: 41,
    catalogId: "#158",
    name: "Legal Audit Trail Agent",
    englishRef: "Legal Audit Trail Agent",
    moduleGroup: "Seguridad, Gobernanza y Privacidad",
    priority: "P0",
    stage: "Etapa 1 \xB7 MVP Jur\xEDdico Confiable",
    implementationMode: "deterministic-rule",
    status: "Operativo",
    backendEndpoint: "GET /api/audit-trail",
    uiModule: "Centro Multiagente > Bit\xE1cora Auditable",
    paraguayProfile: "PY-1..PY-10",
    requiresHumanApproval: false,
    description: "Registra cronol\xF3gicamente consultas, agentes activados, fuentes, riesgos y aprobaciones humanas."
  },
  {
    order: 42,
    catalogId: "#148",
    name: "AI Governance Agent",
    englishRef: "AI Governance Agent",
    moduleGroup: "Seguridad, Gobernanza y Privacidad",
    priority: "P1",
    stage: "Etapa 4 \xB7 Gobernanza, Cumplimiento y Escala",
    implementationMode: "hybrid-service",
    status: "Operativo",
    backendEndpoint: "GET /api/agents/governance \xB7 GET /api/panel",
    uiModule: "Centro Multiagente > Matriz 54 Agentes",
    paraguayProfile: "PY-10",
    requiresHumanApproval: false,
    description: "Inventario trazable de los 54 agentes, modelos autorizados, l\xEDmites de entrada y dependencias externas."
  },
  {
    order: 43,
    catalogId: "#141",
    name: "Data Privacy & Treatment Map Agent",
    englishRef: "Data Privacy Agent",
    moduleGroup: "Seguridad, Gobernanza y Privacidad",
    priority: "P1",
    stage: "Etapa 4 \xB7 Gobernanza, Cumplimiento y Escala",
    implementationMode: "hybrid-service",
    status: "Operativo",
    backendEndpoint: "GET /api/privacy/compliance",
    uiModule: "Centro Multiagente > Privacidad e Incidentes",
    paraguayProfile: "PY-10",
    requiresHumanApproval: false,
    description: "Inventario de flujos de datos, categor\xEDas tratadas y controles t\xE9cnicos bajo normativa PY."
  },
  {
    order: 44,
    catalogId: "#142",
    name: "Privacy Policy Generator Agent",
    englishRef: "Privacy Policy Agent",
    moduleGroup: "Seguridad, Gobernanza y Privacidad",
    priority: "P2",
    stage: "Etapa 4 \xB7 Gobernanza, Cumplimiento y Escala",
    implementationMode: "hybrid-service",
    status: "Operativo",
    backendEndpoint: "POST /api/privacy/compliance (action: generate_policy)",
    uiModule: "Centro Multiagente > Privacidad e Incidentes",
    paraguayProfile: "PY-10",
    requiresHumanApproval: true,
    description: "Genera borrador de aviso de privacidad adaptado al estudio y arquitectura real de almacenamiento."
  },
  {
    order: 45,
    catalogId: "#146",
    name: "Data Breach Response Agent",
    englishRef: "Data Breach Response Agent",
    moduleGroup: "Seguridad, Gobernanza y Privacidad",
    priority: "P1",
    stage: "Etapa 4 \xB7 Gobernanza, Cumplimiento y Escala",
    implementationMode: "hybrid-service",
    status: "Operativo",
    backendEndpoint: "POST /api/privacy/compliance (action: report_incident)",
    uiModule: "Centro Multiagente > Privacidad e Incidentes",
    paraguayProfile: "PY-10",
    requiresHumanApproval: true,
    description: "Registro y protocolo de contenci\xF3n ante incidentes de seguridad o exposici\xF3n indebida de datos."
  },
  {
    order: 46,
    catalogId: "#156",
    name: "Cryptographic Integrity (SHA-256) Agent",
    englishRef: "Integrity Verification Agent",
    moduleGroup: "Seguridad, Gobernanza y Privacidad",
    priority: "P0",
    stage: "Etapa 1 \xB7 MVP Jur\xEDdico Confiable",
    implementationMode: "deterministic-rule",
    status: "Operativo",
    backendEndpoint: "WebCrypto SHA-256 + POST /api/documents/ocr-extract",
    uiModule: "DocumentosView > Huella SHA-256",
    paraguayProfile: "PY-7",
    requiresHumanApproval: false,
    description: "Calcula y asocia huella criptogr\xE1fica SHA-256 inmutable a cada archivo cargado o indexado."
  },
  // GRUPO 6: Especialidades Paraguay PY-1..PY-8/9/10 y conectores sectoriales (8 agentes -> total 54)
  {
    order: 47,
    catalogId: "PY-1-SOC",
    name: "Paraguay Corporate & EAS Specialist",
    englishRef: "PY Corporate & EAS Agent",
    moduleGroup: "Especialidades Paraguay (PY-1..PY-10)",
    priority: "P1",
    stage: "Etapa 2 \xB7 Especializaci\xF3n Procesal y Documental",
    implementationMode: "real-ai",
    status: "Operativo",
    backendEndpoint: "POST /api/chat/stream (materia: Comercial) + Perfil PY-1",
    uiModule: "ChatJuridicoView / RedactorView",
    paraguayProfile: "PY-1",
    requiresHumanApproval: false,
    description: "Especialista en Ley 1183/85, Ley 1034/83 y EAS (Ley 6480/20) para estatutos y contratos mercantiles."
  },
  {
    order: 48,
    catalogId: "PY-2-LAB",
    name: "Paraguay Labor & IPS Compliance Specialist",
    englishRef: "PY Labor & Social Security Agent",
    moduleGroup: "Especialidades Paraguay (PY-1..PY-10)",
    priority: "P0",
    stage: "Etapa 1 \xB7 MVP Jur\xEDdico Confiable",
    implementationMode: "hybrid-service",
    status: "Operativo",
    backendEndpoint: "POST /api/chat/stream (Laboral) + Calculadora Gs.",
    uiModule: "ChatJuridicoView + HerramientasView",
    paraguayProfile: "PY-2",
    requiresHumanApproval: false,
    description: "Aplica Ley 213/93, CPL Ley 742/61 y liquidaci\xF3n determin\xEDstica en Guaran\xEDes."
  },
  {
    order: 49,
    catalogId: "PY-4-DNCP",
    name: "Paraguay Public Procurement (Ley 7021/22) Specialist",
    englishRef: "PY Public Procurement Agent",
    moduleGroup: "Especialidades Paraguay (PY-1..PY-10)",
    priority: "P1",
    stage: "Etapa 2 \xB7 Especializaci\xF3n Procesal y Documental",
    implementationMode: "real-ai",
    status: "Operativo",
    backendEndpoint: "POST /api/chat/stream (Administrativo) + Perfil PY-4",
    uiModule: "ChatJuridicoView \xB7 Biblioteca",
    paraguayProfile: "PY-4",
    requiresHumanApproval: false,
    description: "Asistencia sobre Ley 7021/22 DNCP, pliegos, protestas y v\xEDa contencioso-administrativa (Ley 1462/35)."
  },
  {
    order: 50,
    catalogId: "PY-5-DNIT",
    name: "Paraguay Tax (Ley 6380/19 DNIT) Specialist",
    englishRef: "PY Tax Law Agent",
    moduleGroup: "Especialidades Paraguay (PY-1..PY-10)",
    priority: "P1",
    stage: "Etapa 2 \xB7 Especializaci\xF3n Procesal y Documental",
    implementationMode: "real-ai",
    status: "Operativo",
    backendEndpoint: "POST /api/chat/stream (Tributario) + Perfil PY-5",
    uiModule: "ChatJuridicoView",
    paraguayProfile: "PY-5",
    requiresHumanApproval: false,
    description: "Cobertura especializada en IRE, IVA, IDU e IRP bajo Ley 6380/19 y criterios DNIT."
  },
  {
    order: 51,
    catalogId: "PY-6-CNA",
    name: "Paraguay Constitutional & Family/CNA Specialist",
    englishRef: "PY Constitutional & Family Agent",
    moduleGroup: "Especialidades Paraguay (PY-1..PY-10)",
    priority: "P1",
    stage: "Etapa 2 \xB7 Especializaci\xF3n Procesal y Documental",
    implementationMode: "real-ai",
    status: "Operativo",
    backendEndpoint: "POST /api/chat/stream (Constitucional/Ni\xF1ez) + Perfil PY-6",
    uiModule: "ChatJuridicoView",
    paraguayProfile: "PY-6",
    requiresHumanApproval: false,
    description: "Acciones de inconstitucionalidad, amparos (Art. 133 CN) y r\xE9gimen integral Ley 1680/01 (CNA)."
  },
  {
    order: 52,
    catalogId: "PY-7-DGRP",
    name: "Paraguay Notarial, Digital Signature & DGRP Agent",
    englishRef: "PY Notarial & Registry Agent",
    moduleGroup: "Especialidades Paraguay (PY-1..PY-10)",
    priority: "P2",
    stage: "Etapa 4 \xB7 Gobernanza, Cumplimiento y Escala",
    implementationMode: "external-pending",
    status: "Parcialmente operativo",
    backendEndpoint: "POST /api/chat/stream (Notarial/Registral) + Perfil PY-7",
    uiModule: "ChatJuridicoView \xB7 DocumentosView",
    paraguayProfile: "PY-7",
    requiresHumanApproval: false,
    externalDependency: "API/Credenciales institucionales DGRP y prestador acreditado MIC Ley 6822/21",
    description: "Asiste sobre COJ Ley 879/81 y Ley 6822/21; consulta registral en vivo depende de acceso DGRP."
  },
  {
    order: 53,
    catalogId: "PY-9-SGT",
    name: "Paraguay Judicial Tracking (PJ / SGT) Connector",
    englishRef: "PY Judicial Portal Monitor",
    moduleGroup: "Especialidades Paraguay (PY-1..PY-10)",
    priority: "P2",
    stage: "Etapa 4 \xB7 Gobernanza, Cumplimiento y Escala",
    implementationMode: "external-pending",
    status: "Pendiente de conector externo",
    backendEndpoint: "GET /api/normative/updates (estado conector)",
    uiModule: "Centro Multiagente > Novedades PY",
    paraguayProfile: "PY-9",
    requiresHumanApproval: false,
    externalDependency: "Credenciales autenticadas SGT / apps.csj.gov.py y autorizaci\xF3n de acceso",
    description: "Conector preparado para seguimiento de movimientos en apps.csj.gov.py una vez autorizado."
  },
  {
    order: 54,
    catalogId: "PY-10-DPD",
    name: "Paraguay Data Protection Watch (Ley 7593/2025)",
    englishRef: "PY Data Protection Compliance Agent",
    moduleGroup: "Especialidades Paraguay (PY-1..PY-10)",
    priority: "P1",
    stage: "Etapa 4 \xB7 Gobernanza, Cumplimiento y Escala",
    implementationMode: "hybrid-service",
    status: "Parcialmente operativo",
    backendEndpoint: "GET /api/privacy/compliance \xB7 GET /api/normative/updates",
    uiModule: "Centro Multiagente > Privacidad e Incidentes",
    paraguayProfile: "PY-10",
    requiresHumanApproval: true,
    externalDependency: "Verificaci\xF3n de vigencia/reglamentaci\xF3n oficial v\xEDa BACN / Gaceta Oficial PY",
    description: "Aplica cautela obligatoria sobre entrada en vigor de Ley 7593/2025 y gu\xEDa cumplimiento interno."
  }
];
function detectParaguayProfiles(materia, text) {
  const normMateria = materia.toLowerCase();
  const normText = text.toLowerCase();
  const matched = [];
  for (const profile of PARAGUAY_PROFILES) {
    const fueroMatch = profile.fueros.some((f) => normMateria.includes(f.toLowerCase()));
    const keywordMatch = profile.code === "PY-4" && /(dncp|licitaci|7021|contrataci|contencioso)/.test(normText) || profile.code === "PY-5" && /(dnit|iva|ire|irp|idu|tribut|6380)/.test(normText) || profile.code === "PY-7" && /(dgrp|escriban|notari|6822|firma electr)/.test(normText) || profile.code === "PY-8" && /(plazo|feriado|148|149|150|cpc|traslado)/.test(normText) || profile.code === "PY-9" && /(acuerdo y sentencia|a\. y s\.|a\.i\.|csj|sala |jurisprudencia)/.test(normText) || profile.code === "PY-10" && /(7593|datos personales|privacidad|brecha|bacn|gaceta)/.test(normText);
    if (fueroMatch || keywordMatch) {
      matched.push(profile);
    }
  }
  return matched.length > 0 ? matched.slice(0, 3) : [PARAGUAY_PROFILES[0]];
}

// server/auditAndStore.ts
var workspaceStore = /* @__PURE__ */ new Map();
function sanitizeWorkspaceId(reqOrRaw) {
  const raw = typeof reqOrRaw === "string" ? reqOrRaw : String(reqOrRaw.headers["x-lexia-workspace-id"] || "default").trim();
  const clean = raw.replace(/[^a-zA-Z0-9._@-]/g, "").slice(0, 80);
  return clean.length >= 3 ? clean : "default";
}
function getOrCreateWorkspaceState(workspaceId) {
  const existing = workspaceStore.get(workspaceId);
  if (existing) return existing;
  const fresh = {
    auditTrail: [],
    humanReviews: [],
    incidents: []
  };
  workspaceStore.set(workspaceId, fresh);
  return fresh;
}
function recordAuditEvent(workspaceId, entry) {
  const scope = sanitizeWorkspaceId(workspaceId);
  const state = getOrCreateWorkspaceState(scope);
  const fullEntry = {
    id: `aud-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    timestamp: (/* @__PURE__ */ new Date()).toISOString(),
    workspaceId: scope,
    ...entry
  };
  state.auditTrail.unshift(fullEntry);
  if (state.auditTrail.length > 250) {
    state.auditTrail = state.auditTrail.slice(0, 250);
  }
  return fullEntry;
}
function getAuditTrail(workspaceId, filters) {
  const scope = sanitizeWorkspaceId(workspaceId);
  const state = getOrCreateWorkspaceState(scope);
  let items = state.auditTrail;
  if (filters?.category && filters.category !== "todas") {
    items = items.filter((e) => e.category === filters.category);
  }
  if (filters?.materia && filters.materia !== "Todas") {
    items = items.filter((e) => e.materia.toLowerCase() === filters.materia?.toLowerCase());
  }
  const limit = Math.min(200, Math.max(1, filters?.limit || 80));
  return items.slice(0, limit);
}
function createHumanReviewItem(workspaceId, params) {
  const scope = sanitizeWorkspaceId(workspaceId);
  const state = getOrCreateWorkspaceState(scope);
  const now = (/* @__PURE__ */ new Date()).toISOString();
  const item = {
    id: `rev-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    createdAt: now,
    updatedAt: now,
    workspaceId: scope,
    status: "pending_review",
    ...params
  };
  state.humanReviews.unshift(item);
  if (state.humanReviews.length > 120) {
    state.humanReviews = state.humanReviews.slice(0, 120);
  }
  recordAuditEvent(scope, {
    actor: "Sistema \xB7 Compuerta #157",
    action: `Solicitud de revisi\xF3n humana creada (${item.docType})`,
    category: "revision_humana",
    materia: item.materia,
    agentsInvoked: ["#157 Human Review Gate", item.sourceAgent],
    expedienteRef: item.expedienteRef,
    sourcesUsed: [],
    verificationStatus: "pendiente_revision",
    summary: `Documento "${item.title}" retenido para aprobaci\xF3n profesional previa a uso final.`
  });
  return item;
}
function listHumanReviews(workspaceId) {
  const scope = sanitizeWorkspaceId(workspaceId);
  return getOrCreateWorkspaceState(scope).humanReviews;
}
function getHumanReviewById(workspaceId, id) {
  const scope = sanitizeWorkspaceId(workspaceId);
  return getOrCreateWorkspaceState(scope).humanReviews.find((r) => r.id === id) || null;
}
function submitHumanReviewDecision(workspaceId, id, decision) {
  const scope = sanitizeWorkspaceId(workspaceId);
  const state = getOrCreateWorkspaceState(scope);
  const target = state.humanReviews.find((r) => r.id === id);
  if (!target) return null;
  target.status = decision.status;
  target.reviewerName = decision.reviewerName.trim();
  target.reviewerMatricula = decision.reviewerMatricula?.trim() || void 0;
  target.decisionNotes = decision.decisionNotes?.trim() || void 0;
  target.updatedAt = (/* @__PURE__ */ new Date()).toISOString();
  recordAuditEvent(scope, {
    actor: target.reviewerMatricula ? `${target.reviewerName} (Mat. ${target.reviewerMatricula})` : target.reviewerName,
    action: `Decisi\xF3n humana: ${decision.status} en "${target.title}"`,
    category: "revision_humana",
    materia: target.materia,
    agentsInvoked: ["#157 Human Review Gate", "#158 Legal Audit Trail"],
    expedienteRef: target.expedienteRef,
    sourcesUsed: [],
    verificationStatus: decision.status === "approved" ? "aprobado_humano" : "rechazado_humano",
    summary: target.decisionNotes || `Estado actualizado a ${decision.status}.`
  });
  return target;
}
function addBreachIncident(workspaceId, params) {
  const scope = sanitizeWorkspaceId(workspaceId);
  const state = getOrCreateWorkspaceState(scope);
  const record = {
    id: `inc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    reportedAt: (/* @__PURE__ */ new Date()).toISOString(),
    workspaceId: scope,
    status: "registrado",
    ...params
  };
  state.incidents.unshift(record);
  recordAuditEvent(scope, {
    actor: "Responsable de Privacidad / Estudio",
    action: `Incidente de seguridad registrado (${record.severity})`,
    category: "privacidad",
    materia: "Constitucional",
    agentsInvoked: ["#146 Data Breach Response", "#141 Data Privacy", "#158 Legal Audit Trail"],
    sourcesUsed: ["CN Art. 135", "Ley 7593/2025 (verificar vigencia oficial)"],
    verificationStatus: "con_advertencias",
    summary: `${record.title} \xB7 Alcance: ${record.affectedScope}`
  });
  return record;
}
function getPrivacyOverview(workspaceId) {
  const scope = sanitizeWorkspaceId(workspaceId);
  const state = getOrCreateWorkspaceState(scope);
  const hasSupabase = Boolean(
    (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL)?.trim() && (process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY)?.trim()
  );
  return {
    workspaceId: scope,
    isolationMode: "workspace_scoped_server_memory" + (hasSupabase ? "+supabase_proxy" : "+local_browser"),
    dataCategoriesProcessed: [
      {
        category: "Datos identificatorios de clientes y partes",
        purpose: "Gesti\xF3n CRM, redacci\xF3n de escritos y patrocinio letrado",
        storageLocation: hasSupabase ? "Navegador (localStorage) + Supabase PostgREST" : "Navegador (localStorage) + memoria de sesi\xF3n servidor",
        retentionControl: "Eliminaci\xF3n manual, respaldo JSON y aislamiento por x-lexia-workspace-id"
      },
      {
        category: "Documentos judiciales, contratos y fragmentos RAG privados",
        purpose: "OCR multimodal, an\xE1lisis de riesgos y Q&A aislado por expediente",
        storageLocation: "\xCDndice privado en servidor aislado por workspaceId (sin cruce entre estudios)",
        retentionControl: "Borrado selectivo por documento y ausencia de entrenamiento p\xFAblico sobre documentos privados"
      },
      {
        category: "Consultas enviadas al modelo de IA (Gemini Interactions / GenerateContent)",
        purpose: "Asistencia jur\xEDdica en tiempo real bajo instrucciones del profesional",
        storageLocation: "Ejecuci\xF3n stateless (store: false en Interactions API); clave GEMINI_API_KEY aislada en servidor",
        retentionControl: "Sin almacenamiento en historial del cliente cuando se activa Chat Temporal"
      }
    ],
    normativeFrameworkPy: {
      constitutionalBase: "Art. 135 Constituci\xF3n Nacional (H\xE1beas Data) y principios de privacidad documental",
      law7593Note: "Ley N\xB0 7593/2025 de Protecci\xF3n de Datos Personales en la Rep\xFAblica del Paraguay: verificar fecha oficial de entrada en vigor, autoridad de control y reglamentaci\xF3n en BACN (bacn.gov.py) y Gaceta Oficial antes de emitir dict\xE1menes sancionatorios definitivos."
    },
    incidents: state.incidents
  };
}
function generatePrivacyPolicyDraft(organizationName, workspaceId) {
  const safeOrg = organizationName.trim() || "[COMPLETAR: Denominaci\xF3n del Estudio Jur\xEDdico / Empresa]";
  const overview = getPrivacyOverview(workspaceId);
  return `AVISO DE PRIVACIDAD Y TRATAMIENTO DE DATOS PERSONALES (BORRADOR ASISTIDO)

Responsable del Tratamiento: ${safeOrg}
Jurisdicci\xF3n aplicable: Rep\xFAblica del Paraguay (Art. 135 Constituci\xF3n Nacional; Ley N\xB0 1682/01 y modificatorias; consideraci\xF3n referencial de la Ley N\xB0 7593/2025 sujeta a verificaci\xF3n oficial de vigencia y reglamentaci\xF3n en BACN / Gaceta Oficial).
Espacio de Trabajo Aislado: ${overview.workspaceId}

1. FINALIDAD DEL TRATAMIENTO
Los datos personales, documentos contractuales y piezas procesales incorporados en LexIAParaguay son tratados exclusivamente para la prestaci\xF3n de servicios jur\xEDdicos, an\xE1lisis documental asistido, redacci\xF3n de escritos y seguimiento de expedientes.

2. SEPARACI\xD3N Y AISLAMIENTO
Los documentos indexados para consulta inteligente permanecen aislados bajo el identificador de espacio de trabajo "${overview.workspaceId}", sin acceso cruzado entre distintos estudios u organizaciones.

3. PROCESAMIENTO MEDIANTE INTELIGENCIA ARTIFICIAL
Las consultas y extractos procesados v\xEDa backend utilizan llamadas sin retenci\xF3n de estado conversacional en el proveedor de IA (store: false) y est\xE1n sujetos a revisi\xF3n humana obligatoria (#157) antes de su presentaci\xF3n judicial o suscripci\xF3n contractual.

4. DERECHOS DEL TITULAR
El titular podr\xE1 solicitar acceso, rectificaci\xF3n, actualizaci\xF3n o supresi\xF3n de sus datos conforme al Art. 135 de la Constituci\xF3n Nacional y la legislaci\xF3n paraguaya vigente ante [COMPLETAR: Correo de contacto de privacidad / Delegado].

5. VERIFICACI\xD3N PROFESIONAL OBLIGATORIA
Este documento constituye un borrador t\xE9cnico y debe ser revisado y aprobado por un profesional habilitado antes de su publicaci\xF3n externa.`;
}

// server/knowledgeService.ts
var privateKnowledgeByWorkspace = /* @__PURE__ */ new Map();
function getWorkspaceKnowledge(workspaceId) {
  const scope = sanitizeWorkspaceId(workspaceId);
  const existing = privateKnowledgeByWorkspace.get(scope);
  if (existing) return existing;
  const fresh = {
    documents: /* @__PURE__ */ new Map(),
    chunks: []
  };
  privateKnowledgeByWorkspace.set(scope, fresh);
  return fresh;
}
function normalizeSearchText(text) {
  return text.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9\s]/g, " ");
}
function chunkDocumentText(params) {
  const clean = params.text.replace(/\r\n/g, "\n").trim();
  if (!clean) return [];
  const maxChunkChars = 1100;
  const overlapChars = 140;
  const chunks = [];
  let cursor = 0;
  let chunkIndex = 1;
  while (cursor < clean.length && chunkIndex <= 80) {
    let end = Math.min(clean.length, cursor + maxChunkChars);
    if (end < clean.length) {
      const nextBreak = clean.lastIndexOf("\n", end);
      if (nextBreak > cursor + 450) {
        end = nextBreak;
      }
    }
    const slice = clean.slice(cursor, end).trim();
    if (slice) {
      const pageMatches = clean.slice(0, end).match(/\[(?:P[aá]g(?:ina)?\.?)\s*(\d+)\]/gi);
      const lastPageNum = pageMatches && pageMatches.length > 0 ? Number(pageMatches[pageMatches.length - 1].replace(/\D/g, "")) || 1 : Math.max(1, Math.ceil((cursor + 1) / 2600));
      chunks.push({
        chunkId: `${params.docId}-c${chunkIndex}`,
        docId: params.docId,
        docName: params.docName,
        docType: params.docType,
        expedienteRef: params.expedienteRef || "Sin vincular",
        pageEstimate: lastPageNum,
        chunkIndex,
        text: slice,
        sha256: params.sha256,
        indexedAt: (/* @__PURE__ */ new Date()).toISOString()
      });
      chunkIndex += 1;
    }
    if (end >= clean.length) break;
    cursor = Math.max(end - overlapChars, cursor + 300);
  }
  return chunks;
}
function indexPrivateDocument(params) {
  const scope = sanitizeWorkspaceId(params.workspaceId);
  const store = getWorkspaceKnowledge(scope);
  const docId = params.docId?.trim() || `pdoc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const expedienteRef = params.expedienteRef?.trim() || "Sin vincular";
  store.chunks = store.chunks.filter((c) => c.docId !== docId);
  const chunks = chunkDocumentText({
    docId,
    docName: params.docName,
    docType: params.docType,
    expedienteRef,
    text: params.text,
    sha256: params.sha256
  });
  store.chunks.push(...chunks);
  const meta = {
    docId,
    workspaceId: scope,
    docName: params.docName,
    docType: params.docType,
    expedienteRef,
    sha256: params.sha256,
    chunkCount: chunks.length,
    charCount: params.text.length,
    indexedAt: (/* @__PURE__ */ new Date()).toISOString(),
    summary: params.summary
  };
  store.documents.set(docId, meta);
  if (store.chunks.length > 400) {
    store.chunks = store.chunks.slice(-400);
  }
  return { meta, chunks };
}
function listIndexedDocuments(workspaceId) {
  const scope = sanitizeWorkspaceId(workspaceId);
  const store = getWorkspaceKnowledge(scope);
  return Array.from(store.documents.values()).sort(
    (a, b) => b.indexedAt.localeCompare(a.indexedAt)
  );
}
function deleteIndexedDocument(workspaceId, docId) {
  const scope = sanitizeWorkspaceId(workspaceId);
  const store = getWorkspaceKnowledge(scope);
  const existed = store.documents.delete(docId);
  store.chunks = store.chunks.filter((c) => c.docId !== docId);
  return existed;
}
function retrievePrivateDocChunks(params) {
  const scope = sanitizeWorkspaceId(params.workspaceId);
  const store = getWorkspaceKnowledge(scope);
  if (store.chunks.length === 0) return [];
  const tokens = Array.from(
    new Set(normalizeSearchText(params.query).split(/\s+/).filter((t) => t.length >= 3))
  ).slice(0, 24);
  const targetExp = params.expedienteRef?.trim().toLowerCase();
  const targetDocId = params.docId?.trim();
  const scored = [];
  for (const chunk of store.chunks) {
    if (targetDocId && chunk.docId !== targetDocId) continue;
    if (targetExp && targetExp !== "sin vincular" && chunk.expedienteRef.toLowerCase() !== targetExp) {
      continue;
    }
    const hay = normalizeSearchText(`${chunk.docName} ${chunk.text}`);
    let score = targetDocId ? 5 : 1;
    for (const tok of tokens) {
      if (hay.includes(tok)) {
        score += tok.length >= 6 ? 4 : 2;
      }
    }
    scored.push({ ...chunk, score });
  }
  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, params.limit || 6);
}
function findKnownLawReferencesInCorpus() {
  const known = /* @__PURE__ */ new Set();
  for (const code of CODIGOS_PARAGUAY) {
    known.add(code.ley.toLowerCase());
    const numMatch = code.ley.match(/(\d+\/\d+)/);
    if (numMatch) known.add(numMatch[1].toLowerCase());
    for (const art of code.articulosClave) {
      const m = art.numero.match(/\d+/g);
      if (m) {
        for (const n of m) known.add(`art ${n}`);
      }
    }
  }
  return known;
}
async function getNormativeUpdatesFeed() {
  const hasFirecrawl = Boolean(process.env.FIRECRAWL_API_KEY?.trim());
  const hasMcp = Boolean(process.env.MCP_SERVER_URL?.trim());
  const liveConnectorStatus = hasFirecrawl ? "firecrawl_configurado" : hasMcp ? "mcp_configurado" : "pendiente_firecrawl_o_mcp";
  const officialSources = [
    {
      name: "BACN \u2013 Leyes Paraguayas",
      url: "https://www.bacn.gov.py/leyes-paraguayas",
      scope: "Leyes sancionadas, promulgadas y textos consolidados"
    },
    {
      name: "Gaceta Oficial de la Rep\xFAblica del Paraguay",
      url: "https://gacetaoficial.gov.py",
      scope: "Publicaci\xF3n oficial de leyes, decretos y fecha de entrada en vigor"
    },
    {
      name: "CSJ \u2013 Legislaci\xF3n y Acordadas",
      url: "https://www.csj.gov.py/legislacion",
      scope: "Acordadas SGT, calendario judicial y reglamentos internos"
    },
    {
      name: "CSJ \u2013 Jurisprudencia",
      url: "https://www.csj.gov.py/jurisprudencia/",
      scope: "Acuerdos y Sentencias de las Salas Constitucional, Civil y Penal"
    }
  ];
  const curatedWatchlist = [
    {
      norma: "Ley N\xB0 7593/2025 \xB7 Protecci\xF3n de Datos Personales",
      fuero: "Constitucional / Privacidad (PY-10)",
      estado: "Requiere verificaci\xF3n de vigencia y reglamentaci\xF3n oficial",
      detalle: "Verificar fecha oficial de entrada en vigor, autoridad de aplicaci\xF3n y plazos de adecuaci\xF3n en BACN y Gaceta Oficial antes de invocar r\xE9gimen sancionatorio definitivo.",
      url: "https://www.bacn.gov.py/leyes-paraguayas"
    },
    {
      norma: "Ley N\xB0 7021/2022 \xB7 Suministro y Contrataciones P\xFAblicas",
      fuero: "Administrativo (PY-4)",
      estado: "Vigente (reemplaza r\xE9gimen general Ley 2051/03)",
      detalle: "Rige procedimientos de contrataci\xF3n p\xFAblica y protestas ante la Direcci\xF3n Nacional de Contrataciones P\xFAblicas (DNCP).",
      url: "https://www.bacn.gov.py/leyes-paraguayas"
    },
    {
      norma: "Ley N\xB0 6822/2021 \xB7 Servicios de Confianza y Firma Electr\xF3nica",
      fuero: "Notarial / Digital (PY-7)",
      estado: "Vigente (actualiza marco de Ley 4017/10)",
      detalle: "Equivalencia probatoria de firma electr\xF3nica cualificada emitida por prestadores acreditados ante el MIC.",
      url: "https://www.bacn.gov.py/leyes-paraguayas"
    },
    {
      norma: "Ley N\xB0 6480/2020 \xB7 Empresas por Acciones Simplificadas (EAS)",
      fuero: "Comercial / Societario (PY-1)",
      estado: "Vigente",
      detalle: "Tipo societario digital gestionado mediante SUACE / MIC, complementario al r\xE9gimen societario del C\xF3digo Civil.",
      url: "https://www.bacn.gov.py/leyes-paraguayas"
    },
    {
      norma: "Calendario Judicial CSJ 2026 y Arts. 148-150 CPC",
      fuero: "Procesal Civil (PY-8)",
      estado: "Activo en Calculadora Plazos 2026",
      detalle: "Exclusi\xF3n autom\xE1tica de feria judicial de enero, d\xEDas inh\xE1biles y feriados nacionales/judiciales en Paraguay.",
      url: "https://www.csj.gov.py/legislacion"
    }
  ];
  return {
    checkedAt: (/* @__PURE__ */ new Date()).toISOString(),
    liveConnectorStatus,
    externalLimitationNote: liveConnectorStatus === "pendiente_firecrawl_o_mcp" ? "Monitoreo autom\xE1tico en vivo de Gaceta Oficial y CSJ requiere configurar FIRECRAWL_API_KEY o MCP_SERVER_URL. Se muestran fuentes oficiales verificables y lista prioritaria PY-10." : "Conector externo configurado para verificaci\xF3n complementaria.",
    officialSources,
    curatedWatchlist
  };
}

// server/orchestrator.ts
function planMultiAgentExecution(params) {
  const q = params.query.toLowerCase();
  const pyProfiles = detectParaguayProfiles(params.materia, params.query);
  let intent = "legal_research";
  let intentLabel = "Investigaci\xF3n jur\xEDdica integral PY";
  if (/(acuerdo y sentencia|a\.?\s*y\s*s\.?|jurisprudencia|sala constitucional|sala civil|sala penal|precedente)/.test(q)) {
    intent = "jurisprudence_lookup";
    intentLabel = "B\xFAsqueda y an\xE1lisis de jurisprudencia CSJ";
  } else if (/(contrato|cl[aá]usula|penalidad|renovaci[oó]n|rescisi[oó]n)/.test(q) && params.hasDocument) {
    intent = "contract_review";
    intentLabel = "Revisi\xF3n contractual y matriz de riesgos";
  } else if (params.privateChunks.length > 0 && /(documento|archivo|seg[uú]n el|foja|cl[aá]usula|expediente)/.test(q)) {
    intent = "document_qa";
    intentLabel = "Q&A fundamentado en documentos privados del estudio";
  } else if (/(redacta|borrador|demanda|contesta|recurso|escrito|petitorio)/.test(q)) {
    intent = "draft_validation";
    intentLabel = "Estructuraci\xF3n y validaci\xF3n formal de escrito PY";
  } else if (/(estrategia|prueba|cronolog[ií]a|audiencia|caso|expediente)/.test(q) && params.hasExpediente) {
    intent = "case_analysis";
    intentLabel = "An\xE1lisis estrat\xE9gico de expediente y prueba";
  } else if (/(plazo|feriado|art\.?\s*148|art\.?\s*149|art\.?\s*150|d[ií]as h[aá]biles)/.test(q)) {
    intent = "deadline_calc";
    intentLabel = "C\xF3mputo procesal y vigencia CPC";
  } else if (/(ley\s+\d+|art[ií]culo|vigencia|derogad|c[oó]digo)/.test(q)) {
    intent = "legislation_lookup";
    intentLabel = "Localizaci\xF3n e interpretaci\xF3n de legislaci\xF3n vigente";
  }
  const selectedAgents = [
    { catalogId: "#151", name: "Master Legal Orchestrator", role: "Enrutamiento de intenci\xF3n y fuero PY" },
    { catalogId: "#2", name: "Legislation Finder Agent", role: "Recuperaci\xF3n RAG en c\xF3digos PY" }
  ];
  if (intent === "jurisprudence_lookup") {
    selectedAgents.push({ catalogId: "#3", name: "Jurisprudence Search Agent", role: "Control de fallos CSJ y efecto inter partes" });
  } else if (intent === "document_qa") {
    selectedAgents.push({ catalogId: "#110", name: "Document Intelligence Agent", role: "Recuperaci\xF3n por fragmentos privados" });
  } else if (intent === "contract_review") {
    selectedAgents.push({ catalogId: "#21", name: "Contract Analyzer Agent", role: "Cl\xE1usulas y obligaciones" });
    selectedAgents.push({ catalogId: "#23", name: "Contract Risk Agent", role: "Detecci\xF3n de nulidades CC/CT" });
  } else if (intent === "case_analysis") {
    selectedAgents.push({ catalogId: "#32", name: "Case Analysis Agent", role: "Hechos, pretensiones y estrategia" });
  } else {
    selectedAgents.push({ catalogId: "#1", name: "Legal Research Agent", role: "An\xE1lisis jur\xEDdico multi-fuero" });
    selectedAgents.push({ catalogId: "#6", name: "Normative Interpretation Agent", role: "Jerarqu\xEDa Art. 137 CN y vigencia" });
  }
  selectedAgents.push(
    { catalogId: "#9", name: "Legal Citation Agent", role: "Auditor\xEDa de citas legales" },
    { catalogId: "#154", name: "Source Verification Agent", role: "Contraste con BACN/CSJ/corpus" },
    { catalogId: "#153", name: "Hallucination Detection Agent", role: "Detecci\xF3n de referencias sin respaldo" },
    { catalogId: "#152", name: "Quality Control Agent", role: "Checklist epist\xE9mico y profesional" }
  );
  const highRiskKeywords = /(demanda|contestaci|apelaci|recurso|intimaci|contrato|inconstitucional|medida cautelar|prescripci|penal|despido)/;
  const riskLevel = intent === "draft_validation" || intent === "contract_review" || highRiskKeywords.test(q) ? "alto" : params.mode === "Research" || params.hasExpediente ? "medio" : "bajo";
  return {
    intent,
    intentLabel,
    materia: params.materia,
    mode: params.mode,
    riskLevel,
    humanReviewRecommended: riskLevel === "alto",
    pyProfiles,
    selectedAgents,
    privateChunksUsed: params.privateChunks.length
  };
}
function verifyLegalResponse(params) {
  const text = params.responseText;
  const lowerText = text.toLowerCase();
  const knownCorpusLaws = findKnownLawReferencesInCorpus();
  const lawMatches = Array.from(
    new Set(text.match(/(?:Ley\s*(?:N[°º]\s*)?\d+\/\d{2,4}|Constituci[oó]n\s+Nacional)/gi) || [])
  ).slice(0, 12);
  const artMatches = Array.from(
    new Set(text.match(/Art(?:[íi]culo|\.)?\s*\d{1,4}/gi) || [])
  ).slice(0, 12);
  const citationsDetected = [...lawMatches, ...artMatches];
  const retrievedNormalized = params.retrievedRefs.map((r) => `${r.ley} ${r.numero} ${r.titulo}`.toLowerCase()).join(" | ");
  const verifiedInRetrievedContext = [];
  const requiresOfficialVerification = [];
  for (const cite of lawMatches) {
    const cNorm = cite.toLowerCase();
    const numMatch = cNorm.match(/(\d+\/\d+)/);
    const inRetrieved = retrievedNormalized.includes(cNorm) || (numMatch ? retrievedNormalized.includes(numMatch[1]) : false);
    const inKnownCorpus = knownCorpusLaws.has(cNorm) || (numMatch ? knownCorpusLaws.has(numMatch[1]) : false);
    if (inRetrieved || inKnownCorpus) {
      verifiedInRetrievedContext.push(cite);
    } else {
      requiresOfficialVerification.push(cite);
    }
  }
  for (const art of artMatches) {
    const num = art.replace(/\D/g, "");
    if (retrievedNormalized.includes(num) || knownCorpusLaws.has(`art ${num}`)) {
      verifiedInRetrievedContext.push(art);
    } else {
      requiresOfficialVerification.push(art);
    }
  }
  const mentionsRuling = /(acuerdo y sentencia|a\.?\s*y\s*s\.?|a\.?\s*i\.?\s*n[°º]?)/i.test(text);
  const explicitlyFlagsUncertainty = /(no puedo verificar|verificar en|fuente oficial|bacn|csj\.gov\.py|pj\.gov\.py|no consta|sujeto a verificaci)/i.test(
    lowerText
  );
  if (mentionsRuling && !explicitlyFlagsUncertainty) {
    requiresOfficialVerification.push("Jurisprudencia CSJ citada (requiere contraste en csj.gov.py/jurisprudencia)");
  }
  const hallucinationRisk = requiresOfficialVerification.length >= 4 ? "alto" : requiresOfficialVerification.length >= 1 ? "medio" : "bajo";
  const officialSourceReferenced = /(bacn\.gov\.py|csj\.gov\.py|pj\.gov\.py|gacetaoficial\.gov\.py)/i.test(lowerText) || params.retrievedRefs.length > 0;
  return {
    citationsDetected,
    verifiedInRetrievedContext: Array.from(new Set(verifiedInRetrievedContext)),
    requiresOfficialVerification: Array.from(new Set(requiresOfficialVerification)),
    privateDocRefsUsed: Array.from(
      new Set(params.privateChunks.map((c) => `${c.docName} \xB7 Frag. ${c.chunkIndex} (P\xE1g. ~${c.pageEstimate})`))
    ),
    hallucinationRisk,
    qualityChecks: {
      officialSourceReferenced,
      epistemicDistinctionPresent: /(hechos|an[aá]lisis|interpretaci|norma|vigente|fuente|verific)/i.test(lowerText),
      noInventedRulingFlag: !mentionsRuling || explicitlyFlagsUncertainty,
      professionalCautionIncluded: explicitlyFlagsUncertainty || params.retrievedRefs.length > 0
    },
    epistemicSummary: {
      fuentesOficiales: params.retrievedRefs.map((r) => `${r.ley} ${r.numero} (${r.url})`),
      documentosPrivados: params.privateChunks.map(
        (c) => `${c.docName} [Frag. ${c.chunkIndex}]`
      ),
      notaIntegridad: requiresOfficialVerification.length > 0 ? `Se detectaron ${requiresOfficialVerification.length} referencia(s) no incluidas textualmente en los fragmentos recuperados; contrastar en BACN / CSJ antes de presentar.` : "Todas las referencias principales coinciden con el corpus verificado o contienen remisi\xF3n expl\xEDcita a fuentes oficiales."
    }
  };
}
async function runInteractionJson(ai2, params) {
  const model = params.model || "gemini-3.5-flash-lite";
  const createCall = async () => ai2.interactions.create({
    model,
    store: false,
    system_instruction: params.systemInstruction,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    input: params.input,
    ...model === "gemini-4-hydrogen" ? {
      generation_config: {
        thinking_level: params.thinkingLevel || "low"
      }
    } : {
      generation_config: {
        temperature: 0.15
      }
    },
    response_format: {
      type: "text",
      mime_type: "application/json",
      schema: params.schema
    }
  });
  let interaction;
  try {
    interaction = await createCall();
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err || "");
    if (/503|UNAVAILABLE|429|RESOURCE_EXHAUSTED/i.test(msg)) {
      await new Promise((r) => setTimeout(r, 650));
      interaction = await createCall();
    } else {
      throw err;
    }
  }
  const rawText = (interaction.output_text || "{}").trim();
  return JSON.parse(rawText);
}
async function runMultimodalOcrAndExtract(ai2, params) {
  const promptText = `Ejecuta los agentes de procesamiento documental jur\xEDdico (#101 Legal OCR, #102 Document Classification, #103 Document Extraction, #104 Document Summarization) para el archivo "${params.fileName.slice(0, 120)}" bajo Derecho Paraguayo.

Reglas estrictas:
- Si recibes PDF o imagen escaneada, transcribe el texto visible fielmente e inserta marcadores aproximados "[P\xE1gina 1]", "[P\xE1gina 2]" cuando distingas cortes de p\xE1gina.
- NO inventes palabras, c\xE9dulas, RUC, fechas ni montos ilegibles; marca cualquier segmento ilegible como "[ILEGIBLE]".
- Clasifica tipo de documento y fuero paraguayo probable.
- Extrae exclusivamente partes, fechas, expedientes, montos y obligaciones literalmente presentes en el documento.
- Elabora un resumen ejecutivo objetivo diferenciando hechos del texto de observaciones.`;
  let inputPayload;
  if (params.base64Data && params.mimeType) {
    const cleanBase64 = params.base64Data.includes(",") ? params.base64Data.split(",")[1] : params.base64Data;
    const isImage = params.mimeType.startsWith("image/");
    inputPayload = [
      {
        type: isImage ? "image" : "document",
        mime_type: params.mimeType,
        data: cleanBase64
      },
      { type: "text", text: promptText }
    ];
  } else {
    inputPayload = `${promptText}

Texto provisto:
"""
${(params.rawText || "").slice(0, 22e3)}
"""`;
  }
  return runInteractionJson(ai2, {
    model: "gemini-3.5-flash-lite",
    systemInstruction: params.systemInstruction,
    input: inputPayload,
    schema: {
      type: "object",
      properties: {
        extractedText: { type: "string" },
        classification: {
          type: "object",
          properties: {
            docType: { type: "string" },
            fueroProbable: { type: "string" },
            confidence: { type: "string" }
          },
          required: ["docType", "fueroProbable", "confidence"]
        },
        entities: {
          type: "object",
          properties: {
            parties: { type: "array", items: { type: "string" } },
            dates: { type: "array", items: { type: "string" } },
            expedienteNumbers: { type: "array", items: { type: "string" } },
            amountsGs: { type: "array", items: { type: "string" } },
            obligations: { type: "array", items: { type: "string" } }
          },
          required: ["parties", "dates", "expedienteNumbers", "amountsGs", "obligations"]
        },
        summary: { type: "string" },
        readableQuality: { type: "string", enum: ["alta", "media", "parcial"] },
        notes: { type: "string" }
      },
      required: ["extractedText", "classification", "entities", "summary", "readableQuality", "notes"]
    }
  });
}
async function runPrivateDocumentQA(ai2, params) {
  const chunks = retrievePrivateDocChunks({
    workspaceId: params.workspaceId,
    query: params.question,
    expedienteRef: params.expedienteRef,
    docId: params.docId,
    limit: 6
  });
  if (chunks.length === 0) {
    return {
      answer: "No existen fragmentos indexados en este espacio de trabajo para responder con respaldo documental. Sube o indexa primero un documento mediante OCR o Texto en DocumentosView.",
      citations: [],
      missingInformation: ["Sin documentos indexados en el alcance seleccionado."],
      confidenceLevel: "insuficiente",
      retrievedChunksCount: 0
    };
  }
  const contextStr = chunks.map(
    (c) => `[Fuente: ${c.docName} | Exp: ${c.expedienteRef} | Frag. ${c.chunkIndex} | P\xE1g. ~${c.pageEstimate}]
${c.text}`
  ).join("\n\n---\n\n");
  const prompt = `Responde la pregunta jur\xEDdica exclusivamente con base en los fragmentos privados del estudio proporcionados abajo.
Pregunta: ${params.question}

Reglas:
- Cada afirmaci\xF3n f\xE1ctica debe citar exactamente [NombreArchivo | Frag. X | P\xE1g. ~Y].
- Si un dato no aparece en los fragmentos, ind\xEDcalo en missingInformation y NO lo supongas.

Fragmentos privados del estudio (workspace aislado):
${contextStr}`;
  const result = await runInteractionJson(ai2, {
    model: "gemini-3.5-flash-lite",
    systemInstruction: params.systemInstruction,
    input: prompt,
    schema: {
      type: "object",
      properties: {
        answer: { type: "string" },
        citations: {
          type: "array",
          items: {
            type: "object",
            properties: {
              source: { type: "string" },
              excerpt: { type: "string" }
            },
            required: ["source", "excerpt"]
          }
        },
        missingInformation: { type: "array", items: { type: "string" } },
        confidenceLevel: { type: "string", enum: ["alta", "media", "insuficiente"] }
      },
      required: ["answer", "citations", "missingInformation", "confidenceLevel"]
    }
  });
  return { ...result, retrievedChunksCount: chunks.length };
}
async function runContractAnalysis(ai2, params) {
  const prompt = `Ejecuta los agentes #21 Contract Analyzer y #23 Contract Risk sobre el documento "${params.documentName.slice(0, 120)}" bajo legislaci\xF3n de la Rep\xFAblica del Paraguay (C\xF3digo Civil Ley 1183/85, C\xF3digo del Trabajo Ley 213/93, Ley 1034/83, Ley 6822/21 seg\xFAn corresponda).
Rol del cliente que revisa: ${params.partyRole || "Parte interesada / Asesor\xEDa legal"}.

Reglas:
- Distingue cl\xE1usulas literalmente pactadas de riesgos interpretativos.
- Detecta cl\xE1usulas lesivas o nulas (p. ej. renuncia anticipada de derechos laborales irrenunciables, multas desproporcionadas Art. 671 CC, pr\xF3rrogas autom\xE1ticas t\xE1citas sin l\xEDmite).
- Se\xF1ala cl\xE1usulas faltantes cr\xEDticas (jurisdicci\xF3n/competencia Asunci\xF3n, domicilio especial, confidencialidad, rescisi\xF3n).

Texto del contrato:
"""
${params.documentText.slice(0, 16e3)}
"""`;
  return runInteractionJson(ai2, {
    model: "gemini-3.5-flash-lite",
    systemInstruction: params.systemInstruction,
    input: prompt,
    schema: {
      type: "object",
      properties: {
        contractType: { type: "string" },
        parties: { type: "array", items: { type: "string" } },
        objectSummary: { type: "string" },
        termAndRenewal: {
          type: "object",
          properties: {
            duration: { type: "string" },
            autoRenewalDetected: { type: "boolean" },
            noticeDeadlineNote: { type: "string" },
            criticalDates: { type: "array", items: { type: "string" } }
          },
          required: ["duration", "autoRenewalDetected", "noticeDeadlineNote", "criticalDates"]
        },
        obligationsMatrix: {
          type: "array",
          items: {
            type: "object",
            properties: {
              party: { type: "string" },
              obligation: { type: "string" },
              triggerOrDeadline: { type: "string" }
            },
            required: ["party", "obligation", "triggerOrDeadline"]
          }
        },
        riskMatrix: {
          type: "array",
          items: {
            type: "object",
            properties: {
              clauseTitle: { type: "string" },
              severity: { type: "string", enum: ["alto", "medio", "bajo"] },
              issue: { type: "string" },
              legalBasisPy: { type: "string" },
              recommendation: { type: "string" }
            },
            required: ["clauseTitle", "severity", "issue", "legalBasisPy", "recommendation"]
          }
        },
        missingClauses: { type: "array", items: { type: "string" } },
        overallRisk: { type: "string", enum: ["alto", "medio", "bajo"] },
        requiresHumanReview: { type: "boolean" }
      },
      required: [
        "contractType",
        "parties",
        "objectSummary",
        "termAndRenewal",
        "obligationsMatrix",
        "riskMatrix",
        "missingClauses",
        "overallRisk",
        "requiresHumanReview"
      ]
    }
  });
}
async function runCaseAnalysis(ai2, params) {
  const docsBlock = params.privateChunks.length > 0 ? params.privateChunks.map((c) => `[${c.docName} \xB7 Frag. ${c.chunkIndex}]: ${c.text}`).join("\n\n") : "Sin piezas documentales indexadas todav\xEDa en este expediente.";
  const prompt = `Ejecuta los agentes #32 Case Analysis, #38 Procedural Timeline, #106 Evidence Organization y #37 Evidence Analysis para el expediente paraguayo:
- Expediente: ${params.expediente.expediente}
- Car\xE1tula: ${params.expediente.caratula}
- Juzgado: ${params.expediente.juzgado}
- Fuero: ${params.expediente.fuero}
- Estado: ${params.expediente.estado}
- Notas de memoria: ${params.expediente.notasMemoria}
${params.focus ? `- Enfoque solicitado por el abogado: ${params.focus}` : ""}

Piezas documentales privadas indexadas:
${docsBlock}

Reglas:
- NO inventes fechas, pruebas ni actuaciones inexistentes. Si falta prueba documental, decl\xE1ralo en evidenceGaps y marca status "faltante".
- Prop\xF3n tareas accionables concretas (sin crear fechas ficticias).`;
  return runInteractionJson(ai2, {
    model: "gemini-3.5-flash-lite",
    systemInstruction: params.systemInstruction,
    input: prompt,
    schema: {
      type: "object",
      properties: {
        executiveDiagnosis: { type: "string" },
        claimsAndDefenses: {
          type: "object",
          properties: {
            claims: { type: "array", items: { type: "string" } },
            possibleDefenses: { type: "array", items: { type: "string" } },
            applicableNormsPy: { type: "array", items: { type: "string" } }
          },
          required: ["claims", "possibleDefenses", "applicableNormsPy"]
        },
        timeline: {
          type: "array",
          items: {
            type: "object",
            properties: {
              dateOrStage: { type: "string" },
              event: { type: "string" },
              source: { type: "string" }
            },
            required: ["dateOrStage", "event", "source"]
          }
        },
        evidenceMatrix: {
          type: "array",
          items: {
            type: "object",
            properties: {
              fact: { type: "string" },
              evidenceItem: { type: "string" },
              status: { type: "string", enum: ["acreditado", "parcial", "faltante"] },
              proceduralNote: { type: "string" }
            },
            required: ["fact", "evidenceItem", "status", "proceduralNote"]
          }
        },
        evidenceGaps: { type: "array", items: { type: "string" } },
        hearingChecklist: { type: "array", items: { type: "string" } },
        suggestedTasks: {
          type: "array",
          items: {
            type: "object",
            properties: {
              title: { type: "string" },
              urgency: { type: "string", enum: ["alta", "media", "baja"] }
            },
            required: ["title", "urgency"]
          }
        }
      },
      required: [
        "executiveDiagnosis",
        "claimsAndDefenses",
        "timeline",
        "evidenceMatrix",
        "evidenceGaps",
        "hearingChecklist",
        "suggestedTasks"
      ]
    }
  });
}
async function runDocumentValidation(ai2, params) {
  const placeholders = Array.from(
    new Set(params.draftText.match(/\[COMPLETAR:[^\]]+\]/gi) || [])
  );
  const hasEncabezado = /(abogado|matr[ií]cula|juzgado|objeto|se[ñn]or juez|contrato)/i.test(
    params.draftText
  );
  const hasHechos = /(hechos|antecedentes|primera|objeto)/i.test(params.draftText);
  const hasDerecho = /(derecho|ley\s+\d+|c[oó]digo|constituci[oó]n|art\.?)/i.test(
    params.draftText
  );
  const hasPetitorio = /(petitorio|por tanto|cl[aá]usula|solicito|dign[eé]|resolver)/i.test(
    params.draftText
  );
  const deterministicChecklist = [
    {
      item: "Identificaci\xF3n profesional y autoridad/destinatario",
      passed: hasEncabezado,
      note: hasEncabezado ? "Presente en encabezado." : "Agregar autoridad, juzgado o comparecientes."
    },
    {
      item: "Secci\xF3n f\xE1ctica / antecedentes u objeto",
      passed: hasHechos,
      note: hasHechos ? "Estructura f\xE1ctica detectada." : "Incorporar relato cronol\xF3gico de hechos u objeto."
    },
    {
      item: "Fundamentaci\xF3n normativa paraguaya",
      passed: hasDerecho,
      note: hasDerecho ? "Citas legales detectadas (verificar vigencia)." : "Falta citar base normativa PY aplicable."
    },
    {
      item: "Petitorio o cl\xE1usulas finales congruentes",
      passed: hasPetitorio,
      note: hasPetitorio ? "Cierre formal presente." : "Incluir petitorio expreso o cl\xE1usula de cierre."
    },
    {
      item: "Sin campos pendientes [COMPLETAR: ...]",
      passed: placeholders.length === 0,
      note: placeholders.length === 0 ? "Todos los campos completados." : `Faltan ${placeholders.length} campo(s) por completar antes de presentaci\xF3n.`
    }
  ];
  const basePassedCount = deterministicChecklist.filter((c) => c.passed).length;
  let scorePct = Math.round(basePassedCount / deterministicChecklist.length * 100);
  let styleSuggestions = [];
  let citationAlerts = [];
  if (ai2) {
    try {
      const llmAudit = await runInteractionJson(ai2, {
        model: "gemini-3.5-flash-lite",
        systemInstruction: params.systemInstruction,
        input: `Revisa brevemente como agente #19 Legal Style y #20 Validator el siguiente borrador "${params.docType}" (${params.materia}) en Paraguay. Se\xF1ala mejoras puntuales de estilo forense y posibles alertas de citas normativas a confirmar en BACN/CSJ:

${params.draftText.slice(0, 9e3)}`,
        schema: {
          type: "object",
          properties: {
            styleSuggestions: { type: "array", items: { type: "string" } },
            citationAlerts: { type: "array", items: { type: "string" } }
          },
          required: ["styleSuggestions", "citationAlerts"]
        }
      });
      styleSuggestions = llmAudit.styleSuggestions || [];
      citationAlerts = llmAudit.citationAlerts || [];
    } catch {
      styleSuggestions = ["Verificar concordancia entre hechos narrados y petitorio final en lenguaje forense paraguayo."];
      citationAlerts = ["Contrastar art\xEDculos citados en BACN (bacn.gov.py) antes de firmar."];
    }
  }
  if (citationAlerts.length > 0 && scorePct > 85) {
    scorePct = 85;
  }
  const status = placeholders.length > 0 ? "requiere_completar_campos" : basePassedCount < 4 ? "observaciones_criticas" : "apto_para_revision_humana";
  return {
    scorePct,
    status,
    missingPlaceholders: placeholders,
    formalChecklist: deterministicChecklist,
    styleSuggestions,
    citationAlerts
  };
}
async function runClientTriage(ai2, params) {
  const prompt = `Ejecuta los agentes #112 Client Intake, #122 Legal Triage y #128 Document Collection para un nuevo asunto en Paraguay:
- Solicitante: ${params.clientName} (${params.clientType})
- Relato inicial: ${params.description.slice(0, 5e3)}

Reglas:
- Clasifica en una de las 14 materias de LexIAParaguay (Laboral, Civil, Procesal Civil, Comercial, Penal, Procesal Penal, Constitucional, Administrativo, Contencioso Administrativo, Tributario, Electoral, Ni\xF1ez, Notarial, Registral).
- Eval\xFAa urgencia procesal (plazos perentorios, medidas cautelares, audiencias pr\xF3ximas, prescripci\xF3n).
- Genera lista realista de documentos que el cliente debe aportar en Paraguay.
- NO inventes fechas ni montos.`;
  return runInteractionJson(ai2, {
    model: "gemini-3.5-flash-lite",
    systemInstruction: params.systemInstruction,
    input: prompt,
    schema: {
      type: "object",
      properties: {
        materiaRecomendada: { type: "string" },
        subEspecialidadPy: { type: "string" },
        urgencia: { type: "string", enum: ["critica_inmediata", "alta", "media", "ordinaria"] },
        justificacionUrgencia: { type: "string" },
        conflictoOAtencionHumana: { type: "string" },
        resumenEstructurado: { type: "string" },
        documentChecklist: {
          type: "array",
          items: {
            type: "object",
            properties: {
              documento: { type: "string" },
              obligatorio: { type: "boolean" },
              motivo: { type: "string" }
            },
            required: ["documento", "obligatorio", "motivo"]
          }
        },
        suggestedTasks: {
          type: "array",
          items: {
            type: "object",
            properties: {
              titulo: { type: "string" },
              plazoSugerido: { type: "string" }
            },
            required: ["titulo", "plazoSugerido"]
          }
        }
      },
      required: [
        "materiaRecomendada",
        "subEspecialidadPy",
        "urgencia",
        "justificacionUrgencia",
        "conflictoOAtencionHumana",
        "resumenEstructurado",
        "documentChecklist",
        "suggestedTasks"
      ]
    }
  });
}
function getOrchestratorSummary() {
  return {
    totalCatalogAgents: AGENT_CATALOG_54.length,
    operationalCount: AGENT_CATALOG_54.filter((a) => a.status === "Operativo").length,
    partialCount: AGENT_CATALOG_54.filter((a) => a.status === "Parcialmente operativo").length,
    externalPendingCount: AGENT_CATALOG_54.filter(
      (a) => a.status === "Pendiente de conector externo"
    ).length
  };
}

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
  const {
    messages,
    materia,
    mode,
    documentContext,
    expedienteContext,
    ragContextBlock,
    privateDocBlock,
    orchestrationDirective
  } = params;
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
  if (orchestrationDirective && orchestrationDirective.trim()) {
    extraContextParts.push(orchestrationDirective.trim());
  }
  if (privateDocBlock && privateDocBlock.trim()) {
    extraContextParts.push(privateDocBlock.trim());
  }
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
    multiAgentOrchestrator: getOrchestratorSummary(),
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
    const workspaceId = sanitizeWorkspaceId(req);
    const expedienteRef = typeof req.body?.expedienteRef === "string" ? req.body.expedienteRef : void 0;
    const privateChunks = retrievePrivateDocChunks({
      workspaceId,
      query: lastUserText,
      expedienteRef,
      limit: 4
    });
    const orchestrationPlan = planMultiAgentExecution({
      query: lastUserText,
      materia: String(materia),
      mode: String(mode),
      hasDocument: safeDocCtx.trim().length > 0 || privateChunks.length > 0,
      hasExpediente: safeExpCtx.trim().length > 0,
      privateChunks
    });
    const privateDocBlock = privateChunks.length > 0 ? `Fragmentos privados recuperados del estudio (workspace aislado ${workspaceId}; citar como [Archivo \xB7 Frag. X]):
` + privateChunks.map((c) => `[${c.docName} \xB7 Frag. ${c.chunkIndex} \xB7 P\xE1g. ~${c.pageEstimate}]: ${c.text}`).join("\n") : "";
    const orchestrationDirective = `Directiva Orquestador (#151): Intenci\xF3n=${orchestrationPlan.intentLabel} | Perfiles PY=${orchestrationPlan.pyProfiles.map((p) => `${p.code} (${p.cautionNote})`).join(" ; ")}. Separa expl\xEDcitamente: (a) Fuentes oficiales verificadas, (b) Hechos del documento/expediente, (c) An\xE1lisis e inferencias jur\xEDdicas y (d) Datos o citas no verificadas que requieran confirmaci\xF3n en BACN/CSJ.`;
    const { contextBlock, ragTrace } = await retrieveNormativeContext(lastUserText, String(materia));
    const { modelName, contents, config } = buildChatGenerationPayload({
      messages: sanitizedMessages,
      materia: String(materia),
      mode: String(mode),
      documentContext: safeDocCtx,
      expedienteContext: safeExpCtx,
      ragContextBlock: contextBlock,
      privateDocBlock,
      orchestrationDirective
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
          ragContextBlock: contextBlock,
          privateDocBlock,
          orchestrationDirective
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
    const verificationReport = verifyLegalResponse({
      responseText,
      materia: String(materia),
      retrievedRefs: ragTrace.retrievedRefs,
      privateChunks
    });
    recordAuditEvent(workspaceId, {
      actor: "LEXIA AI \xB7 /api/chat",
      action: `Consulta orquestada (${orchestrationPlan.intentLabel})`,
      category: "consulta_ia",
      materia: String(materia),
      agentsInvoked: orchestrationPlan.selectedAgents.map((a) => `${a.catalogId} ${a.name}`),
      expedienteRef,
      sourcesUsed: ragTrace.retrievedRefs.map((r) => `${r.ley} ${r.numero}`),
      verificationStatus: verificationReport.requiresOfficialVerification.length > 0 ? "con_advertencias" : "verificado",
      summary: lastUserText.slice(0, 140)
    });
    return res.json({
      text: responseText,
      citation,
      materia,
      modelUsed: usedModel,
      ragTrace,
      orchestrationPlan,
      verificationReport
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
    const workspaceId = sanitizeWorkspaceId(req);
    const expedienteRef = typeof req.body?.expedienteRef === "string" ? req.body.expedienteRef : void 0;
    const lastUserText = [...sanitizedMessages].reverse().find((m) => m.role !== "ai")?.text || sanitizedMessages[sanitizedMessages.length - 1].text;
    const privateChunks = retrievePrivateDocChunks({
      workspaceId,
      query: lastUserText,
      expedienteRef,
      limit: 4
    });
    const orchestrationPlan = planMultiAgentExecution({
      query: lastUserText,
      materia: String(materia),
      mode: String(mode),
      hasDocument: safeDocCtx.trim().length > 0 || privateChunks.length > 0,
      hasExpediente: safeExpCtx.trim().length > 0,
      privateChunks
    });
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
      message: `Orquestador #151: ${orchestrationPlan.intentLabel} (${materia})...`,
      detail: `${orchestrationPlan.selectedAgents.length} agentes \xB7 Perfiles ${orchestrationPlan.pyProfiles.map((p) => p.code).join(", ")}`,
      complexityLevel,
      complexityReasons,
      orchestrationPlan,
      elapsedMs: Date.now() - t0
    });
    sendSse("status", {
      stage: "rag",
      stepIndex: 2,
      totalSteps: 4,
      progressPct: 26,
      message: `Indexando c\xF3digos vigentes y documentos del estudio en ${materia}...`,
      detail: privateChunks.length > 0 ? `Consultando corpus oficial PY + ${privateChunks.length} fragmentos privados del estudio` : "Consultando corpus legal paraguayo y conectores disponibles",
      complexityLevel,
      complexityReasons,
      orchestrationPlan,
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
      message: ragTrace.retrievedCount > 0 || privateChunks.length > 0 ? `${ragTrace.retrievedCount} norma(s) PY y ${privateChunks.length} fragmento(s) privados recuperados` : `Contexto base de ${materia} preparado`,
      detail: `Grounding: ${ragTrace.groundingMode} \xB7 Aislamiento #155: ${workspaceId}`,
      complexityLevel,
      complexityReasons,
      orchestrationPlan,
      ragTrace,
      elapsedMs: Date.now() - t0
    });
    const privateDocBlock = privateChunks.length > 0 ? `Fragmentos privados recuperados del estudio (workspace aislado ${workspaceId}; citar como [Archivo \xB7 Frag. X]):
` + privateChunks.map((c) => `[${c.docName} \xB7 Frag. ${c.chunkIndex} \xB7 P\xE1g. ~${c.pageEstimate}]: ${c.text}`).join("\n") : "";
    const orchestrationDirective = `Directiva Orquestador (#151): Intenci\xF3n=${orchestrationPlan.intentLabel} | Perfiles PY=${orchestrationPlan.pyProfiles.map((p) => `${p.code} (${p.cautionNote})`).join(" ; ")}. Separa claramente hechos aportados, fuentes oficiales verificadas, inferencias jur\xEDdicas y datos que requieran confirmaci\xF3n en BACN/CSJ.`;
    const { modelName, contents, config } = buildChatGenerationPayload({
      messages: sanitizedMessages,
      materia: String(materia),
      mode: String(mode),
      documentContext: safeDocCtx,
      expedienteContext: safeExpCtx,
      ragContextBlock: contextBlock,
      privateDocBlock,
      orchestrationDirective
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
          ragContextBlock: contextBlock,
          privateDocBlock,
          orchestrationDirective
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
    const verificationReport = verifyLegalResponse({
      responseText: trimmed,
      materia: String(materia),
      retrievedRefs: ragTrace.retrievedRefs,
      privateChunks
    });
    const finalWordCount = trimmed.split(/\s+/).length;
    recordAuditEvent(workspaceId, {
      actor: "LEXIA AI \xB7 /api/chat/stream",
      action: `Consulta SSE (${orchestrationPlan.intentLabel})`,
      category: "consulta_ia",
      materia: String(materia),
      agentsInvoked: orchestrationPlan.selectedAgents.map((a) => `${a.catalogId} ${a.name}`),
      expedienteRef,
      sourcesUsed: ragTrace.retrievedRefs.map((r) => `${r.ley} ${r.numero}`),
      verificationStatus: verificationReport.requiresOfficialVerification.length > 0 ? "con_advertencias" : "verificado",
      summary: lastUserText.slice(0, 140)
    });
    sendSse("done", {
      text: trimmed,
      citation,
      materia,
      modelUsed: usedModel,
      thinkingLevel: activeThinkingLevel,
      complexityLevel,
      complexityReasons,
      ragTrace,
      orchestrationPlan,
      verificationReport,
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
app.get("/api/agents/governance", (req, res) => {
  const workspaceId = sanitizeWorkspaceId(req);
  const summary = getOrchestratorSummary();
  return res.json({
    platform: "LexIAParaguay",
    workspaceId,
    summary,
    paraguayProfiles: PARAGUAY_PROFILES,
    agents: AGENT_CATALOG_54,
    aiConfigured: Boolean(ai),
    externalConnectors: {
      supabase: Boolean(getSupabaseServerConfig()),
      firecrawl: Boolean(process.env.FIRECRAWL_API_KEY?.trim()),
      mcp: Boolean(process.env.MCP_SERVER_URL?.trim()),
      fastApi: Boolean(getSafeFastApiBaseUrl()),
      pjSgt: false,
      dgrp: false
    }
  });
});
app.get("/api/documents/indexed", (req, res) => {
  const workspaceId = sanitizeWorkspaceId(req);
  return res.json({
    workspaceId,
    documents: listIndexedDocuments(workspaceId)
  });
});
app.delete("/api/documents/indexed/:docId", (req, res) => {
  const workspaceId = sanitizeWorkspaceId(req);
  const deleted = deleteIndexedDocument(workspaceId, req.params.docId);
  return res.json({ deleted, workspaceId });
});
app.post("/api/documents/ocr-extract", aiRateLimiter, async (req, res) => {
  try {
    const workspaceId = sanitizeWorkspaceId(req);
    const {
      fileName = "Documento.pdf",
      mimeType,
      base64Data,
      rawText,
      expedienteRef = "Sin vincular",
      sha256,
      autoIndex = true
    } = req.body || {};
    if (!base64Data && (!rawText || typeof rawText !== "string" || !rawText.trim())) {
      return res.status(400).json({
        error: "Se requiere un archivo (PDF/imagen en base64) o texto documental para procesar OCR."
      });
    }
    if (typeof base64Data === "string" && base64Data.length > 9e6) {
      return res.status(400).json({
        error: "El archivo excede el tama\xF1o m\xE1ximo permitido (aprox. 6 MB) para procesamiento OCR en l\xEDnea."
      });
    }
    if (!ai) {
      if (rawText && typeof rawText === "string" && rawText.trim() && !base64Data) {
        const indexed = indexPrivateDocument({
          workspaceId,
          docName: String(fileName).slice(0, 120),
          docType: "Texto indexado local",
          expedienteRef: String(expedienteRef),
          text: rawText.trim(),
          sha256: typeof sha256 === "string" ? sha256 : void 0
        });
        return res.json({
          extractedText: rawText.trim(),
          classification: { docType: "Texto plano", fueroProbable: "General", confidence: "baja (sin GEMINI_API_KEY)" },
          entities: { parties: [], dates: [], expedienteNumbers: [], amountsGs: [], obligations: [] },
          summary: "Texto indexado localmente sin extracci\xF3n sem\xE1ntica IA (GEMINI_API_KEY no configurada).",
          readableQuality: "media",
          notes: "Indexado en RAG privado del estudio.",
          indexedDoc: indexed.meta
        });
      }
      return res.status(503).json({
        error: "El OCR multimodal de PDF/imagen requiere GEMINI_API_KEY configurada en el servidor.",
        code: "MISSING_API_KEY"
      });
    }
    const ocrResult = await runMultimodalOcrAndExtract(ai, {
      fileName: String(fileName),
      mimeType: typeof mimeType === "string" ? mimeType : void 0,
      base64Data: typeof base64Data === "string" ? base64Data : void 0,
      rawText: typeof rawText === "string" ? rawText : void 0,
      systemInstruction: SYSTEM_INSTRUCTION_BASE
    });
    let indexedMeta = null;
    if (autoIndex && ocrResult.extractedText?.trim()) {
      const indexed = indexPrivateDocument({
        workspaceId,
        docName: String(fileName).slice(0, 120),
        docType: ocrResult.classification?.docType || "Documento jur\xEDdico",
        expedienteRef: String(expedienteRef),
        text: ocrResult.extractedText,
        sha256: typeof sha256 === "string" ? sha256 : void 0,
        summary: ocrResult.summary
      });
      indexedMeta = indexed.meta;
    }
    recordAuditEvent(workspaceId, {
      actor: "Motores #101-#104 \xB7 OCR y Extracci\xF3n",
      action: `Procesamiento OCR e indexaci\xF3n de "${String(fileName).slice(0, 60)}"`,
      category: "ocr_documento",
      materia: ocrResult.classification?.fueroProbable || "Civil",
      agentsInvoked: ["#101 Legal OCR", "#102 Classification", "#103 Extraction", "#104 Summarization"],
      expedienteRef: String(expedienteRef),
      sourcesUsed: indexedMeta ? [`${indexedMeta.docName} (${indexedMeta.chunkCount} fragmentos)`] : [],
      verificationStatus: ocrResult.readableQuality === "parcial" ? "con_advertencias" : "verificado",
      summary: ocrResult.summary.slice(0, 160)
    });
    return res.json({
      ...ocrResult,
      indexedDoc: indexedMeta,
      workspaceId
    });
  } catch (err) {
    console.error("OCR Extract API error:", err);
    return res.status(isTransientUpstreamError(err) ? 503 : 500).json({
      error: formatFriendlyUpstreamError(err),
      code: isTransientUpstreamError(err) ? "UPSTREAM_UNAVAILABLE" : "UPSTREAM_ERROR"
    });
  }
});
app.post("/api/documents/qa", aiRateLimiter, async (req, res) => {
  try {
    const workspaceId = sanitizeWorkspaceId(req);
    const { question, expedienteRef, docId } = req.body || {};
    if (typeof question !== "string" || !question.trim()) {
      return res.status(400).json({ error: "Se requiere una pregunta para consultar los documentos." });
    }
    if (!ai) {
      return res.status(503).json({
        error: "El motor de Q&A documental requiere GEMINI_API_KEY en el servidor.",
        code: "MISSING_API_KEY"
      });
    }
    const qaResult = await runPrivateDocumentQA(ai, {
      workspaceId,
      question: question.trim(),
      expedienteRef: typeof expedienteRef === "string" ? expedienteRef : void 0,
      docId: typeof docId === "string" ? docId : void 0,
      systemInstruction: SYSTEM_INSTRUCTION_BASE
    });
    recordAuditEvent(workspaceId, {
      actor: "Agente #110 \xB7 Document Intelligence",
      action: "Consulta Q&A sobre documentos privados del estudio",
      category: "ocr_documento",
      materia: "Civil",
      agentsInvoked: ["#110 Document Intelligence", "#155 Confidentiality"],
      expedienteRef: typeof expedienteRef === "string" ? expedienteRef : void 0,
      sourcesUsed: qaResult.citations.map((c) => c.source),
      verificationStatus: qaResult.confidenceLevel === "insuficiente" ? "con_advertencias" : "verificado",
      summary: question.trim().slice(0, 140)
    });
    return res.json({ ...qaResult, workspaceId });
  } catch (err) {
    console.error("Document QA error:", err);
    return res.status(isTransientUpstreamError(err) ? 503 : 500).json({
      error: formatFriendlyUpstreamError(err)
    });
  }
});
app.post("/api/contracts/analyze", aiRateLimiter, async (req, res) => {
  try {
    const workspaceId = sanitizeWorkspaceId(req);
    const {
      documentText,
      documentName = "Contrato en revisi\xF3n",
      partyRole = "Parte asesora",
      expedienteRef,
      sendToHumanReview = false
    } = req.body || {};
    if (typeof documentText !== "string" || !documentText.trim()) {
      return res.status(400).json({ error: "Se requiere el texto del contrato para analizarlo." });
    }
    if (!ai) {
      return res.status(503).json({
        error: "El an\xE1lisis contractual requiere GEMINI_API_KEY en el servidor.",
        code: "MISSING_API_KEY"
      });
    }
    const analysis = await runContractAnalysis(ai, {
      documentText,
      documentName: String(documentName),
      partyRole: String(partyRole),
      systemInstruction: SYSTEM_INSTRUCTION_BASE
    });
    let humanReviewItem = null;
    if (sendToHumanReview || analysis.overallRisk === "alto") {
      humanReviewItem = createHumanReviewItem(workspaceId, {
        title: `Revisi\xF3n Contractual: ${String(documentName).slice(0, 80)}`,
        docType: analysis.contractType || "Contrato",
        materia: "Civil",
        expedienteRef: typeof expedienteRef === "string" ? expedienteRef : void 0,
        sourceAgent: "#21 Contract Analyzer / #23 Contract Risk",
        riskLevel: analysis.overallRisk === "alto" ? "alto" : "medio",
        contentPreview: `${analysis.objectSummary}

Riesgos detectados (${analysis.riskMatrix.length}): ${analysis.riskMatrix.map((r) => `[${r.severity.toUpperCase()}] ${r.clauseTitle}: ${r.issue}`).join(" | ")}`,
        validationWarnings: analysis.missingClauses
      });
    }
    recordAuditEvent(workspaceId, {
      actor: "Agentes #21 y #23 \xB7 Contratos",
      action: `An\xE1lisis contractual (${analysis.overallRisk}) en "${String(documentName).slice(0, 60)}"`,
      category: "analisis_contrato",
      materia: "Civil",
      agentsInvoked: ["#21 Contract Analyzer", "#23 Contract Risk"],
      expedienteRef: typeof expedienteRef === "string" ? expedienteRef : void 0,
      sourcesUsed: analysis.riskMatrix.map((r) => r.legalBasisPy).slice(0, 5),
      verificationStatus: humanReviewItem ? "pendiente_revision" : "verificado",
      summary: analysis.objectSummary.slice(0, 150)
    });
    return res.json({
      ...analysis,
      humanReviewItem
    });
  } catch (err) {
    console.error("Contract analyze error:", err);
    return res.status(isTransientUpstreamError(err) ? 503 : 500).json({
      error: formatFriendlyUpstreamError(err)
    });
  }
});
app.post("/api/cases/analyze", aiRateLimiter, async (req, res) => {
  try {
    const workspaceId = sanitizeWorkspaceId(req);
    const { expediente, focus } = req.body || {};
    if (!expediente || !expediente.caratula) {
      return res.status(400).json({ error: "Se requieren los datos b\xE1sicos del expediente." });
    }
    if (!ai) {
      return res.status(503).json({
        error: "El an\xE1lisis integral de expediente requiere GEMINI_API_KEY en el servidor.",
        code: "MISSING_API_KEY"
      });
    }
    const privateChunks = retrievePrivateDocChunks({
      workspaceId,
      query: `${expediente.caratula} ${expediente.notasMemoria || ""} ${focus || ""}`,
      expedienteRef: expediente.expediente,
      limit: 6
    });
    const caseResult = await runCaseAnalysis(ai, {
      expediente: {
        expediente: String(expediente.expediente || "S/N"),
        caratula: String(expediente.caratula),
        juzgado: String(expediente.juzgado || "A determinar"),
        fuero: String(expediente.fuero || "Civil"),
        estado: String(expediente.estado || "En tr\xE1mite"),
        notasMemoria: String(expediente.notasMemoria || "")
      },
      privateChunks,
      focus: typeof focus === "string" ? focus : void 0,
      systemInstruction: SYSTEM_INSTRUCTION_BASE
    });
    recordAuditEvent(workspaceId, {
      actor: "Agentes #32, #37, #38 y #106 \xB7 Casos",
      action: `Diagn\xF3stico estrat\xE9gico y matriz probatoria (${expediente.expediente})`,
      category: "analisis_caso",
      materia: String(expediente.fuero || "Civil"),
      agentsInvoked: ["#32 Case Analysis", "#38 Timeline", "#106 Evidence Org", "#37 Evidence Analysis"],
      expedienteRef: String(expediente.expediente || ""),
      sourcesUsed: privateChunks.map((c) => `${c.docName} Frag.${c.chunkIndex}`),
      verificationStatus: caseResult.evidenceGaps.length > 0 ? "con_advertencias" : "verificado",
      summary: caseResult.executiveDiagnosis.slice(0, 150)
    });
    return res.json({
      ...caseResult,
      privateDocsAnalyzedCount: privateChunks.length
    });
  } catch (err) {
    console.error("Case analysis error:", err);
    return res.status(isTransientUpstreamError(err) ? 503 : 500).json({
      error: formatFriendlyUpstreamError(err)
    });
  }
});
app.post("/api/documents/validate", aiRateLimiter, async (req, res) => {
  try {
    const workspaceId = sanitizeWorkspaceId(req);
    const {
      draftText,
      docType = "Escrito Judicial",
      materia = "Civil",
      expedienteRef,
      submitForHumanReview = false
    } = req.body || {};
    if (typeof draftText !== "string" || !draftText.trim()) {
      return res.status(400).json({ error: "Se requiere el texto del borrador para validar." });
    }
    const validation = await runDocumentValidation(ai, {
      draftText,
      docType: String(docType),
      materia: String(materia),
      systemInstruction: SYSTEM_INSTRUCTION_BASE
    });
    let humanReviewItem = null;
    if (submitForHumanReview) {
      humanReviewItem = createHumanReviewItem(workspaceId, {
        title: `${String(docType)} (${String(materia)})`,
        docType: String(docType),
        materia: String(materia),
        expedienteRef: typeof expedienteRef === "string" ? expedienteRef : void 0,
        sourceAgent: "#20 Legal Document Validator / #11 Drafting",
        riskLevel: validation.missingPlaceholders.length > 0 ? "alto" : "medio",
        contentPreview: draftText.slice(0, 2200),
        validationWarnings: [
          ...validation.missingPlaceholders.map((m) => `Campo pendiente: ${m}`),
          ...validation.citationAlerts
        ]
      });
    }
    recordAuditEvent(workspaceId, {
      actor: "Agentes #19 y #20 \xB7 Validaci\xF3n",
      action: `Validaci\xF3n formal (${validation.scorePct}%) en ${String(docType)}`,
      category: "validacion",
      materia: String(materia),
      agentsInvoked: ["#20 Legal Document Validator", "#19 Legal Style"],
      expedienteRef: typeof expedienteRef === "string" ? expedienteRef : void 0,
      sourcesUsed: [],
      verificationStatus: validation.missingPlaceholders.length > 0 ? "con_advertencias" : "verificado",
      summary: `Puntaje ${validation.scorePct}% \xB7 Faltantes: ${validation.missingPlaceholders.length}`
    });
    return res.json({
      ...validation,
      humanReviewItem
    });
  } catch (err) {
    console.error("Document validate error:", err);
    return res.status(500).json({ error: formatFriendlyUpstreamError(err) });
  }
});
app.post("/api/intake/triage", aiRateLimiter, async (req, res) => {
  try {
    const workspaceId = sanitizeWorkspaceId(req);
    const {
      description,
      clientName = "Solicitante",
      clientType = "Persona F\xEDsica"
    } = req.body || {};
    if (typeof description !== "string" || !description.trim()) {
      return res.status(400).json({ error: "Describe el motivo de la consulta para ejecutar el triage." });
    }
    if (!ai) {
      return res.status(503).json({
        error: "El triage automatizado requiere GEMINI_API_KEY en el servidor.",
        code: "MISSING_API_KEY"
      });
    }
    const triage = await runClientTriage(ai, {
      description,
      clientName: String(clientName),
      clientType: String(clientType),
      systemInstruction: SYSTEM_INSTRUCTION_BASE
    });
    recordAuditEvent(workspaceId, {
      actor: "Agentes #112, #122 y #128 \xB7 Triage",
      action: `Triage completado (${triage.materiaRecomendada} \xB7 Urgencia: ${triage.urgencia})`,
      category: "triage",
      materia: triage.materiaRecomendada,
      agentsInvoked: ["#112 Client Intake", "#122 Legal Triage", "#128 Document Collection"],
      sourcesUsed: [],
      verificationStatus: triage.urgencia === "critica_inmediata" ? "con_advertencias" : "verificado",
      summary: triage.resumenEstructurado.slice(0, 150)
    });
    return res.json(triage);
  } catch (err) {
    console.error("Intake triage error:", err);
    return res.status(isTransientUpstreamError(err) ? 503 : 500).json({
      error: formatFriendlyUpstreamError(err)
    });
  }
});
app.get("/api/human-review", (req, res) => {
  const workspaceId = sanitizeWorkspaceId(req);
  return res.json({
    workspaceId,
    items: listHumanReviews(workspaceId)
  });
});
app.post("/api/human-review", (req, res) => {
  const workspaceId = sanitizeWorkspaceId(req);
  const {
    title,
    docType = "Documento Jur\xEDdico",
    materia = "Civil",
    expedienteRef,
    sourceAgent = "#11 Legal Drafting",
    riskLevel = "alto",
    contentPreview = "",
    validationWarnings = []
  } = req.body || {};
  if (!title || typeof title !== "string") {
    return res.status(400).json({ error: "Se requiere t\xEDtulo del documento para revisi\xF3n humana." });
  }
  const item = createHumanReviewItem(workspaceId, {
    title: title.slice(0, 160),
    docType: String(docType),
    materia: String(materia),
    expedienteRef: typeof expedienteRef === "string" ? expedienteRef : void 0,
    sourceAgent: String(sourceAgent),
    riskLevel: riskLevel === "medio" ? "medio" : "alto",
    contentPreview: String(contentPreview).slice(0, 4e3),
    validationWarnings: Array.isArray(validationWarnings) ? validationWarnings.map(String) : []
  });
  return res.json({ item });
});
app.post("/api/human-review/:id/decision", (req, res) => {
  const workspaceId = sanitizeWorkspaceId(req);
  const { status, reviewerName, reviewerMatricula, decisionNotes } = req.body || {};
  if (status !== "approved" && status !== "changes_requested" && status !== "rejected") {
    return res.status(400).json({ error: "Estado de decisi\xF3n inv\xE1lido (approved, changes_requested o rejected)." });
  }
  if (!reviewerName || typeof reviewerName !== "string" || !reviewerName.trim()) {
    return res.status(400).json({ error: "Se requiere el nombre del profesional revisor para aprobar o rechazar." });
  }
  const existing = getHumanReviewById(workspaceId, req.params.id);
  if (!existing) {
    return res.status(404).json({ error: "Solicitud de revisi\xF3n no encontrada en este espacio de trabajo." });
  }
  const updated = submitHumanReviewDecision(workspaceId, req.params.id, {
    status,
    reviewerName: reviewerName.trim(),
    reviewerMatricula: typeof reviewerMatricula === "string" ? reviewerMatricula : void 0,
    decisionNotes: typeof decisionNotes === "string" ? decisionNotes : void 0
  });
  return res.json({ item: updated });
});
app.get("/api/audit-trail", (req, res) => {
  const workspaceId = sanitizeWorkspaceId(req);
  const category = typeof req.query.category === "string" ? req.query.category : void 0;
  const materia = typeof req.query.materia === "string" ? req.query.materia : void 0;
  return res.json({
    workspaceId,
    entries: getAuditTrail(workspaceId, { category, materia, limit: 100 })
  });
});
app.get("/api/normative/updates", async (_req, res) => {
  const feed = await getNormativeUpdatesFeed();
  return res.json(feed);
});
app.get("/api/privacy/compliance", (req, res) => {
  const workspaceId = sanitizeWorkspaceId(req);
  return res.json(getPrivacyOverview(workspaceId));
});
app.post("/api/privacy/compliance", (req, res) => {
  const workspaceId = sanitizeWorkspaceId(req);
  const { action } = req.body || {};
  if (action === "generate_policy") {
    const policyDraft = generatePrivacyPolicyDraft(
      String(req.body?.organizationName || ""),
      workspaceId
    );
    const review = createHumanReviewItem(workspaceId, {
      title: `Aviso de Privacidad (${req.body?.organizationName || workspaceId})`,
      docType: "Aviso / Pol\xEDtica de Privacidad",
      materia: "Constitucional",
      sourceAgent: "#142 Privacy Policy Agent",
      riskLevel: "medio",
      contentPreview: policyDraft,
      validationWarnings: [
        "Verificar entrada en vigor oficial y reglamentaci\xF3n de la Ley 7593/2025 en BACN / Gaceta Oficial."
      ]
    });
    return res.json({ policyDraft, humanReviewItem: review });
  }
  if (action === "report_incident") {
    const { title, severity = "media", affectedScope, containmentActions, requiresAuthorityAssessment } = req.body || {};
    if (!title || !affectedScope) {
      return res.status(400).json({ error: "Se requiere t\xEDtulo y alcance afectado para registrar un incidente." });
    }
    const incident = addBreachIncident(workspaceId, {
      title: String(title).slice(0, 140),
      severity: ["baja", "media", "alta", "critica"].includes(severity) ? severity : "media",
      affectedScope: String(affectedScope).slice(0, 300),
      containmentActions: String(containmentActions || "Pendiente de contenci\xF3n inicial"),
      requiresAuthorityAssessment: Boolean(requiresAuthorityAssessment)
    });
    return res.json({ incident });
  }
  return res.status(400).json({ error: "Acci\xF3n de cumplimiento no soportada." });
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
