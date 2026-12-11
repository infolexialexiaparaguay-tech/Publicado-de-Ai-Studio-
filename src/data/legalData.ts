export interface LawArticle {
  numero: string;
  titulo: string;
  contenido: string;
  estado?: 'Vigente' | 'Modificado' | 'Referencial';
}

export interface LawCode {
  id: string;
  ley: string;
  anio: number;
  nombre: string;
  arts: number;
  actualizado: string;
  estadoNorma: 'Vigente' | 'Vigente con modificatorias';
  categoria: string;
  fuenteOficialUrl: string;
  descripcion: string;
  articulosClave: LawArticle[];
}

export interface LegalCitation {
  art: string;
  label: string;
  url: string;
  text: string;
}

export const MATERIAS = [
  { id: 'Laboral', desc: 'Ley 213/93, 5804/17, CPL', count: 342 },
  { id: 'Civil', desc: 'Ley 1183/85, Ley 1/92', count: 521 },
  { id: 'Procesal Civil', desc: 'Ley 1337/88 (CPC)', count: 294 },
  { id: 'Comercial', desc: 'Ley 1034/83, Sociedades', count: 164 },
  { id: 'Penal', desc: 'Ley 1160/97, 3440/08', count: 189 },
  { id: 'Procesal Penal', desc: 'Ley 1286/98 (CPP)', count: 215 },
  { id: 'Constitucional', desc: 'CN 1992, Amparos', count: 142 },
  { id: 'Administrativo', desc: 'Función y Contrataciones', count: 118 },
  { id: 'Contencioso Administrativo', desc: 'Ley 1462/35', count: 84 },
  { id: 'Tributario', desc: 'Ley 6380/19 DNIT', count: 156 },
  { id: 'Electoral', desc: 'Ley 834/96 TSJE', count: 96 },
  { id: 'Niñez', desc: 'Ley 1680/01 (CNA)', count: 112 },
  { id: 'Notarial', desc: 'Ley 879/81 COJ', count: 74 },
  { id: 'Registral', desc: 'DGRP y Propiedad', count: 68 },
];

