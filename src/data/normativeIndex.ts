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
    descripcion:
      'Ley suprema de la República del Paraguay, garantías constitucionales, amparo, hábeas corpus e inconstitucionalidad.',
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
    descripcion:
      'Rige las relaciones personales, obligacionales, contractuales, reales y sucesorias en la República del Paraguay.',
    articulosClave: [
      {
        numero: 'Arts. 1989 y 1990',
        titulo: 'Usucapión (Prescripción Adquisitiva de Inmuebles)',
        estado: 'Vigente',
        contenido:
          'Quien poseyere ininterrumpidamente un inmueble durante veinte años sin oposición adquiere el dominio por usucapión larga (Art. 1989 CC); la usucapión corta exige diez años de posesión de buena fe y justo título (Art. 1990 CC).',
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
    descripcion:
      'Norma los plazos procesales, demandas, contestaciones, pruebas, juicio ejecutivo, medidas cautelares y recursos en sede civil y comercial.',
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
          'El demandado deberá contestar la demanda dentro del plazo perentorio de diez y ocho días en el proceso de conocimiento ordinario, oponiendo excepciones y defensas.',
      },
      {
        numero: 'Arts. 451, 462 y 464',
        titulo: 'Juicio Ejecutivo · Oposición y Traslado de Excepciones',
        estado: 'Vigente',
        contenido:
          'Intimado de pago y citado de remate, el ejecutado dispone de cinco (5) días para oponer excepciones legítimas (entre ellas inhabilidad de título, Art. 462 inc. d). De las excepciones opuestas se corre traslado al ejecutante por cinco (5) días conforme al régimen del juicio ejecutivo.',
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
    descripcion:
      'Norma las relaciones jurídicas entre trabajadores y empleadores, garantizando derechos irrenunciables y estabilidad.',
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
        titulo: 'Preaviso e Indemnización por Despido Injustificado',
        estado: 'Vigente',
        contenido:
          'Escala legal de preaviso (Art. 87): 30 días (hasta 1 año), 45 días (más de 1 año y hasta 5 años), 60 días (más de 5 y hasta 10 años), 90 días (más de 10 años). El despido injustificado genera indemnización de 15 salarios diarios por cada año de servicio o fracción superior a 6 meses (Art. 91).',
      },
      {
        numero: 'Art. 243',
        titulo: 'Aguinaldo (Remuneración Anual Complementaria)',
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
  {
    id: 'eas_6480',
    ley: 'Ley 6480/20',
    anio: 2020,
    nombre: 'Empresas por Acciones Simplificadas (EAS)',
    arts: 40,
    actualizado: 'Vigente (SUACE / MIC)',
    estadoNorma: 'Vigente',
    categoria: 'Comercial',
    fuenteOficialUrl: 'https://www.bacn.gov.py/leyes-paraguayas',
    descripcion: 'Crea el tipo societario EAS de constitución ágil digital para emprendimientos y sociedades comerciales.',
    articulosClave: [
      {
        numero: 'Art. 1',
        titulo: 'Naturaleza y Constitución de la EAS',
        estado: 'Vigente',
        contenido:
          'La Empresa por Acciones Simplificada (EAS) es una persona jurídica con fines de lucro cuyo capital está representado en acciones y que puede constituirse por una o más personas físicas o jurídicas mediante el sistema unificado.',
      },
    ],
  },
  {
    id: 'contrataciones_7021',
    ley: 'Ley 7021/22',
    anio: 2022,
    nombre: 'Suministro y Contrataciones Públicas (DNCP)',
    arts: 151,
    actualizado: 'Sustituye régimen general Ley 2051/03',
    estadoNorma: 'Vigente',
    categoria: 'Administrativo',
    fuenteOficialUrl: 'https://www.bacn.gov.py/leyes-paraguayas',
    descripcion: 'Regula el Sistema Nacional de Suministro Público, licitaciones, protestas y contratos administrativos ante la DNCP.',
    articulosClave: [
      {
        numero: 'Art. 1',
        titulo: 'Objeto y Ámbito de Aplicación',
        estado: 'Vigente',
        contenido:
          'Establece las normas, principios y procedimientos de contratación de bienes, obras, servicios y consultorías financiados con recursos públicos bajo rectoría de la Dirección Nacional de Contrataciones Públicas (DNCP).',
      },
    ],
  },
  {
    id: 'firma_6822',
    ley: 'Ley 6822/21',
    anio: 2021,
    nombre: 'Servicios de Confianza, Documentos y Firma Electrónica',
    arts: 78,
    actualizado: 'Reemplaza parcialmente Ley 4017/10',
    estadoNorma: 'Vigente',
    categoria: 'Notarial',
    fuenteOficialUrl: 'https://www.bacn.gov.py/leyes-paraguayas',
    descripcion: 'Regula los documentos electrónicos, firma electrónica simple y cualificada, sellos de tiempo y prestadores autorizados por MIC.',
    articulosClave: [
      {
        numero: 'Art. 20',
        titulo: 'Equivalencia Jurídica de la Firma Cualificada',
        estado: 'Vigente',
        contenido:
          'La firma electrónica cualificada sustentada en certificado emitido por prestador acreditado tiene la misma validez jurídica y eficacia probatoria que la firma manuscrita salvo excepciones solemnes.',
      },
    ],
  },
  {
    id: 'datos_7593',
    ley: 'Ley 7593/2025',
    anio: 2025,
    nombre: 'Protección de Datos Personales en la República del Paraguay',
    arts: 80,
    actualizado: 'Verificar entrada en vigor / reglamentación oficial en BACN y Gaceta Oficial',
    estadoNorma: 'Vigente con modificatorias',
    categoria: 'Constitucional',
    fuenteOficialUrl: 'https://www.bacn.gov.py/leyes-paraguayas',
    descripcion:
      'Marco de protección de datos personales en Paraguay. Nota obligatoria de verificación: confirmar fecha oficial de entrada en vigor, autoridad de aplicación y plazos de adecuación en BACN/Gaceta Oficial antes de aplicar sanciones.',
    articulosClave: [
      {
        numero: 'Nota de Vigencia',
        titulo: 'Control de Entrada en Vigor y Reglamentación',
        estado: 'Referencial',
        contenido:
          'Toda invocación operativa de la Ley 7593/2025 debe distinguir entre principios generales de protección de datos (Art. 135 CN Hábeas Data y Ley 1682/01 y modif.) y la verificación puntual de vigencia efectiva/reglamentación de la Ley 7593/2025 en fuentes oficiales (bacn.gov.py y gacetaoficial.gov.py).',
      },
    ],
  },
];

