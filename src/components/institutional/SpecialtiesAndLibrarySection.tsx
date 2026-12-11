import React, { useState } from 'react';
import { ExternalLink, BookMarked, History, ShieldAlert, ArrowRight } from 'lucide-react';
import {
  ARCHITECTURAL_MEDIA,
  COMPLEMENTARY_SOURCES,
  INSTITUTIONAL_SOURCES,
  LEGAL_SPECIALTIES,
} from '../../data/institutionalContent';

interface SpecialtiesAndLibrarySectionProps {
  onOpenLibrary?: () => void;
  onSelectSpecialty?: (specialtyName: string) => void;
}

export const SpecialtiesAndLibrarySection: React.FC<SpecialtiesAndLibrarySectionProps> = ({
  onOpenLibrary,
  onSelectSpecialty,
}) => {
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const [libImgFailed, setLibImgFailed] = useState(false);

  return (
    <>
      {/* E. ESPECIALIDADES JURÍDICAS */}
      <section
        id="especialidades"
        className="py-20 lg:py-24 bg-white dark:bg-[#111318] border-b border-[#E4E7EC] dark:border-[#292D33] transition-colors"
      >
        <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-12">
            <p className="text-xs font-medium uppercase tracking-widest text-[#667085] dark:text-[#949CA6]">
              Especialidades Jurídicas
            </p>
            <h2 className="font-serif-display text-3xl sm:text-4xl font-semibold text-[#111318] dark:text-white mt-2 leading-tight">
              Cobertura especializada por fuero y materia del Derecho paraguayo
            </h2>
            <p className="mt-3 text-base text-[#475467] dark:text-[#C0C5CC] leading-relaxed">
              Cada rama jurídica posee terminología, plazos, códigos procesales y criterios
              jurisprudenciales propios dentro de la República del Paraguay.
            </p>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {LEGAL_SPECIALTIES.map((spec, idx) => {
              const isWide = idx === 0;
              const imgError = failedImages[spec.name];
              return (
                <article
                  key={spec.name}
                  className={`rounded-xl border border-[#E4E7EC] dark:border-[#292D33] bg-[#F6F7F9] dark:bg-[#181B22] overflow-hidden flex flex-col justify-between transition-colors ${
                    isWide ? 'lg:col-span-2 sm:grid sm:grid-cols-2' : ''
                  }`}
                >
                  <div className={`relative bg-[#0A1F3D] overflow-hidden ${isWide ? 'min-h-[220px] sm:h-full' : 'h-44'}`}>
                    {!imgError && (
                      <img
                        src={spec.image}
                        alt={`Arquitectura institucional vinculada a ${spec.name}`}
                        referrerPolicy="no-referrer"
                        onError={() =>
                          setFailedImages((prev) => ({ ...prev, [spec.name]: true }))
                        }
                        className="w-full h-full object-cover"
                      />
                    )}
                    <div
                      aria-hidden="true"
                      className="absolute inset-0 bg-gradient-to-t from-[#0A1F3D]/75 via-[#0A1F3D]/20 to-transparent"
                    />
                  </div>

                  <div className="p-6 flex flex-col justify-between">
                    <div>
                      <p className="text-xs font-mono-tech text-[#667085] dark:text-[#949CA6]">
                        {spec.normativeScope}
                      </p>
                      <h3 className="font-serif-display text-2xl font-semibold text-[#111318] dark:text-white mt-2 leading-snug">
                        {spec.name}
                      </h3>
                      <p className="mt-3 text-sm text-[#475467] dark:text-[#C0C5CC] leading-relaxed">
                        {spec.description}
                      </p>
                    </div>
                    {onSelectSpecialty && (
                      <button
                        type="button"
                        onClick={() => onSelectSpecialty(spec.name)}
                        className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold text-[#0A1F3D] dark:text-white hover:underline underline-offset-4 cursor-pointer self-start"
                      >
                        <span>Consultar fuero en LEXIA AI</span>
                        <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* F. BIBLIOTECA JURÍDICA PARAGUAYA */}
      <section
        id="biblioteca"
        className="py-20 lg:py-24 bg-[#F6F7F9] dark:bg-[#181B22] border-b border-[#E4E7EC] dark:border-[#292D33] transition-colors"
      >
        <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-12 gap-10 items-stretch">
            {/* Left Column: Library Visual & Normative Versioning Explanation */}
            <div className="lg:col-span-5 flex flex-col justify-between gap-6">
              <div>
                <p className="text-xs font-medium uppercase tracking-widest text-[#667085] dark:text-[#949CA6]">
                  Biblioteca Jurídica Paraguaya
                </p>
                <h2 className="font-serif-display text-3xl sm:text-4xl font-semibold text-[#111318] dark:text-white mt-2 leading-tight">
                  Fuentes institucionales oficiales y trazabilidad normativa
                </h2>
                <p className="mt-3 text-base text-[#475467] dark:text-[#C0C5CC] leading-relaxed">
                  El conocimiento jurídico de LEXIAPARAGUAY se ancla en los repositorios públicos
                  oficiales de la República del Paraguay y en nuestra biblioteca interna offline.
                </p>
                {onOpenLibrary && (
                  <button
                    type="button"
                    onClick={onOpenLibrary}
                    className="mt-4 inline-flex items-center gap-2 px-4 py-2.5 min-h-[42px] rounded-lg bg-[#0A1F3D] dark:bg-white text-white dark:text-[#111318] text-xs font-semibold hover:bg-[#13325f] dark:hover:bg-[#E4E7EC] transition-colors cursor-pointer"
                  >
                    <span>Explorar Biblioteca Normativa Interna</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                )}
              </div>

              <div className="relative rounded-xl overflow-hidden border border-[#E4E7EC] dark:border-[#292D33] h-56 bg-[#0A1F3D]">
                {!libImgFailed && (
                  <img
                    src={ARCHITECTURAL_MEDIA.bibliotecaJuridica}
                    alt="Biblioteca jurídica de consulta institucional"
                    referrerPolicy="no-referrer"
                    onError={() => setLibImgFailed(true)}
                    className="w-full h-full object-cover"
                  />
                )}
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-[#0A1F3D]/85 via-transparent to-transparent"
                />
                <div className="absolute bottom-4 left-5 right-5 text-white">
                  <p className="text-xs font-mono-tech text-[#C0C5CC]">
                    Conservación documental e historial
                  </p>
                  <p className="font-serif-display text-lg font-medium">
                    Vigencia normativa y versiones anteriores preservadas
                  </p>
                </div>
              </div>

              {/* Normative Update & Version History Card */}
              <div className="bg-white dark:bg-[#111318] border border-[#E4E7EC] dark:border-[#292D33] rounded-xl p-6 space-y-4">
                <div className="flex items-start gap-3">
                  <History
                    className="w-5 h-5 text-[#0A1F3D] dark:text-[#C0C5CC] shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <div>
                    <h3 className="text-sm font-semibold text-[#111318] dark:text-white">
                      Actualización normativa e historial de modificaciones
                    </h3>
                    <p className="text-sm text-[#475467] dark:text-[#C0C5CC] mt-1 leading-relaxed">
                      Las leyes modificatorias, derogaciones parciales y acordadas reglamentarias
                      se registran cronológicamente. Se conservan versiones anteriores de los textos
                      normativos para análisis de vigencia temporal en litigios iniciados bajo leyes
                      previas.
                    </p>
                  </div>
                </div>

                <div className="pt-4 border-t border-[#E4E7EC] dark:border-[#292D33]">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#667085] dark:text-[#949CA6] mb-2.5">
                    Cobertura documental institucional
                  </p>
                  <ul className="space-y-1.5 text-sm text-[#475467] dark:text-[#C0C5CC]">
                    {COMPLEMENTARY_SOURCES.map((src) => (
                      <li key={src} className="flex items-center gap-2">
                        <BookMarked
                          className="w-3.5 h-3.5 text-[#0A1F3D] dark:text-[#C0C5CC] shrink-0"
                          aria-hidden="true"
                        />
                        <span>{src}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>

            {/* Right Column: Official Institutional Links */}
            <div className="lg:col-span-7 flex flex-col justify-between gap-4">
              <div className="grid sm:grid-cols-2 gap-4">
                {INSTITUTIONAL_SOURCES.map((source) => (
                  <a
                    key={source.url}
                    href={source.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group bg-white dark:bg-[#111318] border border-[#E4E7EC] dark:border-[#292D33] hover:border-[#0A1F3D] dark:hover:border-[#C0C5CC] rounded-xl p-6 flex flex-col justify-between transition-colors"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 text-xs text-[#667085] dark:text-[#949CA6] mb-3">
                        <span className="font-mono-tech truncate">{source.linkLabel}</span>
                        <ExternalLink
                          className="w-4 h-4 shrink-0 text-[#475467] dark:text-[#C0C5CC] group-hover:text-[#0A1F3D] dark:group-hover:text-white transition-colors"
                          aria-hidden="true"
                        />
                      </div>
                      <h3 className="font-serif-display text-xl font-semibold text-[#111318] dark:text-white leading-snug">
                        {source.title}
                      </h3>
                      <p className="mt-2.5 text-sm text-[#475467] dark:text-[#C0C5CC] leading-relaxed">
                        {source.description}
                      </p>
                    </div>

                    <div className="mt-5 pt-3 border-t border-[#E4E7EC] dark:border-[#292D33] text-xs font-semibold text-[#0A1F3D] dark:text-white group-hover:underline underline-offset-4">
                      Consultar portal oficial →
                    </div>
                  </a>
                ))}
              </div>

              <div className="bg-white dark:bg-[#111318] border border-[#E4E7EC] dark:border-[#292D33] rounded-xl p-5 flex items-start gap-3">
                <ShieldAlert
                  className="w-5 h-5 text-[#0A1F3D] dark:text-[#C0C5CC] shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <p className="text-xs sm:text-sm text-[#475467] dark:text-[#C0C5CC] leading-relaxed">
                  Los enlaces externos dirigen a los portales oficiales de la Biblioteca y Archivo
                  Central del Congreso Nacional (BACN), el Poder Judicial y la Corte Suprema de
                  Justicia del Paraguay para verificación directa de textos legales y resoluciones.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
};
