import palacioJusticiaImg from '../assets/images/palacio_justicia_paraguay_1796503322813.jpg';
import bibliotecaJuridicaImg from '../assets/images/biblioteca_juridica_paraguay_1796503323769.jpg';
import tribunalSalaImg from '../assets/images/tribunal_sala_audiencia_1796503322968.jpg';
import arquitecturaTechImg from '../assets/images/arquitectura_legaltech_1796503323550.jpg';
import congresoNacionalImg from '../assets/images/edificio_congreso_paraguay_1796503324019.jpg';
import despachoTecnologiaImg from '../assets/images/despacho_juridico_tecnologia_1796503324613.jpg';
import type { WorkspaceSectionId } from '../config/integration';

export const ARCHITECTURAL_MEDIA = {
  palacioJusticia: palacioJusticiaImg,
  bibliotecaJuridica: bibliotecaJuridicaImg,
  tribunalSala: tribunalSalaImg,
  arquitecturaTech: arquitecturaTechImg,
  congresoNacional: congresoNacionalImg,
  despachoTecnologia: despachoTecnologiaImg,
} as const;

const OFFICIAL_APP_IMAGE =
  '/assets/aistudio/Meta_AI_AQNuvHXQBm0YaEupXcPh52oAD787of2Wf_gz81EjbhSyaSCarz711G0yEgeq-yzQq-1Qf1hjNCR4tVcM7ZSBm5et_20261211_002412_67a0eb12.jpg';

export const OFFICIAL_LOGOS = {
  official: OFFICIAL_APP_IMAGE,
  light: OFFICIAL_APP_IMAGE,
  dark: OFFICIAL_APP_IMAGE,
} as const;

export const HERO_PILLARS = [
  {
    index: '01',
    title: 'LEXIA AI: inteligencia jurídica',
    description:
      'Asistencia cognitiva especializada en Derecho paraguayo que analiza normas, redacta borradores y verifica fuentes sin sustituir el juicio profesional.',
  },
  {
    index: '02',
    title: 'Biblioteca jurídica inteligente: conocimiento verificable',
    description:
      'Acceso estructurado a legislación nacional, acordadas, jurisprudencia y fuentes oficiales con control de vigencia e historial de reformas.',
  },
  {
    index: '03',
    title: 'Gestión jurídica integral: productividad profesional',
    description:
      'Centralización de causas, plazos procesales, clientes, documentos y operación del estudio en un entorno diseñado para el rigor forense.',
  },
];

export interface CoreCapability {
  id: string;
  code: string;
  title: string;
  description: string;
  workspaceTarget: WorkspaceSectionId;
}

export const ECOSYSTEM_CAPABILITIES: CoreCapability[] = [
  {
    id: 'ia-juridica',
    code: '01',
    title: 'IA Jurídica',
    description:
      'Razonamiento asistido en 14 fueros paraguayos con citas trazables y memoria contextual por expediente.',
    workspaceTarget: 'chat',
  },
  {
    id: 'investigacion-legal',
    code: '02',
    title: 'Investigación Legal',
    description:
      'Búsqueda articulada de códigos vigentes, fallos por Sala de la CSJ y fuentes oficiales BACN y PJ.',
    workspaceTarget: 'investigacion',
  },
  {
    id: 'redaccion-inteligente',
    code: '03',
    title: 'Redacción Inteligente',
    description:
      'Estructuración de demandas, contestaciones y contratos en formato A4 forense sin datos inventados.',
    workspaceTarget: 'redactor',
  },
  {
    id: 'gestion-juridica',
    code: '04',
    title: 'Gestión Jurídica',
    description:
      'Control de causas, clientes CRM, plazos procesales CPC 2026 y liquidaciones laborales en Guaraníes.',
    workspaceTarget: 'expedientes',
  },
  {
    id: 'automatizacion',
    code: '05',
    title: 'Automatización',
    description:
      'Reglas de vencimientos judiciales, alertas en tiempo real e integridad criptográfica SHA-256.',
    workspaceTarget: 'automatizaciones',
  },
];

