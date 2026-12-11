import React, { useState } from 'react';
import {
  BookOpenCheck,
  FileText,
  FolderKanban,
  Sparkles,
  ArrowLeftRight,
  ArrowRight,
} from 'lucide-react';
import { ECOSYSTEM_ENGINES, EcosystemEngine } from '../../data/institutionalContent';
import type { WorkspaceSectionId } from '../../config/integration';

interface ArchitectureSectionProps {
  onOpenSection?: (section: WorkspaceSectionId) => void;
}

export const ArchitectureSection: React.FC<ArchitectureSectionProps> = ({ onOpenSection }) => {
  const [activeEngineId, setActiveEngineId] = useState<EcosystemEngine['id']>('juridico');

  const activeEngine =
    ECOSYSTEM_ENGINES.find((e) => e.id === activeEngineId) || ECOSYSTEM_ENGINES[0];

  const getEngineIcon = (id: EcosystemEngine['id']) => {
    if (id === 'juridico') return BookOpenCheck;
    if (id === 'documental') return FileText;
    return FolderKanban;
  };

  return (
    <section
      id="arquitectura"
      className="py-16 lg:py-20 bg-[var(--surface)] border-b border-[var(--border)] transition-colors"
    >
      <div className="mx-auto max-w-[1280px] px-5 sm:px-8">
        <div className="max-w-2xl mb-10">
          <p className="text-xs font-mono-tech uppercase tracking-[0.18em] lex-gold-text">
            Arquitectura del Ecosistema
          </p>
          <h2 className="font-serif-display text-3xl sm:text-4xl font-semibold text-[var(--text)] mt-1.5 leading-tight">
            Tres motores especializados en comunicación continua con LEXIA AI
          </h2>
          <p className="mt-3 text-sm sm:text-base text-[var(--text-2)] leading-relaxed">
            LEXIAPARAGUAY no opera como un chat aislado. Su núcleo de inteligencia artificial
            consulta fuentes jurídicas verificadas, procesa documentación del caso y se articula
            con la gestión operativa del estudio.
          </p>
        </div>

        <div className="grid lg:grid-cols-12 gap-7 items-stretch">
          {/* Left Column: Visual Communication Architecture */}
          <div className="lg:col-span-5 flex flex-col justify-between gap-4">
            <div className="rounded-[24px] bg-[#05070F] text-[#F8FAFC] p-6 border border-white/15 shadow-lg">
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono-tech tracking-wider uppercase text-[#E7C878]">
                  Núcleo de Orquestación
                </span>
                <Sparkles className="w-4 h-4 text-[#E7C878]" aria-hidden="true" />
              </div>
              <h3 className="font-serif-display text-2xl font-semibold mt-2 text-white">
                LEXIA AI
              </h3>
              <p className="text-sm text-[#CBD5E1] mt-2 leading-relaxed">
                Coordina consultas entre el corpus normativo paraguayo, el archivo documental del
                expediente y la agenda procesal antes de emitir asistencia al abogado.
              </p>
            </div>

            <div className="flex items-center justify-center gap-2 text-xs text-[var(--text-3)] py-1">
              <ArrowLeftRight className="w-4 h-4 lex-gold-text" aria-hidden="true" />
              <span>Flujo bidireccional de contexto jurídico y verificación</span>
            </div>

            <div className="space-y-3">
              {ECOSYSTEM_ENGINES.map((engine) => {
                const Icon = getEngineIcon(engine.id);
                const isSelected = engine.id === activeEngineId;
                return (
                  <button
                    key={engine.id}
                    type="button"
                    onClick={() => setActiveEngineId(engine.id)}
                    className={`w-full text-left p-4 rounded-2xl border transition-all cursor-pointer flex items-start gap-4 ${
                      isSelected
                        ? 'bg-[var(--surface-2)] border-[#2F5FFF] dark:border-[#D6B25E]'
                        : 'bg-[var(--surface)] border-[var(--border)] hover:border-[var(--border-2)]'
                    }`}
                  >
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
                        isSelected
                          ? 'bg-[#0B1020] text-[#E7C878] dark:bg-[#D6B25E] dark:text-[#05070F]'
                          : 'bg-[var(--surface-2)] text-[var(--text-2)]'
                      }`}
                    >
                      <Icon className="w-5 h-5" aria-hidden="true" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs text-[var(--text-3)] font-mono-tech">
                        {engine.code}
                      </div>
                      <div className="font-semibold text-base text-[var(--text)] mt-0.5">
                        {engine.name}
                      </div>
                      <div className="text-xs text-[var(--text-2)] mt-0.5">
                        {engine.subtitle}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right Column: Detailed Inspector */}
          <div className="lg:col-span-7 lex-card rounded-[24px] p-6 sm:p-8 flex flex-col justify-between">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border)] pb-5">
                <div>
                  <span className="text-xs font-mono-tech lex-gold-text">
                    {activeEngine.code} · Integrado con LEXIA AI
                  </span>
                  <h3 className="font-serif-display text-2xl sm:text-3xl font-semibold text-[var(--text)] mt-1">
                    {activeEngine.name}
                  </h3>
                </div>
                {onOpenSection && (
                  <button
                    type="button"
                    onClick={() => onOpenSection(activeEngine.workspaceTarget)}
                    className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[42px] rounded-xl bg-[#2F5FFF] dark:bg-[#D6B25E] text-white dark:text-[#05070F] text-xs font-semibold hover:opacity-90 transition cursor-pointer"
                  >
                    <span>Abrir módulo</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                )}
              </div>

              <p className="mt-5 text-sm sm:text-base text-[var(--text-2)] leading-relaxed">
                {activeEngine.summary}
              </p>

              <div className="mt-6">
                <h4 className="text-xs font-mono-tech uppercase tracking-wider text-[var(--text-3)] mb-3.5">
                  Capacidades estructurales del motor
                </h4>
                <div className="grid sm:grid-cols-2 gap-3">
                  {activeEngine.capabilities.map((cap, index) => (
                    <div
                      key={cap}
                      className="p-3.5 rounded-xl bg-[var(--surface-2)] border border-[var(--border)] flex items-start gap-3"
                    >
                      <span className="font-mono-tech text-xs lex-gold-text mt-0.5 tabular-nums">
                        0{index + 1}
                      </span>
                      <span className="text-sm font-medium text-[var(--text)] leading-snug">
                        {cap}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="mt-7 pt-5 border-t border-[var(--border)]">
              <p className="text-xs uppercase tracking-wider font-semibold text-[var(--text)] mb-1">
                Interacción directa con LEXIA AI
              </p>
              <p className="text-sm text-[var(--text-2)] leading-relaxed">
                {activeEngine.lexiaBridge}
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
