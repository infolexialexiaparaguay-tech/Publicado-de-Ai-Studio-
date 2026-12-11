import React, { useState } from 'react';
import {
  BrainCircuit,
  Library,
  Scale,
  PenTool,
  Briefcase,
  Users,
  CalendarClock,
  FolderArchive,
  FileSearch,
  Calculator,
  FileSignature,
  Building2,
  Workflow,
  GraduationCap,
  ShieldCheck,
  ArrowRight,
} from 'lucide-react';
import {
  PLATFORM_MODULES,
  ModuleCategory,
} from '../../data/institutionalContent';
import type { WorkspaceSectionId } from '../../config/integration';

const MODULE_CATEGORIES: ModuleCategory[] = [
  'Todos',
  'IA y Conocimiento',
  'Documentos y Redacción',
  'Gestión y Seguridad',
];

const MODULE_ICONS = [
  BrainCircuit,
  Library,
  Scale,
  PenTool,
  Briefcase,
  Users,
  CalendarClock,
  FolderArchive,
  FileSearch,
  Calculator,
  FileSignature,
  Building2,
  Workflow,
  GraduationCap,
  ShieldCheck,
];

interface ModulesSectionProps {
  onOpenSection?: (section: WorkspaceSectionId) => void;
}

export const ModulesSection: React.FC<ModulesSectionProps> = ({ onOpenSection }) => {
  const [selectedCategory, setSelectedCategory] = useState<ModuleCategory>('Todos');
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  const visibleModules =
    selectedCategory === 'Todos'
      ? PLATFORM_MODULES
      : PLATFORM_MODULES.filter((m) => m.category === selectedCategory);

  return (
    <section
      id="modulos"
      className="py-20 lg:py-24 bg-[#F6F7F9] dark:bg-[#181B22] border-b border-[#E4E7EC] dark:border-[#292D33] transition-colors"
    >
      <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
          <div className="max-w-2xl">
            <p className="text-xs font-medium uppercase tracking-widest text-[#667085] dark:text-[#949CA6]">
              Arquitectura Modular
            </p>
            <h2 className="font-serif-display text-3xl sm:text-4xl font-semibold text-[#111318] dark:text-white mt-2 leading-tight">
              Los 15 módulos de LEXIAPARAGUAY
            </h2>
            <p className="mt-3 text-base text-[#475467] dark:text-[#C0C5CC] leading-relaxed">
              Cada componente responde a una fase concreta del trabajo jurídico y abre directamente
              dentro del espacio de trabajo unificado, indicando con transparencia su nivel de
              operatividad actual.
            </p>
          </div>

          {/* Interactive Category Filter Control */}
          <div
            role="tablist"
            aria-label="Filtrar módulos por categoría"
            className="inline-flex flex-wrap gap-1 p-1 bg-white dark:bg-[#111318] border border-[#E4E7EC] dark:border-[#292D33] rounded-lg shrink-0"
          >
            {MODULE_CATEGORIES.map((category) => {
              const active = selectedCategory === category;
              return (
                <button
                  key={category}
                  role="tab"
                  aria-selected={active}
                  type="button"
                  onClick={() => setSelectedCategory(category)}
                  className={`px-3 py-1.5 min-h-[36px] rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-[#0A1F3D] dark:bg-white text-white dark:text-[#111318]'
                      : 'text-[#475467] dark:text-[#C0C5CC] hover:text-[#111318] dark:hover:text-white'
                  }`}
                >
                  {category}
                </button>
              );
            })}
          </div>
        </div>

        {/* Modules Grid */}
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {visibleModules.map((mod) => {
            const idx = parseInt(mod.number, 10) - 1;
            const Icon = MODULE_ICONS[idx] || BrainCircuit;
            const showPhoto = mod.image && !failedImages[mod.number];

            return (
              <article
                key={mod.number}
                className="bg-white dark:bg-[#111318] border border-[#E4E7EC] dark:border-[#292D33] rounded-xl overflow-hidden flex flex-col justify-between transition-colors hover:border-[#0A1F3D] dark:hover:border-[#C0C5CC]"
              >
                {showPhoto && (
                  <div className="relative h-36 bg-[#0A1F3D] overflow-hidden">
                    <img
                      src={mod.image}
                      alt={mod.title}
                      referrerPolicy="no-referrer"
                      onError={() =>
                        setFailedImages((prev) => ({ ...prev, [mod.number]: true }))
                      }
                      className="w-full h-full object-cover"
                    />
                    <div
                      aria-hidden="true"
                      className="absolute inset-0 bg-gradient-to-t from-[#0A1F3D]/80 via-[#0A1F3D]/25 to-transparent"
                    />
                  </div>
                )}

                <div className="p-5 sm:p-6 flex-1 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between gap-2 text-xs text-[#667085] dark:text-[#949CA6] mb-3">
                      <span className="font-mono-tech tabular-nums">
                        {mod.number} · {mod.category}
                      </span>
                      <Icon
                        className="w-4 h-4 text-[#0A1F3D] dark:text-[#C0C5CC] shrink-0"
                        aria-hidden="true"
                      />
                    </div>

                    <h3 className="font-serif-display text-xl font-semibold text-[#111318] dark:text-white leading-snug">
                      {mod.title}
                    </h3>

                    <p className="mt-2.5 text-sm text-[#475467] dark:text-[#C0C5CC] leading-relaxed">
                      {mod.description}
                    </p>
                  </div>

                  <div className="mt-5 pt-3 border-t border-[#E4E7EC] dark:border-[#292D33] flex items-center justify-between gap-3 text-xs">
                    <span
                      className={`font-medium ${
                        mod.operationalBadge === 'Operativo'
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : 'text-amber-700 dark:text-amber-400'
                      }`}
                    >
                      {mod.operationalBadge}
                    </span>

                    {onOpenSection && (
                      <button
                        type="button"
                        onClick={() => onOpenSection(mod.workspaceTarget)}
                        className="inline-flex items-center gap-1 font-semibold text-[#0A1F3D] dark:text-white hover:underline underline-offset-4 cursor-pointer"
                      >
                        <span>Abrir</span>
                        <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
};