export interface UseCaseProfile {
  id: string;
  audience: string;
  title: string;
  summary: string;
  workflow: string;
  workspaceTarget: WorkspaceSectionId;
}

export const USE_CASES: UseCaseProfile[] = [
  {
    id: 'abogados',
    audience: 'Ejercicio independiente',
    title: 'Abogados',
    summary:
      'Consultas normativas precisas, redacción forense en minutos y cómputo exacto de plazos CPC 2026 desde escritorio o móvil.',
    workflow: 'Chat Jurídico · Redactor A4 · Plazos',
    workspaceTarget: 'chat',
  },
  {
    id: 'estudios-juridicos',
    audience: 'Despachos y sociedades',
    title: 'Estudios Jurídicos',
    summary:
      'Centralización de expedientes, directorio de clientes, asignación de diligencias y memoria jurídica aislada por causa.',
    workflow: 'Expedientes · CRM · Tareas del Estudio',
    workspaceTarget: 'expedientes',
  },
  {
    id: 'empresas',
    audience: 'Gerencias legales y compliance',
    title: 'Empresas',
    summary:
      'Revisión preventiva de contratos civiles y laborales, detección de cláusulas abusivas y cálculo de contingencias en Gs.',
    workflow: 'Visor IA · SHA-256 · Liquidación Gs.',
    workspaceTarget: 'documentos',
  },
  {
    id: 'estudiantes',
    audience: 'Formación e investigación',
    title: 'Estudiantes',
    summary:
      'Casos prácticos guiados por materia, lectura comparada de artículos vigentes y preparación doctrinal estructurada.',
    workflow: 'Academia Jurídica · Biblioteca Normativa',
    workspaceTarget: 'investigacion',
  },
  {
    id: 'instituciones',
    audience: 'Sector público y auditoría',
    title: 'Instituciones',
    summary:
      'Trazabilidad documental auditable, verificación contra repositorios oficiales BACN/PJ/CSJ y arquitectura API extensible.',
    workflow: 'Centro de Auditoría · Integraciones',
    workspaceTarget: 'audit',
  },
];

export interface EcosystemEngine {
  id: 'juridico' | 'documental' | 'gestion';
  code: string;
  name: string;
  subtitle: string;
  summary: string;
  capabilities: string[];
  lexiaBridge: string;
  workspaceTarget: WorkspaceSectionId;
}

export const ECOSYSTEM_ENGINES: EcosystemEngine[] = [
  {
    id: 'juridico',
    code: 'Motor 01',
    name: 'Motor Jurídico',
    subtitle: 'Normativa vigente, jurisprudencia y verificación documental',
    summary:
      'Consolida el corpus normativo y jurisprudencial del Paraguay mediante recuperación aumentada por generación (RAG) para entregar fundamentos trazables.',
    capabilities: [
      'Legislación paraguaya sistematizada',
      'Jurisprudencia y precedentes relevantes',
      'Investigación jurídica multi-fuero',
      'RAG especializado con segmentación normativa',
      'Verificación de vigencia normativa e historial',
      'Citas y enlaces directos a fuentes oficiales',
    ],
    lexiaBridge:
      'Abastece a LEXIA AI con artículos exactos, reformas aplicables y fallos pertinentes antes de elaborar cualquier respuesta.',
    workspaceTarget: 'biblioteca',
  },
  {
    id: 'documental',
    code: 'Motor 02',
    name: 'Motor Documental',
    subtitle: 'Ingesta, lectura técnica, contraste y redacción forense',
    summary:
      'Procesa expedientes, contratos y escritos judiciales para extraer hechos relevantes, advertir contingencias y estructurar nueva documentación.',
    capabilities: [
      'Gestión estructurada de archivos por causa',
      'OCR y extracción de texto de resoluciones y contratos',
      'Análisis de contratos y detección de cláusulas sensibles',
      'Comparación documental entre versiones o escritos',
      'Análisis integral de expedientes digitalizados',
      'Generación de documentos jurídicos con formato local',
    ],
    lexiaBridge:
      'Entrega contexto documental indexado a LEXIA AI para redactar escritos coherentes con las fojas del expediente.',
    workspaceTarget: 'documentos',
  },
  {
    id: 'gestion',
    code: 'Motor 03',
    name: 'Motor de Gestión',
    subtitle: 'Operación del estudio jurídico, causas y control de plazos',
    summary:
      'Ordena la actividad cotidiana del abogado y del estudio jurídico conectando la práctica procesal con recordatorios y flujos internos.',
    capabilities: [
      'Directorio estructurado de clientes y partes',
      'Seguimiento de expedientes y estados procesales',
      'Agenda jurídica unificada por juzgado y turno',
      'Cálculo y control de plazos procesales paraguayos',
      'Administración operativa del estudio jurídico',
      'Tareas, asignaciones y automatizaciones internas',
    ],
    lexiaBridge:
      'Permite que LEXIA AI mantenga memoria por expediente y asista en vencimientos, seguimientos y resúmenes de estado.',
    workspaceTarget: 'expedientes',
  },
];

