import React, { useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Briefcase,
  Cpu,
  PenTool,
  Scale,
  Sparkles,
  Workflow,
} from 'lucide-react';
import {
  ECOSYSTEM_CAPABILITIES,
  HERO_PILLARS,
  OFFICIAL_LOGOS,
} from '../../data/institutionalContent';
import { SITE_CONFIG } from '../../config/siteConfig';
import { AppEntryIntent, type WorkspaceSectionId } from '../../config/integration';
import { PlatformAction } from './PlatformAction';

interface HeroSectionProps {
  onPlatformAction: (intent: AppEntryIntent) => void;
  onOpenSection?: (section: WorkspaceSectionId) => void;
  onOpenChatWithQuery?: (query: string, materia?: string) => void;
}

const HERO_MOCKUP_SAMPLES = [
  {
    id: 'laboral',
    materia: 'Laboral',
    prompt: 'Cálculo de preaviso e indemnización por despido injustificado con 4 años de antigüedad.',
    fuente: 'Ley 213/93 Código del Trabajo · Arts. 87, 91 y 243',
    portal: 'bacn.gov.py/leyes-paraguayas',
    summary:
      'Corresponden 45 días de preaviso (1 a 5 años), 15 días de salario por cada año de servicio o fracción superior a 6 meses, más aguinaldo y vacaciones proporcionales en Guaraníes.',
  },
  {
    id: 'civil',
    materia: 'Procesal Civil',
    prompt: '¿Cómo se computa el plazo de 18 días para contestar demanda ordinaria ante feriado judicial?',
    fuente: 'Ley 1337/88 CPC · Arts. 148, 149, 150 y 215',
    portal: 'csj.gov.py/legislacion',
    summary:
      'El término corre desde el día hábil siguiente a la notificación por cédula, excluyendo sábados, domingos y asuetos oficiales fijados por la Corte Suprema de Justicia.',
  },
  {
    id: 'constitucional',
    materia: 'Constitucional',
    prompt: 'Presupuestos formales de admisibilidad de la acción de inconstitucionalidad contra sentencia.',
    fuente: 'Constitución Nacional Art. 132 · Ley 609/95',
    portal: 'csj.gov.py/jurisprudencia/',
    summary:
      'Exige individualización concreta de la norma o fallo impugnado, fundamentación clara del agravio constitucional y acreditación del interés legítimo dentro del plazo perentorio.',
  },
];

