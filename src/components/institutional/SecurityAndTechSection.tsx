import React from 'react';
import {
  Lock,
  Database,
  Server,
  Layers,
  Cpu,
  GitBranch,
  FileCheck2,
  Shield,
} from 'lucide-react';
import {
  SECURITY_CONTROLS,
  TECH_STACK_LAYERS,
} from '../../data/institutionalContent';

export const SecurityAndTechSection: React.FC = () => {
  return (
    <>
      {/* G. SEGURIDAD Y CONFIANZA */}
      <section
        id="seguridad"
        className="py-16 lg:py-20 bg-[var(--surface)] border-b border-[var(--border)] transition-colors"
      >
        <div className="mx-auto max-w-[1280px] px-5 sm:px-8">
          <div className="grid lg:grid-cols-12 gap-8 items-start mb-10">
            <div className="lg:col-span-7">
              <p className="text-xs font-mono-tech uppercase tracking-[0.18em] lex-gold-text">
                Seguridad y Confianza
              </p>
              <h2 className="font-serif-display text-3xl sm:text-4xl font-semibold text-[var(--text)] mt-1.5 leading-tight">
                Arquitectura concebida para la reserva y confidencialidad profesional
              </h2>
              <p className="mt-4 text-sm sm:text-base text-[var(--text-2)] leading-relaxed">
                El ejercicio de la abogacía exige resguardo riguroso de causas, estrategias
                procesales y datos personales de clientes. La infraestructura técnica aplica
                aislamiento por organización y trazabilidad verificable.
              </p>
            </div>

            <div className="lg:col-span-5 p-6 rounded-[24px] bg-[#05070F] text-[#F8FAFC] border border-white/15 shadow-lg">
              <div className="flex items-center gap-2.5 text-xs font-mono-tech uppercase tracking-wider text-[#E7C878] mb-2">
                <Lock className="w-4 h-4" aria-hidden="true" />
                <span>Compromiso de No Entrenamiento</span>
              </div>
              <p className="text-sm text-[#CBD5E1] leading-relaxed">
                Los documentos confidenciales, contratos y expedientes procesados en la plataforma
                no se utilizan para entrenar modelos generales de inteligencia artificial ni se
                envían a proveedores externos sin los controles técnicos y fundamentos operativos
                correspondientes.
              </p>
              <p className="mt-3 pt-3 border-t border-white/10 text-xs text-[#94A3B8]">
                LexIAParaguay adopta controles técnicos verificables de seguridad aplicativa y no
                declara certificaciones externas que no hayan sido formalmente auditadas.
              </p>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {SECURITY_CONTROLS.map((ctrl, idx) => (
              <div
                key={ctrl.title}
                className="p-5 rounded-2xl bg-[var(--surface-2)] border border-[var(--border)] flex flex-col justify-between transition-colors"
              >
                <div>
                  <div className="flex items-center justify-between text-xs text-[var(--text-3)] mb-3">
                    <span className="font-mono-tech tabular-nums lex-gold-text font-semibold">
                      {idx + 1 < 10 ? `0${idx + 1}` : idx + 1}
                    </span>
                    <Shield
                      className="w-3.5 h-3.5 text-[#2F5FFF] dark:text-[#4F7CFF]"
                      aria-hidden="true"
                    />
                  </div>
                  <h3 className="text-sm font-semibold text-[var(--text)] leading-snug">
                    {ctrl.title}
                  </h3>
                  <p className="mt-2 text-xs text-[var(--text-2)] leading-relaxed">
                    {ctrl.description}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* H. TECNOLOGÍA E INFRAESTRUCTURA */}
      <section
        id="infraestructura"
        className="py-16 lg:py-20 bg-[var(--bg)] border-b border-[var(--border)] transition-colors"
      >
        <div className="mx-auto max-w-[1280px] px-5 sm:px-8">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
            <div className="max-w-2xl">
              <p className="text-xs font-mono-tech uppercase tracking-[0.18em] lex-gold-text">
                Tecnología e Infraestructura
              </p>
              <h2 className="font-serif-display text-3xl sm:text-4xl font-semibold text-[var(--text)] mt-1.5 leading-tight">
                Stack modular, escalable y preparado para evolución continua
              </h2>
              <p className="mt-3 text-sm sm:text-base text-[var(--text-2)] leading-relaxed">
                La arquitectura desacopla interfaz, lógica de negocio, almacenamiento vectorial e
                inferencia multimodelo para incorporar nuevos servicios jurídicos sin reconstruir la
                plataforma.
              </p>
            </div>
            <p className="text-xs font-mono-tech text-[var(--text-3)] max-w-xs">
              Frontend Web & PWA · Backend API · PostgreSQL RLS · pgvector · Ollama / Gemini · OCR Local
            </p>
          </div>

          <div className="grid md:grid-cols-2 gap-6">
            {TECH_STACK_LAYERS.map((group, gIdx) => {
              const Icon =
                gIdx === 0
                  ? Layers
                  : gIdx === 1
                  ? Database
                  : gIdx === 2
                  ? Cpu
                  : GitBranch;

              return (
                <div key={group.layer} className="lex-card rounded-[24px] p-6">
                  <div className="flex items-center justify-between border-b border-[var(--border)] pb-4 mb-5">
                    <div>
                      <span className="text-xs font-mono-tech lex-gold-text">
                        Capa 0{gIdx + 1}
                      </span>
                      <h3 className="font-serif-display text-xl font-semibold text-[var(--text)] mt-0.5">
                        {group.layer}
                      </h3>
                    </div>
                    <Icon
                      className="w-5 h-5 text-[#2F5FFF] dark:text-[#4F7CFF]"
                      aria-hidden="true"
                    />
                  </div>

                  <div className="space-y-4">
                    {group.items.map((item) => (
                      <div key={item.name} className="flex items-start gap-3">
                        <div className="w-7 h-7 rounded-lg bg-[var(--surface-2)] border border-[var(--border)] flex items-center justify-center shrink-0 mt-0.5">
                          {item.name.includes('Backend') ? (
                            <Server
                              className="w-3.5 h-3.5 text-[#2F5FFF] dark:text-[#E7C878]"
                              aria-hidden="true"
                            />
                          ) : (
                            <FileCheck2
                              className="w-3.5 h-3.5 text-[#2F5FFF] dark:text-[#E7C878]"
                              aria-hidden="true"
                            />
                          )}
                        </div>
                        <div>
                          <div className="text-sm font-semibold text-[var(--text)]">
                            {item.name}
                          </div>
                          <p className="text-xs text-[var(--text-2)] mt-1 leading-relaxed">
                            {item.role}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </>
  );
};
