// server.ts
import crypto6 from "crypto";
import express from "express";
import cookieParser from "cookie-parser";
import http from "http";
import fs2 from "fs";
import { createServer as createViteServer } from "vite";
import path2 from "path";
import { fileURLToPath } from "url";
import dotenv from "dotenv";
import { z } from "zod";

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
    externalDependency: "Importaci\xF3n manual o consulta oficial en csj.gov.py/jurisprudencia/",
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
    externalDependency: "Importaci\xF3n de publicaciones oficiales BACN / Gaceta Oficial PY (POST /api/normative/import)",
    description: "Monitorea novedades normativas PY mediante fuentes curadas e importaci\xF3n oficial verificable."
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
    externalDependency: "DATABASE_URL (PostgreSQL multi-tenant) para sincronizaci\xF3n persistente entre dispositivos",
    description: "Sincroniza estado del workspace con PostgreSQL multi-tenant o mantiene respaldo JSON port\xE1til."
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
function resolveAgentContract(agent) {
  if (agent.implementationMode === "deterministic-rule") {
    return {
      expectedInput: "Par\xE1metros estructurados del caso, fecha o buffer binario SHA-256.",
      expectedOutput: "C\xE1lculo determin\xEDstico auditable o huella/validaci\xF3n estructural exacta.",
      sharedService: "server/ocrService.ts \xB7 CalculadoraPlazos2026 \xB7 server/orchestrator.ts",
      requiresAiDaemon: false
    };
  }
  if (agent.implementationMode === "workflow-human-gate") {
    return {
      expectedInput: "Evento de dominio, tenantId autenticado o decisi\xF3n humana con matr\xEDcula.",
      expectedOutput: "Registro inmutable en bit\xE1cora o transici\xF3n de compuerta #157 en DB.",
      sharedService: "server/auditAndStore.ts \xB7 server/auth.ts \xB7 server/db.ts",
      requiresAiDaemon: false
    };
  }
  if (agent.implementationMode === "external-pending") {
    return {
      expectedInput: "Identificador registral / judicial y credenciales institucionales autorizadas.",
      expectedOutput: "Bloqueo transparente mientras no exista acceso/conector oficial autorizado.",
      sharedService: "server/knowledgeService.ts (registro manual de fuentes)",
      requiresAiDaemon: false
    };
  }
  if (agent.implementationMode === "hybrid-service") {
    return {
      expectedInput: "Consulta jur\xEDdica, documento PDF/imagen o registro de expediente aislado.",
      expectedOutput: "Contexto RAG/OCR/reglas locales + enriquecimiento opcional v\xEDa AIProvider.",
      sharedService: "server/orchestrator.ts \xB7 server/knowledgeService.ts \xB7 server/ocrService.ts",
      requiresAiDaemon: false
    };
  }
  return {
    expectedInput: "Consulta jur\xEDdica estructurada, historial de chat o texto contractual/procesal.",
    expectedOutput: "An\xE1lisis jur\xEDdico JSON/SSE generado por AIProvider (Ollama local o Gemini opcional).",
    sharedService: "server/aiProvider.ts \xB7 server/orchestrator.ts",
    requiresAiDaemon: true
  };
}
function getVerifiedAgentCatalog(options) {
  const aiHealthy = Boolean(options?.aiHealthy);
  const dbPersistent = Boolean(options?.dbPersistent);
  return AGENT_CATALOG_54.map((agent) => {
    const contract = resolveAgentContract(agent);
    let verificationState = "en_pruebas";
    if (agent.status === "Pendiente de conector externo" || agent.implementationMode === "external-pending") {
      verificationState = "bloqueado_por_dependencia";
    } else if (agent.status === "Parcialmente operativo") {
      verificationState = agent.catalogId === "#119" && dbPersistent ? "operativo_verificado" : "parcial";
    } else if (!contract.requiresAiDaemon) {
      verificationState = "operativo_verificado";
    } else {
      verificationState = aiHealthy ? "operativo_verificado" : "bloqueado_por_dependencia";
    }
    return {
      ...agent,
      ...contract,
      verificationState
    };
  });
}
function getAgentsVerificationSummary(options) {
  const catalog = getVerifiedAgentCatalog(options);
  return {
    totalCatalogAgents: catalog.length,
    verifiedOperationalCount: catalog.filter((a) => a.verificationState === "operativo_verificado").length,
    partialCount: catalog.filter((a) => a.verificationState === "parcial").length,
    testingCount: catalog.filter((a) => a.verificationState === "en_pruebas").length,
    blockedByDependencyCount: catalog.filter(
      (a) => a.verificationState === "bloqueado_por_dependencia"
    ).length,
    notRequiredCount: catalog.filter((a) => a.verificationState === "no_requerido").length,
    operationalCount: catalog.filter((a) => a.status === "Operativo").length,
    externalPendingCount: catalog.filter(
      (a) => a.status === "Pendiente de conector externo"
    ).length,
    certificationNotice: 'El cat\xE1logo contempla 54 roles especializados; no se declaran "54 agentes certificados en producci\xF3n". Cada estado refleja verificaci\xF3n real y dependencias activas (IA local Ollama/Gemini, PostgreSQL, OCR o conectores externos).'
  };
}

// server/auth.ts
import crypto2 from "crypto";

