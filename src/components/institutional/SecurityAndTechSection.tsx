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
        className="py-20 lg:py-24 bg-white dark:bg-[#111318] border-b border-[#E4E7EC] dark:border-[#292D33] transition-colors"
      >
        <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-12 gap-10 items-start mb-12">
            <div className="lg:col-span-7">
              <p className="text-xs font-medium uppercase tracking-widest text-[#667085] dark:text-[#949CA6]">
                Seguridad y Confianza
              </p>
              <h2 className="font-serif-display text-3xl sm:text-4xl font-semibold text-[#111318] dark:text-white mt-2 leading-tight">
                Arquitectura concebida para la reserva y confidencialidad profesional
              </h2>
              <p className="mt-4 text-base text-[#475467] dark:text-[#C0C5CC] leading-relaxed">
                El ejercicio de la abogacía exige resguardo riguroso de causas, estrategias
                procesales y datos personales de clientes. La infraestructura técnica aplica
                aislamiento por organización y trazabilidad verificable.
              </p>
            </div>

            <div className="lg:col-span-5 p-6 rounded-xl bg-[#0A1F3D] text-white border border-[#0A1F3D] dark:border-[#292D33]">
              <div className="flex items-center gap-2.5 text-xs font-mono-tech uppercase tracking-wider text-[#C0C5CC] mb-2">
                <Lock className="w-4 h-4" aria-hidden="true" />
                <span>Compromiso de No Entrenamiento</span>
              </div>
              <p className="text-sm text-[#E4E7EC] leading-relaxed">
                Los documentos confidenciales, contratos y expedientes procesados en la plataforma
                no se utilizan para entrenar modelos generales de inteligencia artificial ni se
                envían a proveedores externos sin los controles técnicos y fundamentos operativos
                correspondientes.
              </p>
              <p className="mt-3 pt-3 border-t border-white/15 text-xs text-[#C0C5CC]">
                LEXIAPARAGUAY adopta controles técnicos verificables de seguridad aplicativa y no
                declara certificaciones externas que no hayan sido formalmente auditadas.
              </p>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {SECURITY_CONTROLS.map((ctrl, idx) => (
              <div
                key={ctrl.title}
                className="p-5 rounded-xl bg-[#F6F7F9] dark:bg-[#181B22] border border-[#E4E7EC] dark:border-[#292D33] flex flex-col justify-between transition-colors"
              >
                <div>
                  <div className="flex items-center justify-between text-xs text-[#667085] dark:text-[#949CA6] mb-3">
                    <span className="font-mono-tech tabular-nums">
                      {idx + 1 < 10 ? `0${idx + 1}` : idx + 1}
                    </span>
                    <Shield className="w-3.5 h-3.5 text-[#0A1F3D] dark:text-[#C0C5CC]" aria-hidden="true" />
                  </div>
                  <h3 className="text-sm font-semibold text-[#111318] dark:text-white leading-snug">
                    {ctrl.title}
                  </h3>
                  <p className="mt-2 text-xs text-[#475467] dark:text-[#C0C5CC] leading-relaxed">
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
        className="py-20 lg:py-24 bg-[#F6F7F9] dark:bg-[#181B22] border-b border-[#E4E7EC] dark:border-[#292D33] transition-colors"
      >
        <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-12">
            <div className="max-w-2xl">
              <p className="text-xs font-medium uppercase tracking-widest text-[#667085] dark:text-[#949CA6]">
                Tecnología e Infraestructura
              </p>
              <h2 className="font-serif-display text-3xl sm:text-4xl font-semibold text-[#111318] dark:text-white mt-2 leading-tight">
                Stack modular, escalable y preparado para evolución continua
              </h2>
              <p className="mt-3 text-base text-[#475467] dark:text-[#C0C5CC] leading-relaxed">
                La arquitectura desacopla interfaz, lógica de negocio, almacenamiento vectorial e
                inferencia multimodelo para incorporar nuevos servicios jurídicos sin reconstruir la
                plataforma.
              </p>
            </div>
            <p className="text-xs font-mono-tech text-[#475467] dark:text-[#C0C5CC] max-w-xs">
              Frontend Web & PWA · Backend API · Supabase PostgreSQL · pgvector · AI Gateway
            </p>
          </div>

          {/* Graphical Architectural Stack */}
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
                <div
                  key={group.layer}
                  className="bg-white dark:bg-[#111318] border border-[#E4E7EC] dark:border-[#292D33] rounded-xl p-6 transition-colors"
                >
                  <div className="flex items-center justify-between border-b border-[#E4E7EC] dark:border-[#292D33] pb-4 mb-5">
                    <div>
                      <span className="text-xs font-mono-tech text-[#667085] dark:text-[#949CA6]">
                        Capa 0{gIdx + 1}
                      </span>
                      <h3 className="font-serif-display text-xl font-semibold text-[#111318] dark:text-white mt-0.5">
                        {group.layer}
                      </h3>
                    </div>
                    <Icon
                      className="w-5 h-5 text-[#0A1F3D] dark:text-[#C0C5CC]"
                      aria-hidden="true"
                    />
                  </div>

                  <div className="space-y-4">
                    {group.items.map((item) => (
                      <div key={item.name} className="flex items-start gap-3">
                        <div className="w-7 h-7 rounded-md bg-[#F6F7F9] dark:bg-[#181B22] border border-[#E4E7EC] dark:border-[#292D33] flex items-center justify-center shrink-0 mt-0.5">
                          {item.name.includes('Backend') ? (
                            <Server className="w-3.5 h-3.5 text-[#0A1F3D] dark:text-[#C0C5CC]" aria-hidden="true" />
                          ) : (
                            <FileCheck2 className="w-3.5 h-3.5 text-[#0A1F3D] dark:text-[#C0C5CC]" aria-hidden="true" />
                          )}
                        </div>
                        <div>
                          <div className="text-sm font-semibold text-[#111318] dark:text-white">
                            {item.name}
                          </div>
                          <p className="text-xs text-[#475467] dark:text-[#C0C5CC] mt-1 leading-relaxed">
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
