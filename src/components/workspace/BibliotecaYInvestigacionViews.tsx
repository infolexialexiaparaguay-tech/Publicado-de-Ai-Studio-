import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  ExternalLink,
  GraduationCap,
  Scale,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import { CODIGOS_PARAGUAY, MATERIAS, type LawCode } from '../../data/legalData';
import { ARCHITECTURAL_MEDIA } from '../../data/institutionalContent';
import type { WorkspaceSectionId } from '../../config/integration';
import { WorkspaceVisualHeader } from './WorkspaceVisualHeader';

interface BibliotecaViewProps {
  onOpenChatQuery: (query: string, materia: string) => void;
  onBackToHome?: () => void;
}

export const BibliotecaView: React.FC<BibliotecaViewProps> = ({
  onOpenChatQuery,
  onBackToHome,
}) => {
  const [globalQuery, setGlobalQuery] = useState('');
  const [selectedMateria, setSelectedMateria] = useState('Todas');
  const [selectedLawModal, setSelectedLawModal] = useState<LawCode | null>(null);

  const filteredCodes = useMemo(() => {
    const q = globalQuery.trim().toLowerCase();
    return CODIGOS_PARAGUAY.filter((code) => {
      const matchMateria = selectedMateria === 'Todas' || code.categoria === selectedMateria;
      if (!matchMateria) return false;
      if (!q) return true;

      return (
        code.ley.toLowerCase().includes(q) ||
        code.nombre.toLowerCase().includes(q) ||
        String(code.anio).includes(q) ||
        code.categoria.toLowerCase().includes(q) ||
        code.descripcion.toLowerCase().includes(q) ||
        code.articulosClave.some(
          (a) =>
            a.numero.toLowerCase().includes(q) ||
            a.titulo.toLowerCase().includes(q) ||
            a.contenido.toLowerCase().includes(q)
        )
      );
    });
  }, [globalQuery, selectedMateria]);

  return (
    <div className="space-y-6">
      <WorkspaceVisualHeader
        eyebrow="Módulo 02 · Biblioteca Jurídica Paraguaya"
        title="Códigos Nacionales y Legislación Indexada"
        description="Repositorio estructurado con textos clave offline, control de vigencia e enlace directo a las fuentes oficiales de BACN, Poder Judicial y CSJ."
        image={ARCHITECTURAL_MEDIA.bibliotecaJuridica}
        imageAlt="Biblioteca jurídica institucional de la República del Paraguay"
        onBackToHome={onBackToHome}
        actions={
          <div className="flex flex-wrap gap-2">
            <a
              href="https://www.bacn.gov.py/leyes-paraguayas"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-lg bg-white text-[#0A1F3D] text-xs font-semibold hover:bg-[#E4E7EC] transition"
            >
              <span>BACN Oficial</span>
              <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
            </a>
            <a
              href="https://www.csj.gov.py/legislacion"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-lg border border-[#C0C5CC]/60 bg-[#0A1F3D]/80 text-white text-xs font-semibold hover:bg-[#0A1F3D] transition"
            >
              <span>CSJ Legislación</span>
              <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
            </a>
          </div>
        }
      />

      {/* Search & Materia Filter Bar */}
      <div className="bg-white dark:bg-[#111318] rounded-xl border border-[#E4E7EC] dark:border-[#292D33] p-5 transition-colors">
        <div className="grid md:grid-cols-[1fr_240px] gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-[#667085] dark:text-[#949CA6] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              value={globalQuery}
              onChange={(e) => setGlobalQuery(e.target.value)}
              placeholder="Buscar por ley (ej: 213/93), año (1992), artículo (Art. 148) o tema..."
              className="w-full h-11 pl-10 pr-4 rounded-lg border border-[#E4E7EC] dark:border-[#292D33] bg-[#F6F7F9] dark:bg-[#181B22] focus:bg-white dark:focus:bg-[#111318] focus:border-[#0A1F3D] dark:focus:border-[#C0C5CC] outline-none text-sm text-[#111318] dark:text-white"
            />
          </div>

          <select
            value={selectedMateria}
            onChange={(e) => setSelectedMateria(e.target.value)}
            className="h-11 px-3 rounded-lg border border-[#E4E7EC] dark:border-[#292D33] bg-[#F6F7F9] dark:bg-[#181B22] text-sm text-[#111318] dark:text-white outline-none cursor-pointer"
          >
            <option value="Todas">Todas las materias</option>
            {MATERIAS.map((m) => (
              <option key={m.id} value={m.id}>
                {m.id}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Results Grid */}
      {filteredCodes.length === 0 ? (
        <div className="bg-white dark:bg-[#111318] rounded-xl border border-[#E4E7EC] dark:border-[#292D33] p-10 text-center text-sm text-[#475467] dark:text-[#C0C5CC]">
          No se encontraron normas en la biblioteca local para &ldquo;{globalQuery}&rdquo;. Puedes verificar el texto completo directamente en{' '}
          <a
            href="https://www.bacn.gov.py/leyes-paraguayas"
            target="_blank"
            rel="noopener noreferrer"
            className="underline font-semibold text-[#111318] dark:text-white"
          >
            bacn.gov.py/leyes-paraguayas
          </a>
          .
        </div>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredCodes.map((code) => (
            <article
              key={code.id}
              className="bg-white dark:bg-[#111318] rounded-xl border border-[#E4E7EC] dark:border-[#292D33] p-6 hover:border-[#0A1F3D] dark:hover:border-[#C0C5CC] transition flex flex-col justify-between gap-4"
            >
              <div>
                <div className="flex items-center justify-between gap-2 text-xs text-[#667085] dark:text-[#949CA6] mb-3">
                  <span className="font-mono-tech font-medium text-[#0A1F3D] dark:text-white">
                    {code.ley}
                  </span>
                  <span className="text-emerald-700 dark:text-emerald-400 font-medium">
                    {code.estadoNorma}
                  </span>
                </div>

                <h3 className="font-serif-display text-xl font-semibold text-[#111318] dark:text-white leading-snug">
                  {code.nombre}
                </h3>
                <p className="text-sm text-[#475467] dark:text-[#C0C5CC] mt-2 leading-relaxed">
                  {code.descripcion}
                </p>

                <div className="mt-3 flex flex-wrap gap-2 text-xs text-[#667085] dark:text-[#949CA6] font-mono-tech tabular-nums">
                  <span>Año {code.anio}</span>
                  <span aria-hidden="true">·</span>
                  <span>{code.categoria}</span>
                  <span aria-hidden="true">·</span>
                  <span>{code.articulosClave.length} art. clave</span>
                </div>
              </div>

              <div className="pt-4 border-t border-[#E4E7EC] dark:border-[#292D33] flex items-center justify-between gap-2">
                <a
                  href={code.fuenteOficialUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs text-[#475467] dark:text-[#C0C5CC] hover:text-[#111318] dark:hover:text-white inline-flex items-center gap-1"
                >
                  <span>Fuente oficial</span>
                  <ExternalLink className="w-3 h-3" />
                </a>

                <button
                  type="button"
                  onClick={() => setSelectedLawModal(code)}
                  className="px-3.5 py-2 rounded-lg bg-[#0A1F3D] dark:bg-white text-white dark:text-[#111318] text-xs font-semibold hover:opacity-90 transition cursor-pointer"
                >
                  Consultar artículos →
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Article Inspection Modal */}
      {selectedLawModal && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="bg-white dark:bg-[#111318] text-[#111318] dark:text-white rounded-xl max-w-2xl w-full p-6 shadow-2xl border border-[#E4E7EC] dark:border-[#292D33] max-h-[85vh] flex flex-col">
            <div className="flex justify-between items-start gap-4 border-b border-[#E4E7EC] dark:border-[#292D33] pb-4">
              <div>
                <div className="flex items-center gap-2 text-xs text-[#667085] dark:text-[#949CA6] font-mono-tech">
                  <span className="font-semibold text-[#0A1F3D] dark:text-white">
                    {selectedLawModal.ley}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{selectedLawModal.actualizado}</span>
                </div>
                <h3 className="font-serif-display text-2xl font-semibold mt-1.5">
                  {selectedLawModal.nombre}
                </h3>
                <p className="text-xs text-[#475467] dark:text-[#C0C5CC] mt-1">
                  {selectedLawModal.descripcion}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedLawModal(null)}
                aria-label="Cerrar detalle normativo"
                className="w-8 h-8 rounded-lg border border-[#E4E7EC] dark:border-[#292D33] bg-[#F6F7F9] dark:bg-[#181B22] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto py-4 space-y-3">
              {selectedLawModal.articulosClave.map((art) => (
                <div
                  key={art.numero}
                  className="p-4 rounded-xl border border-[#E4E7EC] dark:border-[#292D33] bg-[#F6F7F9] dark:bg-[#181B22]"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                    <span className="font-semibold text-sm">
                      {art.numero} — {art.titulo}
                    </span>
                    {art.estado && (
                      <span
                        className={`text-xs font-medium ${
                          art.estado === 'Vigente'
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : 'text-amber-700 dark:text-amber-400'
                        }`}
                      >
                        {art.estado}
                      </span>
                    )}
                  </div>
                  <p className="text-xs sm:text-sm leading-relaxed text-[#475467] dark:text-[#C0C5CC]">
                    {art.contenido}
                  </p>
                  <div className="mt-3 flex justify-end">
                    <button
                      type="button"
                      onClick={() => {
                        const cat = selectedLawModal.categoria;
                        const q = `Analiza el ${art.numero} (${art.titulo}) de ${selectedLawModal.ley} (${selectedLawModal.nombre}) en el Derecho paraguayo vigente y su aplicación práctica.`;
                        setSelectedLawModal(null);
                        onOpenChatQuery(q, cat);
                      }}
                      className="text-xs px-3 py-1.5 rounded-lg bg-[#0A1F3D] dark:bg-white text-white dark:text-[#111318] font-semibold cursor-pointer inline-flex items-center gap-1.5"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Analizar en LEXIA AI</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div className="border-t border-[#E4E7EC] dark:border-[#292D33] pt-3 flex flex-wrap justify-between items-center gap-3 text-xs text-[#667085] dark:text-[#949CA6]">
              <a
                href={selectedLawModal.fuenteOficialUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="underline hover:text-[#111318] dark:hover:text-white inline-flex items-center gap-1"
              >
                <span>Verificar texto oficial completo</span>
                <ExternalLink className="w-3 h-3" />
              </a>
              <button
                type="button"
                onClick={() => setSelectedLawModal(null)}
                className="px-4 py-2 rounded-lg bg-[#F6F7F9] dark:bg-[#181B22] border border-[#E4E7EC] dark:border-[#292D33] text-[#111318] dark:text-white font-semibold cursor-pointer"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

interface InvestigacionViewProps {
  onOpenChatQuery: (query: string, materia: string) => void;
  onNavigateSection: (section: WorkspaceSectionId) => void;
  onBackToHome?: () => void;
}

const SALAS_CSJ = [
  {
    id: 'Sala Constitucional',
    materia: 'Constitucional',
    image: ARCHITECTURAL_MEDIA.palacioJusticia,
    enfoque:
      'Acciones y excepciones de inconstitucionalidad, amparos y control de constitucionalidad de resoluciones judiciales (Art. 132 CN).',
    promptSugerido:
      '__RESEARCH__: ¿Cuáles son los criterios procesales y requisitos de admisibilidad de la acción de inconstitucionalidad contra resoluciones judiciales ante la Sala Constitucional de la CSJ en Paraguay?',
  },
  {
    id: 'Sala Civil y Comercial',
    materia: 'Civil',
    image: ARCHITECTURAL_MEDIA.arquitecturaTech,
    enfoque:
      'Contratos, responsabilidad civil, nulidades, prescripción adquisitiva y recursos extraordinarios en el marco de la Ley 1183/85 y CPC.',
    promptSugerido:
      '__RESEARCH__: ¿Qué elementos exige la legislación civil paraguaya y los criterios de la Sala Civil para la revisión de cláusulas abusivas o lesión (Art. 671 CC)?',
  },
  {
    id: 'Sala Penal',
    materia: 'Penal',
    image: ARCHITECTURAL_MEDIA.tribunalSala,
    enfoque:
      'Recursos de casación penal, medidas cautelares (Art. 242 CPP), tipicidad e interpretación garantista bajo la Ley 1160/97 y 1286/98.',
    promptSugerido:
      '__RESEARCH__: ¿Cuáles son los presupuestos legales concurrentes para la prisión preventiva según el Art. 242 del CPP paraguayo y sus modificatorias?',
  },
  {
    id: 'Fuero Laboral y Tribunal de Cuentas',
    materia: 'Laboral',
    image: ARCHITECTURAL_MEDIA.congresoNacional,
    enfoque:
      'Estabilidad laboral, despido injustificado, irrenunciabilidad (Art. 47 CT) y control de legalidad de actos administrativos (Ley 1462/35).',
    promptSugerido:
      '__RESEARCH__: ¿Cómo interpreta el ordenamiento paraguayo la irrenunciabilidad de derechos laborales (Art. 47 CT) frente a cláusulas de penalidad por capacitación?',
  },
];

const ACADEMIA_DRILLS = [
  {
    titulo: 'Caso Práctico 01: Despido injustificado con cláusula de renuncia',
    materia: 'Laboral',
    resumen:
      'Análisis de nulidad absoluta conforme al Art. 47 del Código del Trabajo y liquidación Arts. 87, 91 y 243.',
    prompt:
      '__RESEARCH__: Analiza un caso práctico paraguayo donde un contrato laboral contiene una cláusula de renuncia anticipada al preaviso e indemnización. Fundamenta con artículos vigentes del Código del Trabajo.',
  },
  {
    titulo: 'Caso Práctico 02: Cómputo de plazo procesal ante feriado judicial',
    materia: 'Procesal Civil',
    resumen:
      'Aplicación combinada de los Arts. 148, 149 y 150 del Código Procesal Civil cuando el vencimiento recae en día inhábil.',
    prompt:
      '__RESEARCH__: Explica paso a paso el cómputo de un plazo de contestación de demanda en el CPC paraguayo conforme a los Arts. 148, 149 y 150.',
  },
  {
    titulo: 'Caso Práctico 03: Acción contencioso-administrativa y agotamiento de vía',
    materia: 'Contencioso Administrativo',
    resumen:
      'Presupuestos de habilitación de instancia ante el Tribunal de Cuentas bajo la Ley 1462/35 y Ley 4046/10.',
    prompt:
      '__RESEARCH__: ¿Qué requisitos exige la Ley 1462/35 (con modificaciones vigentes) para promover demanda contencioso-administrativa en Paraguay?',
  },
];

export const InvestigacionView: React.FC<InvestigacionViewProps> = ({
  onOpenChatQuery,
  onNavigateSection,
  onBackToHome,
}) => {
  const [selectedSala, setSelectedSala] = useState<string>('Todas');

  const visibleSalas =
    selectedSala === 'Todas' ? SALAS_CSJ : SALAS_CSJ.filter((s) => s.id === selectedSala);

  return (
    <div className="space-y-6">
      <WorkspaceVisualHeader
        eyebrow="Módulos 03 y 14 · Jurisprudencia y Academia"
        title="Investigación Jurídica, Salas CSJ y Academia"
        description="Orienta tus búsquedas por Sala de la Corte Suprema de Justicia y consulta el buscador oficial de Acuerdos y Sentencias sin inventar fallos."
        image={ARCHITECTURAL_MEDIA.tribunalSala}
        imageAlt="Sala de audiencias de los Tribunales de la República del Paraguay"
        onBackToHome={onBackToHome}
        actions={
          <a
            href="https://www.csj.gov.py/jurisprudencia/"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[40px] rounded-lg bg-white text-[#0A1F3D] text-xs font-semibold hover:bg-[#E4E7EC] transition"
          >
            <Scale className="w-4 h-4" />
            <span>Buscador Oficial CSJ</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        }
      />

      {/* Transparencia & Filtros por Sala */}
      <div className="bg-white dark:bg-[#111318] rounded-xl border border-[#E4E7EC] dark:border-[#292D33] p-5 space-y-4">
        <div className="p-4 rounded-xl bg-[#F6F7F9] dark:bg-[#181B22] border border-[#E4E7EC] dark:border-[#292D33] text-xs text-[#475467] dark:text-[#C0C5CC] leading-relaxed">
          <strong className="text-[#111318] dark:text-white">Transparencia de fuentes:</strong>{' '}
          La extracción automatizada en tiempo real del portal externo de la CSJ requiere conector configurado en servidor (
          <span className="font-mono-tech">FIRECRAWL_API_KEY</span> /{' '}
          <span className="font-mono-tech">MCP_SERVER_URL</span>). Puedes acceder directamente al buscador oficial o utilizar el modo{' '}
          <strong>Research</strong> de LEXIA AI.
        </div>

        <div className="flex flex-wrap gap-1.5">
          {['Todas', ...SALAS_CSJ.map((s) => s.id)].map((sala) => (
            <button
              key={sala}
              type="button"
              onClick={() => setSelectedSala(sala)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition cursor-pointer ${
                selectedSala === sala
                  ? 'bg-[#0A1F3D] dark:bg-white text-white dark:text-[#111318] border-[#0A1F3D] dark:border-white'
                  : 'bg-[#F6F7F9] dark:bg-[#181B22] border-[#E4E7EC] dark:border-[#292D33] text-[#475467] dark:text-[#C0C5CC]'
              }`}
            >
              {sala}
            </button>
          ))}
        </div>
      </div>

      {/* Salas CSJ Cards con Fotografía Institucional */}
      <div className="grid md:grid-cols-2 gap-5">
        {visibleSalas.map((sala) => (
          <article
            key={sala.id}
            className="bg-white dark:bg-[#111318] rounded-xl border border-[#E4E7EC] dark:border-[#292D33] overflow-hidden flex flex-col justify-between transition hover:border-[#0A1F3D] dark:hover:border-[#C0C5CC]"
          >
            <div className="relative h-36 bg-[#0A1F3D] overflow-hidden">
              <img
                src={sala.image}
                alt={sala.id}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-[#0A1F3D]/85 via-[#0A1F3D]/30 to-transparent"
              />
              <div className="absolute bottom-3 left-5 right-5 text-white flex items-center justify-between">
                <span className="font-mono-tech text-xs text-[#C0C5CC]">{sala.materia}</span>
                <BookOpen className="w-4 h-4 text-[#C0C5CC]" aria-hidden="true" />
              </div>
            </div>

            <div className="p-5 sm:p-6 flex-1 flex flex-col justify-between gap-4">
              <div>
                <h3 className="font-serif-display text-2xl font-semibold text-[#111318] dark:text-white">
                  {sala.id}
                </h3>
                <p className="text-sm text-[#475467] dark:text-[#C0C5CC] mt-2 leading-relaxed">
                  {sala.enfoque}
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[#E4E7EC] dark:border-[#292D33]">
                <a
                  href="https://www.csj.gov.py/jurisprudencia/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs text-[#475467] dark:text-[#C0C5CC] hover:text-[#111318] dark:hover:text-white inline-flex items-center gap-1"
                >
                  <span>Ver fallos en csj.gov.py</span>
                  <ExternalLink className="w-3 h-3" />
                </a>

                <button
                  type="button"
                  onClick={() => onOpenChatQuery(sala.promptSugerido, sala.materia)}
                  className="px-3.5 py-2 rounded-lg bg-[#0A1F3D] dark:bg-white text-white dark:text-[#111318] text-xs font-semibold cursor-pointer inline-flex items-center gap-1.5"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Investigar en Modo Research</span>
                </button>
              </div>
            </div>
          </article>
        ))}
      </div>

      {/* Academia Jurídica */}
      <div className="bg-white dark:bg-[#111318] rounded-xl border border-[#E4E7EC] dark:border-[#292D33] p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E4E7EC] dark:border-[#292D33] pb-4">
          <div className="flex items-center gap-3">
            <GraduationCap className="w-5 h-5 text-[#0A1F3D] dark:text-[#C0C5CC]" />
            <div>
              <h3 className="font-serif-display text-2xl font-semibold">
                Academia Jurídica · Casos Prácticos de Estudio
              </h3>
              <p className="text-xs text-[#475467] dark:text-[#C0C5CC]">
                Ejercicios guiados para estudio doctrinal, práctica procesal y análisis normativo paraguayo.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigateSection('biblioteca')}
            className="text-xs font-semibold underline underline-offset-4 cursor-pointer"
          >
            Ir a Biblioteca Normativa →
          </button>
        </div>

        <div className="grid md:grid-cols-3 gap-4">
          {ACADEMIA_DRILLS.map((drill) => (
            <div
              key={drill.titulo}
              className="p-5 rounded-xl bg-[#F6F7F9] dark:bg-[#181B22] border border-[#E4E7EC] dark:border-[#292D33] flex flex-col justify-between gap-4"
            >
              <div>
                <div className="font-mono-tech text-xs text-[#667085] dark:text-[#949CA6] mb-2">
                  {drill.materia}
                </div>
                <h4 className="font-serif-display text-lg font-semibold text-[#111318] dark:text-white leading-snug">
                  {drill.titulo}
                </h4>
                <p className="text-xs text-[#475467] dark:text-[#C0C5CC] mt-2 leading-relaxed">
                  {drill.resumen}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onOpenChatQuery(drill.prompt, drill.materia)}
                className="w-full py-2.5 rounded-lg bg-[#0A1F3D] dark:bg-white text-white dark:text-[#111318] text-xs font-semibold cursor-pointer hover:opacity-90 transition"
              >
                Resolver con LEXIA AI →
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