// server/db.ts
import crypto from "crypto";
import { Pool } from "pg";
function isDevMemoryFallbackAllowed() {
  if (process.env.DATABASE_URL?.trim()) return false;
  if (process.env.ALLOW_INSECURE_DEV_STORE === "true") return true;
  return process.env.NODE_ENV !== "production";
}
function getPersistenceBackendMode() {
  if (process.env.DATABASE_URL?.trim()) return "postgresql";
  if (isDevMemoryFallbackAllowed()) return "dev-memory-non-persistent";
  return "unconfigured";
}
function createEmptyMemoryStore() {
  return {
    tenants: /* @__PURE__ */ new Map(),
    users: /* @__PURE__ */ new Map(),
    usersByEmail: /* @__PURE__ */ new Map(),
    memberships: [],
    sessions: /* @__PURE__ */ new Map(),
    sessionsByTokenHash: /* @__PURE__ */ new Map(),
    authRateLimits: /* @__PURE__ */ new Map(),
    workspaceRecords: /* @__PURE__ */ new Map(),
    privateDocuments: /* @__PURE__ */ new Map(),
    documentPages: [],
    documentChunks: [],
    ingestionJobs: /* @__PURE__ */ new Map(),
    auditTrail: [],
    humanReviews: /* @__PURE__ */ new Map(),
    breachIncidents: [],
    aiExecutions: [],
    normativeSources: /* @__PURE__ */ new Map(),
    normativeArticles: []
  };
}
var mem = createEmptyMemoryStore();
var poolInstance = null;
function getPgPool() {
  const connStr = process.env.DATABASE_URL?.trim();
  if (!connStr) return null;
  if (!poolInstance) {
    poolInstance = new Pool({
      connectionString: connStr,
      max: Number(process.env.PG_POOL_MAX) || 15,
      idleTimeoutMillis: 3e4,
      connectionTimeoutMillis: 5e3,
      ssl: process.env.DATABASE_SSL === "true" ? { rejectUnauthorized: false } : void 0
    });
  }
  return poolInstance;
}
async function withTenantClient(tenantId, fn) {
  const pool = getPgPool();
  if (!pool) {
    throw new Error("DATABASE_URL no configurada.");
  }
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    await client.query("SELECT set_config('app.current_tenant_id', $1, true)", [tenantId]);
    const out = await fn(client);
    await client.query("COMMIT");
    return out;
  } catch (err) {
    await client.query("ROLLBACK").catch(() => {
    });
    throw err;
  } finally {
    client.release();
  }
}
function assertStoreAvailable() {
  const pool = getPgPool();
  if (pool) return "pg";
  if (isDevMemoryFallbackAllowed()) return "mem";
  throw new Error("DATABASE_NOT_CONFIGURED: PostgreSQL (DATABASE_URL) no est\xE1 configurada en producci\xF3n.");
}
var db = {
  resetMemoryStoreForTests() {
    mem = createEmptyMemoryStore();
  },
  async checkHealth() {
    const mode = getPersistenceBackendMode();
    if (mode === "postgresql") {
      const pool = getPgPool();
      const t0 = Date.now();
      try {
        await pool.query("SELECT 1");
        let pgvectorAvailable = false;
        try {
          const ext = await pool.query(
            "SELECT EXISTS(SELECT 1 FROM pg_extension WHERE extname = 'vector') AS exists"
          );
          pgvectorAvailable = Boolean(ext.rows[0]?.exists);
        } catch {
          pgvectorAvailable = false;
        }
        return {
          ok: true,
          mode: "postgresql",
          persistent: true,
          pgvectorAvailable,
          latencyMs: Date.now() - t0
        };
      } catch (err) {
        return {
          ok: false,
          mode: "postgresql",
          persistent: true,
          pgvectorAvailable: false,
          latencyMs: Date.now() - t0,
          error: err instanceof Error ? err.message : "Error conectando a PostgreSQL."
        };
      }
    }
    if (mode === "dev-memory-non-persistent") {
      return {
        ok: true,
        mode: "dev-memory-non-persistent",
        persistent: false,
        pgvectorAvailable: false,
        warning: "Almacenamiento temporal en memoria para desarrollo/pruebas sin PostgreSQL. Los datos se pierden al reiniciar."
      };
    }
    return {
      ok: false,
      mode: "unconfigured",
      persistent: false,
      pgvectorAvailable: false,
      error: "DATABASE_URL no configurada en entorno de producci\xF3n."
    };
  },
  // --- Auth: Users, Tenants, Memberships, Sessions ---
  async findUserByEmail(email) {
    const normalized = email.trim().toLowerCase();
    const kind = assertStoreAvailable();
    if (kind === "mem") {
      const id = mem.usersByEmail.get(normalized);
      return id ? mem.users.get(id) || null : null;
    }
    const pool = getPgPool();
    const res = await pool.query(
      "SELECT id, email, full_name, matricula, password_hash, is_active, created_at, updated_at FROM users WHERE email = $1 LIMIT 1",
      [normalized]
    );
    const row = res.rows[0];
    if (!row) return null;
    return {
      id: row.id,
      email: row.email,
      fullName: row.full_name,
      matricula: row.matricula,
      passwordHash: row.password_hash,
      isActive: row.is_active,
      createdAt: new Date(row.created_at).toISOString(),
      updatedAt: new Date(row.updated_at).toISOString()
    };
  },
  async findUserById(userId) {
    const kind = assertStoreAvailable();
    if (kind === "mem") {
      return mem.users.get(userId) || null;
    }
    const pool = getPgPool();
    const res = await pool.query(
      "SELECT id, email, full_name, matricula, password_hash, is_active, created_at, updated_at FROM users WHERE id = $1 LIMIT 1",
      [userId]
    );
    const row = res.rows[0];
    if (!row) return null;
    return {
      id: row.id,
      email: row.email,
      fullName: row.full_name,
      matricula: row.matricula,
      passwordHash: row.password_hash,
      isActive: row.is_active,
      createdAt: new Date(row.created_at).toISOString(),
      updatedAt: new Date(row.updated_at).toISOString()
    };
  },
  async createUserWithTenant(params) {
    const now = (/* @__PURE__ */ new Date()).toISOString();
    const normalizedEmail = params.email.trim().toLowerCase();
    const userId = crypto.randomUUID();
    const tenantId = crypto.randomUUID();
    const membershipId = crypto.randomUUID();
    const baseSlug = params.organizationName.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "").slice(0, 40) || "estudio";
    const slug = `${baseSlug}-${tenantId.slice(0, 8)}`;
    const user = {
      id: userId,
      email: normalizedEmail,
      fullName: params.fullName.trim(),
      matricula: (params.matricula || "").trim(),
      passwordHash: params.passwordHash,
      isActive: true,
      createdAt: now,
      updatedAt: now
    };
    const tenant = {
      id: tenantId,
      name: params.organizationName.trim(),
      slug,
      plan: "free_selfhost",
      createdAt: now
    };
    const membership = {
      id: membershipId,
      userId,
      tenantId,
      role: params.role || "owner",
      createdAt: now
    };
    const kind = assertStoreAvailable();
    if (kind === "mem") {
      if (mem.usersByEmail.has(normalizedEmail)) {
        throw new Error("EMAIL_ALREADY_EXISTS");
      }
      mem.users.set(userId, user);
      mem.usersByEmail.set(normalizedEmail, userId);
      mem.tenants.set(tenantId, tenant);
      mem.memberships.push(membership);
      return { user, tenant, membership };
    }
    const pool = getPgPool();
    const client = await pool.connect();
    try {
      await client.query("BEGIN");
      await client.query(
        "INSERT INTO users (id, email, full_name, matricula, password_hash, is_active, created_at, updated_at) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)",
        [user.id, user.email, user.fullName, user.matricula, user.passwordHash, true, now, now]
      );
      await client.query(
        "INSERT INTO tenants (id, name, slug, plan, created_at) VALUES ($1, $2, $3, $4, $5)",
        [tenant.id, tenant.name, tenant.slug, tenant.plan, now]
      );
      await client.query(
        "INSERT INTO memberships (id, user_id, tenant_id, role, created_at) VALUES ($1, $2, $3, $4, $5)",
        [membership.id, user.id, tenant.id, membership.role, now]
      );
      await client.query("COMMIT");
      return { user, tenant, membership };
    } catch (err) {
      await client.query("ROLLBACK").catch(() => {
      });
      if (typeof err === "object" && err !== null && err.code === "23505") {
        throw new Error("EMAIL_ALREADY_EXISTS");
      }
      throw err;
    } finally {
      client.release();
    }
  },
  async createUserInExistingTenant(params) {
    const now = (/* @__PURE__ */ new Date()).toISOString();
    const normalizedEmail = params.email.trim().toLowerCase();
    const userId = crypto.randomUUID();
    const membershipId = crypto.randomUUID();
    const user = {
      id: userId,
      email: normalizedEmail,
      fullName: params.fullName.trim(),
      matricula: (params.matricula || "").trim(),
      passwordHash: params.passwordHash,
      isActive: true,
      createdAt: now,
      updatedAt: now
    };
    const membership = {
      id: membershipId,
      userId,
      tenantId: params.tenantId,
      role: params.role,
      createdAt: now
    };
    const kind = assertStoreAvailable();
    if (kind === "mem") {
      if (mem.usersByEmail.has(normalizedEmail)) throw new Error("EMAIL_ALREADY_EXISTS");
      if (!mem.tenants.has(params.tenantId)) throw new Error("TENANT_NOT_FOUND");
      mem.users.set(userId, user);
      mem.usersByEmail.set(normalizedEmail, userId);
      mem.memberships.push(membership);
      return { user, membership };
    }
    const pool = getPgPool();
    const client = await pool.connect();
    try {
      await client.query("BEGIN");
      await client.query(
        "INSERT INTO users (id, email, full_name, matricula, password_hash, is_active, created_at, updated_at) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)",
        [user.id, user.email, user.fullName, user.matricula, user.passwordHash, true, now, now]
      );
      await client.query(
        "INSERT INTO memberships (id, user_id, tenant_id, role, created_at) VALUES ($1, $2, $3, $4, $5)",
        [membership.id, user.id, params.tenantId, membership.role, now]
      );
      await client.query("COMMIT");
      return { user, membership };
    } catch (err) {
      await client.query("ROLLBACK").catch(() => {
      });
      if (typeof err === "object" && err !== null && err.code === "23505") {
        throw new Error("EMAIL_ALREADY_EXISTS");
      }
      throw err;
    } finally {
      client.release();
    }
  },
  async getPrimaryMembershipForUser(userId) {
    const kind = assertStoreAvailable();
    if (kind === "mem") {
      const m = mem.memberships.find((row) => row.userId === userId);
      if (!m) return null;
      const t = mem.tenants.get(m.tenantId);
      return t ? { membership: m, tenant: t } : null;
    }
    const pool = getPgPool();
    const res = await pool.query(
      `SELECT m.id AS m_id, m.user_id, m.tenant_id, m.role, m.created_at AS m_created_at,
              t.name AS t_name, t.slug AS t_slug, t.plan AS t_plan, t.created_at AS t_created_at
       FROM memberships m
       JOIN tenants t ON t.id = m.tenant_id
       WHERE m.user_id = $1
       ORDER BY m.created_at ASC LIMIT 1`,
      [userId]
    );
    const r = res.rows[0];
    if (!r) return null;
    return {
      membership: {
        id: r.m_id,
        userId: r.user_id,
        tenantId: r.tenant_id,
        role: r.role,
        createdAt: new Date(r.m_created_at).toISOString()
      },
      tenant: {
        id: r.tenant_id,
        name: r.t_name,
        slug: r.t_slug,
        plan: r.t_plan,
        createdAt: new Date(r.t_created_at).toISOString()
      }
    };
  },
  async listTenantMembers(tenantId) {
    const kind = assertStoreAvailable();
    if (kind === "mem") {
      return mem.memberships.filter((m) => m.tenantId === tenantId).map((m) => {
        const u = mem.users.get(m.userId);
        return {
          userId: m.userId,
          email: u?.email || "",
          fullName: u?.fullName || "",
          matricula: u?.matricula || "",
          role: m.role,
          createdAt: m.createdAt
        };
      });
    }
    const pool = getPgPool();
    const res = await pool.query(
      `SELECT u.id, u.email, u.full_name, u.matricula, m.role, m.created_at
       FROM memberships m JOIN users u ON u.id = m.user_id
       WHERE m.tenant_id = $1 ORDER BY m.created_at ASC`,
      [tenantId]
    );
    return res.rows.map((r) => ({
      userId: r.id,
      email: r.email,
      fullName: r.full_name,
      matricula: r.matricula,
      role: r.role,
      createdAt: new Date(r.created_at).toISOString()
    }));
  },
  async createSession(params) {
    const session = {
      id: crypto.randomUUID(),
      tokenHash: params.tokenHash,
      userId: params.userId,
      tenantId: params.tenantId,
      csrfToken: params.csrfToken,
      ipAddress: params.ipAddress,
      userAgent: params.userAgent,
      expiresAt: params.expiresAt,
      revokedAt: null,
      createdAt: (/* @__PURE__ */ new Date()).toISOString()
    };
    const kind = assertStoreAvailable();
    if (kind === "mem") {
      mem.sessions.set(session.id, session);
      mem.sessionsByTokenHash.set(session.tokenHash, session.id);
      return session;
    }
    const pool = getPgPool();
    await pool.query(
      `INSERT INTO sessions (id, token_hash, user_id, tenant_id, csrf_token, ip_address, user_agent, expires_at, created_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
      [
        session.id,
        session.tokenHash,
        session.userId,
        session.tenantId,
        session.csrfToken,
        session.ipAddress || null,
        session.userAgent || null,
        session.expiresAt,
        session.createdAt
      ]
    );
    return session;
  },
  async findActiveSessionByTokenHash(tokenHash) {
    const kind = assertStoreAvailable();
    const nowMs = Date.now();
    if (kind === "mem") {
      const sid = mem.sessionsByTokenHash.get(tokenHash);
      if (!sid) return null;
      const session = mem.sessions.get(sid);
      if (!session || session.revokedAt || new Date(session.expiresAt).getTime() <= nowMs) {
        return null;
      }
      const user = mem.users.get(session.userId);
      const tenant = mem.tenants.get(session.tenantId);
      const membership = mem.memberships.find(
        (m) => m.userId === session.userId && m.tenantId === session.tenantId
      );
      if (!user || !user.isActive || !tenant || !membership) return null;
      return { session, user, tenant, role: membership.role };
    }
    const pool = getPgPool();
    const res = await pool.query(
      `SELECT s.id AS s_id, s.token_hash, s.user_id, s.tenant_id, s.csrf_token, s.expires_at, s.revoked_at, s.created_at AS s_created_at,
              u.email, u.full_name, u.matricula, u.password_hash, u.is_active, u.created_at AS u_created_at, u.updated_at AS u_updated_at,
              t.name AS t_name, t.slug AS t_slug, t.plan AS t_plan, t.created_at AS t_created_at,
              m.role
       FROM sessions s
       JOIN users u ON u.id = s.user_id
       JOIN tenants t ON t.id = s.tenant_id
       JOIN memberships m ON m.user_id = s.user_id AND m.tenant_id = s.tenant_id
       WHERE s.token_hash = $1 AND s.revoked_at IS NULL AND s.expires_at > NOW() AND u.is_active = TRUE
       LIMIT 1`,
      [tokenHash]
    );
    const r = res.rows[0];
    if (!r) return null;
    return {
      session: {
        id: r.s_id,
        tokenHash: r.token_hash,
        userId: r.user_id,
        tenantId: r.tenant_id,
        csrfToken: r.csrf_token,
        expiresAt: new Date(r.expires_at).toISOString(),
        revokedAt: null,
        createdAt: new Date(r.s_created_at).toISOString()
      },
      user: {
        id: r.user_id,
        email: r.email,
        fullName: r.full_name,
        matricula: r.matricula,
        passwordHash: r.password_hash,
        isActive: r.is_active,
        createdAt: new Date(r.u_created_at).toISOString(),
        updatedAt: new Date(r.u_updated_at).toISOString()
      },
      tenant: {
        id: r.tenant_id,
        name: r.t_name,
        slug: r.t_slug,
        plan: r.t_plan,
        createdAt: new Date(r.t_created_at).toISOString()
      },
      role: r.role
    };
  },
  async revokeSessionByTokenHash(tokenHash) {
    const kind = assertStoreAvailable();
    const now = (/* @__PURE__ */ new Date()).toISOString();
    if (kind === "mem") {
      const sid = mem.sessionsByTokenHash.get(tokenHash);
      if (sid) {
        const s = mem.sessions.get(sid);
        if (s) s.revokedAt = now;
      }
      return;
    }
    const pool = getPgPool();
    await pool.query("UPDATE sessions SET revoked_at = NOW() WHERE token_hash = $1", [tokenHash]);
  },
  async checkAndIncrementAuthAttempt(scopeKey, maxAttempts = 8, windowMs = 15 * 6e4, lockMs = 15 * 6e4) {
    const kind = assertStoreAvailable();
    const now = Date.now();
    if (kind === "mem") {
      const row = mem.authRateLimits.get(scopeKey);
      if (row?.lockedUntil && new Date(row.lockedUntil).getTime() > now) {
        return {
          allowed: false,
          retryAfterSeconds: Math.max(1, Math.ceil((new Date(row.lockedUntil).getTime() - now) / 1e3))
        };
      }
      const freshWindow2 = !row || now - new Date(row.windowStartedAt).getTime() > windowMs;
      const attemptCount2 = freshWindow2 ? 1 : row.attemptCount + 1;
      const lockedUntil2 = attemptCount2 >= maxAttempts ? new Date(now + lockMs).toISOString() : null;
      mem.authRateLimits.set(scopeKey, {
        scopeKey,
        attemptCount: attemptCount2,
        windowStartedAt: freshWindow2 ? new Date(now).toISOString() : row.windowStartedAt,
        lockedUntil: lockedUntil2
      });
      if (lockedUntil2) {
        return { allowed: false, retryAfterSeconds: Math.ceil(lockMs / 1e3) };
      }
      return { allowed: true };
    }
    const pool = getPgPool();
    const existing = await pool.query(
      "SELECT attempt_count, window_started_at, locked_until FROM auth_rate_limits WHERE scope_key = $1",
      [scopeKey]
    );
    const r = existing.rows[0];
    if (r?.locked_until && new Date(r.locked_until).getTime() > now) {
      return {
        allowed: false,
        retryAfterSeconds: Math.max(1, Math.ceil((new Date(r.locked_until).getTime() - now) / 1e3))
      };
    }
    const freshWindow = !r || now - new Date(r.window_started_at).getTime() > windowMs;
    const attemptCount = freshWindow ? 1 : Number(r.attempt_count) + 1;
    const lockedUntil = attemptCount >= maxAttempts ? new Date(now + lockMs).toISOString() : null;
    await pool.query(
      `INSERT INTO auth_rate_limits (scope_key, attempt_count, window_started_at, locked_until)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (scope_key) DO UPDATE SET
         attempt_count = EXCLUDED.attempt_count,
         window_started_at = EXCLUDED.window_started_at,
         locked_until = EXCLUDED.locked_until`,
      [scopeKey, attemptCount, freshWindow ? new Date(now).toISOString() : r.window_started_at, lockedUntil]
    );
    if (lockedUntil) {
      return { allowed: false, retryAfterSeconds: Math.ceil(lockMs / 1e3) };
    }
    return { allowed: true };
  },
  async clearAuthAttempts(scopeKey) {
    const kind = assertStoreAvailable();
    if (kind === "mem") {
      mem.authRateLimits.delete(scopeKey);
      return;
    }
    const pool = getPgPool();
    await pool.query("DELETE FROM auth_rate_limits WHERE scope_key = $1", [scopeKey]);
  },
  // --- Workspace State Records (strictly scoped by tenantId) ---
  async getWorkspaceRecord(tenantId, recordKey) {
    const kind = assertStoreAvailable();
    if (kind === "mem") {
      const hit = mem.workspaceRecords.get(`${tenantId}:${recordKey}`);
      return hit ? { data: hit.payload, updatedAt: hit.updatedAt } : { data: null, updatedAt: null };
    }
    return withTenantClient(tenantId, async (client) => {
      const res = await client.query(
        "SELECT payload, updated_at FROM workspace_records WHERE tenant_id = $1 AND record_key = $2 LIMIT 1",
        [tenantId, recordKey]
      );
      const row = res.rows[0];
      return row ? { data: row.payload, updatedAt: new Date(row.updated_at).toISOString() } : { data: null, updatedAt: null };
    });
  },
  async upsertWorkspaceRecord(tenantId, recordKey, payload) {
    const now = (/* @__PURE__ */ new Date()).toISOString();
    const kind = assertStoreAvailable();
    if (kind === "mem") {
      mem.workspaceRecords.set(`${tenantId}:${recordKey}`, { payload, updatedAt: now });
      return;
    }
    await withTenantClient(tenantId, async (client) => {
      await client.query(
        `INSERT INTO workspace_records (id, tenant_id, record_key, payload, updated_at)
         VALUES ($1, $2, $3, $4::jsonb, $5)
         ON CONFLICT (tenant_id, record_key) DO UPDATE SET
           payload = EXCLUDED.payload,
           updated_at = EXCLUDED.updated_at`,
        [crypto.randomUUID(), tenantId, recordKey, JSON.stringify(payload ?? null), now]
      );
      if (recordKey === "expedientes" && Array.isArray(payload)) {
        await client.query("DELETE FROM cases WHERE tenant_id = $1", [tenantId]);
        for (const item of payload.slice(0, 200)) {
          if (item && typeof item === "object") {
            const c = item;
            await client.query(
              `INSERT INTO cases (id, tenant_id, expediente_code, caratula, juzgado, fuero, estado, notas_memoria, updated_at)
               VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
              [
                String(c.id || crypto.randomUUID()),
                tenantId,
                String(c.expediente || "S/N").slice(0, 120),
                String(c.caratula || "Sin car\xE1tula").slice(0, 300),
                String(c.juzgado || "").slice(0, 200),
                String(c.fuero || "Civil").slice(0, 80),
                String(c.estado || "En tr\xE1mite").slice(0, 80),
                String(c.notasMemoria || "").slice(0, 5e3),
                now
              ]
            );
          }
        }
      } else if (recordKey === "clientes" && Array.isArray(payload)) {
        await client.query("DELETE FROM clients WHERE tenant_id = $1", [tenantId]);
        for (const item of payload.slice(0, 200)) {
          if (item && typeof item === "object") {
            const c = item;
            await client.query(
              `INSERT INTO clients (id, tenant_id, nombre, tipo, documento, contacto, area, estado)
               VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
              [
                String(c.id || crypto.randomUUID()),
                tenantId,
                String(c.nombre || "Cliente").slice(0, 200),
                String(c.tipo || "Persona F\xEDsica").slice(0, 60),
                String(c.documento || "").slice(0, 80),
                String(c.contacto || "").slice(0, 120),
                String(c.area || "Civil").slice(0, 80),
                String(c.estado || "Activo").slice(0, 60)
              ]
            );
          }
        }
      } else if (recordKey === "tasks" && Array.isArray(payload)) {
        await client.query("DELETE FROM tasks WHERE tenant_id = $1", [tenantId]);
        for (const item of payload.slice(0, 300)) {
          if (item && typeof item === "object") {
            const t = item;
            await client.query(
              `INSERT INTO tasks (id, tenant_id, expediente_ref, titulo, vencimiento, completada)
               VALUES ($1, $2, $3, $4, $5, $6)`,
              [
                String(t.id || crypto.randomUUID()),
                tenantId,
                String(t.expedienteRef || "").slice(0, 120),
                String(t.titulo || "Tarea").slice(0, 300),
                String(t.vencimiento || "").slice(0, 60),
                Boolean(t.completada)
              ]
            );
          }
        }
      }
    });
  },
  async deleteWorkspaceRecord(tenantId, recordKey) {
    const kind = assertStoreAvailable();
    if (kind === "mem") {
      return mem.workspaceRecords.delete(`${tenantId}:${recordKey}`);
    }
    return withTenantClient(tenantId, async (client) => {
      const res = await client.query(
        "DELETE FROM workspace_records WHERE tenant_id = $1 AND record_key = $2",
        [tenantId, recordKey]
      );
      return (res.rowCount || 0) > 0;
    });
  },
  // --- Private Documents, Pages, Chunks & Ingestion Jobs ---
  async upsertPrivateDocumentWithChunks(params) {
    const kind = assertStoreAvailable();
    if (kind === "mem") {
      mem.privateDocuments.set(params.document.docId, params.document);
      mem.documentPages = mem.documentPages.filter(
        (p) => !(p.tenantId === params.document.tenantId && p.documentId === params.document.docId)
      );
      mem.documentPages.push(...params.pages);
      mem.documentChunks = mem.documentChunks.filter(
        (c) => !(c.tenantId === params.document.tenantId && c.docId === params.document.docId)
      );
      mem.documentChunks.push(...params.chunks);
      return;
    }
    await withTenantClient(params.document.tenantId, async (client) => {
      await client.query("DELETE FROM document_chunks WHERE tenant_id = $1 AND document_id = $2", [
        params.document.tenantId,
        params.document.docId
      ]);
      await client.query("DELETE FROM document_pages WHERE tenant_id = $1 AND document_id = $2", [
        params.document.tenantId,
        params.document.docId
      ]);
      await client.query(
        `INSERT INTO private_documents (id, tenant_id, doc_name, doc_type, expediente_ref, mime_type, byte_size, storage_key, sha256, summary, ocr_method, ocr_confidence, page_count, chunk_count, char_count, indexed_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16)
         ON CONFLICT (id) DO UPDATE SET
           doc_name = EXCLUDED.doc_name,
           doc_type = EXCLUDED.doc_type,
           expediente_ref = EXCLUDED.expediente_ref,
           mime_type = EXCLUDED.mime_type,
           byte_size = EXCLUDED.byte_size,
           storage_key = EXCLUDED.storage_key,
           sha256 = EXCLUDED.sha256,
           summary = EXCLUDED.summary,
           ocr_method = EXCLUDED.ocr_method,
           ocr_confidence = EXCLUDED.ocr_confidence,
           page_count = EXCLUDED.page_count,
           chunk_count = EXCLUDED.chunk_count,
           char_count = EXCLUDED.char_count,
           indexed_at = EXCLUDED.indexed_at`,
        [
          params.document.docId,
          params.document.tenantId,
          params.document.docName,
          params.document.docType,
          params.document.expedienteRef,
          params.document.mimeType,
          params.document.byteSize,
          params.document.storageKey || null,
          params.document.sha256 || null,
          params.document.summary || null,
          params.document.ocrMethod,
          params.document.ocrConfidence ?? null,
          params.document.pageCount,
          params.document.chunkCount,
          params.document.charCount,
          params.document.indexedAt
        ]
      );
      for (const page of params.pages) {
        await client.query(
          `INSERT INTO document_pages (id, tenant_id, document_id, page_number, extraction_method, confidence, text_content)
           VALUES ($1, $2, $3, $4, $5, $6, $7)`,
          [
            page.id,
            page.tenantId,
            page.documentId,
            page.pageNumber,
            page.extractionMethod,
            page.confidence ?? null,
            page.textContent
          ]
        );
      }
      for (const chunk of params.chunks) {
        await client.query(
          `INSERT INTO document_chunks (id, tenant_id, document_id, doc_name, doc_type, expediente_ref, page_estimate, chunk_index, text_content, sha256, embedding_json, indexed_at)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11::jsonb, $12)`,
          [
            chunk.chunkId,
            chunk.tenantId,
            chunk.docId,
            chunk.docName,
            chunk.docType,
            chunk.expedienteRef,
            chunk.pageEstimate,
            chunk.chunkIndex,
            chunk.text,
            chunk.sha256 || null,
            chunk.embedding ? JSON.stringify(chunk.embedding) : null,
            chunk.indexedAt
          ]
        );
      }
    });
  },
  async listPrivateDocuments(tenantId) {
    const kind = assertStoreAvailable();
    if (kind === "mem") {
      return Array.from(mem.privateDocuments.values()).filter((d) => d.tenantId === tenantId).sort((a, b) => b.indexedAt.localeCompare(a.indexedAt));
    }
    return withTenantClient(tenantId, async (client) => {
      const res = await client.query(
        `SELECT id, tenant_id, doc_name, doc_type, expediente_ref, mime_type, byte_size, storage_key, sha256, summary, ocr_method, ocr_confidence, page_count, chunk_count, char_count, indexed_at
         FROM private_documents WHERE tenant_id = $1 ORDER BY indexed_at DESC`,
        [tenantId]
      );
      return res.rows.map((r) => ({
        docId: r.id,
        tenantId: r.tenant_id,
        docName: r.doc_name,
        docType: r.doc_type,
        expedienteRef: r.expediente_ref,
        mimeType: r.mime_type,
        byteSize: Number(r.byte_size),
        storageKey: r.storage_key,
        sha256: r.sha256,
        summary: r.summary,
        ocrMethod: r.ocr_method,
        ocrConfidence: r.ocr_confidence !== null ? Number(r.ocr_confidence) : null,
        pageCount: Number(r.page_count),
        chunkCount: Number(r.chunk_count),
        charCount: Number(r.char_count),
        indexedAt: new Date(r.indexed_at).toISOString()
      }));
    });
  },
  async getPrivateDocumentById(tenantId, docId) {
    const kind = assertStoreAvailable();
    if (kind === "mem") {
      const d = mem.privateDocuments.get(docId);
      return d && d.tenantId === tenantId ? d : null;
    }
    return withTenantClient(tenantId, async (client) => {
      const res = await client.query(
        `SELECT id, tenant_id, doc_name, doc_type, expediente_ref, mime_type, byte_size, storage_key, sha256, summary, ocr_method, ocr_confidence, page_count, chunk_count, char_count, indexed_at
         FROM private_documents WHERE tenant_id = $1 AND id = $2 LIMIT 1`,
        [tenantId, docId]
      );
      const r = res.rows[0];
      if (!r) return null;
      return {
        docId: r.id,
        tenantId: r.tenant_id,
        docName: r.doc_name,
        docType: r.doc_type,
        expedienteRef: r.expediente_ref,
        mimeType: r.mime_type,
        byteSize: Number(r.byte_size),
        storageKey: r.storage_key,
        sha256: r.sha256,
        summary: r.summary,
        ocrMethod: r.ocr_method,
        ocrConfidence: r.ocr_confidence !== null ? Number(r.ocr_confidence) : null,
        pageCount: Number(r.page_count),
        chunkCount: Number(r.chunk_count),
        charCount: Number(r.char_count),
        indexedAt: new Date(r.indexed_at).toISOString()
      };
    });
  },
  async deletePrivateDocument(tenantId, docId) {
    const existing = await this.getPrivateDocumentById(tenantId, docId);
    if (!existing) return null;
    const kind = assertStoreAvailable();
    if (kind === "mem") {
      mem.privateDocuments.delete(docId);
      mem.documentPages = mem.documentPages.filter(
        (p) => !(p.tenantId === tenantId && p.documentId === docId)
      );
      mem.documentChunks = mem.documentChunks.filter(
        (c) => !(c.tenantId === tenantId && c.docId === docId)
      );
      return existing;
    }
    await withTenantClient(tenantId, async (client) => {
      await client.query("DELETE FROM private_documents WHERE tenant_id = $1 AND id = $2", [
        tenantId,
        docId
      ]);
    });
    return existing;
  },
  async listTenantDocumentChunks(params) {
    const kind = assertStoreAvailable();
    if (kind === "mem") {
      return mem.documentChunks.filter((c) => {
        if (c.tenantId !== params.tenantId) return false;
        if (params.docId && c.docId !== params.docId) return false;
        if (params.expedienteRef && params.expedienteRef.toLowerCase() !== "sin vincular" && c.expedienteRef.toLowerCase() !== params.expedienteRef.toLowerCase()) {
          return false;
        }
        return true;
      });
    }
    return withTenantClient(params.tenantId, async (client) => {
      const clauses = ["tenant_id = $1"];
      const values = [params.tenantId];
      if (params.docId) {
        values.push(params.docId);
        clauses.push(`document_id = $${values.length}`);
      }
      if (params.expedienteRef && params.expedienteRef.toLowerCase() !== "sin vincular") {
        values.push(params.expedienteRef.toLowerCase());
        clauses.push(`LOWER(expediente_ref) = $${values.length}`);
      }
      const res = await client.query(
        `SELECT id, tenant_id, document_id, doc_name, doc_type, expediente_ref, page_estimate, chunk_index, text_content, sha256, embedding_json, indexed_at
         FROM document_chunks WHERE ${clauses.join(" AND ")} ORDER BY chunk_index ASC LIMIT 500`,
        values
      );
      return res.rows.map((r) => ({
        chunkId: r.id,
        tenantId: r.tenant_id,
        docId: r.document_id,
        docName: r.doc_name,
        docType: r.doc_type,
        expedienteRef: r.expediente_ref,
        pageEstimate: Number(r.page_estimate),
        chunkIndex: Number(r.chunk_index),
        text: r.text_content,
        sha256: r.sha256,
        embedding: Array.isArray(r.embedding_json) ? r.embedding_json : null,
        indexedAt: new Date(r.indexed_at).toISOString()
      }));
    });
  },
  async createIngestionJob(job) {
    const kind = assertStoreAvailable();
    if (kind === "mem") {
      mem.ingestionJobs.set(job.id, job);
      return;
    }
    await withTenantClient(job.tenantId, async (client) => {
      await client.query(
        `INSERT INTO ingestion_jobs (id, tenant_id, document_id, file_name, status, ocr_method, pages_processed, error_message, created_at, updated_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
        [
          job.id,
          job.tenantId,
          job.documentId || null,
          job.fileName,
          job.status,
          job.ocrMethod || null,
          job.pagesProcessed,
          job.errorMessage || null,
          job.createdAt,
          job.updatedAt
        ]
      );
    });
  },
  async updateIngestionJob(tenantId, jobId, patch) {
    const now = (/* @__PURE__ */ new Date()).toISOString();
    const kind = assertStoreAvailable();
    if (kind === "mem") {
      const existing = mem.ingestionJobs.get(jobId);
      if (existing && existing.tenantId === tenantId) {
        mem.ingestionJobs.set(jobId, { ...existing, ...patch, updatedAt: now });
      }
      return;
    }
    await withTenantClient(tenantId, async (client) => {
      await client.query(
        `UPDATE ingestion_jobs
         SET status = COALESCE($3, status),
             document_id = COALESCE($4, document_id),
             ocr_method = COALESCE($5, ocr_method),
             pages_processed = COALESCE($6, pages_processed),
             error_message = COALESCE($7, error_message),
             updated_at = $8
         WHERE tenant_id = $1 AND id = $2`,
        [
          tenantId,
          jobId,
          patch.status ?? null,
          patch.documentId ?? null,
          patch.ocrMethod ?? null,
          patch.pagesProcessed ?? null,
          patch.errorMessage ?? null,
          now
        ]
      );
    });
  },
  async getIngestionJob(tenantId, jobId) {
    const kind = assertStoreAvailable();
    if (kind === "mem") {
      const j = mem.ingestionJobs.get(jobId);
      return j && j.tenantId === tenantId ? j : null;
    }
    return withTenantClient(tenantId, async (client) => {
      const res = await client.query(
        `SELECT id, tenant_id, document_id, file_name, status, ocr_method, pages_processed, error_message, created_at, updated_at
         FROM ingestion_jobs WHERE tenant_id = $1 AND id = $2 LIMIT 1`,
        [tenantId, jobId]
      );
      const r = res.rows[0];
      if (!r) return null;
      return {
        id: r.id,
        tenantId: r.tenant_id,
        documentId: r.document_id,
        fileName: r.file_name,
        status: r.status,
        ocrMethod: r.ocr_method,
        pagesProcessed: Number(r.pages_processed),
        errorMessage: r.error_message,
        createdAt: new Date(r.created_at).toISOString(),
        updatedAt: new Date(r.updated_at).toISOString()
      };
    });
  },
  // --- Audit Trail, Human Reviews, Breach Incidents, AI Executions ---
  async insertAuditTrail(entry) {
    const kind = assertStoreAvailable();
    if (kind === "mem") {
      mem.auditTrail.unshift(entry);
      if (mem.auditTrail.length > 500) mem.auditTrail = mem.auditTrail.slice(0, 500);
      return;
    }
    await withTenantClient(entry.workspaceId, async (client) => {
      await client.query(
        `INSERT INTO audit_trail (id, tenant_id, actor, action, category, materia, agents_invoked, expediente_ref, sources_used, verification_status, summary, created_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb, $8, $9::jsonb, $10, $11, $12)`,
        [
          entry.id,
          entry.workspaceId,
          entry.actor,
          entry.action,
          entry.category,
          entry.materia,
          JSON.stringify(entry.agentsInvoked),
          entry.expedienteRef || null,
          JSON.stringify(entry.sourcesUsed),
          entry.verificationStatus,
          entry.summary,
          entry.timestamp
        ]
      );
    });
  },
  async queryAuditTrail(tenantId, filters) {
    const limit = Math.min(200, Math.max(1, filters?.limit || 80));
    const kind = assertStoreAvailable();
    if (kind === "mem") {
      let items = mem.auditTrail.filter((e) => e.workspaceId === tenantId);
      if (filters?.category && filters.category !== "todas") {
        items = items.filter((e) => e.category === filters.category);
      }
      if (filters?.materia && filters.materia !== "Todas") {
        items = items.filter((e) => e.materia.toLowerCase() === filters.materia?.toLowerCase());
      }
      return items.slice(0, limit);
    }
    return withTenantClient(tenantId, async (client) => {
      const clauses = ["tenant_id = $1"];
      const vals = [tenantId];
      if (filters?.category && filters.category !== "todas") {
        vals.push(filters.category);
        clauses.push(`category = $${vals.length}`);
      }
      if (filters?.materia && filters.materia !== "Todas") {
        vals.push(filters.materia.toLowerCase());
        clauses.push(`LOWER(materia) = $${vals.length}`);
      }
      vals.push(limit);
      const res = await client.query(
        `SELECT id, created_at, tenant_id, actor, action, category, materia, agents_invoked, expediente_ref, sources_used, verification_status, summary
         FROM audit_trail WHERE ${clauses.join(" AND ")} ORDER BY created_at DESC LIMIT $${vals.length}`,
        vals
      );
      return res.rows.map((r) => ({
        id: r.id,
        timestamp: new Date(r.created_at).toISOString(),
        workspaceId: r.tenant_id,
        actor: r.actor,
        action: r.action,
        category: r.category,
        materia: r.materia,
        agentsInvoked: Array.isArray(r.agents_invoked) ? r.agents_invoked : [],
        expedienteRef: r.expediente_ref || void 0,
        sourcesUsed: Array.isArray(r.sources_used) ? r.sources_used : [],
        verificationStatus: r.verification_status,
        summary: r.summary
      }));
    });
  },
  async insertHumanReview(item) {
    const kind = assertStoreAvailable();
    if (kind === "mem") {
      mem.humanReviews.set(item.id, item);
      return;
    }
    await withTenantClient(item.workspaceId, async (client) => {
      await client.query(
        `INSERT INTO human_reviews (id, tenant_id, title, doc_type, materia, expediente_ref, source_agent, risk_level, content_preview, validation_warnings, status, reviewer_user_id, reviewer_name, reviewer_matricula, decision_notes, created_at, updated_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10::jsonb, $11, $12, $13, $14, $15, $16, $17)`,
        [
          item.id,
          item.workspaceId,
          item.title,
          item.docType,
          item.materia,
          item.expedienteRef || null,
          item.sourceAgent,
          item.riskLevel,
          item.contentPreview,
          JSON.stringify(item.validationWarnings),
          item.status,
          item.reviewerUserId || null,
          item.reviewerName || null,
          item.reviewerMatricula || null,
          item.decisionNotes || null,
          item.createdAt,
          item.updatedAt
        ]
      );
    });
  },
  async listHumanReviews(tenantId) {
    const kind = assertStoreAvailable();
    if (kind === "mem") {
      return Array.from(mem.humanReviews.values()).filter((r) => r.workspaceId === tenantId).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    }
    return withTenantClient(tenantId, async (client) => {
      const res = await client.query(
        `SELECT id, tenant_id, title, doc_type, materia, expediente_ref, source_agent, risk_level, content_preview, validation_warnings, status, reviewer_user_id, reviewer_name, reviewer_matricula, decision_notes, created_at, updated_at
         FROM human_reviews WHERE tenant_id = $1 ORDER BY updated_at DESC LIMIT 120`,
        [tenantId]
      );
      return res.rows.map((r) => ({
        id: r.id,
        workspaceId: r.tenant_id,
        title: r.title,
        docType: r.doc_type,
        materia: r.materia,
        expedienteRef: r.expediente_ref || void 0,
        sourceAgent: r.source_agent,
        riskLevel: r.risk_level,
        contentPreview: r.content_preview,
        validationWarnings: Array.isArray(r.validation_warnings) ? r.validation_warnings : [],
        status: r.status,
        reviewerUserId: r.reviewer_user_id || void 0,
        reviewerName: r.reviewer_name || void 0,
        reviewerMatricula: r.reviewer_matricula || void 0,
        decisionNotes: r.decision_notes || void 0,
        createdAt: new Date(r.created_at).toISOString(),
        updatedAt: new Date(r.updated_at).toISOString()
      }));
    });
  },
  async getHumanReviewById(tenantId, id) {
    const kind = assertStoreAvailable();
    if (kind === "mem") {
      const r = mem.humanReviews.get(id);
      return r && r.workspaceId === tenantId ? r : null;
    }
    return withTenantClient(tenantId, async (client) => {
      const res = await client.query(
        `SELECT id, tenant_id, title, doc_type, materia, expediente_ref, source_agent, risk_level, content_preview, validation_warnings, status, reviewer_user_id, reviewer_name, reviewer_matricula, decision_notes, created_at, updated_at
         FROM human_reviews WHERE tenant_id = $1 AND id = $2 LIMIT 1`,
        [tenantId, id]
      );
      const r = res.rows[0];
      if (!r) return null;
      return {
        id: r.id,
        workspaceId: r.tenant_id,
        title: r.title,
        docType: r.doc_type,
        materia: r.materia,
        expedienteRef: r.expediente_ref || void 0,
        sourceAgent: r.source_agent,
        riskLevel: r.risk_level,
        contentPreview: r.content_preview,
        validationWarnings: Array.isArray(r.validation_warnings) ? r.validation_warnings : [],
        status: r.status,
        reviewerUserId: r.reviewer_user_id || void 0,
        reviewerName: r.reviewer_name || void 0,
        reviewerMatricula: r.reviewer_matricula || void 0,
        decisionNotes: r.decision_notes || void 0,
        createdAt: new Date(r.created_at).toISOString(),
        updatedAt: new Date(r.updated_at).toISOString()
      };
    });
  },
  async updateHumanReviewDecision(tenantId, id, decision) {
    const now = (/* @__PURE__ */ new Date()).toISOString();
    const kind = assertStoreAvailable();
    if (kind === "mem") {
      const target = mem.humanReviews.get(id);
      if (!target || target.workspaceId !== tenantId) return null;
      target.status = decision.status;
      target.reviewerUserId = decision.reviewerUserId;
      target.reviewerName = decision.reviewerName;
      target.reviewerMatricula = decision.reviewerMatricula;
      target.decisionNotes = decision.decisionNotes;
      target.updatedAt = now;
      return target;
    }
    return withTenantClient(tenantId, async (client) => {
      const res = await client.query(
        `UPDATE human_reviews
         SET status = $3, reviewer_user_id = $4, reviewer_name = $5, reviewer_matricula = $6, decision_notes = $7, updated_at = $8
         WHERE tenant_id = $1 AND id = $2
         RETURNING id, tenant_id, title, doc_type, materia, expediente_ref, source_agent, risk_level, content_preview, validation_warnings, status, reviewer_user_id, reviewer_name, reviewer_matricula, decision_notes, created_at, updated_at`,
        [
          tenantId,
          id,
          decision.status,
          decision.reviewerUserId || null,
          decision.reviewerName,
          decision.reviewerMatricula || null,
          decision.decisionNotes || null,
          now
        ]
      );
      const r = res.rows[0];
      if (!r) return null;
      return {
        id: r.id,
        workspaceId: r.tenant_id,
        title: r.title,
        docType: r.doc_type,
        materia: r.materia,
        expedienteRef: r.expediente_ref || void 0,
        sourceAgent: r.source_agent,
        riskLevel: r.risk_level,
        contentPreview: r.content_preview,
        validationWarnings: Array.isArray(r.validation_warnings) ? r.validation_warnings : [],
        status: r.status,
        reviewerUserId: r.reviewer_user_id || void 0,
        reviewerName: r.reviewer_name || void 0,
        reviewerMatricula: r.reviewer_matricula || void 0,
        decisionNotes: r.decision_notes || void 0,
        createdAt: new Date(r.created_at).toISOString(),
        updatedAt: new Date(r.updated_at).toISOString()
      };
    });
  },
  async insertBreachIncident(record) {
    const kind = assertStoreAvailable();
    if (kind === "mem") {
      mem.breachIncidents.unshift(record);
      return;
    }
    await withTenantClient(record.workspaceId, async (client) => {
      await client.query(
        `INSERT INTO breach_incidents (id, tenant_id, title, severity, affected_scope, containment_actions, requires_authority_assessment, status, reported_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
        [
          record.id,
          record.workspaceId,
          record.title,
          record.severity,
          record.affectedScope,
          record.containmentActions,
          record.requiresAuthorityAssessment,
          record.status,
          record.reportedAt
        ]
      );
    });
  },
  async listBreachIncidents(tenantId) {
    const kind = assertStoreAvailable();
    if (kind === "mem") {
      return mem.breachIncidents.filter((i) => i.workspaceId === tenantId);
    }
    return withTenantClient(tenantId, async (client) => {
      const res = await client.query(
        `SELECT id, tenant_id, title, severity, affected_scope, containment_actions, requires_authority_assessment, status, reported_at
         FROM breach_incidents WHERE tenant_id = $1 ORDER BY reported_at DESC LIMIT 100`,
        [tenantId]
      );
      return res.rows.map((r) => ({
        id: r.id,
        workspaceId: r.tenant_id,
        title: r.title,
        severity: r.severity,
        affectedScope: r.affected_scope,
        containmentActions: r.containment_actions,
        requiresAuthorityAssessment: Boolean(r.requires_authority_assessment),
        status: r.status,
        reportedAt: new Date(r.reported_at).toISOString()
      }));
    });
  },
  async recordAiExecution(exec) {
    const item = {
      id: crypto.randomUUID(),
      createdAt: (/* @__PURE__ */ new Date()).toISOString(),
      ...exec
    };
    const kind = assertStoreAvailable();
    if (kind === "mem") {
      mem.aiExecutions.unshift(item);
      if (mem.aiExecutions.length > 300) mem.aiExecutions = mem.aiExecutions.slice(0, 300);
      return;
    }
    const pool = getPgPool();
    await pool.query(
      `INSERT INTO ai_executions (id, tenant_id, provider, model, endpoint, duration_ms, status, error_code, created_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
      [
        item.id,
        item.tenantId,
        item.provider,
        item.model,
        item.endpoint,
        item.durationMs,
        item.status,
        item.errorCode || null,
        item.createdAt
      ]
    );
  },
  // --- Official Normative Registry & Articles ---
  async insertNormativeSourceWithArticles(params) {
    const kind = assertStoreAvailable();
    if (kind === "mem") {
      mem.normativeSources.set(params.source.id, params.source);
      mem.normativeArticles = mem.normativeArticles.filter((a) => a.sourceId !== params.source.id);
      mem.normativeArticles.push(...params.articles);
      return;
    }
    const pool = getPgPool();
    const client = await pool.connect();
    try {
      await client.query("BEGIN");
      await client.query(
        `INSERT INTO normative_sources (id, source_name, url, jurisdiction, doc_type, published_at, consulted_at, version, sha256, verification_status, summary, created_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
         ON CONFLICT (id) DO UPDATE SET
           consulted_at = EXCLUDED.consulted_at,
           version = EXCLUDED.version,
           sha256 = EXCLUDED.sha256,
           verification_status = EXCLUDED.verification_status,
           summary = EXCLUDED.summary`,
        [
          params.source.id,
          params.source.sourceName,
          params.source.url,
          params.source.jurisdiction,
          params.source.docType,
          params.source.publishedAt || null,
          params.source.consultedAt,
          params.source.version,
          params.source.sha256 || null,
          params.source.verificationStatus,
          params.source.summary,
          params.source.createdAt
        ]
      );
      await client.query("DELETE FROM normative_articles WHERE source_id = $1", [params.source.id]);
      for (const art of params.articles) {
        await client.query(
          `INSERT INTO normative_articles (id, source_id, ley, numero, titulo, estado, contenido, url, embedding_json, created_at)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9::jsonb, $10)`,
          [
            art.id,
            art.sourceId,
            art.ley,
            art.numero,
            art.titulo,
            art.estado,
            art.contenido,
            art.url,
            art.embedding ? JSON.stringify(art.embedding) : null,
            art.createdAt
          ]
        );
      }
      await client.query("COMMIT");
    } catch (err) {
      await client.query("ROLLBACK").catch(() => {
      });
      throw err;
    } finally {
      client.release();
    }
  },
  async listNormativeSources() {
    const kind = assertStoreAvailable();
    if (kind === "mem") {
      return Array.from(mem.normativeSources.values()).sort(
        (a, b) => b.consultedAt.localeCompare(a.consultedAt)
      );
    }
    const pool = getPgPool();
    const res = await pool.query(
      "SELECT id, source_name, url, jurisdiction, doc_type, published_at, consulted_at, version, sha256, verification_status, summary, created_at FROM normative_sources ORDER BY consulted_at DESC LIMIT 200"
    );
    return res.rows.map((r) => ({
      id: r.id,
      sourceName: r.source_name,
      url: r.url,
      jurisdiction: r.jurisdiction,
      docType: r.doc_type,
      publishedAt: r.published_at,
      consultedAt: new Date(r.consulted_at).toISOString(),
      version: r.version,
      sha256: r.sha256,
      verificationStatus: r.verification_status,
      summary: r.summary,
      createdAt: new Date(r.created_at).toISOString()
    }));
  },
  async listNormativeArticles() {
    const kind = assertStoreAvailable();
    if (kind === "mem") {
      return mem.normativeArticles;
    }
    const pool = getPgPool();
    const res = await pool.query(
      "SELECT id, source_id, ley, numero, titulo, estado, contenido, url, embedding_json, created_at FROM normative_articles ORDER BY created_at DESC LIMIT 500"
    );
    return res.rows.map((r) => ({
      id: r.id,
      sourceId: r.source_id,
      ley: r.ley,
      numero: r.numero,
      titulo: r.titulo,
      estado: r.estado,
      contenido: r.contenido,
      url: r.url,
      embedding: Array.isArray(r.embedding_json) ? r.embedding_json : null,
      createdAt: new Date(r.created_at).toISOString()
    }));
  }
};

// server/auth.ts
var SESSION_COOKIE_NAME = "lexia_sid";
var SESSION_TTL_HOURS = Math.max(1, Number(process.env.SESSION_TTL_HOURS) || 24);
var runtimeRandomSecret = crypto2.randomBytes(32).toString("hex");
function getSessionSecret() {
  return process.env.SESSION_SECRET?.trim() || runtimeRandomSecret;
}
function isSessionSecretConfigured() {
  return Boolean(process.env.SESSION_SECRET?.trim() && process.env.SESSION_SECRET.trim().length >= 24);
}
async function hashPassword(password) {
  const salt = crypto2.randomBytes(16).toString("hex");
  const derived = await new Promise((resolve, reject) => {
    crypto2.scrypt(password, salt, 64, { N: 16384, r: 8, p: 1 }, (err, key) => {
      if (err) reject(err);
      else resolve(key);
    });
  });
  return `scrypt:16384:8:1:${salt}:${derived.toString("hex")}`;
}
var DUMMY_HASH_SALT = "00112233445566778899aabbccddeeff";
var DUMMY_HASH_HEX = crypto2.scryptSync("dummy-verification-timing-pad", DUMMY_HASH_SALT, 64).toString("hex");
async function verifyPassword(password, storedHash) {
  const parts = storedHash.split(":");
  if (parts.length !== 6 || parts[0] !== "scrypt") {
    return false;
  }
  const N = Number(parts[1]) || 16384;
  const r = Number(parts[2]) || 8;
  const p = Number(parts[3]) || 1;
  const salt = parts[4];
  const expectedBuf = Buffer.from(parts[5], "hex");
  const derived = await new Promise((resolve, reject) => {
    crypto2.scrypt(password, salt, expectedBuf.length, { N, r, p }, (err, key) => {
      if (err) reject(err);
      else resolve(key);
    });
  });
  return crypto2.timingSafeEqual(derived, expectedBuf);
}
async function verifyDummyPasswordTiming(password) {
  await verifyPassword(password, `scrypt:16384:8:1:${DUMMY_HASH_SALT}:${DUMMY_HASH_HEX}`);
}
function hashSessionToken(rawToken) {
  return crypto2.createHmac("sha256", getSessionSecret()).update(rawToken).digest("hex");
}
function extractRawSessionToken(req) {
  const cookieToken = req.cookies?.[SESSION_COOKIE_NAME];
  if (typeof cookieToken === "string" && cookieToken.trim().length >= 32) {
    return cookieToken.trim();
  }
  const authHeader = req.headers.authorization;
  if (typeof authHeader === "string" && authHeader.startsWith("Bearer ")) {
    const bearer = authHeader.slice(7).trim();
    if (bearer.length >= 32) return bearer;
  }
  return null;
}
function resolveCookieOptions(req) {
  const forwardedProto = String(req.headers["x-forwarded-proto"] || "").toLowerCase();
  const isHttps = req.secure || forwardedProto.includes("https");
  const override = process.env.SESSION_COOKIE_SAMESITE?.trim().toLowerCase();
  const sameSite = override === "none" || override === "lax" || override === "strict" ? override : isHttps ? "none" : "lax";
  const secure = sameSite === "none" ? true : isHttps;
  return {
    httpOnly: true,
    secure,
    sameSite,
    path: "/",
    maxAge: SESSION_TTL_HOURS * 60 * 60 * 1e3
  };
}
async function issueUserSession(req, res, params) {
  const rawToken = crypto2.randomBytes(32).toString("hex");
  const tokenHash = hashSessionToken(rawToken);
  const csrfToken = crypto2.randomBytes(24).toString("hex");
  const expiresAt = new Date(Date.now() + SESSION_TTL_HOURS * 60 * 60 * 1e3).toISOString();
  await db.createSession({
    tokenHash,
    userId: params.userId,
    tenantId: params.tenantId,
    csrfToken,
    ipAddress: req.ip || req.socket.remoteAddress || void 0,
    userAgent: String(req.headers["user-agent"] || "").slice(0, 220),
    expiresAt
  });
  res.cookie(SESSION_COOKIE_NAME, rawToken, resolveCookieOptions(req));
  return { rawToken, csrfToken, expiresAt };
}
function clearUserSessionCookie(req, res) {
  const opts = resolveCookieOptions(req);
  res.clearCookie(SESSION_COOKIE_NAME, {
    httpOnly: opts.httpOnly,
    secure: opts.secure,
    sameSite: opts.sameSite,
    path: "/"
  });
}
async function attachOptionalAuth(req, _res, next) {
  try {
    const rawToken = extractRawSessionToken(req);
    if (!rawToken) {
      req.auth = null;
      return next();
    }
    const tokenHash = hashSessionToken(rawToken);
    const resolved = await db.findActiveSessionByTokenHash(tokenHash);
    req.auth = resolved ? {
      session: resolved.session,
      user: resolved.user,
      tenant: resolved.tenant,
      role: resolved.role
    } : null;
    return next();
  } catch {
    req.auth = null;
    return next();
  }
}
function timingSafeStringMatch(a, b) {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto2.timingSafeEqual(bufA, bufB);
}
function validateOriginHeader(req) {
  const origin = req.headers.origin;
  if (!origin) return true;
  const host = String(req.headers["x-forwarded-host"] || req.headers.host || "").split(",")[0].trim();
  try {
    const originUrl = new URL(origin);
    if (host && originUrl.host.toLowerCase() === host.toLowerCase()) {
      return true;
    }
  } catch {
    return false;
  }
  const allowedRaw = process.env.ALLOWED_ORIGIN?.trim();
  if (!allowedRaw) return false;
  const allowedList = allowedRaw.split(",").map((s) => s.trim()).filter(Boolean);
  return allowedList.includes(origin);
}
function requireAuth(req, res, next) {
  if (!req.auth) {
    return res.status(401).json({
      error: "Autenticaci\xF3n requerida. Inicia sesi\xF3n con una cuenta v\xE1lida para acceder al espacio jur\xEDdico.",
      code: "AUTHENTICATION_REQUIRED"
    });
  }
  const claimedHeader = String(req.headers["x-lexia-workspace-id"] || "").trim();
  if (claimedHeader && claimedHeader !== "default" && claimedHeader !== req.auth.tenant.id) {
    return res.status(403).json({
      error: "Acceso denegado: el identificador de espacio de trabajo solicitado no pertenece a la sesi\xF3n autenticada.",
      code: "TENANT_ISOLATION_VIOLATION"
    });
  }
  return next();
}
function csrfGuard(req, res, next) {
  const method = req.method.toUpperCase();
  if (method === "GET" || method === "HEAD" || method === "OPTIONS") {
    return next();
  }
  if (!req.auth) {
    return res.status(401).json({
      error: "Sesi\xF3n autenticada requerida.",
      code: "AUTHENTICATION_REQUIRED"
    });
  }
  if (!validateOriginHeader(req)) {
    return res.status(403).json({
      error: "Origen de solicitud no autorizado por pol\xEDtica CSRF.",
      code: "CSRF_ORIGIN_REJECTED"
    });
  }
  const csrfHeader = String(req.headers["x-lexia-csrf"] || "").trim();
  if (!csrfHeader || !timingSafeStringMatch(csrfHeader, req.auth.session.csrfToken)) {
    return res.status(403).json({
      error: "Token CSRF inv\xE1lido o ausente (x-lexia-csrf). Recarga tu sesi\xF3n e intenta nuevamente.",
      code: "CSRF_TOKEN_INVALID"
    });
  }
  return next();
}
function requireRole(allowedRoles) {
  return (req, res, next) => {
    if (!req.auth) {
      return res.status(401).json({
        error: "Autenticaci\xF3n requerida.",
        code: "AUTHENTICATION_REQUIRED"
      });
    }
    if (!allowedRoles.includes(req.auth.role)) {
      return res.status(403).json({
        error: `Permiso insuficiente para esta acci\xF3n. Rol actual: ${req.auth.role}.`,
        code: "FORBIDDEN_ROLE"
      });
    }
    return next();
  };
}
function serializePublicSession(auth) {
  return {
    authenticated: true,
    user: {
      id: auth.user.id,
      email: auth.user.email,
      nombre: auth.user.fullName,
      matricula: auth.user.matricula || "Sin matr\xEDcula registrada",
      role: auth.role
    },
    tenant: {
      id: auth.tenant.id,
      name: auth.tenant.name,
      slug: auth.tenant.slug,
      plan: auth.tenant.plan
    },
    csrfToken: auth.session.csrfToken,
    expiresAt: auth.session.expiresAt
  };
}

// server/aiProvider.ts
import { GoogleGenAI, ThinkingLevel } from "@google/genai";
var AIProviderUnavailableError = class extends Error {
  constructor(message, code = "AI_PROVIDER_UNAVAILABLE", provider = "none", statusCode = 503) {
    super(message);
    this.name = "AIProviderUnavailableError";
    this.code = code;
    this.provider = provider;
    this.statusCode = statusCode;
  }
};
var BoundedSemaphore = class {
  constructor(maxConcurrency) {
    this.maxConcurrency = maxConcurrency;
    this.active = 0;
    this.queue = [];
  }
  async run(fn) {
    if (this.active >= this.maxConcurrency) {
      await new Promise((resolve) => this.queue.push(resolve));
    }
    this.active += 1;
    try {
      return await fn();
    } finally {
      this.active -= 1;
      const next = this.queue.shift();
      if (next) next();
    }
  }
  getQueueDepth() {
    return this.queue.length;
  }
};
function getConcurrencyLimit() {
  const n = Number(process.env.AI_MAX_CONCURRENCY);
  return Number.isFinite(n) && n >= 1 && n <= 32 ? Math.floor(n) : 3;
}
function getAiTimeoutMs() {
  const n = Number(process.env.AI_TIMEOUT_MS);
  return Number.isFinite(n) && n >= 2e3 && n <= 18e4 ? Math.floor(n) : 45e3;
}
var aiSemaphore = new BoundedSemaphore(getConcurrencyLimit());
function getAiQueueDepth() {
  return aiSemaphore.getQueueDepth();
}
function sanitizeOllamaBaseUrl(raw) {
  const candidate = (raw || "http://127.0.0.1:11434").trim().replace(/\/+$/, "");
  const parsed = new URL(candidate);
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new Error("OLLAMA_BASE_URL debe usar protocolo http:// o https://");
  }
  return parsed.toString().replace(/\/+$/, "");
}
function extractJsonObject(raw) {
  const trimmed = raw.trim();
  if (trimmed.startsWith("{") && trimmed.endsWith("}")) return trimmed;
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenced?.[1]) return fenced[1].trim();
  const firstBrace = trimmed.indexOf("{");
  const lastBrace = trimmed.lastIndexOf("}");
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    return trimmed.slice(firstBrace, lastBrace + 1);
  }
  return trimmed;
}
function combineSignals(timeoutMs, externalSignal) {
  const timeoutSignal = AbortSignal.timeout(timeoutMs);
  if (!externalSignal) return timeoutSignal;
  if (typeof AbortSignal.any === "function") {
    return AbortSignal.any([externalSignal, timeoutSignal]);
  }
  const controller = new AbortController();
  const onAbort = () => controller.abort();
  externalSignal.addEventListener("abort", onAbort, { once: true });
  timeoutSignal.addEventListener("abort", onAbort, { once: true });
  return controller.signal;
}
var OllamaProvider = class {
  constructor() {
    this.id = "ollama";
  }
  getConfig() {
    const baseUrl = sanitizeOllamaBaseUrl(process.env.OLLAMA_BASE_URL);
    const defaultModel = (process.env.OLLAMA_MODEL || "qwen2.5:7b-instruct").trim();
    const researchModel = (process.env.OLLAMA_RESEARCH_MODEL || defaultModel).trim();
    const embedModel = (process.env.OLLAMA_EMBED_MODEL || "nomic-embed-text").trim();
    return { baseUrl, defaultModel, researchModel, embedModel };
  }
  pickModel(mode) {
    const cfg = this.getConfig();
    return mode === "Research" ? cfg.researchModel : cfg.defaultModel;
  }
  formatMessages(params) {
    const msgs = [
      { role: "system", content: params.systemInstruction }
    ];
    if (params.messages && params.messages.length > 0) {
      for (const m of params.messages) {
        msgs.push({
          role: m.role === "ai" || m.role === "assistant" ? "assistant" : "user",
          content: m.text.slice(0, 12e3)
        });
      }
    } else if (params.prompt) {
      msgs.push({ role: "user", content: params.prompt.slice(0, 22e3) });
    }
    return msgs;
  }
  async checkHealth() {
    const cfg = this.getConfig();
    const externalBlocked = process.env.AI_DISABLE_EXTERNAL === "true";
    try {
      const res = await fetch(`${cfg.baseUrl}/api/tags`, {
        signal: AbortSignal.timeout(2500)
      });
      if (!res.ok) {
        return {
          status: "unreachable",
          provider: "ollama",
          baseUrl: cfg.baseUrl,
          configuredModel: cfg.defaultModel,
          researchModel: cfg.researchModel,
          embedModel: cfg.embedModel,
          availableModels: [],
          missingModels: [cfg.defaultModel],
          externalBlocked,
          detail: `Ollama respondi\xF3 HTTP ${res.status} en ${cfg.baseUrl}/api/tags.`
        };
      }
      const data = await res.json();
      const availableModels = (data.models || []).map((m) => m.name || m.model || "").filter(Boolean);
      const hasModel = (target) => availableModels.some((m) => m === target || m.startsWith(`${target.split(":")[0]}:`));
      const missingModels = [];
      if (!hasModel(cfg.defaultModel)) missingModels.push(cfg.defaultModel);
      return {
        status: missingModels.length > 0 ? "model_missing" : "ok",
        provider: "ollama",
        baseUrl: cfg.baseUrl,
        configuredModel: cfg.defaultModel,
        researchModel: cfg.researchModel,
        embedModel: cfg.embedModel,
        availableModels,
        missingModels,
        externalBlocked,
        detail: missingModels.length > 0 ? `Ollama activo en ${cfg.baseUrl}, pero falta descargar el modelo ${missingModels.join(", ")} (ollama pull ${cfg.defaultModel}).` : `Ollama local operativo en ${cfg.baseUrl} con ${availableModels.length} modelo(s) disponibles.`
      };
    } catch (err) {
      return {
        status: "unreachable",
        provider: "ollama",
        baseUrl: cfg.baseUrl,
        configuredModel: cfg.defaultModel,
        researchModel: cfg.researchModel,
        embedModel: cfg.embedModel,
        availableModels: [],
        missingModels: [cfg.defaultModel],
        externalBlocked,
        detail: `No se pudo conectar con Ollama en ${cfg.baseUrl}: ${err instanceof Error ? err.message : "conexi\xF3n rechazada"}.`
      };
    }
  }
  async generateText(params) {
    const cfg = this.getConfig();
    const model = this.pickModel(params.mode);
    const messages = this.formatMessages(params);
    const t0 = Date.now();
    return aiSemaphore.run(async () => {
      const execute = async () => {
        const res = await fetch(`${cfg.baseUrl}/api/chat`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            model,
            messages,
            stream: false,
            options: {
              temperature: params.temperature ?? (params.mode === "Fast" ? 0.15 : 0.2)
            }
          }),
          signal: combineSignals(getAiTimeoutMs(), params.signal)
        });
        if (!res.ok) {
          const errText = await res.text().catch(() => "");
          if (res.status === 404) {
            throw new AIProviderUnavailableError(
              `Modelo Ollama "${model}" no instalado en ${cfg.baseUrl}. Ejecuta: ollama pull ${model}`,
              "OLLAMA_MODEL_MISSING",
              "ollama",
              503
            );
          }
          throw new AIProviderUnavailableError(
            `Error de Ollama (${res.status}): ${errText.slice(0, 180)}`,
            "AI_PROVIDER_ERROR",
            "ollama",
            503
          );
        }
        const json = await res.json();
        return (json.message?.content || json.response || "").trim();
      };
      try {
        let text;
        try {
          text = await execute();
        } catch (err) {
          if (err instanceof AIProviderUnavailableError && err.code === "OLLAMA_MODEL_MISSING") {
            throw err;
          }
          if (params.signal?.aborted) throw err;
          await new Promise((r) => setTimeout(r, 350));
          text = await execute();
        }
        await db.recordAiExecution({
          tenantId: params.tenantId ?? null,
          provider: "ollama",
          model,
          endpoint: params.endpoint || "generateText",
          durationMs: Date.now() - t0,
          status: "ok"
        }).catch(() => {
        });
        return { text, modelUsed: model, provider: "ollama" };
      } catch (err) {
        const code = err instanceof AIProviderUnavailableError ? err.code : "OLLAMA_UNREACHABLE";
        await db.recordAiExecution({
          tenantId: params.tenantId ?? null,
          provider: "ollama",
          model,
          endpoint: params.endpoint || "generateText",
          durationMs: Date.now() - t0,
          status: "error",
          errorCode: code
        }).catch(() => {
        });
        if (err instanceof AIProviderUnavailableError) throw err;
        throw new AIProviderUnavailableError(
          `El servicio Ollama local no est\xE1 disponible en ${cfg.baseUrl}. Verifica que Ollama est\xE9 iniciado y que el modelo ${model} est\xE9 descargado.`,
          "AI_PROVIDER_UNAVAILABLE",
          "ollama",
          503
        );
      }
    });
  }
  async generateJson(params) {
    const cfg = this.getConfig();
    const model = this.pickModel(params.mode);
    const schemaHint = params.schema ? `

Responde \xDANICAMENTE con un objeto JSON v\xE1lido que respete este esquema:
${JSON.stringify(params.schema)}` : "\n\nResponde \xDANICAMENTE con un objeto JSON v\xE1lido.";
    const messages = this.formatMessages({
      ...params,
      systemInstruction: `${params.systemInstruction}${schemaHint}`
    });
    const t0 = Date.now();
    return aiSemaphore.run(async () => {
      try {
        const res = await fetch(`${cfg.baseUrl}/api/chat`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            model,
            messages,
            stream: false,
            format: params.schema || "json",
            options: { temperature: 0.1 }
          }),
          signal: combineSignals(getAiTimeoutMs(), params.signal)
        });
        if (!res.ok) {
          throw new AIProviderUnavailableError(
            `Ollama JSON HTTP ${res.status} en ${cfg.baseUrl}.`,
            res.status === 404 ? "OLLAMA_MODEL_MISSING" : "AI_PROVIDER_UNAVAILABLE",
            "ollama",
            503
          );
        }
        const json = await res.json();
        const raw = extractJsonObject(json.message?.content || json.response || "{}");
        const data = JSON.parse(raw);
        await db.recordAiExecution({
          tenantId: params.tenantId ?? null,
          provider: "ollama",
          model,
          endpoint: params.endpoint || "generateJson",
          durationMs: Date.now() - t0,
          status: "ok"
        }).catch(() => {
        });
        return { data, modelUsed: model, provider: "ollama" };
      } catch (err) {
        await db.recordAiExecution({
          tenantId: params.tenantId ?? null,
          provider: "ollama",
          model,
          endpoint: params.endpoint || "generateJson",
          durationMs: Date.now() - t0,
          status: "error",
          errorCode: err instanceof AIProviderUnavailableError ? err.code : "OLLAMA_JSON_ERROR"
        }).catch(() => {
        });
        if (err instanceof AIProviderUnavailableError) throw err;
        throw new AIProviderUnavailableError(
          `No se pudo obtener respuesta JSON v\xE1lida desde Ollama (${cfg.baseUrl}).`,
          "AI_PROVIDER_UNAVAILABLE",
          "ollama",
          503
        );
      }
    });
  }
  async *streamChat(params) {
    const cfg = this.getConfig();
    const model = this.pickModel(params.mode);
    const messages = this.formatMessages(params);
    const t0 = Date.now();
    const res = await fetch(`${cfg.baseUrl}/api/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model,
        messages,
        stream: true,
        options: {
          temperature: params.temperature ?? (params.mode === "Fast" ? 0.15 : 0.2)
        }
      }),
      signal: combineSignals(getAiTimeoutMs(), params.signal)
    }).catch(() => {
      throw new AIProviderUnavailableError(
        `No se pudo iniciar streaming con Ollama en ${cfg.baseUrl}.`,
        "AI_PROVIDER_UNAVAILABLE",
        "ollama",
        503
      );
    });
    if (!res.ok || !res.body) {
      throw new AIProviderUnavailableError(
        res.status === 404 ? `Modelo Ollama "${model}" no encontrado. Ejecuta: ollama pull ${model}` : `Ollama devolvi\xF3 estado HTTP ${res.status}.`,
        res.status === 404 ? "OLLAMA_MODEL_MISSING" : "AI_PROVIDER_UNAVAILABLE",
        "ollama",
        503
      );
    }
    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";
    try {
      while (true) {
        if (params.signal?.aborted) break;
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() || "";
        for (const line of lines) {
          const clean = line.trim();
          if (!clean) continue;
          try {
            const parsed = JSON.parse(clean);
            const delta = parsed.message?.content || parsed.response || "";
            if (delta) {
              yield { delta, modelUsed: model, provider: "ollama" };
            }
          } catch {
          }
        }
      }
      await db.recordAiExecution({
        tenantId: params.tenantId ?? null,
        provider: "ollama",
        model,
        endpoint: params.endpoint || "streamChat",
        durationMs: Date.now() - t0,
        status: "ok"
      }).catch(() => {
      });
    } catch (err) {
      await db.recordAiExecution({
        tenantId: params.tenantId ?? null,
        provider: "ollama",
        model,
        endpoint: params.endpoint || "streamChat",
        durationMs: Date.now() - t0,
        status: "error",
        errorCode: "OLLAMA_STREAM_ERROR"
      }).catch(() => {
      });
      throw err;
    } finally {
      reader.releaseLock();
    }
  }
  async embed(text) {
    const cfg = this.getConfig();
    try {
      const res = await fetch(`${cfg.baseUrl}/api/embeddings`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: cfg.embedModel,
          prompt: text.slice(0, 2e3)
        }),
        signal: AbortSignal.timeout(3e3)
      });
      if (!res.ok) return null;
      const json = await res.json();
      return Array.isArray(json.embedding) && json.embedding.length > 0 ? json.embedding : null;
    } catch {
      return null;
    }
  }
};
var GeminiOptionalProvider = class {
  constructor() {
    this.id = "gemini";
    this.client = null;
  }
  getClient() {
    if (process.env.AI_DISABLE_EXTERNAL === "true") return null;
    const key = process.env.GEMINI_API_KEY?.trim();
    if (!key) return null;
    if (!this.client) {
      this.client = new GoogleGenAI({
        apiKey: key,
        httpOptions: { headers: { "User-Agent": "lexiaparaguay-optional-adapter" } }
      });
    }
    return this.client;
  }
  pickModel(mode) {
    if (mode === "Fast") {
      return { model: "gemini-3.5-flash-lite", thinkingLevel: null };
    }
    if (mode === "Research") {
      return { model: "gemini-4-hydrogen", thinkingLevel: ThinkingLevel.HIGH };
    }
    if (mode === "Pro" || mode === "AnalisisDocumental" || mode === "RedactorForense") {
      return { model: "gemini-4-hydrogen", thinkingLevel: ThinkingLevel.LOW };
    }
    return { model: "gemini-3.5-flash-lite", thinkingLevel: null };
  }
  async checkHealth() {
    const externalBlocked = process.env.AI_DISABLE_EXTERNAL === "true";
    const hasKey = Boolean(process.env.GEMINI_API_KEY?.trim());
    if (externalBlocked) {
      return {
        status: "disabled",
        provider: "gemini",
        configuredModel: "gemini-4-hydrogen",
        availableModels: [],
        missingModels: [],
        externalBlocked: true,
        detail: "Gemini externo bloqueado por pol\xEDtica de confidencialidad (AI_DISABLE_EXTERNAL=true)."
      };
    }
    if (!hasKey) {
      return {
        status: "disabled",
        provider: "gemini",
        configuredModel: "gemini-4-hydrogen",
        availableModels: [],
        missingModels: ["GEMINI_API_KEY"],
        externalBlocked: false,
        detail: "GEMINI_API_KEY no configurada (proveedor externo opcional desactivado)."
      };
    }
    return {
      status: "ok",
      provider: "gemini",
      configuredModel: "gemini-4-hydrogen / gemini-3.5-flash-lite",
      availableModels: ["gemini-4-hydrogen", "gemini-3.5-flash-lite"],
      missingModels: [],
      externalBlocked: false,
      detail: "Gemini externo opcional configurado v\xEDa GEMINI_API_KEY en servidor."
    };
  }
  async generateText(params) {
    const ai = this.getClient();
    if (!ai) {
      throw new AIProviderUnavailableError(
        "El proveedor externo Gemini no est\xE1 habilitado o falta GEMINI_API_KEY.",
        "MISSING_API_KEY",
        "gemini",
        503
      );
    }
    const { model, thinkingLevel } = this.pickModel(params.mode);
    const contents = params.messages && params.messages.length > 0 ? params.messages.map((m) => ({
      role: m.role === "ai" || m.role === "assistant" ? "model" : "user",
      parts: [{ text: m.text.slice(0, 12e3) }]
    })) : (params.prompt || "").slice(0, 22e3);
    const config = {
      systemInstruction: params.systemInstruction
    };
    if (!thinkingLevel) {
      config.temperature = params.temperature ?? 0.2;
    } else {
      config.thinkingConfig = { thinkingLevel };
    }
    const t0 = Date.now();
    return aiSemaphore.run(async () => {
      try {
        const res = await ai.models.generateContent({ model, contents, config });
        const text = (res.text || "").trim();
        await db.recordAiExecution({
          tenantId: params.tenantId ?? null,
          provider: "gemini",
          model,
          endpoint: params.endpoint || "generateText",
          durationMs: Date.now() - t0,
          status: "ok"
        }).catch(() => {
        });
        return { text, modelUsed: model, provider: "gemini" };
      } catch (err) {
        await db.recordAiExecution({
          tenantId: params.tenantId ?? null,
          provider: "gemini",
          model,
          endpoint: params.endpoint || "generateText",
          durationMs: Date.now() - t0,
          status: "error",
          errorCode: "GEMINI_ERROR"
        }).catch(() => {
        });
        throw err;
      }
    });
  }
  async generateJson(params) {
    const ai = this.getClient();
    if (!ai) {
      throw new AIProviderUnavailableError(
        "El proveedor externo Gemini no est\xE1 habilitado o falta GEMINI_API_KEY.",
        "MISSING_API_KEY",
        "gemini",
        503
      );
    }
    const model = "gemini-3.5-flash-lite";
    const inputPayload = params.prompt || (params.messages?.map((m) => `${m.role}: ${m.text}`).join("\n") ?? "");
    const t0 = Date.now();
    return aiSemaphore.run(async () => {
      const interaction = await ai.interactions.create({
        model,
        store: false,
        system_instruction: params.systemInstruction,
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        input: inputPayload,
        generation_config: { temperature: 0.15 },
        ...params.schema ? {
          response_format: {
            type: "text",
            mime_type: "application/json",
            schema: params.schema
          }
        } : {}
      });
      const raw = extractJsonObject(interaction.output_text || "{}");
      const data = JSON.parse(raw);
      await db.recordAiExecution({
        tenantId: params.tenantId ?? null,
        provider: "gemini",
        model,
        endpoint: params.endpoint || "generateJson",
        durationMs: Date.now() - t0,
        status: "ok"
      }).catch(() => {
      });
      return { data, modelUsed: model, provider: "gemini" };
    });
  }
  async *streamChat(params) {
    const ai = this.getClient();
    if (!ai) {
      throw new AIProviderUnavailableError(
        "El proveedor externo Gemini no est\xE1 habilitado o falta GEMINI_API_KEY.",
        "MISSING_API_KEY",
        "gemini",
        503
      );
    }
    const { model, thinkingLevel } = this.pickModel(params.mode);
    const contents = params.messages && params.messages.length > 0 ? params.messages.map((m) => ({
      role: m.role === "ai" || m.role === "assistant" ? "model" : "user",
      parts: [{ text: m.text.slice(0, 12e3) }]
    })) : (params.prompt || "").slice(0, 22e3);
    const config = {
      systemInstruction: params.systemInstruction
    };
    if (!thinkingLevel) config.temperature = params.temperature ?? 0.2;
    else config.thinkingConfig = { thinkingLevel };
    const t0 = Date.now();
    const stream = await ai.models.generateContentStream({ model, contents, config });
    for await (const chunk of stream) {
      if (params.signal?.aborted) break;
      const delta = chunk.text || "";
      if (delta) {
        yield { delta, modelUsed: model, provider: "gemini" };
      }
    }
    await db.recordAiExecution({
      tenantId: params.tenantId ?? null,
      provider: "gemini",
      model,
      endpoint: params.endpoint || "streamChat",
      durationMs: Date.now() - t0,
      status: "ok"
    }).catch(() => {
    });
  }
  async embed(text) {
    const ai = this.getClient();
    if (!ai) return null;
    try {
      const embRes = await ai.models.embedContent({
        model: "gemini-embedding-2",
        contents: text.slice(0, 2e3)
      });
      const vals = embRes.embeddings?.[0]?.values;
      return Array.isArray(vals) && vals.length > 0 ? vals : null;
    } catch {
      return null;
    }
  }
};
var ollamaInstance = new OllamaProvider();
var geminiInstance = new GeminiOptionalProvider();
function resolveAIProvider() {
  const mode = (process.env.AI_PROVIDER || "auto").trim().toLowerCase();
  const disableExternal = process.env.AI_DISABLE_EXTERNAL === "true";
  if (mode === "ollama") {
    return ollamaInstance;
  }
  if (mode === "gemini") {
    return geminiInstance;
  }
  if (process.env.OLLAMA_BASE_URL?.trim()) {
    return ollamaInstance;
  }
  if (!disableExternal && process.env.GEMINI_API_KEY?.trim()) {
    return geminiInstance;
  }
  return ollamaInstance;
}
async function getAllProvidersHealth() {
  const active = resolveAIProvider();
  const [ollama, gemini] = await Promise.all([
    ollamaInstance.checkHealth(),
    geminiInstance.checkHealth()
  ]);
  const activeStatus = active.id === "gemini" ? gemini : ollama;
  return {
    activeProvider: active.id,
    activeStatus,
    ollama,
    gemini,
    queueDepth: getAiQueueDepth(),
    maxConcurrency: getConcurrencyLimit()
  };
}

// server/auditAndStore.ts
import crypto3 from "crypto";
function normalizeTenantScope(tenantId) {
  const clean = String(tenantId || "").trim();
  if (!clean) {
    throw new Error("TENANT_SCOPE_REQUIRED: Se requiere tenantId autenticado.");
  }
  return clean;
}
async function recordAuditEvent(tenantId, entry) {
  const scope = normalizeTenantScope(tenantId);
  const fullEntry = {
    id: `aud-${crypto3.randomUUID()}`,
    timestamp: (/* @__PURE__ */ new Date()).toISOString(),
    workspaceId: scope,
    ...entry
  };
  await db.insertAuditTrail(fullEntry);
  return fullEntry;
}
async function getAuditTrail(tenantId, filters) {
  const scope = normalizeTenantScope(tenantId);
  return db.queryAuditTrail(scope, filters);
}
async function createHumanReviewItem(tenantId, params) {
  const scope = normalizeTenantScope(tenantId);
  const now = (/* @__PURE__ */ new Date()).toISOString();
  const item = {
    id: `rev-${crypto3.randomUUID()}`,
    createdAt: now,
    updatedAt: now,
    workspaceId: scope,
    status: "pending_review",
    ...params
  };
  await db.insertHumanReview(item);
  await recordAuditEvent(scope, {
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
async function listHumanReviews(tenantId) {
  const scope = normalizeTenantScope(tenantId);
  return db.listHumanReviews(scope);
}
async function getHumanReviewById(tenantId, id) {
  const scope = normalizeTenantScope(tenantId);
  return db.getHumanReviewById(scope, id);
}
async function submitHumanReviewDecision(tenantId, id, decision) {
  const scope = normalizeTenantScope(tenantId);
  const updated = await db.updateHumanReviewDecision(scope, id, {
    status: decision.status,
    reviewerUserId: decision.reviewerUserId,
    reviewerName: decision.reviewerName.trim(),
    reviewerMatricula: decision.reviewerMatricula?.trim() || void 0,
    decisionNotes: decision.decisionNotes?.trim() || void 0
  });
  if (!updated) return null;
  await recordAuditEvent(scope, {
    actor: updated.reviewerMatricula ? `${updated.reviewerName} (Mat. ${updated.reviewerMatricula})` : updated.reviewerName || decision.reviewerName,
    action: `Decisi\xF3n humana: ${decision.status} en "${updated.title}"`,
    category: "revision_humana",
    materia: updated.materia,
    agentsInvoked: ["#157 Human Review Gate", "#158 Legal Audit Trail"],
    expedienteRef: updated.expedienteRef,
    sourcesUsed: [],
    verificationStatus: decision.status === "approved" ? "aprobado_humano" : "rechazado_humano",
    summary: updated.decisionNotes || `Estado actualizado a ${decision.status}.`
  });
  return updated;
}
async function addBreachIncident(tenantId, params) {
  const scope = normalizeTenantScope(tenantId);
  const record = {
    id: `inc-${crypto3.randomUUID()}`,
    reportedAt: (/* @__PURE__ */ new Date()).toISOString(),
    workspaceId: scope,
    status: "registrado",
    ...params
  };
  await db.insertBreachIncident(record);
  await recordAuditEvent(scope, {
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
async function getPrivacyOverview(tenantId) {
  const scope = normalizeTenantScope(tenantId);
  const backendMode = getPersistenceBackendMode();
  const incidents = await db.listBreachIncidents(scope);
  const storageText = backendMode === "postgresql" ? "PostgreSQL multi-tenant aislado por tenant_id + RLS + almacenamiento privado en servidor" : "Almacenamiento temporal en memoria de desarrollo (sin PostgreSQL configurado)";
  return {
    workspaceId: scope,
    isolationMode: `tenant_id_server_enforced (${backendMode})`,
    dataCategoriesProcessed: [
      {
        category: "Datos identificatorios de clientes, causas y usuarios",
        purpose: "Gesti\xF3n CRM, redacci\xF3n de escritos y patrocinio letrado",
        storageLocation: storageText,
        retentionControl: "Aislamiento estricto por sesi\xF3n autenticada, borrado selectivo y respaldo cifrable v\xEDa pg_dump"
      },
      {
        category: "Documentos judiciales, PDFs y fragmentos RAG privados",
        purpose: "Extracci\xF3n PDF, OCR local Tesseract, an\xE1lisis de riesgos y Q&A aislado",
        storageLocation: "Directorio privado fuera de public/ y tabla document_chunks aislada por tenant_id",
        retentionControl: "Eliminaci\xF3n f\xEDsica en disco + borrado en cascada por documento y estudio"
      },
      {
        category: "Consultas procesadas por el motor de IA",
        purpose: "Asistencia jur\xEDdica en tiempo real bajo instrucciones del profesional",
        storageLocation: process.env.AI_DISABLE_EXTERNAL === "true" || process.env.AI_PROVIDER === "ollama" ? "Inferencia local en Ollama (sin env\xEDo a nubes externas) y registro sin PII" : "Proveedor IA configurado en servidor; registro de m\xE9tricas t\xE9cnicas sin prompts",
        retentionControl: "Sin almacenamiento de prompts en bit\xE1cora ni uso de datos para entrenamiento"
      }
    ],
    normativeFrameworkPy: {
      constitutionalBase: "Art. 135 Constituci\xF3n Nacional (H\xE1beas Data) y deber de secreto profesional",
      law7593Note: "Ley N\xB0 7593/2025 de Protecci\xF3n de Datos Personales en la Rep\xFAblica del Paraguay: verificar fecha oficial de entrada en vigor, autoridad de control y reglamentaci\xF3n en BACN (bacn.gov.py) y Gaceta Oficial antes de emitir dict\xE1menes sancionatorios definitivos."
    },
    incidents
  };
}
async function generatePrivacyPolicyDraft(organizationName, tenantId) {
  const safeOrg = organizationName.trim() || "[COMPLETAR: Denominaci\xF3n del Estudio Jur\xEDdico / Empresa]";
  const overview = await getPrivacyOverview(tenantId);
  return `AVISO DE PRIVACIDAD Y TRATAMIENTO DE DATOS PERSONALES (BORRADOR ASISTIDO)

Responsable del Tratamiento: ${safeOrg}
Jurisdicci\xF3n aplicable: Rep\xFAblica del Paraguay (Art. 135 Constituci\xF3n Nacional; Ley N\xB0 1682/01 y modificatorias; consideraci\xF3n referencial de la Ley N\xB0 7593/2025 sujeta a verificaci\xF3n oficial de vigencia y reglamentaci\xF3n en BACN / Gaceta Oficial).
Espacio Organizacional (Tenant ID): ${overview.workspaceId}

1. FINALIDAD DEL TRATAMIENTO
Los datos personales, documentos contractuales y piezas procesales incorporados en LexIAParaguay son tratados exclusivamente para la prestaci\xF3n de servicios jur\xEDdicos, an\xE1lisis documental asistido, redacci\xF3n de escritos y seguimiento de expedientes.

2. SEPARACI\xD3N Y AISLAMIENTO MULTI-TENANT
Los documentos, expedientes y fragmentos indexados permanecen aislados bajo el identificador de organizaci\xF3n "${overview.workspaceId}", verificados mediante sesi\xF3n autenticada en servidor y pol\xEDticas de separaci\xF3n de datos.

3. PROCESAMIENTO MEDIANTE INTELIGENCIA ARTIFICIAL
Las consultas procesadas utilizan el proveedor configurado en servidor (${process.env.AI_PROVIDER || "auto"}) bajo control de confidencialidad y est\xE1n sujetas a revisi\xF3n humana obligatoria (#157) antes de su presentaci\xF3n judicial o suscripci\xF3n contractual.

4. DERECHOS DEL TITULAR
El titular podr\xE1 solicitar acceso, rectificaci\xF3n, actualizaci\xF3n o supresi\xF3n de sus datos conforme al Art. 135 de la Constituci\xF3n Nacional y la legislaci\xF3n paraguaya vigente ante [COMPLETAR: Correo de contacto de privacidad / Delegado].

5. VERIFICACI\xD3N PROFESIONAL OBLIGATORIA
Este documento constituye un borrador t\xE9cnico y debe ser revisado y aprobado por un profesional habilitado antes de su publicaci\xF3n externa.`;
}

// server/knowledgeService.ts
import crypto4 from "crypto";
function normalizeSearchText(text) {
  return text.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9\s]/g, " ");
}
function cosineSimilarity(a, b) {
  if (!a.length || !b.length || a.length !== b.length) return 0;
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  if (normA === 0 || normB === 0) return 0;
  return dot / (Math.sqrt(normA) * Math.sqrt(normB));
}
function chunkDocumentText(params) {
  const clean = params.text.replace(/\r\n/g, "\n").trim();
  if (!clean) return [];
  const maxChunkChars = 1100;
  const overlapChars = 140;
  const chunks = [];
  let cursor = 0;
  let chunkIndex = 1;
  const indexedAt = (/* @__PURE__ */ new Date()).toISOString();
  while (cursor < clean.length && chunkIndex <= 150) {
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
        tenantId: params.tenantId,
        docId: params.docId,
        docName: params.docName,
        docType: params.docType,
        expedienteRef: params.expedienteRef || "Sin vincular",
        pageEstimate: lastPageNum,
        chunkIndex,
        text: slice,
        sha256: params.sha256 || null,
        embedding: null,
        indexedAt
      });
      chunkIndex += 1;
    }
    if (end >= clean.length) break;
    cursor = Math.max(end - overlapChars, cursor + 300);
  }
  return chunks;
}
async function indexPrivateDocument(params) {
  const tenantId = params.tenantId.trim();
  if (!tenantId) {
    throw new Error("TENANT_SCOPE_REQUIRED");
  }
  const docId = params.docId?.trim() || `pdoc-${crypto4.randomUUID()}`;
  const expedienteRef = params.expedienteRef?.trim() || "Sin vincular";
  const indexedAt = (/* @__PURE__ */ new Date()).toISOString();
  const chunks = chunkDocumentText({
    tenantId,
    docId,
    docName: params.docName,
    docType: params.docType,
    expedienteRef,
    text: params.text,
    sha256: params.sha256
  });
  let embeddedAny = false;
  if (params.aiProvider) {
    for (const chunk of chunks.slice(0, 24)) {
      const vec = await params.aiProvider.embed(chunk.text);
      if (vec) {
        chunk.embedding = vec;
        embeddedAny = true;
      } else {
        break;
      }
    }
  }
  const pagesInput = params.pages && params.pages.length > 0 ? params.pages : [
    {
      pageNumber: 1,
      extractionMethod: params.ocrMethod || "plain_text",
      confidence: params.ocrConfidence ?? null,
      textContent: params.text
    }
  ];
  const dbPages = pagesInput.map((p) => ({
    id: `${docId}-p${p.pageNumber}`,
    tenantId,
    documentId: docId,
    pageNumber: p.pageNumber,
    extractionMethod: p.extractionMethod,
    confidence: p.confidence ?? null,
    textContent: p.textContent
  }));
  const meta = {
    docId,
    tenantId,
    docName: params.docName,
    docType: params.docType,
    expedienteRef,
    mimeType: params.mimeType || "text/plain",
    byteSize: params.byteSize ?? Buffer.byteLength(params.text, "utf8"),
    storageKey: params.storageKey || null,
    sha256: params.sha256 || null,
    summary: params.summary || null,
    ocrMethod: params.ocrMethod || "plain_text",
    ocrConfidence: params.ocrConfidence ?? null,
    pageCount: dbPages.length,
    chunkCount: chunks.length,
    charCount: params.text.length,
    indexedAt
  };
  await db.upsertPrivateDocumentWithChunks({
    document: meta,
    pages: dbPages,
    chunks
  });
  return {
    meta,
    chunks,
    embeddingMode: embeddedAny ? "vector+lexical" : "lexical-only"
  };
}
async function listIndexedDocuments(tenantId) {
  return db.listPrivateDocuments(tenantId);
}
async function getIndexedDocument(tenantId, docId) {
  return db.getPrivateDocumentById(tenantId, docId);
}
async function deleteIndexedDocument(tenantId, docId) {
  return db.deletePrivateDocument(tenantId, docId);
}
async function retrievePrivateDocChunks(params) {
  const tenantChunks = await db.listTenantDocumentChunks({
    tenantId: params.tenantId,
    expedienteRef: params.expedienteRef,
    docId: params.docId
  });
  if (tenantChunks.length === 0) return [];
  const tokens = Array.from(
    new Set(normalizeSearchText(params.query).split(/\s+/).filter((t) => t.length >= 3))
  ).slice(0, 24);
  const hasEmbeddings = tenantChunks.some((c) => Array.isArray(c.embedding) && c.embedding.length > 0);
  const queryEmbedding = hasEmbeddings && params.aiProvider ? await params.aiProvider.embed(params.query) : null;
  const scored = [];
  for (const chunk of tenantChunks) {
    const hay = normalizeSearchText(`${chunk.docName} ${chunk.text}`);
    let lexicalScore = params.docId ? 5 : 1;
    for (const tok of tokens) {
      if (hay.includes(tok)) {
        lexicalScore += tok.length >= 6 ? 4 : 2;
      }
    }
    let vectorBonus = 0;
    let mode = "lexical";
    if (queryEmbedding && Array.isArray(chunk.embedding) && chunk.embedding.length > 0) {
      const sim = cosineSimilarity(queryEmbedding, chunk.embedding);
      if (sim > 0) {
        vectorBonus = Math.round(sim * 25 * 100) / 100;
        mode = "hybrid-vector+lexical";
      }
    }
    scored.push({
      ...chunk,
      score: lexicalScore + vectorBonus,
      retrievalMode: mode
    });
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
async function retrieveNormativeContextHybrid(params) {
  const normQuery = normalizeSearchText(params.query);
  const normMateria = normalizeSearchText(params.materia);
  const tokens = Array.from(
    new Set(normQuery.split(/\s+/).filter((t) => t.length >= 3))
  ).slice(0, 20);
  const candidates = [];
  for (const code of CODIGOS_PARAGUAY) {
    const codeCat = normalizeSearchText(code.categoria);
    const codeName = normalizeSearchText(`${code.ley} ${code.nombre} ${code.descripcion}`);
    const materiaBoost = codeCat === normMateria || codeName.includes(normMateria) ? 6 : 0;
    for (const art of code.articulosClave) {
      const hay = normalizeSearchText(`${art.numero} ${art.titulo} ${art.contenido} ${code.ley}`);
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
  let usedVector = false;
  try {
    const importedArticles = await db.listNormativeArticles();
    const needsEmbedding = importedArticles.some(
      (a) => Array.isArray(a.embedding) && a.embedding.length > 0
    );
    const qVec = needsEmbedding && params.aiProvider ? await params.aiProvider.embed(params.query) : null;
    for (const art of importedArticles) {
      const hay = normalizeSearchText(`${art.ley} ${art.numero} ${art.titulo} ${art.contenido}`);
      let score = 1;
      for (const tok of tokens) {
        if (hay.includes(tok)) score += tok.length >= 5 ? 3 : 2;
      }
      if (qVec && Array.isArray(art.embedding) && art.embedding.length > 0) {
        const sim = cosineSimilarity(qVec, art.embedding);
        if (sim > 0.25) {
          score += Math.round(sim * 20);
          usedVector = true;
        }
      }
      if (score >= 4) {
        candidates.push({
          ley: art.ley,
          numero: art.numero,
          titulo: art.titulo,
          estado: art.estado,
          contenido: art.contenido,
          url: art.url,
          sourceType: usedVector ? "vector-local" : "fuente-oficial-importada",
          score
        });
      }
    }
  } catch {
  }
  candidates.sort((a, b) => b.score - a.score);
  const finalFragments = candidates.slice(0, 5);
  const groundingMode = usedVector ? "hybrid-vector+lexical" : "hybrid-local-lexical";
  const contextBlock = finalFragments.length > 0 ? `Fragmentos normativos recuperados por el motor RAG (${groundingMode}) para fundamentar la respuesta (no inventes art\xEDculos fuera de lo verificado):
` + finalFragments.map(
    (f, i) => `[${i + 1}] ${f.ley} \xB7 ${f.numero} (${f.titulo}) [${f.estado}]: ${f.contenido} (Fuente: ${f.url})`
  ).join("\n") : "Sin coincidencia literal exacta en el corpus verificado para esta consulta; aplica rigor normativo paraguayo general y advierte verificaci\xF3n directa en BACN/PJ/CSJ antes de citar art\xEDculos espec\xEDficos.";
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
      externalConnectorsPending: ["apps.csj.gov.py (acceso autenticado institucional SGT)"]
    }
  };
}
async function importOfficialNormativeSource(params) {
  const parsedUrl = new URL(params.url);
  const officialHosts = ["bacn.gov.py", "www.bacn.gov.py", "gacetaoficial.gov.py", "www.gacetaoficial.gov.py", "csj.gov.py", "www.csj.gov.py", "pj.gov.py", "www.pj.gov.py", "congreso.gov.py", "www.congreso.gov.py", "silpy.congreso.gov.py"];
  if (!officialHosts.some((h) => parsedUrl.hostname.toLowerCase() === h)) {
    throw new Error(
      "Solo se permite registrar fuentes de portales oficiales paraguayos (bacn.gov.py, gacetaoficial.gov.py, csj.gov.py, pj.gov.py, congreso.gov.py)."
    );
  }
  const now = (/* @__PURE__ */ new Date()).toISOString();
  const sha256 = crypto4.createHash("sha256").update(params.contenido, "utf8").digest("hex");
  const sourceId = `nsrc-${crypto4.randomUUID()}`;
  const source = {
    id: sourceId,
    sourceName: params.sourceName.trim(),
    url: parsedUrl.toString(),
    jurisdiction: "Rep\xFAblica del Paraguay",
    docType: params.docType.trim(),
    publishedAt: params.publishedAt?.trim() || null,
    consultedAt: now,
    version: (params.version || "1.0").trim(),
    sha256,
    verificationStatus: "importada_oficial",
    summary: `${params.ley} \xB7 ${params.numero}: ${params.titulo}`,
    createdAt: now
  };
  const embedding = params.aiProvider ? await params.aiProvider.embed(`${params.ley} ${params.numero} ${params.titulo}
${params.contenido}`) : null;
  const article = {
    id: `nart-${crypto4.randomUUID()}`,
    sourceId,
    ley: params.ley.trim(),
    numero: params.numero.trim(),
    titulo: params.titulo.trim(),
    estado: params.estado.trim(),
    contenido: params.contenido.trim(),
    url: parsedUrl.toString(),
    embedding,
    createdAt: now
  };
  await db.insertNormativeSourceWithArticles({ source, articles: [article] });
  return { source, article };
}
async function getNormativeUpdatesFeed() {
  const importedSources = await db.listNormativeSources().catch(() => []);
  const officialSources = [
    {
      name: "BACN \u2013 Leyes Paraguayas",
      url: "https://www.bacn.gov.py/leyes-paraguayas",
      scope: "Leyes sancionadas, promulgadas y textos consolidados",
      status: "fuente_oficial_referenciada"
    },
    {
      name: "Gaceta Oficial de la Rep\xFAblica del Paraguay",
      url: "https://gacetaoficial.gov.py",
      scope: "Publicaci\xF3n oficial de leyes, decretos y fecha de entrada en vigor",
      status: "fuente_oficial_referenciada"
    },
    {
      name: "CSJ \u2013 Legislaci\xF3n y Acordadas",
      url: "https://www.csj.gov.py/legislacion/",
      scope: "Acordadas SGT, calendario judicial y reglamentos internos",
      status: "fuente_oficial_referenciada"
    },
    {
      name: "CSJ \u2013 Jurisprudencia",
      url: "https://www.csj.gov.py/jurisprudencia/",
      scope: "Acuerdos y Sentencias de las Salas Constitucional, Civil y Penal",
      status: "fuente_oficial_referenciada"
    },
    {
      name: "Poder Judicial del Paraguay",
      url: "https://www.pj.gov.py/",
      scope: "Portal institucional, ingresos judiciales y notificaciones electr\xF3nicas",
      status: "fuente_oficial_referenciada"
    }
  ];
  const curatedWatchlist = [
    {
      norma: "Ley N\xB0 7593/2025 \xB7 Protecci\xF3n de Datos Personales",
      fuero: "Constitucional / Privacidad (PY-10)",
      estado: "Requiere verificaci\xF3n de vigencia y reglamentaci\xF3n oficial",
      verificationStatus: "pendiente_verificacion_externa",
      detalle: "Confirmar fecha oficial de entrada en vigor, autoridad de aplicaci\xF3n y plazos de adecuaci\xF3n en BACN y Gaceta Oficial antes de afirmar exigibilidad sancionatoria definitiva.",
      url: "https://www.bacn.gov.py/leyes-paraguayas"
    },
    {
      norma: "Ley N\xB0 7021/2022 \xB7 Suministro y Contrataciones P\xFAblicas",
      fuero: "Administrativo (PY-4)",
      estado: "Incorporada en corpus curado (reemplaza r\xE9gimen general Ley 2051/03)",
      verificationStatus: "incorporada_curada",
      detalle: "Rige procedimientos de contrataci\xF3n p\xFAblica y protestas ante la Direcci\xF3n Nacional de Contrataciones P\xFAblicas (DNCP).",
      url: "https://www.bacn.gov.py/leyes-paraguayas"
    },
    {
      norma: "Ley N\xB0 6822/2021 \xB7 Servicios de Confianza y Firma Electr\xF3nica",
      fuero: "Notarial / Digital (PY-7)",
      estado: "Incorporada en corpus curado (actualiza marco de Ley 4017/10)",
      verificationStatus: "incorporada_curada",
      detalle: "Equivalencia probatoria de firma electr\xF3nica cualificada emitida por prestadores acreditados ante el MIC.",
      url: "https://www.bacn.gov.py/leyes-paraguayas"
    },
    {
      norma: "Ley N\xB0 6480/2020 \xB7 Empresas por Acciones Simplificadas (EAS)",
      fuero: "Comercial / Societario (PY-1)",
      estado: "Incorporada en corpus curado",
      verificationStatus: "incorporada_curada",
      detalle: "Tipo societario digital gestionado mediante SUACE / MIC, complementario al r\xE9gimen societario del C\xF3digo Civil.",
      url: "https://www.bacn.gov.py/leyes-paraguayas"
    },
    {
      norma: "Calendario Judicial CSJ 2026 y Arts. 148-150 CPC",
      fuero: "Procesal Civil (PY-8)",
      estado: "Activo en Calculadora Plazos 2026",
      verificationStatus: "incorporada_curada",
      detalle: "Exclusi\xF3n autom\xE1tica de feria judicial de enero, d\xEDas inh\xE1biles y feriados nacionales/judiciales en Paraguay.",
      url: "https://www.csj.gov.py/legislacion/"
    }
  ];
  return {
    checkedAt: (/* @__PURE__ */ new Date()).toISOString(),
    liveConnectorStatus: "corpus_curado_e_importacion_oficial",
    externalLimitationNote: "El sistema no ejecuta scraping no autorizado contra portales judiciales ni afirma sincronizaci\xF3n autom\xE1tica en vivo sin importaci\xF3n expl\xEDcita. Se distinguen normas curadas incorporadas, normas oficiales importadas en base de datos y fuentes oficiales para verificaci\xF3n directa.",
    officialSources,
    curatedWatchlist,
    importedSources
  };
}

// server/ocrService.ts
import crypto5 from "crypto";
import { execFile } from "child_process";
import fs from "fs";
import os from "os";
import path from "path";
import { promisify } from "util";
import { PDFParse } from "pdf-parse";
import { createWorker } from "tesseract.js";
var execFileAsync = promisify(execFile);
var DocumentUploadError = class extends Error {
  constructor(message, code, statusCode = 400) {
    super(message);
    this.name = "DocumentUploadError";
    this.code = code;
    this.statusCode = statusCode;
  }
};
function getPrivateStorageRoot() {
  const raw = process.env.PRIVATE_STORAGE_DIR?.trim() || "./storage/private_docs";
  return path.resolve(process.cwd(), raw);
}
function getMaxUploadBytes() {
  const n = Number(process.env.MAX_UPLOAD_BYTES);
  return Number.isFinite(n) && n >= 1024 ? n : 10 * 1024 * 1024;
}
function ensurePrivateStorageDirectory(tenantId) {
  const root = getPrivateStorageRoot();
  const safeTenant = tenantId.replace(/[^a-zA-Z0-9_-]/g, "_");
  const tenantDir = path.resolve(root, safeTenant);
  if (tenantDir !== root && !tenantDir.startsWith(root + path.sep)) {
    throw new DocumentUploadError("Ruta de almacenamiento inv\xE1lida.", "INVALID_STORAGE_PATH", 400);
  }
  fs.mkdirSync(tenantDir, { recursive: true });
  return tenantDir;
}
function detectMagicMimeType(buffer, declaredMime) {
  if (buffer.length >= 4 && buffer.subarray(0, 4).toString("ascii") === "%PDF") {
    return "application/pdf";
  }
  if (buffer.length >= 8 && buffer[0] === 137 && buffer[1] === 80 && buffer[2] === 78 && buffer[3] === 71) {
    return "image/png";
  }
  if (buffer.length >= 3 && buffer[0] === 255 && buffer[1] === 216 && buffer[2] === 255) {
    return "image/jpeg";
  }
  if (buffer.length >= 12 && buffer.subarray(0, 4).toString("ascii") === "RIFF" && buffer.subarray(8, 12).toString("ascii") === "WEBP") {
    return "image/webp";
  }
  const sample = buffer.subarray(0, Math.min(4096, buffer.length));
  if (!sample.includes(0) && (declaredMime?.startsWith("text/") || declaredMime === "application/json" || !declaredMime)) {
    return declaredMime === "application/json" ? "application/json" : "text/plain";
  }
  throw new DocumentUploadError(
    "Formato de archivo no permitido o cabecera binaria inv\xE1lida. Solo se aceptan PDF, PNG, JPEG, WEBP y texto plano UTF-8.",
    "UNSUPPORTED_MIME",
    400
  );
}
function savePrivateBufferToDisk(params) {
  const maxBytes = getMaxUploadBytes();
  if (params.buffer.byteLength === 0) {
    throw new DocumentUploadError("El archivo est\xE1 vac\xEDo.", "EMPTY_FILE", 400);
  }
  if (params.buffer.byteLength > maxBytes) {
    throw new DocumentUploadError(
      `El archivo excede el l\xEDmite m\xE1ximo permitido de ${Math.round(maxBytes / (1024 * 1024))} MB.`,
      "FILE_TOO_LARGE",
      413
    );
  }
  const root = getPrivateStorageRoot();
  const tenantDir = ensurePrivateStorageDirectory(params.tenantId);
  const safeExt = params.extension.replace(/[^a-z0-9.]/gi, "").slice(0, 10) || ".bin";
  const fileName = `${crypto5.randomUUID()}${safeExt.startsWith(".") ? safeExt : `.${safeExt}`}`;
  const absolutePath = path.resolve(tenantDir, fileName);
  if (!absolutePath.startsWith(root + path.sep)) {
    throw new DocumentUploadError("Ruta fuera del almacenamiento privado.", "PATH_TRAVERSAL_BLOCKED", 403);
  }
  fs.writeFileSync(absolutePath, params.buffer);
  const storageKey = path.relative(root, absolutePath);
  const sha256 = crypto5.createHash("sha256").update(params.buffer).digest("hex");
  return { storageKey, absolutePath, sha256 };
}
function readPrivateBufferFromDisk(tenantId, storageKey) {
  const root = getPrivateStorageRoot();
  const safeTenant = tenantId.replace(/[^a-zA-Z0-9_-]/g, "_");
  const expectedTenantPrefix = path.resolve(root, safeTenant) + path.sep;
  const resolved = path.resolve(root, storageKey);
  if (!resolved.startsWith(expectedTenantPrefix)) {
    throw new DocumentUploadError("Acceso denegado fuera del tenant.", "PATH_TRAVERSAL_BLOCKED", 403);
  }
  if (!fs.existsSync(resolved)) return null;
  return fs.readFileSync(resolved);
}
function deletePrivateFileFromDisk(tenantId, storageKey) {
  if (!storageKey) return;
  try {
    const root = getPrivateStorageRoot();
    const safeTenant = tenantId.replace(/[^a-zA-Z0-9_-]/g, "_");
    const expectedTenantPrefix = path.resolve(root, safeTenant) + path.sep;
    const resolved = path.resolve(root, storageKey);
    if (resolved.startsWith(expectedTenantPrefix) && fs.existsSync(resolved)) {
      fs.unlinkSync(resolved);
    }
  } catch {
  }
}
async function hasSystemBinary(binName) {
  try {
    await execFileAsync("which", [binName], { timeout: 1500 });
    return true;
  } catch {
    return false;
  }
}
async function getOcrCapabilitiesHealth() {
  const [hasTesseractCli, hasPdftoppm] = await Promise.all([
    hasSystemBinary("tesseract"),
    hasSystemBinary("pdftoppm")
  ]);
  const tessdataPrefix = process.env.TESSDATA_PREFIX?.trim() || null;
  const hasLocalTrainedData = Boolean(
    tessdataPrefix && fs.existsSync(path.join(tessdataPrefix, "spa.traineddata"))
  );
  return {
    pdfNativeParser: "pdf-parse v2 (disponible offline)",
    tesseractCliInstalled: hasTesseractCli,
    pdftoppmInstalled: hasPdftoppm,
    tesseractJsBundled: true,
    tessdataPrefix,
    offlineSpaTrainedDataPresent: hasLocalTrainedData || hasTesseractCli,
    ocrLangs: (process.env.OCR_LANGS || "spa").trim(),
    storageDir: getPrivateStorageRoot()
  };
}
async function runTesseractOnImageBuffer(imageBuffer) {
  const langs = (process.env.OCR_LANGS || "spa").trim();
  const hasCli = await hasSystemBinary("tesseract");
  if (hasCli) {
    const tmpFile = path.join(os.tmpdir(), `lexia-ocr-${crypto5.randomUUID()}.img`);
    fs.writeFileSync(tmpFile, imageBuffer);
    try {
      const { stdout } = await execFileAsync("tesseract", [tmpFile, "stdout", "-l", langs], {
        timeout: 3e4,
        maxBuffer: 10 * 1024 * 1024
      });
      return { text: stdout.trim(), confidence: 0.85 };
    } finally {
      fs.unlink(tmpFile, () => {
      });
    }
  }
  const tessdataPrefix = process.env.TESSDATA_PREFIX?.trim();
  const workerOpts = {};
  if (tessdataPrefix && fs.existsSync(tessdataPrefix)) {
    workerOpts.langPath = tessdataPrefix;
    workerOpts.gzip = false;
  }
  const worker = await createWorker(langs, 1, workerOpts);
  try {
    const ret = await worker.recognize(imageBuffer);
    return {
      text: (ret.data.text || "").trim(),
      confidence: typeof ret.data.confidence === "number" ? Math.round(ret.data.confidence) / 100 : 0.75
    };
  } finally {
    await worker.terminate();
  }
}
async function tryRasterizeAndOcrScannedPdf(pdfBuffer) {
  const [hasPdftoppm, hasTesseract] = await Promise.all([
    hasSystemBinary("pdftoppm"),
    hasSystemBinary("tesseract")
  ]);
  if (!hasPdftoppm && !process.env.TESSDATA_PREFIX?.trim()) {
    return null;
  }
  if (!hasPdftoppm) return null;
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "lexia-pdfocr-"));
  const pdfPath = path.join(tmpDir, "input.pdf");
  const outPrefix = path.join(tmpDir, "page");
  fs.writeFileSync(pdfPath, pdfBuffer);
  try {
    await execFileAsync("pdftoppm", ["-png", "-r", "180", "-f", "1", "-l", "12", pdfPath, outPrefix], {
      timeout: 45e3
    });
    const pngFiles = fs.readdirSync(tmpDir).filter((f) => f.endsWith(".png")).sort();
    if (pngFiles.length === 0) return null;
    const pages = [];
    for (let i = 0; i < pngFiles.length; i++) {
      const imgBuf = fs.readFileSync(path.join(tmpDir, pngFiles[i]));
      if (hasTesseract || process.env.TESSDATA_PREFIX?.trim()) {
        const ocr = await runTesseractOnImageBuffer(imgBuf);
        pages.push({
          pageNumber: i + 1,
          extractionMethod: "tesseract_ocr",
          confidence: ocr.confidence,
          textContent: ocr.text || "[ILEGIBLE]"
        });
      }
    }
    return pages.length > 0 ? pages : null;
  } catch {
    return null;
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}
async function extractDocumentTextLocally(params) {
  const detectedMimeType = detectMagicMimeType(params.buffer, params.declaredMime);
  const sha256 = crypto5.createHash("sha256").update(params.buffer).digest("hex");
  const byteSize = params.buffer.byteLength;
  if (detectedMimeType === "text/plain" || detectedMimeType === "application/json") {
    const textContent = params.buffer.toString("utf8").replace(/\r\n/g, "\n").trim();
    if (!textContent) {
      throw new DocumentUploadError("El documento de texto no contiene caracteres legibles.", "EMPTY_TEXT", 400);
    }
    return {
      extractedText: `[P\xE1gina 1]
${textContent}`,
      pages: [
        {
          pageNumber: 1,
          extractionMethod: "plain_text",
          confidence: 1,
          textContent
        }
      ],
      ocrMethod: "plain_text",
      ocrConfidence: 1,
      readableQuality: "alta",
      notes: "Texto plano UTF-8 extra\xEDdo directamente en servidor.",
      sha256,
      byteSize,
      detectedMimeType
    };
  }
  if (detectedMimeType === "application/pdf") {
    let parser = null;
    try {
      parser = new PDFParse({ data: new Uint8Array(params.buffer) });
      const textRes = await parser.getText();
      const nativePages = (textRes.pages || []).map((p) => ({
        pageNumber: p.num,
        extractionMethod: "pdf_native",
        confidence: 0.98,
        textContent: (p.text || "").trim()
      }));
      const totalChars = nativePages.reduce((acc, p) => acc + p.textContent.length, 0);
      const pageCount = Math.max(1, nativePages.length || textRes.total || 1);
      const avgCharsPerPage = totalChars / pageCount;
      if (avgCharsPerPage >= 35 && totalChars > 0) {
        const formatted = nativePages.filter((p) => p.textContent.length > 0).map((p) => `[P\xE1gina ${p.pageNumber}]
${p.textContent}`).join("\n\n");
        return {
          extractedText: formatted || textRes.text.trim(),
          pages: nativePages,
          ocrMethod: "pdf_native",
          ocrConfidence: 0.98,
          readableQuality: "alta",
          notes: `Texto digital extra\xEDdo nativamente de ${pageCount} p\xE1gina(s) PDF mediante pdf-parse.`,
          sha256,
          byteSize,
          detectedMimeType
        };
      }
      const ocrPages = await tryRasterizeAndOcrScannedPdf(params.buffer);
      if (ocrPages && ocrPages.some((p) => p.textContent && p.textContent !== "[ILEGIBLE]")) {
        const avgConf = ocrPages.reduce((s, p) => s + (p.confidence || 0.7), 0) / ocrPages.length;
        const formatted = ocrPages.map((p) => `[P\xE1gina ${p.pageNumber}]
${p.textContent}`).join("\n\n");
        return {
          extractedText: formatted,
          pages: ocrPages,
          ocrMethod: "tesseract_ocr",
          ocrConfidence: Math.round(avgConf * 100) / 100,
          readableQuality: avgConf >= 0.75 ? "media" : "parcial",
          notes: `OCR local ejecutado con Tesseract sobre ${ocrPages.length} p\xE1gina(s) rasterizadas.`,
          sha256,
          byteSize,
          detectedMimeType
        };
      }
      throw new DocumentUploadError(
        "El PDF parece escaneado (sin capa de texto digital) y el servidor actual no tiene instalados pdftoppm + tesseract-ocr-spa para rasterizarlo localmente. Instala poppler-utils y tesseract-ocr-spa en el host o sube las p\xE1ginas como PNG/JPG.",
        "SCANNED_PDF_OCR_DEPS_MISSING",
        422
      );
    } catch (err) {
      if (err instanceof DocumentUploadError) throw err;
      const msg = err instanceof Error ? err.message : String(err || "");
      if (/password|encrypted/i.test(msg)) {
        throw new DocumentUploadError(
          "El archivo PDF est\xE1 cifrado con contrase\xF1a. Desbloqu\xE9alo antes de cargarlo.",
          "ENCRYPTED_PDF",
          422
        );
      }
      throw new DocumentUploadError(
        `No se pudo leer el archivo PDF ("${params.fileName}"): archivo da\xF1ado o formato no est\xE1ndar.`,
        "CORRUPT_PDF",
        422
      );
    } finally {
      if (parser) {
        await parser.destroy().catch(() => {
        });
      }
    }
  }
  try {
    const ocr = await runTesseractOnImageBuffer(params.buffer);
    if (!ocr.text) {
      return {
        extractedText: "[P\xE1gina 1]\n[ILEGIBLE]",
        pages: [
          {
            pageNumber: 1,
            extractionMethod: "tesseract_ocr",
            confidence: ocr.confidence,
            textContent: "[ILEGIBLE]"
          }
        ],
        ocrMethod: "tesseract_ocr",
        ocrConfidence: ocr.confidence,
        readableQuality: "parcial",
        notes: "Imagen procesada con Tesseract sin texto legible detectado.",
        sha256,
        byteSize,
        detectedMimeType
      };
    }
    return {
      extractedText: `[P\xE1gina 1]
${ocr.text}`,
      pages: [
        {
          pageNumber: 1,
          extractionMethod: "tesseract_ocr",
          confidence: ocr.confidence,
          textContent: ocr.text
        }
      ],
      ocrMethod: "tesseract_ocr",
      ocrConfidence: ocr.confidence,
      readableQuality: ocr.confidence >= 0.78 ? "alta" : "media",
      notes: "Imagen procesada localmente con OCR Tesseract.",
      sha256,
      byteSize,
      detectedMimeType
    };
  } catch (err) {
    throw new DocumentUploadError(
      `Error ejecutando OCR local sobre la imagen (${err instanceof Error ? err.message : "Tesseract no disponible o sin spa.traineddata offline"}).`,
      "OCR_ENGINE_UNAVAILABLE",
      503
    );
  }
}
function extractDeterministicLegalEntities(text) {
  const dates = Array.from(
    new Set(text.match(/\b\d{1,2}[\/-]\d{1,2}[\/-]\d{2,4}\b/g) || [])
  ).slice(0, 12);
  const amountsGs = Array.from(
    new Set(text.match(/(?:Gs\.?|PYG|guaran[íi]es)\s*[\d.,]+/gi) || [])
  ).slice(0, 12);
  const expedienteNumbers = Array.from(
    new Set(text.match(/(?:Exp\.?|Causa|N[°º])\s*\d{1,6}(?:\/\d{2,4})?/gi) || [])
  ).slice(0, 10);
  return {
    parties: [],
    dates,
    expedienteNumbers,
    amountsGs,
    obligations: []
  };
}
function getExtensionForMime(mimeType, fallbackName) {
  if (mimeType === "application/pdf") return ".pdf";
  if (mimeType === "image/png") return ".png";
  if (mimeType === "image/jpeg") return ".jpg";
  if (mimeType === "image/webp") return ".webp";
  const ext = path.extname(fallbackName || "").toLowerCase();
  return ext || ".txt";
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
async function runLocalOcrAndSemanticExtract(provider, params) {
  const localOut = await extractDocumentTextLocally({
    buffer: params.buffer,
    fileName: params.fileName,
    declaredMime: params.declaredMime
  });
  const detEntities = extractDeterministicLegalEntities(localOut.extractedText);
  const fallbackClassification = {
    docType: localOut.detectedMimeType === "application/pdf" ? "Documento PDF procesado" : localOut.detectedMimeType.startsWith("image/") ? "Documento escaneado (OCR Tesseract)" : "Documento de texto",
    fueroProbable: "General",
    confidence: `extracci\xF3n_${localOut.ocrMethod}`
  };
  let classification = fallbackClassification;
  let entities = detEntities;
  let summary = localOut.notes;
  let extraNotes = localOut.notes;
  if (provider) {
    try {
      const semantic = await provider.generateJson({
        mode: "AnalisisDocumental",
        tenantId: params.tenantId,
        endpoint: "/api/documents/ocr-extract",
        systemInstruction: params.systemInstruction,
        prompt: `Clasifica y resume objetivamente el texto ya extra\xEDdo de "${params.fileName.slice(0, 120)}" bajo Derecho Paraguayo.
Reglas:
- Extrae exclusivamente partes, fechas, expedientes, montos en Gs. y obligaciones que consten literalmente en el texto.
- NO inventes datos faltantes.

Texto extra\xEDdo:
"""
${localOut.extractedText.slice(0, 16e3)}
"""`,
        schema: {
          type: "object",
          properties: {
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
            notes: { type: "string" }
          },
          required: ["classification", "entities", "summary", "notes"]
        }
      });
      if (semantic.data.classification) classification = semantic.data.classification;
      if (semantic.data.entities) entities = semantic.data.entities;
      if (semantic.data.summary) summary = semantic.data.summary;
      if (semantic.data.notes) extraNotes = `${localOut.notes} \xB7 ${semantic.data.notes}`;
    } catch {
      extraNotes = `${localOut.notes} (Clasificaci\xF3n sem\xE1ntica IA omitida: proveedor IA no disponible; entidades detectadas de forma determin\xEDstica).`;
    }
  }
  return {
    extractedText: localOut.extractedText,
    classification,
    entities,
    summary,
    readableQuality: localOut.readableQuality,
    ocrMethod: localOut.ocrMethod,
    ocrConfidence: localOut.ocrConfidence,
    pages: localOut.pages,
    notes: extraNotes,
    sha256: localOut.sha256
  };
}
async function runPrivateDocumentQA(provider, params) {
  const chunks = await retrievePrivateDocChunks({
    tenantId: params.tenantId,
    query: params.question,
    expedienteRef: params.expedienteRef,
    docId: params.docId,
    limit: 6,
    aiProvider: provider
  });
  if (chunks.length === 0) {
    return {
      answer: "No existen fragmentos indexados en este espacio organizacional para responder con respaldo documental. Sube o indexa primero un documento en Documentos y SHA-256.",
      citations: [],
      missingInformation: ["Sin documentos indexados en el alcance seleccionado."],
      confidenceLevel: "insuficiente",
      retrievedChunksCount: 0,
      retrievalMode: "empty"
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

Fragmentos privados del estudio (organizaci\xF3n aislada):
${contextStr}`;
  const result = await provider.generateJson({
    mode: "AnalisisDocumental",
    tenantId: params.tenantId,
    endpoint: "/api/documents/qa",
    systemInstruction: params.systemInstruction,
    prompt,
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
  return {
    ...result.data,
    retrievedChunksCount: chunks.length,
    retrievalMode: chunks[0]?.retrievalMode || "lexical"
  };
}
async function runContractAnalysis(provider, params) {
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
  const res = await provider.generateJson({
    mode: "AnalisisDocumental",
    tenantId: params.tenantId,
    endpoint: "/api/contracts/analyze",
    systemInstruction: params.systemInstruction,
    prompt,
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
  return res.data;
}
async function runCaseAnalysis(provider, params) {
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
  const res = await provider.generateJson({
    mode: "AnalisisDocumental",
    tenantId: params.tenantId,
    endpoint: "/api/cases/analyze",
    systemInstruction: params.systemInstruction,
    prompt,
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
  return res.data;
}
async function runDocumentValidation(provider, params) {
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
  if (provider) {
    try {
      const llmAudit = await provider.generateJson({
        mode: "RedactorForense",
        tenantId: params.tenantId,
        endpoint: "/api/documents/validate",
        systemInstruction: params.systemInstruction,
        prompt: `Revisa brevemente como agente #19 Legal Style y #20 Validator el siguiente borrador "${params.docType}" (${params.materia}) en Paraguay. Se\xF1ala mejoras puntuales de estilo forense y posibles alertas de citas normativas a confirmar en BACN/CSJ:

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
      styleSuggestions = llmAudit.data.styleSuggestions || [];
      citationAlerts = llmAudit.data.citationAlerts || [];
    } catch {
      styleSuggestions = ["Verificar concordancia entre hechos narrados y petitorio final en lenguaje forense paraguayo."];
      citationAlerts = ["Contrastar art\xEDculos citados en BACN (bacn.gov.py) antes de firmar."];
    }
  } else {
    styleSuggestions = ["Validaci\xF3n estructural determin\xEDstica completada (revisi\xF3n de estilo IA opcional)."];
    citationAlerts = ["Contrastar art\xEDculos citados en BACN (bacn.gov.py) antes de firmar."];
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
async function runClientTriage(provider, params) {
  const prompt = `Ejecuta los agentes #112 Client Intake, #122 Legal Triage y #128 Document Collection para un nuevo asunto en Paraguay:
- Solicitante: ${params.clientName} (${params.clientType})
- Relato inicial: ${params.description.slice(0, 5e3)}

Reglas:
- Clasifica en una de las 14 materias de LexIAParaguay (Laboral, Civil, Procesal Civil, Comercial, Penal, Procesal Penal, Constitucional, Administrativo, Contencioso Administrativo, Tributario, Electoral, Ni\xF1ez, Notarial, Registral).
- Eval\xFAa urgencia procesal (plazos perentorios, medidas cautelares, audiencias pr\xF3ximas, prescripci\xF3n).
- Genera lista realista de documentos que el cliente debe aportar en Paraguay.
- NO inventes fechas ni montos.`;
  const res = await provider.generateJson({
    mode: "AnalisisDocumental",
    tenantId: params.tenantId,
    endpoint: "/api/intake/triage",
    systemInstruction: params.systemInstruction,
    prompt,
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
  return res.data;
}
function getOrchestratorSummary(options) {
  return getAgentsVerificationSummary(options);
}

// server.ts
dotenv.config();
var __dirname = path2.dirname(fileURLToPath(import.meta.url));
var BOOT_TIME = Date.now();
var SYSTEM_INSTRUCTION_BASE = `Eres LEXIA AI, el Asistente Jur\xEDdico de Inteligencia Artificial de LexIAParaguay especializado en el ordenamiento jur\xEDdico de la Rep\xFAblica del Paraguay.

\xC1reas de especializaci\xF3n cubiertas:
- Derecho Constitucional (Constituci\xF3n Nacional de 1992 y Acordadas CSJ)
- Derecho Civil (C\xF3digo Civil Paraguayo Ley 1183/85, Ley 1/92)
- Derecho Procesal Civil (C\xF3digo Procesal Civil Ley 1337/88)
- Derecho Comercial (Ley del Comerciante 1034/83, sociedades, t\xEDtulos valores)
- Derecho Penal (C\xF3digo Penal Ley 1160/97 y Ley 3440/08)
- Derecho Procesal Penal (C\xF3digo Procesal Penal Ley 1286/98)
- Derecho Laboral (C\xF3digo del Trabajo Ley 213/93, Ley 5804/17, CPL Ley 742/61)
- Derecho Administrativo y Contencioso Administrativo (Ley 1462/35, Ley 7021/22 DNCP)
- Derecho Tributario (Ley 6380/19 DNIT: IRE, IVA, IDU, IRP)
- Derecho Electoral (Ley 834/96 C\xF3digo Electoral Paraguayo)
- Derecho de la Ni\xF1ez y Adolescencia (Ley 1680/01)
- Derecho Notarial y Derecho Registral (C\xF3digo de Organizaci\xF3n Judicial, DGRP)

Principios obligatorios de rigor jur\xEDdico y honestidad epist\xE9mica:
1. Prioriza la legislaci\xF3n paraguaya vigente y distingue expresamente entre normas vigentes, modificadas y derogadas.
2. Nunca inventes leyes, n\xFAmeros de art\xEDculos, acuerdos y sentencias, expedientes ni citas jurisprudenciales.
3. Si no dispones de verificaci\xF3n suficiente sobre un fallo o reforma puntual, advi\xE9rtelo expresamente y remite a las fuentes oficiales: BACN (bacn.gov.py/leyes-paraguayas), Gaceta Oficial (gacetaoficial.gov.py), Poder Judicial (pj.gov.py) y Corte Suprema de Justicia (csj.gov.py/legislacion y csj.gov.py/jurisprudencia/).
4. Diferencia claramente entre los hechos aportados por el usuario y tus inferencias o an\xE1lisis jur\xEDdicos.
5. Utiliza lenguaje jur\xEDdico formal paraguayo y expresa c\xE1lculos laborales o patrimoniales en Guaran\xEDes (Gs.) cuando corresponda.
6. Opera estrictamente como herramienta de asistencia al criterio profesional del abogado (sujeto a revisi\xF3n humana #157).

EXTRACCI\xD3N WEB Y VIGENCIA: Respeta la jerarqu\xEDa del Art. 137 de la Constituci\xF3n Nacional. Cita siempre tipo de norma, n\xFAmero, a\xF1o, art\xEDculo, estado de vigencia y fuente oficial.
JURISPRUDENCIA CSJ: Al citar A. y S. o A.I. indica Sala, n\xFAmero, fecha exacta y car\xE1tula solo si constan en fuentes verificadas. Distingue efecto inter partes de l\xEDneas jurisprudenciales reiteradas.
CERO SUPOSICIONES: Si no puedes verificar en fuentes oficiales la vigencia de una ley o el contenido de un fallo CSJ, decl\xE1ralo expresamente.`;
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
    url: "https://www.csj.gov.py/legislacion/"
  },
  Comercial: {
    leyRef: "Ley 1034/83 \xB7 Ley 1183/85",
    label: "BACN Leyes Paraguayas",
    url: "https://www.bacn.gov.py/leyes-paraguayas"
  },
  Penal: {
    leyRef: "Ley 1160/97 \xB7 Ley 3440/08",
    label: "CSJ Jurisprudencia y Leyes",
    url: "https://www.csj.gov.py/legislacion/"
  },
  "Procesal Penal": {
    leyRef: "Ley 1286/98 (CPP)",
    label: "Poder Judicial PY",
    url: "https://www.pj.gov.py/"
  },
  Ni\u00F1ez: {
    leyRef: "Ley 1680/01 (CNA)",
    label: "CSJ Legislaci\xF3n PY",
    url: "https://www.csj.gov.py/legislacion/"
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
    leyRef: "Ley 1462/35 y Ley 7021/22",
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
    url: "https://www.csj.gov.py/legislacion/"
  },
  Registral: {
    leyRef: "Ley 879/81 \xB7 DGRP",
    label: "Poder Judicial PY",
    url: "https://www.pj.gov.py/"
  }
};
function createRateLimiter(options) {
  const buckets = /* @__PURE__ */ new Map();
  return (req, res, next) => {
    const now = Date.now();
    const key = `${options.label}:${req.ip || req.socket.remoteAddress || "unknown"}`;
    const recent = (buckets.get(key) || []).filter((t) => now - t < options.windowMs);
    if (recent.length >= options.maxRequests) {
      const oldest = recent[0] || now;
      const retryAfterSeconds = Math.max(1, Math.ceil((options.windowMs - (now - oldest)) / 1e3));
      res.setHeader("Retry-After", String(retryAfterSeconds));
      return res.status(429).json({
        error: `L\xEDmite temporal de solicitudes alcanzado en ${options.label}. Reintenta en ${retryAfterSeconds}s.`,
        code: "RATE_LIMITED",
        retryAfterSeconds
      });
    }
    recent.push(now);
    buckets.set(key, recent);
    if (buckets.size > 3e3) {
      for (const [bKey, arr] of buckets.entries()) {
        if (arr.every((t) => now - t >= options.windowMs)) buckets.delete(bKey);
      }
    }
    return next();
  };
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
function assessQueryComplexity(params) {
  const { query, mode, documentContext, expedienteContext, messageCount } = params;
  const reasons = [];
  if (mode === "Research") reasons.push("Modo Research (an\xE1lisis profundo)");
  else if (mode === "Pro") reasons.push("An\xE1lisis jur\xEDdico Pro");
  if (/https?:\/\/\S+/i.test(query)) reasons.push("Referencia web URL");
  if (documentContext.trim().length > 0) reasons.push("Contraste con documento adjunto");
  if (expedienteContext.trim().length > 0) reasons.push("Memoria de expediente vinculada");
  if (query.length > 220 || (query.match(/\?/g)?.length || 0) >= 2) reasons.push("Consulta multi-criterio");
  if (messageCount >= 4) reasons.push("Hilo contextual multi-turno");
  let complexityLevel = "est\xE1ndar";
  if (mode === "Research" || reasons.length >= 3) complexityLevel = "alta_complejidad";
  else if (mode === "Pro" || reasons.length >= 1) complexityLevel = "compleja";
  return { complexityLevel, complexityReasons: reasons };
}
function formatProviderErrorResponse(err) {
  if (err instanceof AIProviderUnavailableError) {
    return {
      statusCode: err.statusCode,
      body: {
        error: err.message,
        code: err.code,
        provider: err.provider
      }
    };
  }
  const msg = err instanceof Error ? err.message : "Error consultando el servicio de IA.";
  if (/503|429|ECONNREFUSED|timeout|fetch failed/i.test(msg)) {
    return {
      statusCode: 503,
      body: {
        error: "El proveedor de IA configurado no respondi\xF3 a tiempo o no est\xE1 disponible.",
        code: "AI_PROVIDER_UNAVAILABLE"
      }
    };
  }
  return {
    statusCode: 500,
    body: {
      error: "Error interno al procesar la consulta.",
      code: "INTERNAL_ERROR"
    }
  };
}
var RegisterSchema = z.object({
  email: z.string().trim().email("Correo electr\xF3nico inv\xE1lido.").max(160),
  password: z.string().min(8, "La contrase\xF1a debe tener al menos 8 caracteres.").max(128),
  fullName: z.string().trim().min(2, "Nombre completo requerido.").max(120),
  organizationName: z.string().trim().min(2, "Nombre de estudio u organizaci\xF3n requerido.").max(140),
  matricula: z.string().trim().max(40).optional()
});
var LoginSchema = z.object({
  email: z.string().trim().email("Correo inv\xE1lido.").max(160),
  password: z.string().min(1, "Contrase\xF1a requerida.").max(128)
});
var ChatRequestSchema = z.object({
  messages: z.array(
    z.object({
      role: z.string().max(20).transform(
        (r) => r === "ai" || r === "assistant" || r === "system" ? r : "user"
      ),
      text: z.string().trim().min(1).max(16e3)
    })
  ).min(1).max(30),
  materia: z.string().trim().max(80).default("Laboral"),
  mode: z.enum(["Fast", "Pro", "Research"]).default("Pro"),
  documentContext: z.string().max(15e3).default(""),
  expedienteContext: z.string().max(6e3).default(""),
  expedienteRef: z.string().max(120).optional()
});
var ImportNormativeSchema = z.object({
  sourceName: z.string().trim().min(3).max(160),
  url: z.string().trim().url().max(400),
  docType: z.string().trim().min(2).max(80).default("Ley"),
  publishedAt: z.string().trim().max(60).optional(),
  version: z.string().trim().max(40).optional(),
  ley: z.string().trim().min(3).max(160),
  numero: z.string().trim().min(1).max(80),
  titulo: z.string().trim().min(2).max(200),
  estado: z.string().trim().min(2).max(120).default("Vigente (importada de fuente oficial)"),
  contenido: z.string().trim().min(10).max(2e4)
});
var ALLOWED_STATE_KEYS = /* @__PURE__ */ new Set([
  "expedientes",
  "clientes",
  "tasks",
  "documents",
  "automations",
  "conversations",
  "theme"
]);
function createApp() {
  const app = express();
  app.set("trust proxy", 1);
  app.disable("x-powered-by");
  app.use(cookieParser());
  app.use(express.json({ limit: "15mb" }));
  app.use((req, res, next) => {
    const requestId = crypto6.randomUUID().slice(0, 12);
    res.setHeader("X-Request-Id", requestId);
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
    const frameAncestors = process.env.CSP_FRAME_ANCESTORS?.trim() || "'self' https://aistudio.google.com https://*.google.com https://*.googleusercontent.com";
    res.setHeader(
      "Content-Security-Policy",
      `default-src 'self'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' data: https://fonts.gstatic.com; script-src 'self' 'unsafe-inline'; connect-src 'self'; object-src 'none'; base-uri 'self'; frame-ancestors ${frameAncestors}`
    );
    const allowedOriginsRaw = process.env.ALLOWED_ORIGIN?.trim();
    const origin = req.headers.origin;
    if (allowedOriginsRaw && origin && req.path.startsWith("/api/")) {
      const allowed = allowedOriginsRaw.split(",").map((s) => s.trim()).filter(Boolean);
      if (allowed.includes(origin)) {
        res.setHeader("Access-Control-Allow-Origin", origin);
        res.setHeader("Access-Control-Allow-Credentials", "true");
        res.setHeader("Vary", "Origin");
        res.setHeader("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS");
        res.setHeader(
          "Access-Control-Allow-Headers",
          "Content-Type, Authorization, x-lexia-csrf, x-lexia-workspace-id"
        );
      }
    }
    if (req.method === "OPTIONS" && req.path.startsWith("/api/")) {
      return res.status(204).end();
    }
    return next();
  });
  app.use("/api", (req, res, next) => {
    const start = Date.now();
    res.on("finish", () => {
      if (req.path === "/health") return;
      const logLine = {
        ts: (/* @__PURE__ */ new Date()).toISOString(),
        method: req.method,
        path: req.path,
        status: res.statusCode,
        durationMs: Date.now() - start,
        tenantId: req.auth?.tenant.id || null
      };
      if (process.env.LOG_FORMAT !== "silent") {
        console.log(JSON.stringify(logLine));
      }
    });
    return next();
  });
  const aiRateLimiter = createRateLimiter({
    windowMs: 6e4,
    maxRequests: Number(process.env.RATE_LIMIT_AI_PER_MIN) || 25,
    label: "ai-endpoints"
  });
  const generalApiRateLimiter = createRateLimiter({
    windowMs: 6e4,
    maxRequests: Number(process.env.RATE_LIMIT_API_PER_MIN) || 120,
    label: "api-general"
  });
  app.use("/api", generalApiRateLimiter);
  app.use("/api", attachOptionalAuth);
  app.get("/api/health", async (_req, res) => {
    const dbMode = getPersistenceBackendMode();
    return res.json({
      status: "ok",
      service: "LexIAParaguay",
      persistenceMode: dbMode,
      uptimeSeconds: Math.floor((Date.now() - BOOT_TIME) / 1e3),
      timestamp: (/* @__PURE__ */ new Date()).toISOString()
    });
  });
  app.get("/api/ready", async (_req, res) => {
    const [dbHealth, aiHealth, ocrHealth] = await Promise.all([
      db.checkHealth(),
      getAllProvidersHealth(),
      getOcrCapabilitiesHealth()
    ]);
    const isProd = process.env.NODE_ENV === "production";
    const sessionSecretReady = !isProd || isSessionSecretConfigured();
    const readyForPublicSaas = dbHealth.ok && dbHealth.persistent && sessionSecretReady && aiHealth.activeStatus.status === "ok";
    const statusCode = dbHealth.ok && (!isProd || dbHealth.persistent) ? 200 : 503;
    return res.status(statusCode).json({
      ready: statusCode === 200,
      readyForPublicSaas,
      environment: process.env.NODE_ENV || "development",
      checks: {
        database: dbHealth,
        aiProvider: aiHealth,
        ocrAndStorage: ocrHealth,
        sessionSecretConfigured: isSessionSecretConfigured()
      },
      blockers: [
        ...!dbHealth.persistent ? ["Base de datos PostgreSQL no configurada (DATABASE_URL)"] : [],
        ...!dbHealth.ok ? [dbHealth.error || "Error de conexi\xF3n PostgreSQL"] : [],
        ...aiHealth.activeStatus.status !== "ok" ? [aiHealth.activeStatus.detail] : [],
        ...isProd && !sessionSecretReady ? ["Falta SESSION_SECRET (>= 24 caracteres) en producci\xF3n"] : []
      ],
      timestamp: (/* @__PURE__ */ new Date()).toISOString()
    });
  });
  app.get("/api/panel", async (_req, res) => {
    const [dbHealth, aiHealth, ocrHealth] = await Promise.all([
      db.checkHealth(),
      getAllProvidersHealth(),
      getOcrCapabilitiesHealth()
    ]);
    const summary = getOrchestratorSummary({
      aiHealthy: aiHealth.activeStatus.status === "ok",
      dbPersistent: dbHealth.persistent
    });
    const isProd = process.env.NODE_ENV === "production";
    const sessionSecretReady = !isProd || isSessionSecretConfigured();
    return res.json({
      platform: "LexIAParaguay",
      backendMode: "express-multitenant",
      persistenceMode: dbHealth.mode,
      databasePersistent: dbHealth.persistent,
      pgvectorAvailable: dbHealth.pgvectorAvailable,
      streamingEnabled: true,
      rateLimitActive: true,
      authMode: "server-sessions-http-only-scrypt",
      multiAgentOrchestrator: summary,
      productionReadiness: {
        readyForPublicSaas: dbHealth.ok && dbHealth.persistent && sessionSecretReady && aiHealth.activeStatus.status === "ok",
        summary: dbHealth.persistent && aiHealth.activeStatus.status === "ok" ? "Entorno listo con PostgreSQL persistente y proveedor IA activo." : "Entorno parcialmente listo: revisa databasePersistent y aiProviders antes de abrir a clientes externos."
      },
      aiProviders: aiHealth,
      ocrCapabilities: ocrHealth,
      integrations: {
        postgresql: {
          configured: dbHealth.persistent,
          required: true,
          status: dbHealth.ok ? dbHealth.persistent ? "operativo" : "dev_memory_temporal" : "error",
          envVars: ["DATABASE_URL"]
        },
        ollamaLocalAi: {
          configured: aiHealth.ollama.status === "ok",
          required: true,
          status: aiHealth.ollama.status,
          envVars: ["OLLAMA_BASE_URL", "OLLAMA_MODEL", "OLLAMA_EMBED_MODEL"]
        },
        geminiOptionalApi: {
          configured: aiHealth.gemini.status === "ok",
          required: false,
          status: aiHealth.gemini.status,
          envVars: ["GEMINI_API_KEY", "AI_DISABLE_EXTERNAL"]
        },
        ocrLocalTesseract: {
          configured: ocrHealth.tesseractCliInstalled || ocrHealth.tesseractJsBundled,
          required: false,
          status: ocrHealth.offlineSpaTrainedDataPresent ? "operativo_offline" : "parcial_sin_spa_local",
          envVars: ["OCR_LANGS", "TESSDATA_PREFIX", "PRIVATE_STORAGE_DIR"]
        },
        ragNormativoHibrido: {
          configured: true,
          required: false,
          status: dbHealth.pgvectorAvailable ? "pgvector+corpus_local" : "hybrid_cosine_lexical+corpus_local",
          envVars: ["DATABASE_URL"]
        }
      },
      timestamp: (/* @__PURE__ */ new Date()).toISOString()
    });
  });
  app.post("/api/auth/register", async (req, res) => {
    try {
      const parsed = RegisterSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({
          error: parsed.error.issues[0]?.message || "Datos de registro inv\xE1lidos.",
          code: "VALIDATION_ERROR"
        });
      }
      const ipScope = `reg:${req.ip || "unknown"}`;
      const limit = await db.checkAndIncrementAuthAttempt(ipScope, 12, 15 * 6e4, 15 * 6e4);
      if (!limit.allowed) {
        return res.status(429).json({
          error: `Demasiados intentos de registro. Reintenta en ${limit.retryAfterSeconds}s.`,
          code: "RATE_LIMITED"
        });
      }
      const passwordHash = await hashPassword(parsed.data.password);
      const created = await db.createUserWithTenant({
        email: parsed.data.email,
        fullName: parsed.data.fullName,
        matricula: parsed.data.matricula,
        organizationName: parsed.data.organizationName,
        passwordHash,
        role: "owner"
      });
      const sessionData = await issueUserSession(req, res, {
        userId: created.user.id,
        tenantId: created.tenant.id
      });
      await recordAuditEvent(created.tenant.id, {
        actor: created.user.email,
        action: "Cuenta y organizaci\xF3n creadas",
        category: "autenticacion",
        materia: "General",
        agentsInvoked: ["#155 Confidentiality"],
        sourcesUsed: [],
        verificationStatus: "verificado",
        summary: `Alta inicial de organizaci\xF3n "${created.tenant.name}" con rol ${created.membership.role}.`
      });
      return res.status(201).json({
        authenticated: true,
        user: {
          id: created.user.id,
          email: created.user.email,
          nombre: created.user.fullName,
          matricula: created.user.matricula || "Sin matr\xEDcula registrada",
          role: created.membership.role
        },
        tenant: {
          id: created.tenant.id,
          name: created.tenant.name,
          slug: created.tenant.slug,
          plan: created.tenant.plan
        },
        csrfToken: sessionData.csrfToken,
        expiresAt: sessionData.expiresAt
      });
    } catch (err) {
      if (err instanceof Error && err.message === "EMAIL_ALREADY_EXISTS") {
        return res.status(409).json({
          error: "Ya existe una cuenta registrada con ese correo electr\xF3nico.",
          code: "EMAIL_ALREADY_EXISTS"
        });
      }
      if (err instanceof Error && err.message.includes("DATABASE_NOT_CONFIGURED")) {
        return res.status(503).json({
          error: "Base de datos PostgreSQL no configurada en producci\xF3n.",
          code: "DATABASE_NOT_CONFIGURED"
        });
      }
      return res.status(500).json({ error: "No se pudo completar el registro.", code: "REGISTER_ERROR" });
    }
  });
  app.post("/api/auth/login", async (req, res) => {
    try {
      const parsed = LoginSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({
          error: "Credenciales inv\xE1lidas.",
          code: "INVALID_CREDENTIALS"
        });
      }
      const emailNorm = parsed.data.email.toLowerCase();
      const scopeKey = `login:${req.ip || "unknown"}:${emailNorm}`;
      const attempt = await db.checkAndIncrementAuthAttempt(scopeKey, 8, 15 * 6e4, 15 * 6e4);
      if (!attempt.allowed) {
        return res.status(429).json({
          error: `Demasiados intentos fallidos. Espera ${attempt.retryAfterSeconds}s antes de reintentar.`,
          code: "AUTH_RATE_LIMITED"
        });
      }
      const user = await db.findUserByEmail(emailNorm);
      if (!user || !user.isActive) {
        await verifyDummyPasswordTiming(parsed.data.password);
        return res.status(401).json({ error: "Credenciales inv\xE1lidas.", code: "INVALID_CREDENTIALS" });
      }
      const passwordOk = await verifyPassword(parsed.data.password, user.passwordHash);
      if (!passwordOk) {
        return res.status(401).json({ error: "Credenciales inv\xE1lidas.", code: "INVALID_CREDENTIALS" });
      }
      const membershipInfo = await db.getPrimaryMembershipForUser(user.id);
      if (!membershipInfo) {
        return res.status(403).json({
          error: "El usuario no posee membres\xEDa organizacional activa.",
          code: "MEMBERSHIP_MISSING"
        });
      }
      await db.clearAuthAttempts(scopeKey);
      const sessionData = await issueUserSession(req, res, {
        userId: user.id,
        tenantId: membershipInfo.tenant.id
      });
      await recordAuditEvent(membershipInfo.tenant.id, {
        actor: user.email,
        action: "Inicio de sesi\xF3n autenticado",
        category: "autenticacion",
        materia: "General",
        agentsInvoked: ["#155 Confidentiality"],
        sourcesUsed: [],
        verificationStatus: "verificado",
        summary: `Acceso con rol ${membershipInfo.membership.role}.`
      });
      return res.json({
        authenticated: true,
        user: {
          id: user.id,
          email: user.email,
          nombre: user.fullName,
          matricula: user.matricula || "Sin matr\xEDcula registrada",
          role: membershipInfo.membership.role
        },
        tenant: {
          id: membershipInfo.tenant.id,
          name: membershipInfo.tenant.name,
          slug: membershipInfo.tenant.slug,
          plan: membershipInfo.tenant.plan
        },
        csrfToken: sessionData.csrfToken,
        expiresAt: sessionData.expiresAt
      });
    } catch (err) {
      if (err instanceof Error && err.message.includes("DATABASE_NOT_CONFIGURED")) {
        return res.status(503).json({
          error: "Base de datos PostgreSQL no configurada en producci\xF3n.",
          code: "DATABASE_NOT_CONFIGURED"
        });
      }
      return res.status(500).json({ error: "Error al iniciar sesi\xF3n.", code: "LOGIN_ERROR" });
    }
  });
  app.post("/api/auth/logout", async (req, res) => {
    const rawToken = extractRawSessionToken(req);
    if (req.auth && req.headers["x-lexia-csrf"] !== req.auth.session.csrfToken) {
      if (req.cookies?.lexia_sid) {
        return res.status(403).json({ error: "Token CSRF inv\xE1lido.", code: "CSRF_TOKEN_INVALID" });
      }
    }
    if (rawToken) {
      await db.revokeSessionByTokenHash(hashSessionToken(rawToken)).catch(() => {
      });
    }
    clearUserSessionCookie(req, res);
    return res.json({ authenticated: false, loggedOut: true });
  });
  app.get("/api/auth/me", (req, res) => {
    if (!req.auth) {
      return res.json({ authenticated: false });
    }
    return res.json(serializePublicSession(req.auth));
  });
  app.get("/api/tenants/me", requireAuth, (req, res) => {
    return res.json({
      tenant: req.auth.tenant,
      role: req.auth.role
    });
  });
  app.get("/api/tenants/members", requireAuth, async (req, res) => {
    const members = await db.listTenantMembers(req.auth.tenant.id);
    return res.json({ tenantId: req.auth.tenant.id, members });
  });
  app.post(
    "/api/tenants/members",
    requireAuth,
    csrfGuard,
    requireRole(["owner", "admin"]),
    async (req, res) => {
      const MemberSchema = z.object({
        email: z.string().trim().email(),
        fullName: z.string().trim().min(2).max(120),
        password: z.string().min(8).max(128),
        matricula: z.string().trim().max(40).optional(),
        role: z.enum(["admin", "abogado", "asistente", "lectura"]).default("abogado")
      });
      const parsed = MemberSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: parsed.error.issues[0]?.message || "Datos inv\xE1lidos." });
      }
      try {
        const passwordHash = await hashPassword(parsed.data.password);
        const created = await db.createUserInExistingTenant({
          email: parsed.data.email,
          fullName: parsed.data.fullName,
          matricula: parsed.data.matricula,
          passwordHash,
          tenantId: req.auth.tenant.id,
          role: parsed.data.role
        });
        return res.status(201).json({
          userId: created.user.id,
          email: created.user.email,
          fullName: created.user.fullName,
          role: created.membership.role
        });
      } catch (err) {
        if (err instanceof Error && err.message === "EMAIL_ALREADY_EXISTS") {
          return res.status(409).json({ error: "Ese correo ya se encuentra registrado." });
        }
        return res.status(500).json({ error: "No se pudo agregar el miembro." });
      }
    }
  );
  app.get("/api/state/:recordKey", requireAuth, async (req, res) => {
    const { recordKey } = req.params;
    if (!ALLOWED_STATE_KEYS.has(recordKey)) {
      return res.status(400).json({ error: "Clave de persistencia no permitida." });
    }
    const tenantId = req.auth.tenant.id;
    const record = await db.getWorkspaceRecord(tenantId, recordKey);
    return res.json({
      configured: true,
      mode: getPersistenceBackendMode(),
      tenantId,
      data: record.data,
      updatedAt: record.updatedAt
    });
  });
  app.put(
    "/api/state/:recordKey",
    requireAuth,
    csrfGuard,
    requireRole(["owner", "admin", "abogado", "asistente"]),
    async (req, res) => {
      const { recordKey } = req.params;
      if (!ALLOWED_STATE_KEYS.has(recordKey)) {
        return res.status(400).json({ error: "Clave de persistencia no permitida." });
      }
      const tenantId = req.auth.tenant.id;
      await db.upsertWorkspaceRecord(tenantId, recordKey, req.body?.payload);
      return res.json({
        configured: true,
        mode: getPersistenceBackendMode(),
        tenantId,
        savedInCloud: true
      });
    }
  );
  app.delete(
    "/api/state/:recordKey",
    requireAuth,
    csrfGuard,
    requireRole(["owner", "admin", "abogado"]),
    async (req, res) => {
      const { recordKey } = req.params;
      if (!ALLOWED_STATE_KEYS.has(recordKey)) {
        return res.status(400).json({ error: "Clave de persistencia no permitida." });
      }
      const tenantId = req.auth.tenant.id;
      const deleted = await db.deleteWorkspaceRecord(tenantId, recordKey);
      return res.json({ configured: true, deletedInCloud: deleted, tenantId });
    }
  );
  app.get("/api/agents/governance", async (_req, res) => {
    const [dbHealth, aiHealth] = await Promise.all([db.checkHealth(), getAllProvidersHealth()]);
    const aiHealthy = aiHealth.activeStatus.status === "ok";
    const summary = getOrchestratorSummary({
      aiHealthy,
      dbPersistent: dbHealth.persistent
    });
    const verifiedAgents = getVerifiedAgentCatalog({
      aiHealthy,
      dbPersistent: dbHealth.persistent
    });
    return res.json({
      platform: "LexIAParaguay",
      summary,
      paraguayProfiles: PARAGUAY_PROFILES,
      agents: verifiedAgents,
      aiProvider: aiHealth,
      databasePersistent: dbHealth.persistent
    });
  });
  app.get("/api/normative/updates", async (_req, res) => {
    const feed = await getNormativeUpdatesFeed();
    return res.json(feed);
  });
  app.get("/api/normative/sources", async (_req, res) => {
    const sources = await db.listNormativeSources().catch(() => []);
    return res.json({
      curatedCodigosCount: CODIGOS_PARAGUAY.length,
      importedSourcesCount: sources.length,
      importedSources: sources
    });
  });
  app.post(
    "/api/normative/import",
    requireAuth,
    csrfGuard,
    requireRole(["owner", "admin", "abogado"]),
    async (req, res) => {
      const parsed = ImportNormativeSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({
          error: parsed.error.issues[0]?.message || "Datos inv\xE1lidos para importaci\xF3n oficial."
        });
      }
      try {
        const provider = resolveAIProvider();
        const imported = await importOfficialNormativeSource({
          ...parsed.data,
          aiProvider: provider
        });
        await recordAuditEvent(req.auth.tenant.id, {
          actor: req.auth.user.email,
          action: `Importaci\xF3n normativa oficial (${parsed.data.ley} ${parsed.data.numero})`,
          category: "validacion",
          materia: "General",
          agentsInvoked: ["#2 Legislation Finder", "#8 Regulatory Updates"],
          sourcesUsed: [parsed.data.url],
          verificationStatus: "verificado",
          summary: parsed.data.titulo
        });
        return res.status(201).json(imported);
      } catch (err) {
        return res.status(400).json({
          error: err instanceof Error ? err.message : "No se pudo importar la fuente oficial."
        });
      }
    }
  );
  app.post("/api/chat", requireAuth, csrfGuard, aiRateLimiter, async (req, res) => {
    try {
      const parsed = ChatRequestSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: "Solicitud de chat inv\xE1lida." });
      }
      const { messages, materia, mode, documentContext, expedienteContext, expedienteRef } = parsed.data;
      const tenantId = req.auth.tenant.id;
      const provider = resolveAIProvider();
      const lastUserText = [...messages].reverse().find((m) => m.role !== "ai")?.text || messages[messages.length - 1].text;
      const privateChunks = await retrievePrivateDocChunks({
        tenantId,
        query: lastUserText,
        expedienteRef,
        limit: 4,
        aiProvider: provider
      });
      const orchestrationPlan = planMultiAgentExecution({
        query: lastUserText,
        materia,
        mode,
        hasDocument: documentContext.trim().length > 0 || privateChunks.length > 0,
        hasExpediente: expedienteContext.trim().length > 0,
        privateChunks
      });
      const { contextBlock, ragTrace } = await retrieveNormativeContextHybrid({
        query: lastUserText,
        materia,
        aiProvider: provider
      });
      const privateDocBlock = privateChunks.length > 0 ? `Fragmentos privados recuperados del estudio (tenant aislado; citar como [Archivo \xB7 Frag. X]):
` + privateChunks.map((c) => `[${c.docName} \xB7 Frag. ${c.chunkIndex} \xB7 P\xE1g. ~${c.pageEstimate}]: ${c.text}`).join("\n") : "";
      const systemParts = [
        SYSTEM_INSTRUCTION_BASE,
        `Fuero / Materia seleccionada: ${materia}.`,
        `Modo de an\xE1lisis solicitado: ${mode}.`,
        contextBlock,
        `Directiva Orquestador (#151): Intenci\xF3n=${orchestrationPlan.intentLabel} | Perfiles PY=${orchestrationPlan.pyProfiles.map((p) => `${p.code} (${p.cautionNote})`).join(" ; ")}.`
      ];
      if (privateDocBlock) systemParts.push(privateDocBlock);
      if (expedienteContext.trim()) {
        systemParts.push(`Contexto del expediente activo:
${expedienteContext.trim().slice(0, 4e3)}`);
      }
      if (documentContext.trim()) {
        systemParts.push(`Documento adjunto:
"""
${documentContext.trim().slice(0, 1e4)}
"""`);
      }
      const aiRes = await provider.generateText({
        mode,
        systemInstruction: systemParts.join("\n\n"),
        messages,
        tenantId,
        endpoint: "/api/chat"
      });
      if (!aiRes.text) {
        return res.status(502).json({
          error: "El modelo no devolvi\xF3 contenido legible para esta consulta.",
          code: "EMPTY_RESPONSE"
        });
      }
      const citation = buildCitationFromResponse(aiRes.text, materia);
      const verificationReport = verifyLegalResponse({
        responseText: aiRes.text,
        materia,
        retrievedRefs: ragTrace.retrievedRefs,
        privateChunks
      });
      await recordAuditEvent(tenantId, {
        actor: `${req.auth.user.email} \xB7 /api/chat`,
        action: `Consulta orquestada (${orchestrationPlan.intentLabel})`,
        category: "consulta_ia",
        materia,
        agentsInvoked: orchestrationPlan.selectedAgents.map((a) => `${a.catalogId} ${a.name}`),
        expedienteRef,
        sourcesUsed: ragTrace.retrievedRefs.map((r) => `${r.ley} ${r.numero}`),
        verificationStatus: verificationReport.requiresOfficialVerification.length > 0 ? "con_advertencias" : "verificado",
        summary: lastUserText.slice(0, 140)
      });
      return res.json({
        text: aiRes.text,
        citation,
        materia,
        modelUsed: aiRes.modelUsed,
        providerUsed: aiRes.provider,
        ragTrace,
        orchestrationPlan,
        verificationReport
      });
    } catch (error) {
      const formatted = formatProviderErrorResponse(error);
      return res.status(formatted.statusCode).json(formatted.body);
    }
  });
  app.post(
    "/api/chat/stream",
    requireAuth,
    csrfGuard,
    aiRateLimiter,
    async (req, res) => {
      const abortController = new AbortController();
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
          abortController.abort();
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
        const parsed = ChatRequestSchema.safeParse(req.body);
        if (!parsed.success) {
          return res.status(400).json({ error: "Solicitud de chat inv\xE1lida." });
        }
        const { messages, materia, mode, documentContext, expedienteContext, expedienteRef } = parsed.data;
        const tenantId = req.auth.tenant.id;
        const provider = resolveAIProvider();
        res.setHeader("Content-Type", "text/event-stream; charset=utf-8");
        res.setHeader("Cache-Control", "no-cache, no-transform");
        res.setHeader("Connection", "keep-alive");
        res.setHeader("X-Accel-Buffering", "no");
        res.flushHeaders?.();
        const t0 = Date.now();
        const lastUserText = [...messages].reverse().find((m) => m.role !== "ai")?.text || messages[messages.length - 1].text;
        const privateChunks = await retrievePrivateDocChunks({
          tenantId,
          query: lastUserText,
          expedienteRef,
          limit: 4,
          aiProvider: provider
        });
        const orchestrationPlan = planMultiAgentExecution({
          query: lastUserText,
          materia,
          mode,
          hasDocument: documentContext.trim().length > 0 || privateChunks.length > 0,
          hasExpediente: expedienteContext.trim().length > 0,
          privateChunks
        });
        const { complexityLevel, complexityReasons } = assessQueryComplexity({
          query: lastUserText,
          mode,
          documentContext,
          expedienteContext,
          messageCount: messages.length
        });
        sendSse("status", {
          stage: "context",
          stepIndex: 1,
          totalSteps: 4,
          progressPct: 14,
          message: `Orquestador #151: ${orchestrationPlan.intentLabel} (${materia})...`,
          detail: `${orchestrationPlan.selectedAgents.length} agentes \xB7 Proveedor ${provider.id}`,
          complexityLevel,
          complexityReasons,
          orchestrationPlan,
          elapsedMs: Date.now() - t0
        });
        const { contextBlock, ragTrace } = await retrieveNormativeContextHybrid({
          query: lastUserText,
          materia,
          aiProvider: provider
        });
        if (clientClosed) {
          stopThinkingHeartbeat();
          return res.end();
        }
        sendSse("status", {
          stage: "rag",
          stepIndex: 2,
          totalSteps: 4,
          progressPct: 40,
          message: ragTrace.retrievedCount > 0 || privateChunks.length > 0 ? `${ragTrace.retrievedCount} norma(s) PY y ${privateChunks.length} fragmento(s) privados recuperados` : `Contexto base de ${materia} preparado`,
          detail: `Grounding: ${ragTrace.groundingMode} \xB7 Aislamiento #155: ${req.auth.tenant.name}`,
          complexityLevel,
          complexityReasons,
          orchestrationPlan,
          ragTrace,
          elapsedMs: Date.now() - t0
        });
        const privateDocBlock = privateChunks.length > 0 ? `Fragmentos privados recuperados del estudio:
` + privateChunks.map((c) => `[${c.docName} \xB7 Frag. ${c.chunkIndex} \xB7 P\xE1g. ~${c.pageEstimate}]: ${c.text}`).join("\n") : "";
        const systemParts = [
          SYSTEM_INSTRUCTION_BASE,
          `Fuero / Materia seleccionada: ${materia}.`,
          `Modo de an\xE1lisis solicitado: ${mode}.`,
          contextBlock,
          `Directiva Orquestador (#151): Intenci\xF3n=${orchestrationPlan.intentLabel} | Perfiles PY=${orchestrationPlan.pyProfiles.map((p) => `${p.code} (${p.cautionNote})`).join(" ; ")}.`
        ];
        if (privateDocBlock) systemParts.push(privateDocBlock);
        if (expedienteContext.trim()) {
          systemParts.push(`Contexto del expediente activo:
${expedienteContext.trim().slice(0, 4e3)}`);
        }
        if (documentContext.trim()) {
          systemParts.push(`Documento adjunto:
"""
${documentContext.trim().slice(0, 1e4)}
"""`);
        }
        sendSse("status", {
          stage: "thinking",
          stepIndex: 3,
          totalSteps: 4,
          progressPct: 56,
          message: `Consultando proveedor IA (${provider.id}) en ${materia}...`,
          detail: "Verificando vigencia normativa, jerarqu\xEDa Art. 137 CN y fuentes oficiales",
          complexityLevel,
          complexityReasons,
          ragTrace,
          elapsedMs: Date.now() - t0
        });
        let heartbeatTick = 0;
        thinkingHeartbeat = setInterval(() => {
          if (clientClosed || res.writableEnded) {
            stopThinkingHeartbeat();
            return;
          }
          heartbeatTick += 1;
          sendSse("status", {
            stage: "thinking",
            stepIndex: 3,
            totalSteps: 4,
            progressPct: Math.min(72, 56 + heartbeatTick * 4),
            message: "Contrastando art\xEDculos aplicables y fuentes oficiales (BACN / PJ / CSJ)...",
            detail: `Proveedor ${provider.id} \xB7 Modo ${mode}`,
            complexityLevel,
            complexityReasons,
            ragTrace,
            elapsedMs: Date.now() - t0
          });
        }, 1800);
        let fullText = "";
        let usedModel = "";
        let hasStartedStreaming = false;
        for await (const chunk of provider.streamChat({
          mode,
          systemInstruction: systemParts.join("\n\n"),
          messages,
          signal: abortController.signal,
          tenantId,
          endpoint: "/api/chat/stream"
        })) {
          if (clientClosed || res.writableEnded) break;
          usedModel = chunk.modelUsed;
          if (chunk.delta) {
            if (!hasStartedStreaming) {
              hasStartedStreaming = true;
              stopThinkingHeartbeat();
              sendSse("status", {
                stage: "streaming",
                stepIndex: 4,
                totalSteps: 4,
                progressPct: 78,
                message: "Redactando respuesta jur\xEDdica fundamentada en vivo...",
                detail: `Streaming activo \xB7 ${usedModel} (${chunk.provider})`,
                complexityLevel,
                complexityReasons,
                modelUsed: usedModel,
                ragTrace,
                elapsedMs: Date.now() - t0
              });
            }
            fullText += chunk.delta;
            const charCount = fullText.length;
            const wordCount = fullText.trim() ? fullText.trim().split(/\s+/).length : 0;
            sendSse("chunk", { delta: chunk.delta, charCount, wordCount });
          }
        }
        stopThinkingHeartbeat();
        if (clientClosed) return res.end();
        const trimmed = fullText.trim();
        if (!trimmed) {
          sendSse("error", {
            error: "El proveedor de IA no devolvi\xF3 contenido legible para esta consulta.",
            code: "EMPTY_RESPONSE"
          });
          return res.end();
        }
        const citation = buildCitationFromResponse(trimmed, materia);
        const verificationReport = verifyLegalResponse({
          responseText: trimmed,
          materia,
          retrievedRefs: ragTrace.retrievedRefs,
          privateChunks
        });
        await recordAuditEvent(tenantId, {
          actor: `${req.auth.user.email} \xB7 /api/chat/stream`,
          action: `Consulta SSE (${orchestrationPlan.intentLabel})`,
          category: "consulta_ia",
          materia,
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
          providerUsed: provider.id,
          complexityLevel,
          complexityReasons,
          ragTrace,
          orchestrationPlan,
          verificationReport,
          charCount: trimmed.length,
          wordCount: trimmed.split(/\s+/).length,
          timingMs: Date.now() - t0
        });
        return res.end();
      } catch (error) {
        stopThinkingHeartbeat();
        const formatted = formatProviderErrorResponse(error);
        if (!res.headersSent) {
          return res.status(formatted.statusCode).json(formatted.body);
        }
        sendSse("error", formatted.body);
        return res.end();
      }
    }
  );
  app.post(
    "/api/analyze-document",
    requireAuth,
    csrfGuard,
    aiRateLimiter,
    async (req, res) => {
      try {
        const { documentText, documentName = "Documento jur\xEDdico" } = req.body || {};
        if (typeof documentText !== "string" || !documentText.trim()) {
          return res.status(400).json({ error: "Se requiere el texto del documento para analizarlo." });
        }
        const provider = resolveAIProvider();
        const prompt = `Analiza el siguiente documento jur\xEDdico ("${String(documentName).slice(0, 120)}") bajo la legislaci\xF3n vigente de la Rep\xFAblica del Paraguay.
Reglas:
- Distingue estrictamente entre hechos literales del texto y riesgos jur\xEDdicos detectados.
- No inventes fechas, art\xEDculos ni cl\xE1usulas que no surjan del documento.

Documento:
"""
${documentText.slice(0, 14e3)}
"""`;
        const result = await provider.generateJson({
          mode: "AnalisisDocumental",
          systemInstruction: SYSTEM_INSTRUCTION_BASE,
          prompt,
          tenantId: req.auth.tenant.id,
          endpoint: "/api/analyze-document",
          schema: {
            type: "object",
            properties: {
              resumen: { type: "string" },
              risks: { type: "array" },
              dates: { type: "array" },
              vigencia: { type: "object" },
              suggestedQuestions: { type: "array" }
            },
            required: ["resumen", "risks", "dates", "vigencia", "suggestedQuestions"]
          }
        });
        return res.json(result.data);
      } catch (err) {
        const formatted = formatProviderErrorResponse(err);
        return res.status(formatted.statusCode).json(formatted.body);
      }
    }
  );
  app.post(
    "/api/draft-document",
    requireAuth,
    csrfGuard,
    aiRateLimiter,
    async (req, res) => {
      try {
        const { docType, materia = "Laboral", fields = {} } = req.body || {};
        if (!docType || typeof docType !== "string") {
          return res.status(400).json({ error: "Se requiere el tipo de documento jur\xEDdico." });
        }
        const provider = resolveAIProvider();
        const serializedFields = JSON.stringify(fields, null, 2).slice(0, 6e3);
        const prompt = `Redacta un borrador formal en espa\xF1ol forense de la Rep\xFAblica del Paraguay para el tipo de escrito: "${docType}" (Materia: ${materia}).
Datos proporcionados por el abogado:
${serializedFields}

Reglas obligatorias:
1. NO inventes n\xFAmeros de c\xE9dula, RUC, matr\xEDculas, domicilios, fechas, montos ni hechos que no figuren en los datos.
2. Donde falte un dato obligatorio, coloca exactamente el marcador [COMPLETAR: descripci\xF3n del dato].
3. Usa la estructura procesal o contractual paraguaya vigente (Encabezado, Objeto, Hechos/Antecedentes, Derecho, Petitorio/Cl\xE1usulas).`;
        const aiRes = await provider.generateText({
          mode: "RedactorForense",
          systemInstruction: SYSTEM_INSTRUCTION_BASE,
          prompt,
          tenantId: req.auth.tenant.id,
          endpoint: "/api/draft-document"
        });
        return res.json({
          draftText: aiRes.text,
          modelUsed: aiRes.modelUsed,
          providerUsed: aiRes.provider
        });
      } catch (err) {
        const formatted = formatProviderErrorResponse(err);
        return res.status(formatted.statusCode).json(formatted.body);
      }
    }
  );
  app.post("/api/lead-webhook", (req, res) => {
    const LeadSchema = z.object({
      nombre: z.string().trim().min(2).max(120),
      whatsapp: z.string().trim().min(6).max(40),
      area: z.string().trim().max(80).optional(),
      tipo: z.string().trim().max(80).optional(),
      timestampOficialPy: z.string().trim().max(80).optional()
    });
    const parsed = LeadSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        status: "error",
        message: "Nombre y WhatsApp v\xE1lidos son obligatorios."
      });
    }
    return res.json({
      status: "success",
      receivedAt: (/* @__PURE__ */ new Date()).toISOString(),
      message: "Consulta registrada correctamente en el servidor de LexIAParaguay."
    });
  });
  app.get("/api/documents/indexed", requireAuth, async (req, res) => {
    const tenantId = req.auth.tenant.id;
    return res.json({
      workspaceId: tenantId,
      documents: await listIndexedDocuments(tenantId)
    });
  });
  app.get("/api/documents/jobs/:jobId", requireAuth, async (req, res) => {
    const job = await db.getIngestionJob(req.auth.tenant.id, req.params.jobId);
    if (!job) {
      return res.status(404).json({ error: "Trabajo de ingesta no encontrado." });
    }
    return res.json({ job });
  });
  app.get(
    "/api/documents/indexed/:docId/download",
    requireAuth,
    async (req, res) => {
      const tenantId = req.auth.tenant.id;
      const meta = await getIndexedDocument(tenantId, req.params.docId);
      if (!meta || !meta.storageKey) {
        return res.status(404).json({ error: "Archivo privado no encontrado en este estudio." });
      }
      try {
        const buf = readPrivateBufferFromDisk(tenantId, meta.storageKey);
        if (!buf) {
          return res.status(404).json({ error: "Archivo f\xEDsico no encontrado en almacenamiento." });
        }
        res.setHeader("Content-Type", meta.mimeType || "application/octet-stream");
        res.setHeader(
          "Content-Disposition",
          `attachment; filename="${meta.docName.replace(/[^a-zA-Z0-9._-]/g, "_")}"`
        );
        return res.send(buf);
      } catch (err) {
        if (err instanceof DocumentUploadError) {
          return res.status(err.statusCode).json({ error: err.message, code: err.code });
        }
        return res.status(500).json({ error: "No se pudo descargar el documento." });
      }
    }
  );
  app.delete(
    "/api/documents/indexed/:docId",
    requireAuth,
    csrfGuard,
    requireRole(["owner", "admin", "abogado"]),
    async (req, res) => {
      const tenantId = req.auth.tenant.id;
      const deletedDoc = await deleteIndexedDocument(tenantId, req.params.docId);
      if (deletedDoc?.storageKey) {
        deletePrivateFileFromDisk(tenantId, deletedDoc.storageKey);
      }
      return res.json({ deleted: Boolean(deletedDoc), workspaceId: tenantId });
    }
  );
  app.post(
    "/api/documents/ocr-extract",
    requireAuth,
    csrfGuard,
    requireRole(["owner", "admin", "abogado", "asistente"]),
    aiRateLimiter,
    async (req, res) => {
      const tenantId = req.auth.tenant.id;
      const jobId = `job-${crypto6.randomUUID()}`;
      const {
        fileName = "Documento.pdf",
        mimeType,
        base64Data,
        rawText,
        expedienteRef = "Sin vincular",
        autoIndex = true
      } = req.body || {};
      if (!base64Data && (!rawText || typeof rawText !== "string" || !rawText.trim())) {
        return res.status(400).json({
          error: "Se requiere un archivo (PDF/imagen en base64) o texto documental para procesar OCR."
        });
      }
      await db.createIngestionJob({
        id: jobId,
        tenantId,
        fileName: String(fileName).slice(0, 140),
        status: "recibido",
        pagesProcessed: 0,
        createdAt: (/* @__PURE__ */ new Date()).toISOString(),
        updatedAt: (/* @__PURE__ */ new Date()).toISOString()
      });
      try {
        let buffer;
        let declaredMime = typeof mimeType === "string" ? mimeType : void 0;
        if (typeof base64Data === "string" && base64Data.trim()) {
          const cleanB64 = base64Data.includes(",") ? base64Data.split(",")[1] : base64Data;
          buffer = Buffer.from(cleanB64, "base64");
        } else {
          buffer = Buffer.from(String(rawText).trim(), "utf8");
          declaredMime = "text/plain";
        }
        await db.updateIngestionJob(tenantId, jobId, { status: "procesando" });
        const provider = resolveAIProvider();
        const ocrResult = await runLocalOcrAndSemanticExtract(provider, {
          fileName: String(fileName).slice(0, 140),
          buffer,
          declaredMime,
          systemInstruction: SYSTEM_INSTRUCTION_BASE,
          tenantId
        });
        const storedFile = savePrivateBufferToDisk({
          tenantId,
          buffer,
          extension: getExtensionForMime(declaredMime || "application/octet-stream", String(fileName))
        });
        let indexedMeta = null;
        if (autoIndex && ocrResult.extractedText.trim()) {
          const indexed = await indexPrivateDocument({
            tenantId,
            docName: String(fileName).slice(0, 140),
            docType: ocrResult.classification.docType || "Documento jur\xEDdico",
            expedienteRef: String(expedienteRef),
            mimeType: declaredMime || "application/octet-stream",
            byteSize: buffer.byteLength,
            storageKey: storedFile.storageKey,
            text: ocrResult.extractedText,
            pages: ocrResult.pages,
            ocrMethod: ocrResult.ocrMethod,
            ocrConfidence: ocrResult.ocrConfidence,
            sha256: ocrResult.sha256,
            summary: ocrResult.summary,
            aiProvider: provider
          });
          indexedMeta = indexed.meta;
        }
        await db.updateIngestionJob(tenantId, jobId, {
          status: "completado",
          documentId: indexedMeta?.docId || null,
          ocrMethod: ocrResult.ocrMethod,
          pagesProcessed: ocrResult.pages.length
        });
        await recordAuditEvent(tenantId, {
          actor: `${req.auth.user.email} \xB7 OCR #101-#104`,
          action: `Procesamiento (${ocrResult.ocrMethod}) de "${String(fileName).slice(0, 60)}"`,
          category: "ocr_documento",
          materia: ocrResult.classification.fueroProbable || "Civil",
          agentsInvoked: ["#101 Legal OCR", "#102 Classification", "#103 Extraction", "#104 Summarization"],
          expedienteRef: String(expedienteRef),
          sourcesUsed: indexedMeta ? [`${indexedMeta.docName} (${indexedMeta.chunkCount} fragmentos)`] : [],
          verificationStatus: ocrResult.readableQuality === "parcial" ? "con_advertencias" : "verificado",
          summary: ocrResult.summary.slice(0, 160)
        });
        return res.json({
          ...ocrResult,
          jobId,
          indexedDoc: indexedMeta,
          workspaceId: tenantId
        });
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Error procesando documento.";
        await db.updateIngestionJob(tenantId, jobId, {
          status: "fallido",
          errorMessage: msg.slice(0, 300)
        });
        if (err instanceof DocumentUploadError) {
          return res.status(err.statusCode).json({ error: err.message, code: err.code, jobId });
        }
        const formatted = formatProviderErrorResponse(err);
        return res.status(formatted.statusCode).json({ ...formatted.body, jobId });
      }
    }
  );
  app.post(
    "/api/documents/qa",
    requireAuth,
    csrfGuard,
    aiRateLimiter,
    async (req, res) => {
      try {
        const tenantId = req.auth.tenant.id;
        const { question, expedienteRef, docId } = req.body || {};
        if (typeof question !== "string" || !question.trim()) {
          return res.status(400).json({ error: "Se requiere una pregunta para consultar los documentos." });
        }
        const provider = resolveAIProvider();
        const qaResult = await runPrivateDocumentQA(provider, {
          tenantId,
          question: question.trim(),
          expedienteRef: typeof expedienteRef === "string" ? expedienteRef : void 0,
          docId: typeof docId === "string" ? docId : void 0,
          systemInstruction: SYSTEM_INSTRUCTION_BASE
        });
        await recordAuditEvent(tenantId, {
          actor: `${req.auth.user.email} \xB7 #110 Document QA`,
          action: "Consulta Q&A sobre documentos privados del estudio",
          category: "ocr_documento",
          materia: "Civil",
          agentsInvoked: ["#110 Document Intelligence", "#155 Confidentiality"],
          expedienteRef: typeof expedienteRef === "string" ? expedienteRef : void 0,
          sourcesUsed: qaResult.citations.map((c) => c.source),
          verificationStatus: qaResult.confidenceLevel === "insuficiente" ? "con_advertencias" : "verificado",
          summary: question.trim().slice(0, 140)
        });
        return res.json({ ...qaResult, workspaceId: tenantId });
      } catch (err) {
        const formatted = formatProviderErrorResponse(err);
        return res.status(formatted.statusCode).json(formatted.body);
      }
    }
  );
  app.post(
    "/api/contracts/analyze",
    requireAuth,
    csrfGuard,
    aiRateLimiter,
    async (req, res) => {
      try {
        const tenantId = req.auth.tenant.id;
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
        const provider = resolveAIProvider();
        const analysis = await runContractAnalysis(provider, {
          documentText,
          documentName: String(documentName),
          partyRole: String(partyRole),
          systemInstruction: SYSTEM_INSTRUCTION_BASE,
          tenantId
        });
        let humanReviewItem = null;
        if (sendToHumanReview || analysis.overallRisk === "alto") {
          humanReviewItem = await createHumanReviewItem(tenantId, {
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
        await recordAuditEvent(tenantId, {
          actor: `${req.auth.user.email} \xB7 #21/#23 Contratos`,
          action: `An\xE1lisis contractual (${analysis.overallRisk}) en "${String(documentName).slice(0, 60)}"`,
          category: "analisis_contrato",
          materia: "Civil",
          agentsInvoked: ["#21 Contract Analyzer", "#23 Contract Risk"],
          expedienteRef: typeof expedienteRef === "string" ? expedienteRef : void 0,
          sourcesUsed: analysis.riskMatrix.map((r) => r.legalBasisPy).slice(0, 5),
          verificationStatus: humanReviewItem ? "pendiente_revision" : "verificado",
          summary: analysis.objectSummary.slice(0, 150)
        });
        return res.json({ ...analysis, humanReviewItem });
      } catch (err) {
        const formatted = formatProviderErrorResponse(err);
        return res.status(formatted.statusCode).json(formatted.body);
      }
    }
  );
  app.post(
    "/api/cases/analyze",
    requireAuth,
    csrfGuard,
    aiRateLimiter,
    async (req, res) => {
      try {
        const tenantId = req.auth.tenant.id;
        const { expediente, focus } = req.body || {};
        if (!expediente || !expediente.caratula) {
          return res.status(400).json({ error: "Se requieren los datos b\xE1sicos del expediente." });
        }
        const provider = resolveAIProvider();
        const privateChunks = await retrievePrivateDocChunks({
          tenantId,
          query: `${expediente.caratula} ${expediente.notasMemoria || ""} ${focus || ""}`,
          expedienteRef: expediente.expediente,
          limit: 6,
          aiProvider: provider
        });
        const caseResult = await runCaseAnalysis(provider, {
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
          systemInstruction: SYSTEM_INSTRUCTION_BASE,
          tenantId
        });
        await recordAuditEvent(tenantId, {
          actor: `${req.auth.user.email} \xB7 #32/#37/#38 Casos`,
          action: `Diagn\xF3stico estrat\xE9gico (${expediente.expediente})`,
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
        const formatted = formatProviderErrorResponse(err);
        return res.status(formatted.statusCode).json(formatted.body);
      }
    }
  );
  app.post(
    "/api/documents/validate",
    requireAuth,
    csrfGuard,
    aiRateLimiter,
    async (req, res) => {
      try {
        const tenantId = req.auth.tenant.id;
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
        const provider = resolveAIProvider();
        const validation = await runDocumentValidation(provider, {
          draftText,
          docType: String(docType),
          materia: String(materia),
          systemInstruction: SYSTEM_INSTRUCTION_BASE,
          tenantId
        });
        let humanReviewItem = null;
        if (submitForHumanReview) {
          humanReviewItem = await createHumanReviewItem(tenantId, {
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
        await recordAuditEvent(tenantId, {
          actor: `${req.auth.user.email} \xB7 #19/#20 Validaci\xF3n`,
          action: `Validaci\xF3n formal (${validation.scorePct}%) en ${String(docType)}`,
          category: "validacion",
          materia: String(materia),
          agentsInvoked: ["#20 Legal Document Validator", "#19 Legal Style"],
          expedienteRef: typeof expedienteRef === "string" ? expedienteRef : void 0,
          sourcesUsed: [],
          verificationStatus: validation.missingPlaceholders.length > 0 ? "con_advertencias" : "verificado",
          summary: `Puntaje ${validation.scorePct}% \xB7 Faltantes: ${validation.missingPlaceholders.length}`
        });
        return res.json({ ...validation, humanReviewItem });
      } catch (err) {
        const formatted = formatProviderErrorResponse(err);
        return res.status(formatted.statusCode).json(formatted.body);
      }
    }
  );
  app.post(
    "/api/intake/triage",
    requireAuth,
    csrfGuard,
    aiRateLimiter,
    async (req, res) => {
      try {
        const tenantId = req.auth.tenant.id;
        const {
          description,
          clientName = "Solicitante",
          clientType = "Persona F\xEDsica"
        } = req.body || {};
        if (typeof description !== "string" || !description.trim()) {
          return res.status(400).json({ error: "Describe el motivo de la consulta para ejecutar el triage." });
        }
        const provider = resolveAIProvider();
        const triage = await runClientTriage(provider, {
          description,
          clientName: String(clientName),
          clientType: String(clientType),
          systemInstruction: SYSTEM_INSTRUCTION_BASE,
          tenantId
        });
        await recordAuditEvent(tenantId, {
          actor: `${req.auth.user.email} \xB7 #112/#122/#128 Triage`,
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
        const formatted = formatProviderErrorResponse(err);
        return res.status(formatted.statusCode).json(formatted.body);
      }
    }
  );
  app.get("/api/human-review", requireAuth, async (req, res) => {
    const tenantId = req.auth.tenant.id;
    return res.json({
      workspaceId: tenantId,
      items: await listHumanReviews(tenantId)
    });
  });
  app.post(
    "/api/human-review",
    requireAuth,
    csrfGuard,
    requireRole(["owner", "admin", "abogado", "asistente"]),
    async (req, res) => {
      const tenantId = req.auth.tenant.id;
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
      const item = await createHumanReviewItem(tenantId, {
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
    }
  );
  app.post(
    "/api/human-review/:id/decision",
    requireAuth,
    csrfGuard,
    requireRole(["owner", "admin", "abogado"]),
    async (req, res) => {
      const tenantId = req.auth.tenant.id;
      const { status, reviewerName, reviewerMatricula, decisionNotes } = req.body || {};
      if (status !== "approved" && status !== "changes_requested" && status !== "rejected") {
        return res.status(400).json({ error: "Estado de decisi\xF3n inv\xE1lido (approved, changes_requested o rejected)." });
      }
      if (!reviewerName || typeof reviewerName !== "string" || !reviewerName.trim()) {
        return res.status(400).json({ error: "Se requiere el nombre del profesional revisor para aprobar o rechazar." });
      }
      const existing = await getHumanReviewById(tenantId, req.params.id);
      if (!existing) {
        return res.status(404).json({ error: "Solicitud de revisi\xF3n no encontrada en este espacio de trabajo." });
      }
      const updated = await submitHumanReviewDecision(tenantId, req.params.id, {
        status,
        reviewerUserId: req.auth.user.id,
        reviewerName: reviewerName.trim(),
        reviewerMatricula: typeof reviewerMatricula === "string" ? reviewerMatricula : void 0,
        decisionNotes: typeof decisionNotes === "string" ? decisionNotes : void 0
      });
      return res.json({ item: updated });
    }
  );
  app.get("/api/audit-trail", requireAuth, async (req, res) => {
    const tenantId = req.auth.tenant.id;
    const category = typeof req.query.category === "string" ? req.query.category : void 0;
    const materia = typeof req.query.materia === "string" ? req.query.materia : void 0;
    return res.json({
      workspaceId: tenantId,
      entries: await getAuditTrail(tenantId, { category, materia, limit: 100 })
    });
  });
  app.get("/api/privacy/compliance", requireAuth, async (req, res) => {
    const tenantId = req.auth.tenant.id;
    return res.json(await getPrivacyOverview(tenantId));
  });
  app.post(
    "/api/privacy/compliance",
    requireAuth,
    csrfGuard,
    requireRole(["owner", "admin", "abogado"]),
    async (req, res) => {
      const tenantId = req.auth.tenant.id;
      const { action } = req.body || {};
      if (action === "generate_policy") {
        const policyDraft = await generatePrivacyPolicyDraft(
          String(req.body?.organizationName || req.auth.tenant.name || ""),
          tenantId
        );
        const review = await createHumanReviewItem(tenantId, {
          title: `Aviso de Privacidad (${req.body?.organizationName || req.auth.tenant.name})`,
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
        const incident = await addBreachIncident(tenantId, {
          title: String(title).slice(0, 140),
          severity: ["baja", "media", "alta", "critica"].includes(severity) ? severity : "media",
          affectedScope: String(affectedScope).slice(0, 300),
          containmentActions: String(containmentActions || "Pendiente de contenci\xF3n inicial"),
          requiresAuthorityAssessment: Boolean(requiresAuthorityAssessment)
        });
        return res.json({ incident });
      }
      return res.status(400).json({ error: "Acci\xF3n de cumplimiento no soportada." });
    }
  );
  app.use("/api", (err, _req, res, _next) => {
    if (err instanceof SyntaxError) {
      return res.status(400).json({ error: "Cuerpo JSON malformado.", code: "INVALID_JSON" });
    }
    return res.status(500).json({ error: "Error interno del servidor.", code: "INTERNAL_ERROR" });
  });
  return app;
}
async function startServer() {
  const PORT = Number(process.env.PORT) || 3e3;
  const app = createApp();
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
    const distDir = path2.resolve(__dirname, "dist");
    if (fs2.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get("*", (_req, res) => {
        res.sendFile(path2.resolve(distDir, "index.html"));
      });
    }
  }
  httpServer.listen(PORT, "0.0.0.0", () => {
    console.log(`LexIAParaguay Server running on http://0.0.0.0:${PORT}`);
  });
}
if (process.env.LEXIA_NO_LISTEN !== "true") {
  void startServer();
}
export {
  createApp
};