export type ModuleCategory =
  | 'Todos'
  | 'IA y Conocimiento'
  | 'Documentos y Redacción'
  | 'Gestión Jurídica'
  | 'Automatización'
  | 'Seguridad e Infraestructura';

export interface PlatformModule {
  number: string;
  title: string;
  category: Exclude<ModuleCategory, 'Todos'>;
  status: 'Núcleo operativo' | 'Arquitectura integrada';
  operationalBadge: 'Operativo' | 'Parcialmente operativo' | 'Pendiente de configuración externa';
  workspaceTarget: WorkspaceSectionId;
  description: string;
  image: string;
  featured?: boolean;
}

export const PLATFORM_MODULES: PlatformModule[] = [
  {
    number: '01',
    title: 'LEXIA AI – Inteligencia Artificial Jurídica',
    category: 'IA y Conocimiento',
    status: 'Núcleo operativo',
    operationalBadge: 'Operativo',
    workspaceTarget: 'chat',
    description:
      'Asistente especializado en Derecho paraguayo para consulta normativa, interpretación jurídica y apoyo en estrategia procesal con trazabilidad.',
    image: ARCHITECTURAL_MEDIA.despachoTecnologia,
    featured: true,
  },
  {
    number: '02',
    title: 'Biblioteca Jurídica Paraguaya',
    category: 'IA y Conocimiento',
    status: 'Núcleo operativo',
    operationalBadge: 'Operativo',
    workspaceTarget: 'biblioteca',
    description:
      'Repositorio estructurado con códigos nacionales, leyes especiales y enlace directo a fuentes oficiales de la República del Paraguay.',
    image: ARCHITECTURAL_MEDIA.bibliotecaJuridica,
    featured: true,
  },
  {
    number: '03',
    title: 'Jurisprudencia y Precedentes',
    category: 'IA y Conocimiento',
    status: 'Arquitectura integrada',
    operationalBadge: 'Parcialmente operativo',
    workspaceTarget: 'investigacion',
    description:
      'Organización temática de fallos y acuerdos de la Corte Suprema de Justicia y tribunales de apelación para respaldo argumentativo.',
    image: ARCHITECTURAL_MEDIA.palacioJusticia,
    featured: true,
  },
  {
    number: '04',
    title: 'Redactor Jurídico Inteligente',
    category: 'Documentos y Redacción',
    status: 'Núcleo operativo',
    operationalBadge: 'Operativo',
    workspaceTarget: 'redactor',
    description:
      'Estructuración asistida de demandas, contestaciones y escritos judiciales adaptados a las formalidades de la práctica forense paraguaya.',
    image: ARCHITECTURAL_MEDIA.palacioJusticia,
  },
  {
    number: '05',
    title: 'Gestión de Expedientes y Causas',
    category: 'Gestión Jurídica',
    status: 'Núcleo operativo',
    operationalBadge: 'Operativo',
    workspaceTarget: 'expedientes',
    description:
      'Centralización de carátulas, juzgados, turnos, partes intervinientes e historial cronológico de actuaciones procesales.',
    image: ARCHITECTURAL_MEDIA.tribunalSala,
    featured: true,
  },
  {
    number: '06',
    title: 'Clientes y CRM Jurídico',
    category: 'Gestión Jurídica',
    status: 'Arquitectura integrada',
    operationalBadge: 'Operativo',
    workspaceTarget: 'expedientes',
    description:
      'Registro ordenado de personas físicas y jurídicas vinculadas a causas, consultas previas y documentación respaldatoria.',
    image: ARCHITECTURAL_MEDIA.despachoTecnologia,
  },
  {
    number: '07',
    title: 'Agenda y Plazos Procesales',
    category: 'Gestión Jurídica',
    status: 'Núcleo operativo',
    operationalBadge: 'Operativo',
    workspaceTarget: 'herramientas',
    description:
      'Cómputo de términos conforme al Código Procesal Civil, exclusión de días inhábiles y feriados judiciales del calendario oficial.',
    image: ARCHITECTURAL_MEDIA.congresoNacional,
  },
  {
    number: '08',
    title: 'Gestor Documental Inteligente',
    category: 'Documentos y Redacción',
    status: 'Núcleo operativo',
    operationalBadge: 'Operativo',
    workspaceTarget: 'documentos',
    description:
      'Organización segura de archivos, contratos, cédulas de notificación y piezas procesales asociadas directamente a cada carpeta.',
    image: ARCHITECTURAL_MEDIA.bibliotecaJuridica,
  },
  {
    number: '09',
    title: 'Análisis Jurídico Documental',
    category: 'Documentos y Redacción',
    status: 'Núcleo operativo',
    operationalBadge: 'Operativo',
    workspaceTarget: 'documentos',
    description:
      'Lectura técnica asistida para detectar cláusulas nulas o desproporcionadas, fechas críticas y contingencias contractuales.',
    image: ARCHITECTURAL_MEDIA.arquitecturaTech,
  },
  {
    number: '10',
    title: 'Calculadora Jurídica',
    category: 'Gestión Jurídica',
    status: 'Núcleo operativo',
    operationalBadge: 'Operativo',
    workspaceTarget: 'herramientas',
    description:
      'Cálculo de liquidaciones laborales en Guaraníes (preaviso, antigüedad, aguinaldo proporcional) y cómputo de plazos judiciales.',
    image: ARCHITECTURAL_MEDIA.tribunalSala,
  },
  {
    number: '11',
    title: 'Firma y Validación Electrónica',
    category: 'Documentos y Redacción',
    status: 'Arquitectura integrada',
    operationalBadge: 'Parcialmente operativo',
    workspaceTarget: 'documentos',
    description:
      'Verificación de integridad SHA-256 en navegador y capa preparada para flujos de firma electrónica cualificada bajo Ley 4017/10 y 6822/21.',
    image: ARCHITECTURAL_MEDIA.arquitecturaTech,
  },
  {
    number: '12',
    title: 'Administración del Estudio Jurídico',
    category: 'Gestión Jurídica',
    status: 'Arquitectura integrada',
    operationalBadge: 'Parcialmente operativo',
    workspaceTarget: 'expedientes',
    description:
      'Coordinación interna de equipos legales, asignación de responsabilidades por expediente y control operativo del despacho.',
    image: ARCHITECTURAL_MEDIA.despachoTecnologia,
  },
  {
    number: '13',
    title: 'Automatización Jurídica',
    category: 'Automatización',
    status: 'Arquitectura integrada',
    operationalBadge: 'Parcialmente operativo',
    workspaceTarget: 'automatizaciones',
    description:
      'Orquestación de recordatorios de vencimientos, alertas procesales y flujos de contacto y notificación.',
    image: ARCHITECTURAL_MEDIA.arquitecturaTech,
  },
  {
    number: '14',
    title: 'Academia Jurídica',
    category: 'IA y Conocimiento',
    status: 'Arquitectura integrada',
    operationalBadge: 'Operativo',
    workspaceTarget: 'investigacion',
    description:
      'Espacio diseñado para formación continua, estudio estructurado de doctrina, normativa nacional y análisis práctico de casos.',
    image: ARCHITECTURAL_MEDIA.congresoNacional,
  },
  {
    number: '15',
    title: 'Administración y Seguridad',
    category: 'Seguridad e Infraestructura',
    status: 'Arquitectura integrada',
    operationalBadge: 'Parcialmente operativo',
    workspaceTarget: 'configuracion',
    description:
      'Gobierno de sesión, estado real de integraciones técnicas, preparación para aislamiento RLS y trazabilidad operativa.',
    image: ARCHITECTURAL_MEDIA.palacioJusticia,
  },
];

