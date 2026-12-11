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
      className="py-20 lg:py-24 bg-white dark:bg-[#111318] border-b border-[#E4E7EC] dark:border-[#292D33] transition-colors"
    >
      <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl mb-12">
          <p className="text-xs font-medium uppercase tracking-widest text-[#667085] dark:text-[#949CA6]">
            Arquitectura del Ecosistema
          </p>
          <h2 className="font-serif-display text-3xl sm:text-4xl font-semibold text-[#111318] dark:text-white mt-2 leading-tight">
            Tres motores especializados en comunicación continua con LEXIA AI
          </h2>
          <p className="mt-4 text-base text-[#475467] dark:text-[#C0C5CC] leading-relaxed">
            LEXIAPARAGUAY no opera como un chat aislado. Su núcleo de inteligencia artificial
            consulta fuentes jurídicas verificadas, procesa documentación del caso y se articula
            con la gestión operativa del estudio.
          </p>
        </div>

        {/* Visual Diagram + Interactive Engine Inspector */}
        <div className="grid lg:grid-cols-12 gap-8 items-stretch">
          {/* Left Column: Visual Communication Architecture */}
          <div className="lg:col-span-5 flex flex-col justify-between gap-4">
            {/* Central LEXIA AI Hub Node */}
            <div className="rounded-xl bg-[#0A1F3D] text-white p-6 border border-[#0A1F3D] dark:border-[#292D33]">
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono-tech tracking-wider uppercase text-[#C0C5CC]">
                  Núcleo de Orquestación
                </span>
                <Sparkles className="w-4 h-4 text-[#C0C5CC]" aria-hidden="true" />
              </div>
              <h3 className="font-serif-display text-2xl font-semibold mt-2">
                LEXIA AI
              </h3>
              <p className="text-sm text-[#C0C5CC] mt-2 leading-relaxed">
                Coordina consultas entre el corpus normativo paraguayo, el archivo documental del
                expediente y la agenda procesal antes de emitir asistencia al abogado.
              </p>
            </div>

            {/* Bidirectional Connector Indicator */}
            <div className="flex items-center justify-center gap-2 text-xs text-[#667085] dark:text-[#949CA6] py-1">
              <ArrowLeftRight className="w-4 h-4" aria-hidden="true" />
              <span>Flujo bidireccional de contexto jurídico y verificación</span>
            </div>

            {/* 3 Selectable Engines */}
            <div className="space-y-3">
              {ECOSYSTEM_ENGINES.map((engine) => {
                const Icon = getEngineIcon(engine.id);
                const isSelected = engine.id === activeEngineId;
                return (
                  <button
                    key={engine.id}
                    type="button"
                    onClick={() => setActiveEngineId(engine.id)}
                    className={`w-full text-left p-4 rounded-xl border transition-all cursor-pointer flex items-start gap-4 ${
                      isSelected
                        ? 'bg-[#F6F7F9] dark:bg-[#181B22] border-[#0A1F3D] dark:border-[#C0C5CC]'
                        : 'bg-white dark:bg-[#111318] border-[#E4E7EC] dark:border-[#292D33] hover:border-[#C0C5CC]'
                    }`}
                  >
                    <div
                      className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${
                        isSelected
                          ? 'bg-[#0A1F3D] text-white dark:bg-white dark:text-[#111318]'
                          : 'bg-[#F6F7F9] dark:bg-[#181B22] text-[#292D33] dark:text-[#C0C5CC]'
                      }`}
                    >
                      <Icon className="w-5 h-5" aria-hidden="true" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs text-[#667085] dark:text-[#949CA6] font-mono-tech">
                        {engine.code}
                      </div>
                      <div className="font-semibold text-base text-[#111318] dark:text-white mt-0.5">
                        {engine.name}
                      </div>
                      <div className="text-xs text-[#475467] dark:text-[#949CA6] mt-0.5">
                        {engine.subtitle}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right Column: Detailed Inspector of Selected Engine */}
          <div className="lg:col-span-7 bg-[#F6F7F9] dark:bg-[#181B22] border border-[#E4E7EC] dark:border-[#292D33] rounded-xl p-6 sm:p-8 flex flex-col justify-between">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E4E7EC] dark:border-[#292D33] pb-5">
                <div>
                  <span className="text-xs font-mono-tech text-[#667085] dark:text-[#949CA6]">
                    {activeEngine.code} · Integrado con LEXIA AI
                  </span>
                  <h3 className="font-serif-display text-2xl sm:text-3xl font-semibold text-[#111318] dark:text-white mt-1">
                    {activeEngine.name}
                  </h3>
                </div>
                {onOpenSection && (
                  <button
                    type="button"
                    onClick={() => onOpenSection(activeEngine.workspaceTarget)}
                    className="inline-flex items-center gap-2 px-4 py-2 min-h-[40px] rounded-lg bg-[#0A1F3D] dark:bg-white text-white dark:text-[#111318] text-xs font-semibold hover:bg-[#13325f] dark:hover:bg-[#E4E7EC] transition-colors cursor-pointer"
                  >
                    <span>Abrir módulo</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                )}
              </div>

              <p className="mt-5 text-sm sm:text-base text-[#475467] dark:text-[#C0C5CC] leading-relaxed">
                {activeEngine.summary}
              </p>

              <div className="mt-7">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-[#667085] dark:text-[#949CA6] mb-4">
                  Capacidades estructurales del motor
                </h4>
                <div className="grid sm:grid-cols-2 gap-3">
                  {activeEngine.capabilities.map((cap, index) => (
                    <div
                      key={cap}
                      className="p-3.5 rounded-lg bg-white dark:bg-[#111318] border border-[#E4E7EC] dark:border-[#292D33] flex items-start gap-3"
                    >
                      <span className="font-mono-tech text-xs text-[#667085] dark:text-[#949CA6] mt-0.5">
                        0{index + 1}
                      </span>
                      <span className="text-sm font-medium text-[#111318] dark:text-white leading-snug">
                        {cap}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Bridge explanation */}
            <div className="mt-8 pt-6 border-t border-[#E4E7EC] dark:border-[#292D33]">
              <p className="text-xs uppercase tracking-wider font-semibold text-[#0A1F3D] dark:text-[#C0C5CC] mb-1.5">
                Interacción directa con LEXIA AI
              </p>
              <p className="text-sm text-[#475467] dark:text-[#C0C5CC] leading-relaxed">
                {activeEngine.lexiaBridge}
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
