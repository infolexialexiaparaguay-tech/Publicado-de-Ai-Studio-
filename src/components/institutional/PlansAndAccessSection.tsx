import React from 'react';
import { ArrowUpRight, Check, KeyRound, Layers } from 'lucide-react';
import { SITE_CONFIG } from '../../config/siteConfig';
import { AppEntryIntent } from '../../config/integration';
import { PlatformAction } from './PlatformAction';

interface PlansAndAccessSectionProps {
  onPlatformAction: (intent: AppEntryIntent) => void;
}

export const PlansAndAccessSection: React.FC<PlansAndAccessSectionProps> = ({
  onPlatformAction,
}) => {
  return (
    <section
      id="planes-acceso"
      className="py-20 lg:py-24 bg-white dark:bg-[#111318] border-b border-[#E4E7EC] dark:border-[#292D33] transition-colors"
    >
      <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-12">
          <div className="max-w-2xl">
            <p className="text-xs font-medium uppercase tracking-widest text-[#667085] dark:text-[#949CA6]">
              Planes y Acceso
            </p>
            <h2 className="font-serif-display text-3xl sm:text-4xl font-semibold text-[#111318] dark:text-white mt-2 leading-tight">
              Modalidades de acceso y servicios profesionales
            </h2>
            <p className="mt-3 text-base text-[#475467] dark:text-[#C0C5CC] leading-relaxed">
              Estructura preparada para configurar esquemas individuales, suscripciones de estudios
              jurídicos e integraciones institucionales desde la configuración central de la
              plataforma.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <PlatformAction
              intent="account"
              onFallbackAction={onPlatformAction}
              className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-lg border border-[#E4E7EC] dark:border-[#292D33] text-sm font-medium text-[#111318] dark:text-white hover:bg-[#F6F7F9] dark:hover:bg-[#181B22] transition-colors cursor-pointer"
            >
              <KeyRound className="w-4 h-4" aria-hidden="true" />
              <span>Acceder a mi cuenta</span>
            </PlatformAction>
            <PlatformAction
              intent="trial"
              onFallbackAction={onPlatformAction}
              className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-lg bg-[#0A1F3D] dark:bg-white text-white dark:text-[#111318] text-sm font-semibold hover:bg-[#13325f] dark:hover:bg-[#E4E7EC] transition-colors cursor-pointer"
            >
              <span>Probar la plataforma</span>
              <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
            </PlatformAction>
          </div>
        </div>

        {/* Editable Modalities Grid (no invented prices) */}
        <div className="grid md:grid-cols-3 gap-6 mb-14">
          {SITE_CONFIG.accessModalities.map((mod) => (
            <div
              key={mod.id}
              className="rounded-xl border border-[#E4E7EC] dark:border-[#292D33] bg-[#F6F7F9] dark:bg-[#181B22] p-6 sm:p-7 flex flex-col justify-between transition-colors"
            >
              <div>
                <p className="text-xs font-medium text-[#667085] dark:text-[#949CA6]">
                  {mod.destinatario}
                </p>
                <h3 className="font-serif-display text-2xl font-semibold text-[#111318] dark:text-white mt-2">
                  {mod.nombre}
                </h3>
                <p className="mt-3 text-sm text-[#475467] dark:text-[#C0C5CC] leading-relaxed">
                  {mod.resumen}
                </p>

                <ul className="mt-6 space-y-2.5 border-t border-[#E4E7EC] dark:border-[#292D33] pt-5">
                  {mod.alcance.map((item) => (
                    <li
                      key={item}
                      className="flex items-start gap-2.5 text-sm text-[#292D33] dark:text-[#C0C5CC]"
                    >
                      <Check
                        className="w-4 h-4 text-[#0A1F3D] dark:text-white shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-7 pt-5 border-t border-[#E4E7EC] dark:border-[#292D33] space-y-3">
                <p className="text-xs text-[#667085] dark:text-[#949CA6]">
                  {mod.estadoDisponibilidad}
                </p>
                <PlatformAction
                  intent={mod.intent}
                  onFallbackAction={onPlatformAction}
                  className="w-full min-h-[44px] px-4 py-2.5 rounded-lg bg-white dark:bg-[#111318] border border-[#E4E7EC] dark:border-[#292D33] hover:border-[#0A1F3D] dark:hover:border-[#C0C5CC] text-sm font-semibold text-[#111318] dark:text-white transition-colors cursor-pointer flex items-center justify-center gap-2"
                >
                  <span>{mod.ctaLabel}</span>
                  <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
                </PlatformAction>
              </div>
            </div>
          ))}
        </div>

        {/* Future Integration Layer Banner */}
        <div className="rounded-xl bg-[#0A1F3D] text-white p-7 sm:p-10 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
          <div className="max-w-2xl">
            <div className="flex items-center gap-2 text-xs font-mono-tech uppercase tracking-wider text-[#C0C5CC] mb-2">
              <Layers className="w-4 h-4" aria-hidden="true" />
              <span>Plataforma Unificada LEXIAPARAGUAY</span>
            </div>
            <h3 className="font-serif-display text-2xl sm:text-3xl font-semibold text-white">
              Sitio institucional y espacio jurídico integrados en un mismo entorno
            </h3>
            <p className="mt-3 text-sm text-[#C0C5CC] leading-relaxed">
              Accede directamente al chat jurídico especializado, redactor forense, biblioteca
              normativa, visor documental y calculadora procesal sin salir de la aplicación,
              conectado de forma segura mediante <span className="font-mono-tech text-white">/api/chat</span>,{' '}
              <span className="font-mono-tech text-white">/api/analyze-document</span> y{' '}
              <span className="font-mono-tech text-white">/api/panel</span>.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row lg:flex-col gap-3 shrink-0">
            <PlatformAction
              intent="lexia_ai"
              onFallbackAction={onPlatformAction}
              className="px-5 py-3 min-h-[44px] rounded-lg bg-white text-[#0A1F3D] text-sm font-semibold hover:bg-[#E4E7EC] transition-colors whitespace-nowrap cursor-pointer text-center"
            >
              Ingresar a LEXIA AI
            </PlatformAction>
            <PlatformAction
              intent="account"
              onFallbackAction={onPlatformAction}
              className="px-5 py-3 min-h-[44px] rounded-lg border border-[#C0C5CC]/50 text-white text-sm font-medium hover:bg-white/10 transition-colors whitespace-nowrap cursor-pointer text-center"
            >
              Acceder a mi cuenta
            </PlatformAction>
          </div>
        </div>
      </div>
    </section>
  );
};
