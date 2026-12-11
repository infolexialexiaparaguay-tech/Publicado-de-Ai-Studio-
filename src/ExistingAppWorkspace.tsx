import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Briefcase,
  Calculator,
  FileSearch,
  Home,
  LayoutGrid,
  Menu,
  Moon,
  PenTool,
  Scale,
  Settings,
  Sparkles,
  Sun,
  UserCheck,
  Workflow,
  X,
} from 'lucide-react';
import {
  mapIntentToWorkspaceSection,
  type AppEntryIntent,
  type WorkspaceSectionId,
} from './config/integration';
import type { UserSession } from './components/AccesoUsuarioModal';
import { PWAInstallModal } from './components/PWAInstallModal';
import { ContactRealtimeSection } from './components/ContactRealtimeSection';
import { CalculadoraPlazos2026 } from './components/CalculadoraPlazos2026';
import { FAQFuncional } from './components/FAQFuncional';
import { HeroSection } from './components/institutional/HeroSection';
import { ArchitectureSection } from './components/institutional/ArchitectureSection';
import { ModulesSection } from './components/institutional/ModulesSection';
import { LexiaAISection } from './components/institutional/LexiaAISection';
import { SpecialtiesAndLibrarySection } from './components/institutional/SpecialtiesAndLibrarySection';
import { SecurityAndTechSection } from './components/institutional/SecurityAndTechSection';
import { PlansAndAccessSection } from './components/institutional/PlansAndAccessSection';
import { InstitutionalFooter } from './components/institutional/InstitutionalFooter';
import { ChatJuridicoView } from './components/workspace/ChatJuridicoView';
import {
  BibliotecaView,
  InvestigacionView,
} from './components/workspace/BibliotecaYInvestigacionViews';
import {
  DocumentosView,
  RedactorView,
  type RedactorDraftFields,
} from './components/workspace/DocumentosYRedactorViews';
import {
  AutomatizacionesView,
  ConfiguracionView,
  ExpedientesView,
  HerramientasView,
  ModulosDirectoryView,
} from './components/workspace/GestionYConfigViews';
import {
  INITIAL_AUTOMATIONS,
  INITIAL_CLIENTES,
  INITIAL_EXPEDIENTES,
  INITIAL_TASKS,
  type AutomationRule,
  type CaseRecord,
  type ClientRecord,
  type StoredDocumentRecord,
  type StudyTask,
} from './components/workspace/workspaceTypes';

interface ExistingAppWorkspaceProps {
  activeSection?: WorkspaceSectionId;
  onSelectSection?: (section: WorkspaceSectionId) => void;
  theme?: 'light' | 'dark';
  onToggleTheme?: () => void;
  currentUser?: UserSession | null;
  onOpenAuthModal?: () => void;
  onLogout?: () => void;
}

const SIDEBAR_ITEMS: Array<{
  id: WorkspaceSectionId;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'dashboard', label: 'Inicio & Ecosistema', icon: Home },
  { id: 'chat', label: 'LEXIA AI · Chat Jurídico', icon: Sparkles },
  { id: 'investigacion', label: 'Jurisprudencia y Academia', icon: Scale },
  { id: 'biblioteca', label: 'Biblioteca Normativa', icon: BookOpen },
  { id: 'documentos', label: 'Documentos y Visor', icon: FileSearch },
  { id: 'redactor', label: 'Redactor Forense', icon: PenTool },
  { id: 'expedientes', label: 'Expedientes y CRM', icon: Briefcase },
  { id: 'herramientas', label: 'Plazos 2026 y Liquidación', icon: Calculator },
  { id: 'automatizaciones', label: 'Automatizaciones', icon: Workflow },
  { id: 'modulos', label: 'Los 15 Módulos', icon: LayoutGrid },
  { id: 'configuracion', label: 'Seguridad e Integraciones', icon: Settings },
];

const HEADER_NAV_ITEMS: Array<{ id: WorkspaceSectionId; label: string }> = [
  { id: 'dashboard', label: 'Inicio' },
  { id: 'chat', label: 'LEXIA AI' },
  { id: 'biblioteca', label: 'Biblioteca' },
  { id: 'expedientes', label: 'Expedientes' },
  { id: 'modulos', label: 'Los 15 Módulos' },
];