export const LEXIA_AI_CAPABILITIES = [
  {
    title: 'Chat jurídico especializado',
    detail: 'Diálogo técnico estructurado sobre legislación y práctica judicial paraguaya.',
  },
  {
    title: 'Investigación jurídica avanzada',
    detail: 'Búsqueda articulada entre leyes vigentes, modificatorias y doctrina aplicable.',
  },
  {
    title: 'Análisis de casos',
    detail: 'Descomposición fáctica, identificación de pretensiones y encuadre normativo.',
  },
  {
    title: 'Redacción de escritos',
    detail: 'Borradores de demandas, recursos, dictámenes y contestaciones con estilo forense.',
  },
  {
    title: 'Interpretación normativa',
    detail: 'Lectura sistemática de artículos concordantes y principios generales del derecho.',
  },
  {
    title: 'Consulta de jurisprudencia',
    detail: 'Orientación hacia criterios sostenidos por salas especializadas y tribunales.',
  },
  {
    title: 'Análisis de documentos',
    detail: 'Revisión de contratos, estatutos y piezas procesales para detección de riesgos.',
  },
  {
    title: 'Memoria jurídica por expediente',
    detail: 'Contexto persistente vinculado a cada causa sin mezclar información entre clientes.',
  },
  {
    title: 'Asistencia mediante voz',
    detail: 'Capa preparada para interacción por voz y dictado jurídico en flujos móviles.',
  },
  {
    title: 'Agentes especializados por materia',
    detail: 'Enfoques dedicados por fuero: Laboral, Civil, Penal, Niñez, Tributario y Constitucional.',
  },
];