export const CODIGOS_PARAGUAY: LawCode[] = [
  {
    id: 'cn_1992',
    ley: 'Constitución Nacional 1992',
    anio: 1992,
    nombre: 'Constitución de la República del Paraguay',
    arts: 291,
    actualizado: '1992 (Enmienda 2011)',
    estadoNorma: 'Vigente con modificatorias',
    categoria: 'Constitucional',
    fuenteOficialUrl: 'https://www.bacn.gov.py/leyes-paraguayas',
    descripcion: 'Ley suprema de la República del Paraguay, garantías constitucionales, amparo, hábeas corpus e inconstitucionalidad.',
    articulosClave: [
      {
        numero: 'Art. 132',
        titulo: 'Inconstitucionalidad',
        estado: 'Vigente',
        contenido:
          'La Corte Suprema de Justicia tiene facultad para declarar la inconstitucionalidad de las normas jurídicas y de las resoluciones judiciales, en la forma y con los alcances establecidos en esta Constitución y en la ley.',
      },
      {
        numero: 'Art. 133',
        titulo: 'Del Amparo',
        estado: 'Vigente',
        contenido:
          'Toda persona que por un acto u omisión, manifiestamente ilegítimo, de una autoridad o de un particular, se considere lesionada gravemente o en peligro inminente de serlo en derechos o garantías consagrados en esta Constitución o en la ley, podrá promover amparo ante el magistrado competente.',
      },
      {
        numero: 'Art. 137',
        titulo: 'Supremacía de la Constitución',
        estado: 'Vigente',
        contenido:
          'La ley suprema de la República es la Constitución. Esta, los tratados, convenios y acuerdos internacionales aprobados y ratificados, las leyes dictadas por el Congreso y otras disposiciones jurídicas de inferior jerarquía, integran el derecho positivo nacional en el orden de prelación enunciado.',
      },
    ],
  },
  {
    id: 'civil',
    ley: 'Ley 1183/85',
    anio: 1985,
    nombre: 'Código Civil Paraguayo',
    arts: 2000,
    actualizado: 'Con modificatorias vigentes',
    estadoNorma: 'Vigente con modificatorias',
    categoria: 'Civil',
    fuenteOficialUrl: 'https://www.bacn.gov.py/leyes-paraguayas',
    descripcion: 'Rige las relaciones personales, obligacionales, contractuales, reales y sucesorias en la República del Paraguay.',
    articulosClave: [
      {
        numero: 'Art. 276',
        titulo: 'Prescripción Adquisitiva (Nota: verificar concordancia Arts. 1989-1990)',
        estado: 'Referencial',
        contenido:
          'Regula principios de prescripción y plazos civiles en materia patrimonial. Verificar en texto oficial BACN la numeración exacta aplicable según libro de Obligaciones o Derechos Reales (Arts. 1989 y 1990 CC para usucapión decenal y veinteañal).',
      },
      {
        numero: 'Art. 671',
        titulo: 'Lesión y Buena Fe',
        estado: 'Vigente',
        contenido:
          'Si uno de los contratantes obtiene una ventaja manifiestamente injustificada y desproporcionada explotando la necesidad, ligereza o inexperiencia de la otra parte, podrá demandarse la nulidad o modificación equitativa.',
      },
      {
        numero: 'Art. 673',
        titulo: 'Requisitos Esenciales del Contrato',
        estado: 'Vigente',
        contenido:
          'Son requisitos esenciales del contrato: el consentimiento o acuerdo de las partes, el objeto y la forma cuando fuere prescripta por la ley bajo pena de nulidad.',
      },
      {
        numero: 'Art. 715',
        titulo: 'Fuerza Obligatoria de los Contratos',
        estado: 'Vigente',
        contenido:
          'Las convenciones hechas en los contratos forman para las partes una regla a la cual deben someterse como a la ley misma, y deben ser cumplidas de buena fe.',
      },
    ],
  },
  {
    id: 'cpc',
    ley: 'Ley 1337/88',
    anio: 1988,
    nombre: 'Código Procesal Civil',
    arts: 839,
    actualizado: 'Acordadas SGT CSJ',
    estadoNorma: 'Vigente con modificatorias',
    categoria: 'Procesal Civil',
    fuenteOficialUrl: 'https://www.csj.gov.py/legislacion',
    descripcion: 'Norma los plazos procesales, demandas, contestaciones, pruebas, medidas cautelares y recursos en sede civil y comercial.',
    articulosClave: [
      {
        numero: 'Art. 148',
        titulo: 'Comienzo de los Plazos',
        estado: 'Vigente',
        contenido:
          'Los plazos empezarán a correr para cada parte desde su notificación respectiva, y si fueren comunes, desde la última notificación practicada, excluyéndose el día de la diligencia.',
      },
      {
        numero: 'Art. 149',
        titulo: 'Prórroga por Día Inhábil',
        estado: 'Vigente',
        contenido:
          'Cuando el último día del plazo fuere inhábil o feriado judicial, el vencimiento se prorrogará automáticamente hasta el primer día hábil siguiente.',
      },
      {
        numero: 'Art. 215',
        titulo: 'Plazo para Contestar la Demanda Ordinaria',
        estado: 'Vigente',
        contenido:
          'El demandado deberá contestar la demanda dentro del plazo perentorio de diez y ocho días (o según procedimiento especial aplicable), oponiendo excepciones y defensas.',
      },
    ],
  },
  {
    id: 'laboral',
    ley: 'Ley 213/93',
    anio: 1993,
    nombre: 'Código del Trabajo',
    arts: 431,
    actualizado: 'Modif. Ley 496/95 y Ley 5804/17',
    estadoNorma: 'Vigente con modificatorias',
    categoria: 'Laboral',
    fuenteOficialUrl: 'https://www.bacn.gov.py/leyes-paraguayas',
    descripcion: 'Norma las relaciones jurídicas entre trabajadores y empleadores, garantizando derechos irrenunciables y estabilidad.',
    articulosClave: [
      {
        numero: 'Art. 47',
        titulo: 'Irrenunciabilidad de Derechos',
        estado: 'Vigente',
        contenido:
          'Serán nulas las estipulaciones contractuales que impliquen renuncia, disminución o tergiversación de los derechos reconocidos por este Código en favor del trabajador.',
      },
      {
        numero: 'Art. 87 / Art. 91',
        titulo: 'Preaviso e Indemnización por Despido',
        estado: 'Vigente',
        contenido:
          'Escala legal de preaviso: 30 días (hasta 1 año), 45 días (1 a 5 años), 60 días (5 a 10 años), 90 días (más de 10 años). El despido injustificado genera indemnización de 15 salarios diarios por cada año de servicio o fracción superior a 6 meses.',
      },
      {
        numero: 'Art. 243 (Aguinaldo)',
        titulo: 'Remuneración Anual Complementaria',
        estado: 'Vigente',
        contenido:
          'Equivale a la doceava parte de las remuneraciones devengadas durante el año calendario a favor del trabajador, inembargable conforme límites legales y pagadero antes del 31 de diciembre.',
      },
    ],
  },
  {
    id: 'penal',
    ley: 'Ley 1160/97',
    anio: 1997,
    nombre: 'Código Penal Paraguayo',
    arts: 325,
    actualizado: 'Modif. Ley 3440/08',
    estadoNorma: 'Vigente con modificatorias',
    categoria: 'Penal',
    fuenteOficialUrl: 'https://www.csj.gov.py/legislacion',
    descripcion: 'Tipificación de hechos punibles, autoría, participación, penas privativas de libertad y medidas.',
    articulosClave: [
      {
        numero: 'Art. 105',
        titulo: 'Homicidio Doloso',
        estado: 'Modificado',
        contenido:
          'El que matara a otro será castigado con pena privativa de libertad de cinco a veinte años (hasta treinta años en los supuestos agravados previstos tras reforma de la Ley 3440/08).',
      },
      {
        numero: 'Art. 187',
        titulo: 'Estafa',
        estado: 'Vigente',
        contenido:
          'El que con la intención de obtener para sí o para un tercero un beneficio patrimonial indebido, mediante declaración falsa sobre un hecho, indujera a error y causara un perjuicio patrimonial, será castigado con pena privativa de libertad de hasta cinco años o con multa.',
      },
      {
        numero: 'Art. 192',
        titulo: 'Lesión de Confianza',
        estado: 'Vigente',
        contenido:
          'El que en base a una ley, resolución administrativa o contrato tuviera obligación de proteger un interés patrimonial relevante ajeno y causara o no evitara un perjuicio, será castigado con pena privativa de libertad de hasta cinco años o con multa.',
      },
    ],
  },
  {
    id: 'cpp',
    ley: 'Ley 1286/98',
    anio: 1998,
    nombre: 'Código Procesal Penal',
    arts: 505,
    actualizado: 'Reformas vigentes',
    estadoNorma: 'Vigente con modificatorias',
    categoria: 'Procesal Penal',
    fuenteOficialUrl: 'https://www.csj.gov.py/legislacion',
    descripcion: 'Regula el proceso penal acusatorio, etapas preparatoria, intermedia, juicio oral y medidas cautelares.',
    articulosClave: [
      {
        numero: 'Art. 242',
        titulo: 'Prisión Preventiva',
        estado: 'Modificado',
        contenido:
          'Requisitos concurrentes para la procedencia excepcional de la prisión preventiva: existencia de hecho punible grave, elementos suficientes sobre participación y peligro de fuga u obstrucción.',
      },
    ],
  },
  {
    id: 'ninez',
    ley: 'Ley 1680/01',
    anio: 2001,
    nombre: 'Código de la Niñez y la Adolescencia',
    arts: 268,
    actualizado: 'Con modificatorias vigentes',
    estadoNorma: 'Vigente con modificatorias',
    categoria: 'Niñez',
    fuenteOficialUrl: 'https://www.bacn.gov.py/leyes-paraguayas',
    descripcion: 'Protección integral de derechos, asistencia alimentaria, régimen de relacionamiento y convivencia.',
    articulosClave: [
      {
        numero: 'Art. 3',
        titulo: 'Principio del Interés Superior',
        estado: 'Vigente',
        contenido:
          'Toda medida que se adopte respecto al niño o adolescente estará fundada en su interés superior, asegurando su desarrollo integral y ejercicio pleno de sus derechos.',
      },
      {
        numero: 'Art. 97',
        titulo: 'Obligación de Asistencia Alimentaria',
        estado: 'Vigente',
        contenido:
          'El padre y la madre tienen la obligación de prestar asistencia alimentaria proporcional a sus posibilidades y a las necesidades integrales de sus hijos.',
      },
    ],
  },
  {
    id: 'tributario',
    ley: 'Ley 6380/19',
    anio: 2019,
    nombre: 'Modernización y Simplificación Tributaria',
    arts: 154,
    actualizado: 'Vigente (DNIT)',
    estadoNorma: 'Vigente',
    categoria: 'Tributario',
    fuenteOficialUrl: 'https://www.bacn.gov.py/leyes-paraguayas',
    descripcion: 'Régimen tributario paraguayo vigente: IRE, IDU, IRP, IVA e Impuesto Selectivo al Consumo.',
    articulosClave: [
      {
        numero: 'Art. 21',
        titulo: 'Tasa del IRE',
        estado: 'Vigente',
        contenido:
          'La tasa general del Impuesto a la Renta Empresarial (IRE) será del diez por ciento (10%) sobre la renta neta determinada conforme a la ley.',
      },
      {
        numero: 'Art. 80',
        titulo: 'Hecho Generador del IVA',
        estado: 'Vigente',
        contenido:
          'Grava la enajenación de bienes, la prestación de servicios excluidos los de carácter personal bajo relación de dependencia y la importación definitiva de bienes.',
      },
    ],
  },
  {
    id: 'comercial',
    ley: 'Ley 1034/83',
    anio: 1983,
    nombre: 'Ley del Comerciante',
    arts: 95,
    actualizado: 'Vigente',
    estadoNorma: 'Vigente',
    categoria: 'Comercial',
    fuenteOficialUrl: 'https://www.bacn.gov.py/leyes-paraguayas',
    descripcion: 'Estatuto profesional del comerciante, actos de comercio, libros mercantiles y competencia comercial.',
    articulosClave: [
      {
        numero: 'Art. 71',
        titulo: 'Actos de Comercio',
        estado: 'Vigente',
        contenido:
          'Enumera las operaciones de intermediación, actividad industrial, bancaria, aseguradora y societaria reputadas actos de comercio.',
      },
    ],
  },
  {
    id: 'electoral',
    ley: 'Ley 834/96',
    anio: 1996,
    nombre: 'Código Electoral Paraguayo',
    arts: 345,
    actualizado: 'Con modificatorias vigentes',
    estadoNorma: 'Vigente con modificatorias',
    categoria: 'Electoral',
    fuenteOficialUrl: 'https://www.bacn.gov.py/leyes-paraguayas',
    descripcion: 'Organización de elecciones, padrones, candidaturas, financiamiento político y justicia electoral.',
    articulosClave: [
      {
        numero: 'Art. 1',
        titulo: 'Sufragio Universal',
        estado: 'Vigente',
        contenido:
          'El sufragio es derecho, deber y función pública que habilita al elector a participar en la constitución de autoridades electivas y consultas populares.',
      },
    ],
  },
  {
    id: 'contencioso',
    ley: 'Ley 1462/35',
    anio: 1935,
    nombre: 'Procedimiento en lo Contencioso Administrativo',
    arts: 12,
    actualizado: 'Con modificatorias Ley 4046/10',
    estadoNorma: 'Vigente con modificatorias',
    categoria: 'Contencioso Administrativo',
    fuenteOficialUrl: 'https://www.pj.gov.py/',
    descripcion: 'Regula la demanda contencioso-administrativa contra resoluciones definitivas de la Administración Pública.',
    articulosClave: [
      {
        numero: 'Art. 4',
        titulo: 'Plazo de Interposición',
        estado: 'Modificado',
        contenido:
          'Establece el plazo perentorio (modificado por Ley 4046/10 a 18 días hábiles en el régimen general) para deducir demanda contencioso-administrativa tras agotarse la vía administrativa.',
      },
    ],
  },
  {
    id: 'reforma_civil',
    ley: 'Ley 1/92',
    anio: 1992,
    nombre: 'Reforma Parcial del Código Civil (Familia)',
    arts: 96,
    actualizado: 'Con Ley 45/91 de Divorcio',
    estadoNorma: 'Vigente con modificatorias',
    categoria: 'Civil',
    fuenteOficialUrl: 'https://www.bacn.gov.py/leyes-paraguayas',
    descripcion: 'Igualdad de derechos en el matrimonio, comunidad de gananciales y régimen patrimonial conyugal.',
    articulosClave: [
      {
        numero: 'Art. 25',
        titulo: 'Bienes Gananciales',
        estado: 'Vigente',
        contenido:
          'Los bienes adquiridos durante el matrimonio por cualquiera de los cónyuges a título oneroso integran la comunidad de gananciales salvo excepciones legales.',
      },
    ],
  },
  {
    id: 'coj',
    ley: 'Ley 879/81',
    anio: 1981,
    nombre: 'Código de Organización Judicial',
    arts: 425,
    actualizado: 'Modif. vigentes',
    estadoNorma: 'Vigente con modificatorias',
    categoria: 'Notarial',
    fuenteOficialUrl: 'https://www.csj.gov.py/legislacion',
    descripcion: 'Competencia de tribunales, ejercicio de la abogacía, escribanos públicos y Dirección General de los Registros Públicos.',
    articulosClave: [
      {
        numero: 'Art. 111',
        titulo: 'Deberes de Escribanos Públicos',
        estado: 'Vigente',
        contenido:
          'Establece las atribuciones y deberes de los notarios y escribanos públicos de registro respecto a la fe pública notarial.',
      },
    ],
  },
];

