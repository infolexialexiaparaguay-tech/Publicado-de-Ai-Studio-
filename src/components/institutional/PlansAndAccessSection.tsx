import React from 'react';
import { ArrowRight, ArrowUpRight, Check, KeyRound, Layers } from 'lucide-react';
import { SITE_CONFIG } from '../../config/siteConfig';
import { USE_CASES } from '../../data/institutionalContent';
import { AppEntryIntent, type WorkspaceSectionId } from '../../config/integration';
import { PlatformAction } from './PlatformAction';

interface PlansAndAccessSectionProps {
  onPlatformAction: (intent: AppEntryIntent) => void;
  onOpenSection?: (section: WorkspaceSectionId) => void;
}

export const PlansAndAccessSection: React.FC<PlansAndAccessSectionProps> = ({
  onPlatformAction,
  onOpenSection,
}) => {
  return (
    <section
      id="planes-acceso"
      className="py-16 lg:py-20 bg-[var(--surface)] border-b border-[var(--border)] transition-colors space-y-16"
    >
      {/* Sección 5 — Casos de Uso */}
      <div id="casos-de-uso" className="mx-auto max-w-[1280px] px-5 sm:px-8">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-9">
          <div className="max-w-2xl">
            <p className="text-xs font-mono-tech uppercase tracking-[0.18em] lex-gold-text">
              Casos de Uso · Ecosistema Paraguayo
            </p>
            <h2 className="font-serif-display text-3xl sm:text-4xl font-semibold text-[var(--text)] mt-1.5 leading-tight">
              Diseñado para cada perfil del ejercicio jurídico
            </h2>
          </div>
          <p className="text-sm text-[var(--text-2)] max-w-md leading-relaxed">
            Desde abogados independientes hasta instituciones públicas, cada flujo se adapta al
            volumen y rigor de su práctica.
          </p>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {USE_CASES.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() =>
                onOpenSection ? onOpenSection(item.workspaceTarget) : onPlatformAction('lexia_ai')
              }
              className="lex-card lex-card-hover rounded-[24px] p-5 text-left flex flex-col justify-between gap-4 cursor-pointer group"
            >
              <div>
                <div className="text-[11px] font-mono-tech uppercase tracking-wider text-[var(--text-3)]">
                  {item.audience}
                </div>
                <h3 className="font-serif-display text-xl font-semibold text-[var(--text)] mt-1.5">
                  {item.title}
                </h3>
                <p className="mt-2.5 text-xs text-[var(--text-2)] leading-relaxed">
                  {item.summary}
                </p>
              </div>
              <div className="pt-3 border-t border-[var(--border)] space-y-2">
                <div className="text-[11px] font-mono-tech text-[var(--text-3)]">
                  {item.workflow}
                </div>
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#2F5FFF] dark:text-[#E7C878] group-hover:translate-x-0.5 transition-transform">
                  <span>Explorar flujo</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </span>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Modalidades de Acceso */}
      <div className="mx-auto max-w-[1280px] px-5 sm:px-8">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
          <div className="max-w-2xl">
            <p className="text-xs font-mono-tech uppercase tracking-[0.18em] lex-gold-text">
              Planes y Acceso
            </p>
            <h2 className="font-serif-display text-3xl sm:text-4xl font-semibold text-[var(--text)] mt-1.5 leading-tight">
              Modalidades de acceso y servicios profesionales
            </h2>
            <p className="mt-3 text-sm sm:text-base text-[var(--text-2)] leading-relaxed">
              Estructura preparada para configurar esquemas individuales, suscripciones de estudios
              jurídicos e integraciones institucionales desde la configuración central de la
              plataforma.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <PlatformAction
              intent="account"
              onFallbackAction={onPlatformAction}
              className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl border border-[var(--border)] bg-[var(--surface-2)] text-sm font-medium text-[var(--text)] hover:border-[var(--border-2)] transition-colors cursor-pointer"
            >
              <KeyRound className="w-4 h-4" aria-hidden="true" />
              <span>Acceder a mi cuenta</span>
            </PlatformAction>
            <PlatformAction
              intent="trial"
              onFallbackAction={onPlatformAction}
              className="inline-flex items-center gap-2 px-5 py-2.5 min-h-[44px] rounded-xl bg-[#0B1020] dark:bg-[#D6B25E] text-white dark:text-[#05070F] text-sm font-semibold hover:opacity-90 transition cursor-pointer"
            >
              <span>Probar la plataforma</span>
              <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
            </PlatformAction>
          </div>
        </div>

        <div className="grid md:grid-cols-3 gap-6 mb-12">
          {SITE_CONFIG.accessModalities.map((mod) => (
            <div
              key={mod.id}
              className="lex-card rounded-[24px] p-6 sm:p-7 flex flex-col justify-between"
            >
              <div>
                <p className="text-xs font-medium text-[var(--text-3)]">{mod.destinatario}</p>
                <h3 className="font-serif-display text-2xl font-semibold text-[var(--text)] mt-2">
                  {mod.nombre}
                </h3>
                <p className="mt-3 text-sm text-[var(--text-2)] leading-relaxed">{mod.resumen}</p>

                <ul className="mt-5 space-y-2.5 border-t border-[var(--border)] pt-5">
                  {mod.alcance.map((item) => (
                    <li
                      key={item}
                      className="flex items-start gap-2.5 text-sm text-[var(--text-2)]"
                    >
                      <Check
                        className="w-4 h-4 text-[#2F5FFF] dark:text-[#E7C878] shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-7 pt-5 border-t border-[var(--border)] space-y-3">
                <p className="text-xs text-[var(--text-3)]">{mod.estadoDisponibilidad}</p>
                <PlatformAction
                  intent={mod.intent}
                  onFallbackAction={onPlatformAction}
                  className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-[var(--surface-2)] border border-[var(--border)] hover:border-[#2F5FFF] dark:hover:border-[#D6B25E] text-sm font-semibold text-[var(--text)] transition-colors cursor-pointer flex items-center justify-center gap-2"
                >
                  <span>{mod.ctaLabel}</span>
                  <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
                </PlatformAction>
              </div>
            </div>
          ))}
        </div>

        <div className="rounded-[28px] bg-[#05070F] text-[#F8FAFC] border border-white/15 p-7 sm:p-10 flex flex-col lg:flex-row lg:items-center justify-between gap-8 shadow-xl">
          <div className="max-w-2xl">
            <div className="flex items-center gap-2 text-xs font-mono-tech uppercase tracking-wider text-[#E7C878] mb-2">
              <Layers className="w-4 h-4" aria-hidden="true" />
              <span>Plataforma Unificada LEXPY · LexIAParaguay</span>
            </div>
            <h3 className="font-serif-display text-2xl sm:text-3xl font-semibold text-white">
              Sitio institucional y espacio jurídico integrados en un mismo entorno
            </h3>
            <p className="mt-3 text-sm text-[#CBD5E1] leading-relaxed">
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
              className="px-5 py-3 min-h-[44px] rounded-xl bg-[#D6B25E] hover:bg-[#E7C878] text-[#05070F] text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer text-center"
            >
              Ingresar a LEXIA AI
            </PlatformAction>
            <PlatformAction
              intent="account"
              onFallbackAction={onPlatformAction}
              className="px-5 py-3 min-h-[44px] rounded-xl border border-white/20 bg-white/[0.05] text-white text-sm font-medium hover:bg-white/[0.1] transition-colors whitespace-nowrap cursor-pointer text-center"
            >
              Acceder a mi cuenta
            </PlatformAction>
          </div>
        </div>
      </div>
    </section>
  );
};