export const RAG_STEPS = [
  {
    step: '01',
    title: 'Identificación de la materia jurídica',
    description:
      'Clasifica la consulta según el fuero competente y la naturaleza sustantiva o procesal del planteamiento.',
  },
  {
    step: '02',
    title: 'Búsqueda de normas y documentos',
    description:
      'Ejecuta recuperación semántica y léxica sobre índices vectoriales (pgvector) y repositorios documentales.',
  },
  {
    step: '03',
    title: 'Recuperación de artículos pertinentes',
    description:
      'Extrae los preceptos legales exactos junto con sus incisos, concordancias y excepciones aplicables.',
  },
  {
    step: '04',
    title: 'Consulta de jurisprudencia',
    description:
      'Contrasta los artículos recuperados con criterios judiciales y precedentes relevantes indexados.',
  },
  {
    step: '05',
    title: 'Verificación de vigencia',
    description:
      'Comprueba si la norma ha sido derogada, sustituida o modificada por leyes posteriores antes de citarla.',
  },
  {
    step: '06',
    title: 'Construcción del contexto jurídico',
    description:
      'Ensambla un contexto cerrado y auditable con fuentes primarias y piezas del expediente cuando existan.',
  },
  {
    step: '07',
    title: 'Generación de respuestas fundamentadas',
    description:
      'Redacta el análisis jurídico apoyándose exclusivamente en el contexto verificado y manteniendo rigor técnico.',
  },
  {
    step: '08',
    title: 'Validación de citas y referencias',
    description:
      'Verifica correspondencia entre cada afirmación y su artículo o fuente oficial; ante ausencia de respaldo, declara el límite.',
  },
];

export interface LegalSpecialty {
  name: string;
  normativeScope: string;
  description: string;
  image: string;
}

