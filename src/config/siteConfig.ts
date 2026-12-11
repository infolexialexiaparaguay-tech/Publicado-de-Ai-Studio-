export interface AccessModality {
  id: string;
  nombre: string;
  destinatario: string;
  resumen: string;
  alcance: string[];
  estadoDisponibilidad: string;
  ctaLabel: string;
  intent: 'lexia_ai' | 'account' | 'trial';
}

export interface SocialLinkConfig {
  id: string;
  label: string;
  href: string;
}

export interface InstitutionalSiteConfig {
  brandName: string;
  category: string;
  market: string;
  centralConcept: string;
  valueProposition: string;
  aiPositioningNote: string;
  contact: {
    email: string;
    whatsappDisplay: string;
    whatsappHref: string;
    address: string;
    city: string;
    hours: string;
  };
  socials: SocialLinkConfig[];
  accessModalities: AccessModality[];
  legalNotices: {
    privacyTitle: string;
    privacyParagraphs: string[];
    termsTitle: string;
    termsParagraphs: string[];
  };
}

/**
 * Configuración central editable del sitio institucional LEXIAPARAGUAY.
 * Toda información comercial, modalidades de acceso y datos de contacto
 * se mantienen editables desde este archivo único.
 */
export const SITE_CONFIG: InstitutionalSiteConfig = {
  brandName: 'LEXIAPARAGUAY',
  category: 'LegalTech · Inteligencia Artificial Jurídica',
  market: 'República del Paraguay',
  centralConcept:
    'Inteligencia jurídica especializada. Tecnología para transformar el ejercicio del Derecho.',
  valueProposition:
    'Investigar, analizar, redactar, organizar y gestionar el trabajo jurídico desde un ecosistema tecnológico integrado, especializado en legislación, jurisprudencia y práctica profesional paraguaya.',
  aiPositioningNote:
    'La inteligencia artificial opera estrictamente como herramienta de asistencia al criterio profesional humano, nunca como sustituto del análisis jurídico del abogado.',
  contact: {
    email: 'abgparanderi1@gmail.com',
    whatsappDisplay: '+595 983 649 896',
    whatsappHref: 'https://wa.me/595983649896',
    address: 'Félix Trujillo 6737 c/ San Ramón',
    city: 'Asunción, Paraguay',
    hours: 'Lunes a Viernes de 08:00 a 18:00 hs · Sábados de 08:00 a 12:00 hs',
  },
  // Redes sociales configurables: completar las URLs oficiales cuando estén publicadas.
  socials: [
    { id: 'linkedin', label: 'LinkedIn', href: '' },
    { id: 'instagram', label: 'Instagram', href: '' },
    { id: 'x', label: 'X (Twitter)', href: '' },
    { id: 'youtube', label: 'YouTube', href: '' },
  ],
  // Modalidades de acceso editables desde configuración central (sin precios inventados).
  accessModalities: [
    {
      id: 'individual',
      nombre: 'Práctica Individual',
      destinatario: 'Abogados independientes, investigadores y docentes',
      resumen:
        'Acceso al ecosistema de investigación normativa, consultas asistidas sobre legislación paraguaya, redacción jurídica y cálculo procesal.',
      alcance: [
        'Asistencia de LEXIA AI con trazabilidad a fuentes oficiales',
        'Consulta estructurada de códigos y normativa vigente',
        'Herramientas de análisis documental y cálculo de plazos',
        'Acceso web responsivo y aplicación web instalable (PWA)',
      ],
      estadoDisponibilidad: 'Condiciones de suscripción definidas desde administración central',
      ctaLabel: 'Probar la plataforma',
      intent: 'trial',
    },
    {
      id: 'estudios',
      nombre: 'Estudios Jurídicos y Equipos',
      destinatario: 'Estudios jurídicos, departamentos legales y sociedades profesionales',
      resumen:
        'Entorno organizacional con aislamiento de expedientes, gestión colaborativa de causas, agenda procesal y control granular de permisos.',
      alcance: [
        'Espacio aislado por organización mediante Row Level Security',
        'Gestión integral de clientes, causas y memoria por expediente',
        'Flujos de análisis documental y generación de escritos',
        'Auditoría de actividad y trazabilidad documental interna',
      ],
      estadoDisponibilidad: 'Modalidad institucional sujeta a incorporación organizacional',
      ctaLabel: 'Acceder a mi cuenta',
      intent: 'account',
    },
    {
      id: 'academia-institucional',
      nombre: 'Academia e Integración Institucional',
      destinatario: 'Facultades de Derecho, centros de investigación y proyectos API',
      resumen:
        'Acceso orientado a formación jurídica, investigación académica especializada e integraciones técnicas bajo convenio.',
      alcance: [
        'Módulos orientados a estudio normativo y jurisprudencial',
        'Arquitectura preparada para integraciones mediante API',
        'Despliegue coordinado con políticas de protección de datos',
        'Soporte técnico para configuración de entorno dedicado',
      ],
      estadoDisponibilidad: 'Consultar condiciones institucionales directamente',
      ctaLabel: 'Ingresar a LEXIA AI',
      intent: 'lexia_ai',
    },
  ],
  legalNotices: {
    privacyTitle: 'Política de Privacidad y Tratamiento de Información',
    privacyParagraphs: [
      'LEXIAPARAGUAY concibe la confidencialidad jurídica como un principio arquitectónico esencial. Toda información ingresada por el usuario o su organización se procesa bajo criterios estrictos de aislamiento y control de acceso.',
      'Los documentos confidenciales, contratos, expedientes y consultas jurídicas cargados en la plataforma no se utilizan para entrenar modelos generales de inteligencia artificial ni se transfieren a terceros sin controles técnicos y fundamento operativo correspondiente.',
      'Las bases de datos de la plataforma operan con políticas de Row Level Security (RLS), almacenamiento privado y registro de auditoría, garantizando que cada estudio jurídico mantenga control exclusivo sobre sus causas y archivos.',
      'Este sitio web institucional actúa como capa de presentación informativa y no almacena expedientes judiciales ni duplica registros de usuario de la aplicación principal.',
    ],
    termsTitle: 'Términos y Condiciones de Uso Institucional',
    termsParagraphs: [
      'LEXIAPARAGUAY es una plataforma tecnológica de asistencia jurídica especializada en Derecho paraguayo. Sus herramientas de búsqueda, análisis documental y generación de borradores constituyen apoyo operativo al profesional del Derecho.',
      'Ninguna respuesta, cálculo o texto generado por LEXIA AI sustituye el criterio jurídico independiente, la responsabilidad profesional ni la verificación directa ante las fuentes oficiales de la República del Paraguay.',
      'La disponibilidad operativa de cada módulo y las condiciones comerciales o de suscripción se rigen exclusivamente por la configuración institucional vigente y los acuerdos formalizados con cada usuario u organización.',
      'Las fuentes normativas referenciadas remiten a repositorios públicos oficiales como la Biblioteca y Archivo Central del Congreso Nacional (BACN), el Poder Judicial y la Corte Suprema de Justicia.',
    ],
  },
};