function mapSpecialtyToMateria(specialtyName: string): string {
  const lower = specialtyName.toLowerCase();
  if (lower.includes('laboral')) return 'Laboral';
  if (lower.includes('penal')) return 'Penal';
  if (lower.includes('administrativo')) return 'Contencioso Administrativo';
  if (lower.includes('electoral')) return 'Electoral';
  if (lower.includes('constitucional')) return 'Constitucional';
  if (lower.includes('niñez')) return 'Niñez y Adolescencia';
  return 'Civil';
}

export default function ExistingAppWorkspace({
  activeSection: controlledSection,
  onSelectSection,
  theme = 'light',
  onToggleTheme,
  currentUser = null,
  onOpenAuthModal,
  onLogout,
}: ExistingAppWorkspaceProps) {
  const [internalSection, setInternalSection] = useState<WorkspaceSectionId>('dashboard');
  const activeSection = controlledSection ?? internalSection;

  const navigateTo = (section: WorkspaceSectionId) => {
    if (onSelectSection) {
      onSelectSection(section);
    } else {
      setInternalSection(section);
    }
    setMobileDrawerOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handlePlatformAction = (intent: AppEntryIntent) => {
    navigateTo(mapIntentToWorkspaceSection(intent));
  };

  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [materia, setMateria] = useState<string>('Laboral');
  const [pendingChatQuery, setPendingChatQuery] = useState<string | null>(null);
  const [activeExpedienteId, setActiveExpedienteId] = useState<string | null>(null);

  const [expedientes, setExpedientes] = useState<CaseRecord[]>(() => {
    try {
      const raw = localStorage.getItem('lexiaparaguay_expedientes_v1');
      if (raw) return JSON.parse(raw);
    } catch {}
    return INITIAL_EXPEDIENTES;
  });

  const [clientes, setClientes] = useState<ClientRecord[]>(() => {
    try {
      const raw = localStorage.getItem('lexiaparaguay_clientes_v1');
      if (raw) return JSON.parse(raw);
    } catch {}
    return INITIAL_CLIENTES;
  });

  const [tasks, setTasks] = useState<StudyTask[]>(() => {
    try {
      const raw = localStorage.getItem('lexiaparaguay_tasks_v1');
      if (raw) return JSON.parse(raw);
    } catch {}
    return INITIAL_TASKS;
  });

  const [documents, setDocuments] = useState<StoredDocumentRecord[]>(() => {
    try {
      const raw = localStorage.getItem('lexiaparaguay_docs_v1');
      if (raw) return JSON.parse(raw);
    } catch {}
    return [];
  });

  const [automations, setAutomations] = useState<AutomationRule[]>(() => {
    try {
      const raw = localStorage.getItem('lexiaparaguay_automations_v1');
      if (raw) return JSON.parse(raw);
    } catch {}
    return INITIAL_AUTOMATIONS;
  });

  const [redactorFields, setRedactorFields] = useState<RedactorDraftFields>(() => ({
    docType: 'Demanda Laboral por Despido',
    materia: 'Laboral',
    abogado: currentUser?.nombre || '',
    matricula:
      currentUser?.matricula && currentUser.matricula !== 'DEMO-LOCAL'
        ? currentUser.matricula
        : '',
    actor: '',
    demandado: '',
    juzgado: '',
    domicilio: '',
    hechos: '',
    montoGs: '',
  }));

  useEffect(() => {
    try {
      localStorage.setItem('lexiaparaguay_expedientes_v1', JSON.stringify(expedientes));
    } catch {}
  }, [expedientes]);

  useEffect(() => {
    try {
      localStorage.setItem('lexiaparaguay_clientes_v1', JSON.stringify(clientes));
    } catch {}
  }, [clientes]);

  useEffect(() => {
    try {
      localStorage.setItem('lexiaparaguay_tasks_v1', JSON.stringify(tasks));
    } catch {}
  }, [tasks]);

  useEffect(() => {
    try {
      localStorage.setItem('lexiaparaguay_docs_v1', JSON.stringify(documents));
    } catch {}
  }, [documents]);

  useEffect(() => {
    try {
      localStorage.setItem('lexiaparaguay_automations_v1', JSON.stringify(automations));
    } catch {}
  }, [automations]);

  const openChatWithQuery = (query: string, targetMateria?: string) => {
    if (targetMateria) setMateria(targetMateria);
    setPendingChatQuery(query);
    navigateTo('chat');
  };

  const handleSpecialtyClick = (specialtyName: string) => {
    const mapped = mapSpecialtyToMateria(specialtyName);
    openChatWithQuery(
      `Normativa paraguaya vigente, principios y criterios procesales aplicables en ${specialtyName}.`,
      mapped
    );
  };

  return (
    <div
      className="min-h-screen w-full bg-white dark:bg-[#111318] text-[#111318] dark:text-white flex flex-col overflow-x-hidden transition-colors"
      style={{ paddingTop: 'var(--safe-area-inset-top)' }}
    >
      {/* Unified Institutional & Platform Top Bar (3-zone contract) */}
      <header className="sticky top-0 z-40 border-b border-[#E4E7EC] dark:border-[#292D33] bg-white/95 dark:bg-[#111318]/95 backdrop-blur-md transition-colors">
        <div className="mx-auto max-w-[1440px] px-4 sm:px-6 h-16 flex items-center justify-between gap-6">
          {/* Zone 1: Brand Crest & Wordmark */}
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setMobileDrawerOpen(true)}
              aria-label="Abrir navegación de módulos"
              className="lg:hidden h-9 w-9 rounded-lg border border-[#E4E7EC] dark:border-[#292D33] flex items-center justify-center shrink-0 cursor-pointer"
            >
              <Menu className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => navigateTo('dashboard')}
              className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0A1F3D] rounded"
            >
              <img
                src="/assets/aistudio/IMG_20261030_214428_63322ba5.png"
                alt="LexIAParaguay"
                className="h-8 w-auto object-contain rounded shrink-0"
              />
              <span className="font-serif-display text-xl sm:text-[22px] font-semibold tracking-tight text-[#0A1F3D] dark:text-white">
                LEXIAPARAGUAY
              </span>
            </button>
          </div>

          {/* Zone 2: 5 concise single-line platform links */}
          <nav
            aria-label="Navegación principal"
            className="hidden xl:flex items-center gap-6 text-sm font-medium text-[#475467] dark:text-[#C0C5CC]"
          >
            {HEADER_NAV_ITEMS.map((item) => {
              const active = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigateTo(item.id)}
                  className={`whitespace-nowrap shrink-0 py-1 transition-colors cursor-pointer ${
                    active
                      ? 'text-[#0A1F3D] dark:text-white font-semibold underline underline-offset-4 decoration-[#0A1F3D] dark:decoration-[#C0C5CC]'
                      : 'hover:text-[#0A1F3D] dark:hover:text-white hover:underline underline-offset-4 decoration-[#C0C5CC]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Theme + Account + Primary CTA */}
          <div className="flex items-center gap-2.5 shrink-0">
            {onToggleTheme && (
              <button
                type="button"
                onClick={onToggleTheme}
                aria-label={theme === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
                className="h-9 w-9 rounded-lg border border-[#E4E7EC] dark:border-[#292D33] flex items-center justify-center text-[#475467] dark:text-[#C0C5CC] hover:bg-[#F6F7F9] dark:hover:bg-[#181B22] cursor-pointer"
              >
                {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>
            )}

            {onOpenAuthModal && (
              <button
                type="button"
                onClick={onOpenAuthModal}
                className="hidden sm:inline-flex h-9 px-3 rounded-lg border border-[#E4E7EC] dark:border-[#292D33] bg-[#F6F7F9] dark:bg-[#181B22] text-xs font-medium items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
              >
                <UserCheck className="w-3.5 h-3.5" aria-hidden="true" />
                <span className="max-w-[115px] truncate">
                  {currentUser ? currentUser.nombre : 'Perfil local'}
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={() => navigateTo(activeSection === 'chat' ? 'dashboard' : 'chat')}
              className="h-9 px-4 rounded-lg bg-[#0A1F3D] dark:bg-white text-white dark:text-[#111318] text-xs font-semibold inline-flex items-center gap-1.5 hover:opacity-90 transition cursor-pointer whitespace-nowrap shrink-0"
            >
              <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{activeSection === 'chat' ? 'Inicio' : 'Ingresar a LEXIA AI'}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Slide-Over Navigation Drawer */}
      {mobileDrawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-xs"
            onClick={() => setMobileDrawerOpen(false)}
          />
          <aside className="relative z-10 w-72 max-w-[85vw] bg-white dark:bg-[#111318] border-r border-[#E4E7EC] dark:border-[#292D33] h-full p-4 flex flex-col justify-between overflow-y-auto">
            <div>
              <div className="flex items-center justify-between border-b border-[#E4E7EC] dark:border-[#292D33] pb-3 mb-3">
                <span className="font-serif-display text-xl font-semibold">Módulos LexIA</span>
                <button
                  type="button"
                  onClick={() => setMobileDrawerOpen(false)}
                  aria-label="Cerrar menú lateral"
                  className="w-8 h-8 rounded-lg bg-[#F6F7F9] dark:bg-[#181B22] flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <nav className="space-y-1">
                {SIDEBAR_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const active = activeSection === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => navigateTo(item.id)}
                      className={`w-full px-3 py-2.5 rounded-lg text-xs font-medium flex items-center gap-2.5 transition cursor-pointer ${
                        active
                          ? 'bg-[#0A1F3D] dark:bg-white text-white dark:text-[#111318] font-semibold'
                          : 'text-[#475467] dark:text-[#C0C5CC] hover:bg-[#F6F7F9] dark:hover:bg-[#181B22]'
                      }`}
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      <span className="truncate">{item.label}</span>
                    </button>
                  );
                })}
              </nav>
            </div>
            <div className="pt-4 border-t border-[#E4E7EC] dark:border-[#292D33] space-y-2.5">
              {onOpenAuthModal && (
                <button
                  type="button"
                  onClick={() => {
                    setMobileDrawerOpen(false);
                    onOpenAuthModal();
                  }}
                  className="w-full px-3 py-2 rounded-lg border border-[#E4E7EC] dark:border-[#292D33] text-xs font-medium flex items-center justify-center gap-2 cursor-pointer"
                >
                  <UserCheck className="w-3.5 h-3.5" />
                  <span>{currentUser ? currentUser.nombre : 'Perfil local'}</span>
                </button>
              )}
              <PWAInstallModal />
            </div>
          </aside>
        </div>
      )}

      {/* Unified Body: Persistent Desktop Navigation Sidebar + Integrated Main Canvas */}
      <div className="flex-1 mx-auto w-full max-w-[1440px] px-4 sm:px-6 py-5 flex gap-6 items-start">
        <aside className="hidden lg:flex w-64 shrink-0 flex-col gap-1 sticky top-20 bg-[#F6F7F9] dark:bg-[#181B22] border border-[#E4E7EC] dark:border-[#292D33] rounded-xl p-3">
          <div className="px-2.5 py-1.5 text-[11px] font-mono-tech uppercase tracking-wider text-[#667085] dark:text-[#949CA6]">
            Ecosistema Jurídico
          </div>
          {SIDEBAR_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigateTo(item.id)}
                className={`w-full px-3 py-2.5 rounded-lg text-xs font-medium flex items-center gap-2.5 transition cursor-pointer ${
                  active
                    ? 'bg-[#0A1F3D] dark:bg-white text-white dark:text-[#111318] font-semibold'
                    : 'text-[#475467] dark:text-[#C0C5CC] hover:bg-white dark:hover:bg-[#111318] hover:text-[#111318] dark:hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}

          <div className="mt-3 pt-3 border-t border-[#E4E7EC] dark:border-[#292D33] flex flex-col gap-2">
            <PWAInstallModal />
          </div>
        </aside>

        {/* Main Content Viewport */}
        <main className="flex-1 min-w-0 space-y-8">
          {activeSection === 'dashboard' && (
            <div className="space-y-8">
              {/* 1. Hero Institucional + Pilares en el mismo marco */}
              <div className="rounded-2xl overflow-hidden border border-[#E4E7EC] dark:border-[#292D33]">
                <HeroSection onPlatformAction={handlePlatformAction} />
              </div>

              {/* 2. Panel Operativo Inmediato del Estudio Jurídico */}
              <section
                aria-label="Panel operativo del estudio jurídico"
                className="bg-[#F6F7F9] dark:bg-[#181B22] border border-[#E4E7EC] dark:border-[#292D33] rounded-2xl p-6 sm:p-8 space-y-6"
              >
                <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#E4E7EC] dark:border-[#292D33] pb-5">
                  <div>
                    <p className="text-xs font-mono-tech uppercase tracking-widest text-[#667085] dark:text-[#949CA6]">
                      Espacio Operativo Activo
                    </p>
                    <h2 className="font-serif-display text-2xl sm:text-3xl font-semibold tracking-tight mt-1">
                      Estimado{currentUser?.nombre ? `, ${currentUser.nombre}` : ','} · Resumen del Despacho
                    </h2>
                    <p className="text-xs sm:text-sm text-[#475467] dark:text-[#C0C5CC] mt-1 tabular-nums">
                      {expedientes.length} expedientes activos · {documents.length} documentos locales · acceso inmediato a herramientas jurídicas.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigateTo('modulos')}
                    className="self-start md:self-auto px-4 py-2 rounded-lg border border-[#E4E7EC] dark:border-[#292D33] bg-white dark:bg-[#111318] text-xs font-semibold hover:border-[#0A1F3D] dark:hover:border-[#C0C5CC] transition cursor-pointer inline-flex items-center gap-1.5"
                  >
                    <span>Explorar los 15 módulos</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* 4 Accesos Directos Operativos */}
                <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-4">
                  {[
                    {
                      title: 'LEXIA AI · Chat Jurídico',
                      desc: 'Consultas en 14 fueros paraguayos con historial y memoria por causa.',
                      target: 'chat' as WorkspaceSectionId,
                      highlight: true,
                    },
                    {
                      title: 'Calculadora Plazos 2026',
                      desc: 'Cómputo según Arts. 148-150 CPC excluyendo feriados judiciales CSJ.',
                      target: 'herramientas' as WorkspaceSectionId,
                    },
                    {
                      title: 'Visor y Análisis IA',
                      desc: 'Carga contratos o escritos y verifica integridad SHA-256.',
                      target: 'documentos' as WorkspaceSectionId,
                    },
                    {
                      title: 'Redactor Forense PY',
                      desc: 'Borradores procesales y contractuales sin datos inventados.',
                      target: 'redactor' as WorkspaceSectionId,
                    },
                  ].map((card) => (
                    <button
                      key={card.title}
                      type="button"
                      onClick={() => navigateTo(card.target)}
                      className={`text-left p-5 rounded-xl border transition cursor-pointer flex flex-col justify-between gap-3 ${
                        card.highlight
                          ? 'bg-[#0A1F3D] text-white border-[#0A1F3D]'
                          : 'bg-white dark:bg-[#111318] border-[#E4E7EC] dark:border-[#292D33] hover:border-[#0A1F3D] dark:hover:border-[#C0C5CC]'
                      }`}
                    >
                      <div>
                        <h3 className="font-serif-display text-xl font-semibold leading-snug">
                          {card.title}
                        </h3>
                        <p
                          className={`text-xs mt-2 leading-relaxed ${
                            card.highlight ? 'text-[#C0C5CC]' : 'text-[#475467] dark:text-[#C0C5CC]'
                          }`}
                        >
                          {card.desc}
                        </p>
                      </div>
                      <span className="text-xs font-semibold">Abrir herramienta →</span>
                    </button>
                  ))}
                </div>

                {/* Causas Registradas + Tareas del Estudio */}
                <div className="grid lg:grid-cols-[1.3fr_0.9fr] gap-5">
                  <div className="bg-white dark:bg-[#111318] rounded-xl border border-[#E4E7EC] dark:border-[#292D33] overflow-hidden">
                    <div className="p-4 sm:p-5 border-b border-[#E4E7EC] dark:border-[#292D33] flex items-center justify-between">
                      <h3 className="font-serif-display text-lg font-semibold">
                        Causas registradas · Memoria activa del expediente
                      </h3>
                      <button
                        type="button"
                        onClick={() => navigateTo('expedientes')}
                        className="text-xs font-semibold underline underline-offset-4 cursor-pointer"
                      >
                        Administrar
                      </button>
                    </div>
                    <div className="divide-y divide-[#E4E7EC] dark:divide-[#292D33]">
                      {expedientes.slice(0, 4).map((exp) => (
                        <div
                          key={exp.id}
                          className="p-4 flex flex-wrap items-center justify-between gap-3"
                        >
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-mono-tech text-xs font-semibold text-[#0A1F3D] dark:text-white">
                                {exp.expediente}
                              </span>
                              <span className="text-xs font-semibold truncate">{exp.caratula}</span>
                            </div>
                            <div className="text-xs text-[#667085] dark:text-[#949CA6] mt-0.5 truncate">
                              {exp.juzgado} · {exp.fuero} · {exp.estado}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              setActiveExpedienteId(exp.id);
                              setMateria(exp.fuero);
                              navigateTo('chat');
                            }}
                            className="px-3 py-1.5 rounded-lg border border-[#E4E7EC] dark:border-[#292D33] text-xs font-semibold hover:border-[#0A1F3D] dark:hover:border-[#C0C5CC] cursor-pointer"
                          >
                            Abrir en Chat →
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="bg-white dark:bg-[#111318] rounded-xl border border-[#E4E7EC] dark:border-[#292D33] p-5 flex flex-col justify-between gap-4">
                    <div>
                      <div className="flex items-center justify-between mb-3">
                        <h3 className="font-serif-display text-lg font-semibold">
                          Tareas del Estudio
                        </h3>
                        <button
                          type="button"
                          onClick={() => navigateTo('expedientes')}
                          className="text-xs font-semibold underline underline-offset-4 cursor-pointer"
                        >
                          Ver todas
                        </button>
                      </div>
                      <div className="space-y-2">
                        {tasks.slice(0, 4).map((t) => (
                          <div
                            key={t.id}
                            className="p-3 rounded-lg bg-[#F6F7F9] dark:bg-[#181B22] border border-[#E4E7EC] dark:border-[#292D33] text-xs"
                          >
                            <div
                              className={
                                t.completada
                                  ? 'line-through text-[#667085] dark:text-[#949CA6]'
                                  : 'font-medium'
                              }
                            >
                              {t.titulo}
                            </div>
                            <div className="text-[11px] text-[#667085] dark:text-[#949CA6] mt-0.5">
                              {t.expedienteRef} · Vence: {t.vencimiento}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </section>

              {/* 3. Secciones Institucionales Integradas y Accionables */}
              <div className="rounded-2xl overflow-hidden border border-[#E4E7EC] dark:border-[#292D33]">
                <ArchitectureSection onOpenSection={navigateTo} />
                <ModulesSection onOpenSection={navigateTo} />
                <LexiaAISection onPlatformAction={handlePlatformAction} />
                <SpecialtiesAndLibrarySection
                  onOpenLibrary={() => navigateTo('biblioteca')}
                  onSelectSpecialty={handleSpecialtyClick}
                />
              </div>

              {/* 4. Herramientas Interactivas Directas en el Portal */}
              <CalculadoraPlazos2026 />
              <ContactRealtimeSection />
              <FAQFuncional onOpenChatWithQuery={(q) => openChatWithQuery(q)} />

              {/* 5. Seguridad, Stack y Planes Unificados */}
              <div className="rounded-2xl overflow-hidden border border-[#E4E7EC] dark:border-[#292D33]">
                <SecurityAndTechSection />
                <PlansAndAccessSection onPlatformAction={handlePlatformAction} />
              </div>
            </div>
          )}

          {activeSection === 'chat' && (
            <ChatJuridicoView
              materia={materia}
              onChangeMateria={setMateria}
              expedientes={expedientes}
              activeExpedienteId={activeExpedienteId}
              onSelectExpedienteId={setActiveExpedienteId}
              pendingQuery={pendingChatQuery}
              onClearPendingQuery={() => setPendingChatQuery(null)}
              onNavigateSection={navigateTo}
              onBackToHome={() => navigateTo('dashboard')}
            />
          )}

          {activeSection === 'investigacion' && (
            <InvestigacionView
              onOpenChatQuery={(q, m) => openChatWithQuery(q, m)}
              onNavigateSection={navigateTo}
              onBackToHome={() => navigateTo('dashboard')}
            />
          )}

          {activeSection === 'biblioteca' && (
            <BibliotecaView
              onOpenChatQuery={(q, m) => openChatWithQuery(q, m)}
              onBackToHome={() => navigateTo('dashboard')}
            />
          )}

          {activeSection === 'documentos' && (
            <DocumentosView
              documents={documents}
              onAddDocument={(doc) => setDocuments((prev) => [doc, ...prev])}
              expedientes={expedientes}
              onOpenChatWithDocQuery={(q, m) => openChatWithQuery(q, m)}
              onBackToHome={() => navigateTo('dashboard')}
            />
          )}

          {activeSection === 'redactor' && (
            <RedactorView
              fields={redactorFields}
              onChangeFields={setRedactorFields}
              onSendCaseToChat={(q, m) => openChatWithQuery(q, m)}
              onBackToHome={() => navigateTo('dashboard')}
            />
          )}

          {activeSection === 'expedientes' && (
            <ExpedientesView
              expedientes={expedientes}
              onSaveExpedientes={setExpedientes}
              clientes={clientes}
              onSaveClientes={setClientes}
              tasks={tasks}
              onSaveTasks={setTasks}
              onOpenCaseInChat={(exp) => {
                setActiveExpedienteId(exp.id);
                setMateria(exp.fuero);
                navigateTo('chat');
              }}
              onOpenCaseInRedactor={(exp) => {
                setRedactorFields((prev) => ({
                  ...prev,
                  materia: exp.fuero,
                  juzgado: exp.juzgado,
                  hechos: `Causa ${exp.expediente} (${exp.caratula}). ${exp.notasMemoria}`,
                }));
                navigateTo('redactor');
              }}
              onBackToHome={() => navigateTo('dashboard')}
            />
          )}

          {activeSection === 'herramientas' && (
            <HerramientasView
              onApplyLiquidationToRedactor={(montoGs, resumen) => {
                setRedactorFields((prev) => ({
                  ...prev,
                  docType: 'Demanda Laboral por Despido',
                  materia: 'Laboral',
                  montoGs,
                  hechos: resumen,
                }));
                navigateTo('redactor');
              }}
              onBackToHome={() => navigateTo('dashboard')}
            />
          )}

          {activeSection === 'automatizaciones' && (
            <AutomatizacionesView
              rules={automations}
              onToggleRule={(id) =>
                setAutomations((prev) =>
                  prev.map((r) => (r.id === id ? { ...r, activa: !r.activa } : r))
                )
              }
              onBackToHome={() => navigateTo('dashboard')}
            />
          )}

          {activeSection === 'modulos' && (
            <ModulosDirectoryView
              onNavigateSection={navigateTo}
              onBackToHome={() => navigateTo('dashboard')}
            />
          )}

          {activeSection === 'configuracion' && (
            <ConfiguracionView
              theme={theme}
              onToggleTheme={onToggleTheme || (() => {})}
              currentUser={currentUser}
              onOpenAuthModal={onOpenAuthModal || (() => {})}
              onLogout={onLogout || (() => {})}
              onBackToHome={() => navigateTo('dashboard')}
            />
          )}
        </main>
      </div>

      {/* Footer Único Institucional + Sede Asunción + Reloj Oficial Paraguay */}
      <InstitutionalFooter onOpenWorkspace={navigateTo} />
    </div>
  );
}
