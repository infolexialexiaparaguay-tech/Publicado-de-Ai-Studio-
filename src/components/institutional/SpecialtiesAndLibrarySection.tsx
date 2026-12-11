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
        className="py-16 lg:py-20 bg-[var(--surface)] border-b border-[var(--border)] transition-colors"
      >
        <div className="mx-auto max-w-[1280px] px-5 sm:px-8">
          <div className="max-w-2xl mb-10">
            <p className="text-xs font-mono-tech uppercase tracking-[0.18em] lex-gold-text">
              Especialidades Jurídicas
            </p>
            <h2 className="font-serif-display text-3xl sm:text-4xl font-semibold text-[var(--text)] mt-1.5 leading-tight">
              Cobertura especializada por fuero y materia del Derecho paraguayo
            </h2>
            <p className="mt-3 text-sm sm:text-base text-[var(--text-2)] leading-relaxed">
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
                  className={`lex-card lex-card-hover rounded-[24px] overflow-hidden flex flex-col justify-between group ${
                    isWide ? 'lg:col-span-2 sm:grid sm:grid-cols-2' : ''
                  }`}
                >
                  <div
                    className={`relative bg-[#0B1020] overflow-hidden ${
                      isWide ? 'min-h-[220px] sm:h-full' : 'h-44'
                    }`}
                  >
                    {!imgError && (
                      <img
                        src={spec.image}
                        alt={`Arquitectura institucional vinculada a ${spec.name}`}
                        referrerPolicy="no-referrer"
                        onError={() =>
                          setFailedImages((prev) => ({ ...prev, [spec.name]: true }))
                        }
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                      />
                    )}
                    <div
                      aria-hidden="true"
                      className="absolute inset-0 bg-gradient-to-t from-[#05070F]/85 via-[#05070F]/25 to-transparent"
                    />
                  </div>

                  <div className="p-6 flex flex-col justify-between">
                    <div>
                      <p className="text-xs font-mono-tech text-[var(--text-3)]">
                        {spec.normativeScope}
                      </p>
                      <h3 className="font-serif-display text-2xl font-semibold text-[var(--text)] mt-2 leading-snug">
                        {spec.name}
                      </h3>
                      <p className="mt-3 text-sm text-[var(--text-2)] leading-relaxed">
                        {spec.description}
                      </p>
                    </div>
                    {onSelectSpecialty && (
                      <button
                        type="button"
                        onClick={() => onSelectSpecialty(spec.name)}
                        className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold text-[#2F5FFF] dark:text-[#E7C878] hover:underline underline-offset-4 cursor-pointer self-start"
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
        className="py-16 lg:py-20 bg-[var(--bg)] border-b border-[var(--border)] transition-colors"
      >
        <div className="mx-auto max-w-[1280px] px-5 sm:px-8">
          <div className="grid lg:grid-cols-12 gap-8 items-stretch">
            {/* Left Column */}
            <div className="lg:col-span-5 flex flex-col justify-between gap-6">
              <div>
                <p className="text-xs font-mono-tech uppercase tracking-[0.18em] lex-gold-text">
                  Biblioteca Jurídica Paraguaya
                </p>
                <h2 className="font-serif-display text-3xl sm:text-4xl font-semibold text-[var(--text)] mt-1.5 leading-tight">
                  Fuentes institucionales oficiales y trazabilidad normativa
                </h2>
                <p className="mt-3 text-sm sm:text-base text-[var(--text-2)] leading-relaxed">
                  El conocimiento jurídico de LEXIAPARAGUAY se ancla en los repositorios públicos
                  oficiales de la República del Paraguay y en nuestra biblioteca interna offline.
                </p>
                {onOpenLibrary && (
                  <button
                    type="button"
                    onClick={onOpenLibrary}
                    className="mt-5 inline-flex items-center gap-2 px-5 py-2.5 min-h-[44px] rounded-xl bg-[#0B1020] dark:bg-[#D6B25E] text-white dark:text-[#05070F] text-xs font-semibold hover:opacity-90 transition cursor-pointer"
                  >
                    <span>Explorar Biblioteca Normativa Interna</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                )}
              </div>

              <div className="relative rounded-[24px] overflow-hidden border border-[var(--border)] h-56 bg-[#0B1020]">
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
                  className="absolute inset-0 bg-gradient-to-t from-[#05070F]/90 via-[#05070F]/30 to-transparent"
                />
                <div className="absolute bottom-4 left-5 right-5 text-white">
                  <p className="text-xs font-mono-tech text-[#E7C878]">
                    Conservación documental e historial
                  </p>
                  <p className="font-serif-display text-lg font-medium">
                    Vigencia normativa y versiones anteriores preservadas
                  </p>
                </div>
              </div>

              <div className="lex-card rounded-[24px] p-6 space-y-4">
                <div className="flex items-start gap-3">
                  <History
                    className="w-5 h-5 text-[#2F5FFF] dark:text-[#E7C878] shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <div>
                    <h3 className="text-sm font-semibold text-[var(--text)]">
                      Actualización normativa e historial de modificaciones
                    </h3>
                    <p className="text-sm text-[var(--text-2)] mt-1 leading-relaxed">
                      Las leyes modificatorias, derogaciones parciales y acordadas reglamentarias
                      se registran cronológicamente. Se conservan versiones anteriores de los textos
                      normativos para análisis de vigencia temporal en litigios iniciados bajo leyes
                      previas.
                    </p>
                  </div>
                </div>

                <div className="pt-4 border-t border-[var(--border)]">
                  <p className="text-xs font-mono-tech uppercase tracking-wider text-[var(--text-3)] mb-2.5">
                    Cobertura documental institucional
                  </p>
                  <ul className="space-y-1.5 text-sm text-[var(--text-2)]">
                    {COMPLEMENTARY_SOURCES.map((src) => (
                      <li key={src} className="flex items-center gap-2">
                        <BookMarked
                          className="w-3.5 h-3.5 lex-gold-text shrink-0"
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
                    className="group lex-card lex-card-hover rounded-[24px] p-6 flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 text-xs text-[var(--text-3)] mb-3">
                        <span className="font-mono-tech truncate">{source.linkLabel}</span>
                        <ExternalLink
                          className="w-4 h-4 shrink-0 text-[var(--text-2)] group-hover:text-[#2F5FFF] dark:group-hover:text-[#E7C878] transition-colors"
                          aria-hidden="true"
                        />
                      </div>
                      <h3 className="font-serif-display text-xl font-semibold text-[var(--text)] leading-snug">
                        {source.title}
                      </h3>
                      <p className="mt-2.5 text-sm text-[var(--text-2)] leading-relaxed">
                        {source.description}
                      </p>
                    </div>

                    <div className="mt-5 pt-3 border-t border-[var(--border)] text-xs font-semibold text-[#2F5FFF] dark:text-[#E7C878] group-hover:underline underline-offset-4">
                      Consultar portal oficial →
                    </div>
                  </a>
                ))}
              </div>

              <div className="lex-card rounded-2xl p-5 flex items-start gap-3">
                <ShieldAlert
                  className="w-5 h-5 lex-gold-text shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <p className="text-xs sm:text-sm text-[var(--text-2)] leading-relaxed">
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