export const LEGAL_SPECIALTIES: LegalSpecialty[] = [
  {
    name: 'Derecho Civil y Comercial',
    normativeScope: 'Ley 1183/85 · Ley 1/92 · Código Procesal Civil',
    description:
      'Obligaciones, contratos civiles y mercantiles, derechos reales, sucesiones, responsabilidad civil y litigios patrimoniales.',
    image: ARCHITECTURAL_MEDIA.arquitecturaTech,
  },
  {
    name: 'Derecho Penal y Procesal Penal',
    normativeScope: 'Ley 1160/97 · Ley 3440/08 · Ley 1286/98',
    description:
      'Teoría del hecho punible, medidas cautelares, garantías procesales, etapas preparatoria e intermedia y litigación oral.',
    image: ARCHITECTURAL_MEDIA.tribunalSala,
  },
  {
    name: 'Derecho Laboral',
    normativeScope: 'Ley 213/93 · Ley 5804/17 · Ley 742/61',
    description:
      'Contratos de trabajo, estabilidad, despidos, liquidación de haberes en Guaraníes, preaviso y procedimiento ante juzgados laborales.',
    image: ARCHITECTURAL_MEDIA.despachoTecnologia,
  },
  {
    name: 'Derecho Administrativo y Contencioso Administrativo',
    normativeScope: 'Ley 1462/35 · Contrataciones Públicas · Función Pública',
    description:
      'Actos administrativos, recursos jerárquicos, control de legalidad ante el Tribunal de Cuentas y contratación estatal.',
    image: ARCHITECTURAL_MEDIA.congresoNacional,
  },
  {
    name: 'Derecho Electoral',
    normativeScope: 'Ley 834/96 Código Electoral Paraguayo · TSJE',
    description:
      'Régimen de candidaturas, organización partidaria, financiamiento político y justicia electoral en la República del Paraguay.',
    image: ARCHITECTURAL_MEDIA.palacioJusticia,
  },
  {
    name: 'Derecho Constitucional',
    normativeScope: 'Constitución Nacional de 1992 · Acordadas CSJ',
    description:
      'Acciones y excepciones de inconstitucionalidad, amparo, hábeas corpus, hábeas data y control de supremacía constitucional.',
    image: ARCHITECTURAL_MEDIA.palacioJusticia,
  },
  {
    name: 'Niñez y Adolescencia',
    normativeScope: 'Ley 1680/01 Código de la Niñez y la Adolescencia',
    description:
      'Asistencia alimentaria, régimen de relacionamiento, convivencia, restitución y protección integral bajo el principio del interés superior.',
    image: ARCHITECTURAL_MEDIA.bibliotecaJuridica,
  },
];

export const INSTITUTIONAL_SOURCES = [
  {
    title: 'BACN – Biblioteca y Archivo Central del Congreso Nacional',
    description:
      'Repositorio legislativo oficial de leyes sancionadas, promulgadas y textos normativos consolidados de la República del Paraguay.',
    url: 'https://www.bacn.gov.py/leyes-paraguayas',
    linkLabel: 'bacn.gov.py/leyes-paraguayas',
  },
  {
    title: 'Poder Judicial de la República del Paraguay',
    description:
      'Portal institucional de la judicatura paraguaya, acceso a servicios judiciales, acordadas administrativas y novedades procesales.',
    url: 'https://www.pj.gov.py/',
    linkLabel: 'pj.gov.py',
  },
  {
    title: 'Corte Suprema de Justicia – Legislación',
    description:
      'Compendio de acordadas, resoluciones reglamentarias, códigos de fondo y normativa de organización judicial.',
    url: 'https://www.csj.gov.py/legislacion',
    linkLabel: 'csj.gov.py/legislacion',
  },
  {
    title: 'Corte Suprema de Justicia – Jurisprudencia',
    description:
      'Buscador oficial de acuerdos y sentencias emitidos por las Salas Constitucional, Civil y Comercial, y Penal de la CSJ.',
    url: 'https://www.csj.gov.py/jurisprudencia/',
    linkLabel: 'csj.gov.py/jurisprudencia',
  },
];

export const COMPLEMENTARY_SOURCES = [
  'Legislación y acordadas reglamentarias vigentes',
  'Jurisprudencia sistematizada por fuero e instancia',
  'Gaceta Oficial de la República del Paraguay',
  'Normativa y resoluciones de instituciones públicas',
];