export const FALLBACK_CHAT_DATABASE: Record<string, LegalCitation[]> = {
  Laboral: [
    {
      text: 'El preaviso en la terminación del contrato por tiempo indefinido está regulado en el Código del Trabajo (Ley 213/93, Art. 87): 30 días hasta 1 año, 45 días de 1 a 5 años, 60 días de 5 a 10 años y 90 días con más de 10 años. La indemnización por despido injustificado es de 15 salarios diarios por año o fracción superior a 6 meses (Art. 91 CT).',
      art: 'Arts. 87 y 91 Ley 213/93',
      label: 'Código del Trabajo · BACN',
      url: 'https://www.bacn.gov.py/leyes-paraguayas',
    },
  ],
  Civil: [
    {
      text: 'En materia contractual, el Art. 715 del Código Civil Paraguayo (Ley 1183/85) consagra la fuerza obligatoria de los contratos celebrados conforme a derecho, sujetos al principio de buena fe y al control contra cláusulas lesivas (Art. 671 CC).',
      art: 'Arts. 671 y 715 Ley 1183/85',
      label: 'Código Civil · BACN',
      url: 'https://www.bacn.gov.py/leyes-paraguayas',
    },
  ],
  Penal: [
    {
      text: 'El Código Penal Paraguayo (Ley 1160/97 modificada por Ley 3440/08) tipifica la Estafa en su Art. 187 y la Lesión de Confianza en el Art. 192, exigiendo la verificación de cada elemento objetivo y subjetivo del tipo penal.',
      art: 'Arts. 187 y 192 Ley 1160/97',
      label: 'CSJ Legislación PY',
      url: 'https://www.csj.gov.py/legislacion',
    },
  ],
};
