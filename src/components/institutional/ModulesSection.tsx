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
  'Gestión Jurídica',
  'Automatización',
  'Seguridad e Infraestructura',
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

  const featuredModules = PLATFORM_MODULES.filter((m) => m.featured);
  const visibleModules =
    selectedCategory === 'Todos'
      ? PLATFORM_MODULES
      : PLATFORM_MODULES.filter((m) => m.category === selectedCategory);

  return (
    <section
      id="modulos"
      className="py-16 lg:py-20 bg-[var(--bg)] border-b border-[var(--border)] transition-colors"
    >
      <div className="mx-auto max-w-[1280px] px-5 sm:px-8 space-y-16">
        {/* Sección 3 — Módulos Destacados */}
        <div>
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
            <div>
              <p className="text-xs font-mono-tech uppercase tracking-[0.18em] lex-gold-text">
                Núcleo Destacado
              </p>
              <h2 className="font-serif-display text-3xl sm:text-4xl font-semibold text-[var(--text)] mt-1.5 leading-tight">
                Módulos principales del ecosistema
              </h2>
            </div>
            <p className="text-sm text-[var(--text-2)] max-w-lg leading-relaxed">
              Acceso directo a inteligencia jurídica, jurisprudencia y academia, biblioteca
              normativa oficial y administración integral de expedientes.
            </p>
          </div>

          <div className="grid sm:grid-cols-2 gap-6">
            {featuredModules.map((mod) => {
              const showPhoto = mod.image && !failedImages[`feat-${mod.number}`];
              return (
                <article
                  key={`feat-${mod.number}`}
                  className="lex-card lex-card-hover rounded-[28px] overflow-hidden flex flex-col sm:grid sm:grid-cols-[0.9fr_1.1fr] group"
                >
                  <div className="relative min-h-[190px] bg-[#0B1020] overflow-hidden">
                    {showPhoto && (
                      <img
                        src={mod.image}
                        alt={mod.title}
                        referrerPolicy="no-referrer"
                        onError={() =>
                          setFailedImages((prev) => ({ ...prev, [`feat-${mod.number}`]: true }))
                        }
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                      />
                    )}
                    <div
                      aria-hidden="true"
                      className="absolute inset-0 bg-gradient-to-t from-[#05070F]/85 via-[#05070F]/30 to-transparent"
                    />
                    <div className="absolute bottom-4 left-5 right-5 text-white flex items-center justify-between text-xs font-mono-tech">
                      <span className="text-[#E7C878]">{mod.number}</span>
                      <span className="text-[#CBD5E1]">{mod.operationalBadge}</span>
                    </div>
                  </div>

                  <div className="p-6 flex flex-col justify-between gap-4">
                    <div>
                      <div className="text-xs font-mono-tech uppercase tracking-wider text-[var(--text-3)]">
                        {mod.category}
                      </div>
                      <h3 className="font-serif-display text-xl sm:text-2xl font-semibold text-[var(--text)] mt-1.5 leading-snug">
                        {mod.title}
                      </h3>
                      <p className="mt-2.5 text-sm text-[var(--text-2)] leading-relaxed">
                        {mod.description}
                      </p>
                    </div>

                    {onOpenSection && (
                      <button
                        type="button"
                        onClick={() => onOpenSection(mod.workspaceTarget)}
                        className="self-start inline-flex items-center gap-2 px-4 py-2 min-h-[40px] rounded-xl bg-[#0B1020] dark:bg-[#F8FAFC] text-[#F8FAFC] dark:text-[#05070F] text-xs font-semibold hover:opacity-90 transition cursor-pointer"
                      >
                        <span>Ingresar al módulo</span>
                        <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </div>

        {/* Sección 4 — Ecosistema Completo (15 Módulos agrupados en 5 categorías) */}
        <div id="ecosistema">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-9">
            <div className="max-w-2xl">
              <p className="text-xs font-mono-tech uppercase tracking-[0.18em] lex-gold-text">
                Ecosistema Completo · 15 Módulos
              </p>
              <h2 className="font-serif-display text-3xl sm:text-4xl font-semibold text-[var(--text)] mt-1.5 leading-tight">
                Arquitectura modular por especialidad operativa
              </h2>
              <p className="mt-3 text-sm sm:text-base text-[var(--text-2)] leading-relaxed">
                Cada tarjeta conserva su visual institucional y abre directamente su entorno dentro
                del espacio de trabajo unificado, declarando con transparencia su estado operativo.
              </p>
            </div>

            {/* Interactive 5-Category Filter Tabs */}
            <div
              role="tablist"
              aria-label="Filtrar módulos por categoría"
              className="flex flex-wrap gap-1.5 p-1.5 bg-[var(--surface)] border border-[var(--border)] rounded-2xl shrink-0"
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
                    className={`px-3 py-2 min-h-[38px] rounded-xl text-xs font-medium transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'bg-[#0B1020] dark:bg-[#D6B25E] text-white dark:text-[#05070F] font-semibold'
                        : 'text-[var(--text-2)] hover:text-[var(--text)]'
                    }`}
                  >
                    {category}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 15 Module Cards: [ Imagen ] [ Categoría ] [ Título ] [ Descripción ] [ CTA ], border-radius: 28px */}
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {visibleModules.map((mod) => {
              const idx = parseInt(mod.number, 10) - 1;
              const Icon = MODULE_ICONS[idx] || BrainCircuit;
              const showPhoto = mod.image && !failedImages[mod.number];

              return (
                <article
                  key={mod.number}
                  className="lex-card lex-card-hover rounded-[28px] overflow-hidden flex flex-col justify-between group"
                >
                  {/* [ Imagen ] */}
                  <div className="relative h-40 bg-[#0B1020] overflow-hidden">
                    {showPhoto && (
                      <img
                        src={mod.image}
                        alt={mod.title}
                        referrerPolicy="no-referrer"
                        onError={() =>
                          setFailedImages((prev) => ({ ...prev, [mod.number]: true }))
                        }
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                      />
                    )}
                    <div
                      aria-hidden="true"
                      className="absolute inset-0 bg-gradient-to-t from-[#05070F]/90 via-[#05070F]/35 to-transparent"
                    />
                    <div className="absolute bottom-3.5 left-5 right-5 flex items-center justify-between text-xs text-white">
                      <span className="font-mono-tech text-[#E7C878] tabular-nums font-semibold">
                        Módulo {mod.number}
                      </span>
                      <Icon className="w-4 h-4 text-[#CBD5E1]" aria-hidden="true" />
                    </div>
                  </div>

                  {/* [ Categoría | Título | Descripción | CTA ] */}
                  <div className="p-6 flex-1 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between gap-2 text-[11px] font-mono-tech uppercase tracking-wider text-[var(--text-3)] mb-2">
                        <span className="truncate">{mod.category}</span>
                        <span
                          className={
                            mod.operationalBadge === 'Operativo'
                              ? 'text-emerald-700 dark:text-emerald-400 font-semibold'
                              : 'text-amber-700 dark:text-amber-300 font-medium'
                          }
                        >
                          {mod.operationalBadge}
                        </span>
                      </div>

                      <h3 className="font-serif-display text-xl font-semibold text-[var(--text)] leading-snug">
                        {mod.title}
                      </h3>

                      <p className="mt-2.5 text-sm text-[var(--text-2)] leading-relaxed">
                        {mod.description}
                      </p>
                    </div>

                    {onOpenSection && (
                      <div className="mt-5 pt-4 border-t border-[var(--border)] flex items-center justify-between">
                        <button
                          type="button"
                          onClick={() => onOpenSection(mod.workspaceTarget)}
                          className="w-full min-h-[42px] px-4 py-2 rounded-xl bg-[var(--surface-2)] hover:bg-[#0B1020] hover:text-white dark:hover:bg-[#D6B25E] dark:hover:text-[#05070F] text-xs font-semibold text-[var(--text)] transition-colors flex items-center justify-between cursor-pointer"
                        >
                          <span>Abrir módulo</span>
                          <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
};