export const SECURITY_CONTROLS = [
  {
    title: 'Autenticación segura',
    description:
      'Acceso controlado mediante sesiones verificadas y separación estricta entre el portal institucional y el entorno autenticado.',
  },
  {
    title: 'Protección de información',
    description:
      'Resguardo de comunicaciones en tránsito mediante cifrado estándar y manejo reservado de credenciales de servicio.',
  },
  {
    title: 'Aislamiento de expedientes por organización',
    description:
      'Separación lógica estricta para que cada estudio jurídico acceda únicamente a sus propios casos y clientes.',
  },
  {
    title: 'Control de permisos',
    description:
      'Definición de roles y niveles de acceso para socios, abogados asociados, asistentes y perfiles administrativos.',
  },
  {
    title: 'Row Level Security',
    description:
      'Políticas de seguridad a nivel de fila en PostgreSQL que refuerzan el aislamiento directamente desde la capa de datos.',
  },
  {
    title: 'Almacenamiento privado',
    description:
      'Documentos judiciales y archivos adjuntos alojados en repositorios privados con acceso firmado y no público.',
  },
  {
    title: 'Auditoría de actividad',
    description:
      'Registro de eventos relevantes sobre consultas, creación de escritos y modificaciones dentro del espacio de trabajo.',
  },
  {
    title: 'Trazabilidad documental',
    description:
      'Vinculación verificable entre documentos fuente, versiones analizadas y salidas generadas para revisión profesional.',
  },
  {
    title: 'Protección de datos personales',
    description:
      'Tratamiento prudente de datos sensibles presentes en causas civiles, laborales, penales y de niñez.',
  },
  {
    title: 'Gestión segura de integraciones',
    description:
      'Interconexión controlada mediante API con validación de origen y sin exposición de claves privadas en el navegador.',
  },
];

export const TECH_STACK_LAYERS = [
  {
    layer: 'Capa de Presentación',
    items: [
      {
        name: 'Frontend Web y PWA',
        role: 'Interfaz responsiva e instalable para escritorio, tablet y dispositivos Android.',
      },
      {
        name: 'Backend API',
        role: 'Orquestación de solicitudes, validación de reglas de negocio y proxy seguro hacia servicios de IA.',
      },
    ],
  },
  {
    layer: 'Capa de Datos y Recuperación',
    items: [
      {
        name: 'PostgreSQL Multi-Tenant + RLS',
        role: 'Base de datos relacional autogestionada con políticas Row Level Security por tenant_id.',
      },
      {
        name: 'pgvector y Motor RAG Híbrido',
        role: 'Indexación vectorial opcional y recuperación léxica sobre normativa paraguaya y chunks privados.',
      },
      {
        name: 'Storage Privado en Servidor',
        role: 'Almacenamiento estructurado fuera de /public con verificación SHA-256 y descarga autenticada.',
      },
    ],
  },
  {
    layer: 'Capa de Inteligencia y Procesamiento',
    items: [
      {
        name: 'AI Gateway Desacoplado',
        role: 'Abstracción única de proveedores con control de concurrencia, timeouts y modo 100% offline.',
      },
      {
        name: 'Ollama IA Local + Gemini Opcional',
        role: 'Inferencia local gratuita prioritaria con Ollama y soporte opcional de Gemini sin exponer claves.',
      },
      {
        name: 'Procesamiento Documental Local',
        role: 'Extracción nativa con pdf-parse v2 y OCR Tesseract en castellano sobre documentos jurídicos.',
      },
    ],
  },
  {
    layer: 'Ciclo de Despliegue e Interoperabilidad',
    items: [
      {
        name: 'Docker y Migraciones SQL',
        role: 'Despliegue autónomo reproducible con migraciones versionadas (up/down) y scripts de respaldo.',
      },
      {
        name: 'Integraciones mediante API',
        role: 'Arquitectura abierta con autenticación por cookies HttpOnly, CSRF y roles por estudio jurídico.',
      },
    ],
  },
];