export const HeroSection: React.FC<HeroSectionProps> = ({
  onPlatformAction,
  onOpenSection,
  onOpenChatWithQuery,
}) => {
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [sampleIdx, setSampleIdx] = useState(0);
  const activeSample = HERO_MOCKUP_SAMPLES[sampleIdx];

  const getCapabilityIcon = (id: string) => {
    if (id === 'ia-juridica') return Cpu;
    if (id === 'investigacion-legal') return BookOpen;
    if (id === 'redaccion-inteligente') return PenTool;
    if (id === 'gestion-juridica') return Briefcase;
    return Workflow;
  };

  return (
    <section id="inicio" className="relative overflow-hidden border-b border-[var(--border)]">
      {/* Sección 1 — Hero Principal Enterprise con Imagen Oficial de Bienvenida */}
      <div className="relative min-h-[560px] lg:min-h-[620px] flex items-center bg-[#05070F] text-[#F8FAFC]">
        {/* Atmospheric obsidian & subtle gold ambient lighting */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[radial-gradient(circle_at_78%_30%,rgba(214,178,94,0.14),transparent_52%),radial-gradient(circle_at_15%_80%,rgba(47,95,255,0.10),transparent_48%)]"
        />

        <div className="relative z-10 mx-auto max-w-[1280px] w-full px-5 sm:px-8 lg:px-10 py-12 lg:py-16">
          <div className="grid lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            {/* Left: Editorial Headline & 2 Primary CTAs */}
            <div className="lg:col-span-7">
              <p className="text-xs font-mono-tech uppercase tracking-[0.2em] text-[#E7C878] mb-4">
                LexIAParaguay · Legal Intelligence Platform · Paraguay
              </p>

              <h1
                className="font-serif-display text-[#F8FAFC] font-semibold tracking-tight leading-[1.06]"
                style={{
                  fontSize: 'clamp(2.25rem, 4.3vw, 3.75rem)',
                  textWrap: 'balance',
                }}
              >
                Plataforma Jurídica Inteligente para Paraguay
              </h1>

              <p className="mt-5 text-base sm:text-lg text-[#CBD5E1] leading-relaxed max-w-2xl">
                Investigación, análisis, redacción y gestión jurídica impulsadas por inteligencia
                artificial avanzada.
              </p>

              {/* 2 CTAs Principales */}
              <div className="mt-8 flex flex-wrap items-center gap-3.5">
                <PlatformAction
                  intent="lexia_ai"
                  onFallbackAction={onPlatformAction}
                  className="inline-flex items-center gap-2.5 px-6 py-3.5 min-h-[46px] rounded-xl bg-[#D6B25E] hover:bg-[#E7C878] text-[#05070F] text-sm font-semibold transition-all duration-200 whitespace-nowrap shrink-0 cursor-pointer shadow-lg"
                >
                  <Sparkles className="w-4 h-4" aria-hidden="true" />
                  <span>Iniciar Consulta</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </PlatformAction>

                <a
                  href="#modulos"
                  onClick={(e) => {
                    if (onOpenSection) {
                      e.preventDefault();
                      document.getElementById('modulos')?.scrollIntoView({ behavior: 'smooth' });
                    }
                  }}
                  className="inline-flex items-center gap-2 px-5 py-3.5 min-h-[46px] rounded-xl border border-white/20 bg-white/[0.06] hover:bg-white/[0.12] hover:border-[#D6B25E]/60 text-[#F8FAFC] text-sm font-medium transition-all duration-200 whitespace-nowrap shrink-0"
                >
                  <span>Explorar Ecosistema</span>
                </a>
              </div>

              {/* Central Concept & Human Criterion Notice */}
              <div className="mt-9 pt-5 border-t border-white/10 grid sm:grid-cols-2 gap-4 text-xs text-[#94A3B8]">
                <p className="text-[#CBD5E1] font-medium leading-relaxed">
                  {SITE_CONFIG.centralConcept}
                </p>
                <p className="leading-relaxed">{SITE_CONFIG.aiPositioningNote}</p>
              </div>
            </div>

            {/* Right: Imagen Oficial de Bienvenida + Vista Interactiva LEXIA AI */}
            <div className="lg:col-span-5">
              <div className="rounded-[24px] bg-[#0B1020]/95 border border-[#D6B25E]/30 shadow-2xl overflow-hidden backdrop-blur-md">
                {/* Official Welcome Emblem Header */}
                <div className="bg-[#05070F] border-b border-white/10 p-4 sm:p-5 flex items-center gap-4">
                  <div className="w-24 h-24 sm:w-28 sm:h-28 shrink-0 rounded-2xl overflow-hidden border border-[#D6B25E]/40 bg-[#05070F] flex items-center justify-center shadow-lg">
                    {!heroImgFailed ? (
                      <img
                        src={OFFICIAL_LOGOS.official}
                        alt="LexIAParaguay · Inteligencia Jurídica — Imagen oficial de bienvenida"
                        referrerPolicy="no-referrer"
                        onError={() => setHeroImgFailed(true)}
                        className="w-full h-full object-contain"
                      />
                    ) : (
                      <Scale className="w-10 h-10 text-[#D6B25E]" aria-hidden="true" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="text-[11px] font-mono-tech uppercase tracking-[0.18em] text-[#E7C878]">
                      Bienvenida Oficial
                    </p>
                    <h2 className="font-serif-display text-lg sm:text-xl font-semibold text-white mt-0.5 leading-snug">
                      LexIAParaguay
                    </h2>
                    <p className="text-xs text-[#CBD5E1] mt-1 leading-relaxed">
                      Inteligencia Jurídica · Sistema Operativo Legal para la República del Paraguay
                    </p>
                  </div>
                </div>

                {/* Interactive Consultation Mockup */}
                <div className="p-5 sm:p-6 space-y-4">
                  <div className="flex items-center justify-between gap-3 border-b border-white/10 pb-3">
                    <div className="flex items-center gap-2 text-xs font-mono-tech text-[#E7C878]">
                      <Scale className="w-4 h-4" aria-hidden="true" />
                      <span>LEXIA AI · Vista de Consulta</span>
                    </div>
                    <div className="flex items-center gap-1">
                      {HERO_MOCKUP_SAMPLES.map((s, idx) => (
                        <button
                          key={s.id}
                          type="button"
                          onClick={() => setSampleIdx(idx)}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-medium transition-colors cursor-pointer ${
                            sampleIdx === idx
                              ? 'bg-[#4F7CFF] text-white'
                              : 'text-[#94A3B8] hover:text-white hover:bg-white/[0.06]'
                          }`}
                        >
                          {s.materia}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* User Query */}
                  <div className="rounded-xl bg-[#111827] border border-white/10 p-3.5">
                    <div className="text-[11px] font-mono-tech uppercase tracking-wider text-[#94A3B8] mb-1">
                      Consulta del profesional · {activeSample.materia}
                    </div>
                    <p className="text-xs sm:text-sm text-[#F8FAFC] leading-relaxed">
                      {activeSample.prompt}
                    </p>
                  </div>

                  {/* Structured AI Response Preview */}
                  <div className="rounded-xl bg-white/[0.03] border border-[#D6B25E]/30 p-4 space-y-2">
                    <div className="flex items-center justify-between gap-2 text-[11px] font-mono-tech">
                      <span className="text-[#E7C878]">Fundamento normativo verificado</span>
                      <span className="text-[#94A3B8]">{activeSample.portal}</span>
                    </div>
                    <div className="text-xs font-semibold text-white">{activeSample.fuente}</div>
                    <p className="text-xs text-[#CBD5E1] leading-relaxed">{activeSample.summary}</p>
                  </div>

                  <div className="flex items-center justify-between gap-3 pt-1">
                    <span className="text-[11px] font-mono-tech text-[#94A3B8]">
                      RAG Paraguayo · Fuentes BACN / CSJ
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        if (onOpenChatWithQuery) {
                          onOpenChatWithQuery(activeSample.prompt, activeSample.materia);
                        } else {
                          onPlatformAction('lexia_ai');
                        }
                      }}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#E7C878] hover:text-white transition-colors cursor-pointer"
                    >
                      <span>Probar en LEXIA AI</span>
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Sección 2 — Capacidades (5 pilares + 3 propuestas de valor) */}
      <div className="bg-[var(--bg)] py-12 lg:py-16 transition-colors">
        <div className="mx-auto max-w-[1280px] px-5 sm:px-8 space-y-10">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
            <div>
              <p className="text-xs font-mono-tech uppercase tracking-[0.18em] lex-gold-text">
                Capacidades Centrales
              </p>
              <h2 className="font-serif-display text-2xl sm:text-3xl font-semibold text-[var(--text)] mt-1.5">
                El sistema operativo jurídico inteligente para Paraguay
              </h2>
            </div>
            <p className="text-sm text-[var(--text-2)] max-w-xl leading-relaxed">
              {SITE_CONFIG.valueProposition}
            </p>
          </div>

          {/* 5 Capacidades Interactivas */}
          <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {ECOSYSTEM_CAPABILITIES.map((cap) => {
              const Icon = getCapabilityIcon(cap.id);
              return (
                <button
                  key={cap.id}
                  type="button"
                  onClick={() => onOpenSection?.(cap.workspaceTarget)}
                  className="lex-card lex-card-hover rounded-[22px] p-5 text-left flex flex-col justify-between gap-4 cursor-pointer group"
                >
                  <div>
                    <div className="flex items-center justify-between text-xs text-[var(--text-3)] mb-3">
                      <span className="font-mono-tech tabular-nums lex-gold-text font-semibold">
                        {cap.code}
                      </span>
                      <Icon
                        className="w-4 h-4 text-[#2F5FFF] dark:text-[#4F7CFF]"
                        aria-hidden="true"
                      />
                    </div>
                    <h3 className="font-serif-display text-lg font-semibold text-[var(--text)] leading-snug">
                      {cap.title}
                    </h3>
                    <p className="mt-2 text-xs text-[var(--text-2)] leading-relaxed">
                      {cap.description}
                    </p>
                  </div>

                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#2F5FFF] dark:text-[#E7C878] group-hover:translate-x-0.5 transition-transform">
                    <span>Abrir área</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </span>
                </button>
              );
            })}
          </div>

          {/* 3 Pilares Institucionales */}
          <div className="grid md:grid-cols-3 gap-5 pt-2">
            {HERO_PILLARS.map((pillar) => (
              <div
                key={pillar.index}
                className="rounded-2xl bg-[var(--surface-2)] border border-[var(--border)] p-5 flex flex-col justify-between"
              >
                <div className="flex items-center justify-between text-xs text-[var(--text-3)] mb-2">
                  <span className="font-mono-tech tabular-nums">{pillar.index}</span>
                  <span className="font-mono-tech text-[11px] lex-gold-text">Pilar Institucional</span>
                </div>
                <h3 className="font-semibold text-sm sm:text-base text-[var(--text)] leading-snug">
                  {pillar.title}
                </h3>
                <p className="mt-2 text-xs text-[var(--text-2)] leading-relaxed">
                  {pillar.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};
