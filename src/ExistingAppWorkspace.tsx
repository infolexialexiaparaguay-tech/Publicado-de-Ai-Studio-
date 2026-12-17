import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Briefcase,
  Calculator,
  ClipboardCheck,
  Cpu,
  FileSearch,
  Home,
  LayoutGrid,
  Lock,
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
import { OFFICIAL_LOGOS } from './data/institutionalContent';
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
import { AgentesYGobernanzaView } from './components/workspace/AgentesYGobernanzaView';
import { CentroAuditoriaView } from './components/workspace/CentroAuditoriaView';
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
import { persistenceService } from './services/persistence';

interface ExistingAppWorkspaceProps {
  activeSection?: WorkspaceSectionId;
  onSelectSection?: (section: WorkspaceSectionId) => void;
  theme?: 'light' | 'dark';
  onToggleTheme?: () => void;
  currentUser?: UserSession | null;
  onOpenAuthModal?: () => void;
  onLogout?: () => void;
}

interface SidebarGroup {
  group: string;
  items: Array<{
    id: WorkspaceSectionId;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }>;
}

const SIDEBAR_GROUPS: SidebarGroup[] = [
  {
    group: 'Panorama',
    items: [
      { id: 'dashboard', label: 'Inicio & Ecosistema', icon: Home },
      { id: 'modulos', label: 'Los 15 Módulos', icon: LayoutGrid },
    ],
  },
  {
    group: 'IA y Conocimiento',
    items: [
      { id: 'chat', label: 'LEXIA AI · Chat Jurídico', icon: Sparkles },
      { id: 'investigacion', label: 'Jurisprudencia y Academia', icon: Scale },
      { id: 'biblioteca', label: 'Biblioteca Normativa', icon: BookOpen },
    ],
  },
  {
    group: 'Documentos y Redacción',
    items: [
      { id: 'documentos', label: 'Documentos y SHA-256', icon: FileSearch },
      { id: 'redactor', label: 'Redactor Forense', icon: PenTool },
    ],
  },
  {
    group: 'Gestión Jurídica',
    items: [
      { id: 'expedientes', label: 'Expedientes y CRM', icon: Briefcase },
      { id: 'herramientas', label: 'Plazos 2026 y Liquidación', icon: Calculator },
    ],
  },
  {
    group: 'Automatización y Control',
    items: [
      { id: 'agentes', label: 'Ecosistema Multiagente (54)', icon: Cpu },
      { id: 'automatizaciones', label: 'Automatizaciones', icon: Workflow },
      { id: 'configuracion', label: 'Seguridad e Integraciones', icon: Settings },
      { id: 'audit', label: 'Auditoría (/audit)', icon: ClipboardCheck },
    ],
  },
];

const HEADER_NAV_ITEMS: Array<{ id: WorkspaceSectionId; label: string }> = [
  { id: 'dashboard', label: 'Inicio' },
  { id: 'modulos', label: 'Ecosistema' },
  { id: 'chat', label: 'LEXIA AI' },
  { id: 'biblioteca', label: 'Biblioteca' },
  { id: 'expedientes', label: 'Expedientes' },
];

function mapSpecialtyToMateria(specialtyName: string): string {
  const lower = specialtyName.toLowerCase();
  if (lower.includes('laboral')) return 'Laboral';
  if (lower.includes('penal')) return 'Penal';
  if (lower.includes('administrativo')) return 'Contencioso Administrativo';
  if (lower.includes('electoral')) return 'Electoral';
  if (lower.includes('constitucional')) return 'Constitucional';
  if (lower.includes('niñez')) return 'Niñez';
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
  const [homeToolTab, setHomeToolTab] = useState<'plazos' | 'contacto' | 'faq'>('plazos');
  const [materia, setMateria] = useState<string>('Laboral');
  const [pendingChatQuery, setPendingChatQuery] = useState<string | null>(null);
  const [activeExpedienteId, setActiveExpedienteId] = useState<string | null>(null);

  const [expedientes, setExpedientes] = useState<CaseRecord[]>([]);
  const [clientes, setClientes] = useState<ClientRecord[]>([]);
  const [tasks, setTasks] = useState<StudyTask[]>([]);
  const [documents, setDocuments] = useState<StoredDocumentRecord[]>([]);
  const [automations, setAutomations] = useState<AutomationRule[]>(INITIAL_AUTOMATIONS);

  const hydratedTenantRef = useRef<string | null>(null);
  const currentTenantKey = currentUser?.tenantId || currentUser?.email || null;

  const [redactorFields, setRedactorFields] = useState<RedactorDraftFields>(() => ({
    docType: 'Demanda Laboral por Despido',
    materia: 'Laboral',
    abogado: currentUser?.nombre || '',
    matricula:
      currentUser?.matricula && currentUser.matricula !== 'Sin matrícula registrada'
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
    if (currentUser) {
      setRedactorFields((prev) => ({
        ...prev,
        abogado: prev.abogado || currentUser.nombre || '',
        matricula:
          prev.matricula ||
          (currentUser.matricula && currentUser.matricula !== 'Sin matrícula registrada'
            ? currentUser.matricula
            : ''),
      }));
    }
  }, [currentUser]);

  useEffect(() => {
    if (!currentTenantKey) {
      hydratedTenantRef.current = null;
      setExpedientes([]);
      setClientes([]);
      setTasks([]);
      setDocuments([]);
      setAutomations(INITIAL_AUTOMATIONS);
      return;
    }

    let active = true;
    hydratedTenantRef.current = null;
    void Promise.all([
      persistenceService.hydrate<CaseRecord[]>('expedientes'),
      persistenceService.hydrate<ClientRecord[]>('clientes'),
      persistenceService.hydrate<StudyTask[]>('tasks'),
      persistenceService.hydrate<StoredDocumentRecord[]>('documents'),
      persistenceService.hydrate<AutomationRule[]>('automations'),
    ]).then(([remExp, remCli, remTsk, remDocs, remAuto]) => {
      if (!active) return;
      setExpedientes(Array.isArray(remExp) ? remExp : []);
      setClientes(Array.isArray(remCli) ? remCli : []);
      setTasks(Array.isArray(remTsk) ? remTsk : []);
      setDocuments(Array.isArray(remDocs) ? remDocs : []);
      setAutomations(Array.isArray(remAuto) ? remAuto : INITIAL_AUTOMATIONS);
      hydratedTenantRef.current = currentTenantKey;
    });
    return () => {
      active = false;
    };
  }, [currentTenantKey]);

  useEffect(() => {
    if (currentTenantKey && hydratedTenantRef.current === currentTenantKey) {
      void persistenceService.write('expedientes', expedientes);
    }
  }, [expedientes, currentTenantKey]);

  useEffect(() => {
    if (currentTenantKey && hydratedTenantRef.current === currentTenantKey) {
      void persistenceService.write('clientes', clientes);
    }
  }, [clientes, currentTenantKey]);

  useEffect(() => {
    if (currentTenantKey && hydratedTenantRef.current === currentTenantKey) {
      void persistenceService.write('tasks', tasks);
    }
  }, [tasks, currentTenantKey]);

  useEffect(() => {
    if (currentTenantKey && hydratedTenantRef.current === currentTenantKey) {
      void persistenceService.write('documents', documents);
    }
  }, [documents, currentTenantKey]);

  useEffect(() => {
    if (currentTenantKey && hydratedTenantRef.current === currentTenantKey) {
      void persistenceService.write('automations', automations);
    }
  }, [automations, currentTenantKey]);

  const handleLoadDemoFixtures = () => {
    setExpedientes((prev) => (prev.length === 0 ? INITIAL_EXPEDIENTES : prev));
    setClientes((prev) => (prev.length === 0 ? INITIAL_CLIENTES : prev));
    setTasks((prev) => (prev.length === 0 ? INITIAL_TASKS : prev));
  };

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

  const logoSrc = OFFICIAL_LOGOS.official;

  return (
    <div
      className="min-h-screen w-full bg-[var(--bg)] text-[var(--text)] flex flex-col overflow-x-hidden transition-colors"
      style={{ paddingTop: 'var(--safe-area-inset-top)' }}
    >
      {/* Top Navbar (3-zone enterprise contract; scrolls cleanly on mobile, sticky on desktop) */}
      <header className="lg:sticky top-0 z-40 border-b border-[var(--border)] bg-[var(--surface)]/95 backdrop-blur-md transition-colors">
        <div className="mx-auto max-w-[1440px] px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          {/* Zone 1: Mobile drawer trigger + Official Dual-Theme Logo & Wordmark */}
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setMobileDrawerOpen(true)}
              aria-label="Abrir menú del ecosistema"
              className="lg:hidden h-10 w-10 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] flex items-center justify-center shrink-0 cursor-pointer"
            >
              <Menu className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => navigateTo('dashboard')}
              className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2F5FFF] rounded-xl"
            >
              <div className="h-10 w-10 rounded-xl overflow-hidden border border-[#D6B25E]/35 bg-[#05070F] shrink-0 flex items-center justify-center p-0.5">
                <img
                  src={logoSrc}
                  alt="LexIAParaguay"
                  className="h-full w-full object-contain"
                />
              </div>
              <div className="leading-none">
                <span className="font-serif-display text-lg sm:text-xl font-semibold tracking-tight text-[var(--text)] block">
                  LexIAParaguay
                </span>
                <span className="hidden sm:block text-[10px] font-mono-tech uppercase tracking-widest text-[var(--text-3)] mt-0.5">
                  Inteligencia Jurídica
                </span>
              </div>
            </button>
          </div>

          {/* Zone 2: 5 concise single-line navigation links */}
          <nav
            aria-label="Navegación principal"
            className="hidden xl:flex items-center gap-6 text-sm font-medium text-[var(--text-2)]"
          >
            {HEADER_NAV_ITEMS.map((item) => {
              const active = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigateTo(item.id)}
                  className={`whitespace-nowrap shrink-0 py-1.5 transition-colors cursor-pointer relative ${
                    active
                      ? 'text-[var(--text)] font-semibold'
                      : 'hover:text-[var(--text)]'
                  }`}
                >
                  {item.label}
                  {active && (
                    <span
                      aria-hidden="true"
                      className="absolute left-0 right-0 -bottom-0.5 h-[2px] rounded-full bg-[#2F5FFF] dark:bg-[#D6B25E]"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Theme Toggle + Account + Primary CTA */}
          <div className="flex items-center gap-2 shrink-0">
            {onToggleTheme && (
              <button
                type="button"
                onClick={onToggleTheme}
                aria-label={theme === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
                className="h-10 w-10 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] flex items-center justify-center text-[var(--text-2)] hover:text-[var(--text)] hover:border-[var(--border-2)] transition cursor-pointer"
              >
                {theme === 'dark' ? <Sun className="w-4 h-4 text-[#E7C878]" /> : <Moon className="w-4 h-4" />}
              </button>
            )}

            {onOpenAuthModal && (
              <button
                type="button"
                onClick={onOpenAuthModal}
                className="hidden sm:inline-flex h-10 px-3.5 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] text-xs font-medium text-[var(--text)] items-center gap-1.5 hover:border-[var(--border-2)] transition cursor-pointer whitespace-nowrap shrink-0"
              >
                <UserCheck className="w-3.5 h-3.5 lex-gold-text" aria-hidden="true" />
                <span className="max-w-[145px] truncate">
                  {currentUser ? currentUser.nombre : 'Iniciar Sesión'}
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={() => navigateTo(activeSection === 'chat' ? 'dashboard' : 'chat')}
              className="h-10 px-4 rounded-xl bg-[#0B1020] dark:bg-[#D6B25E] text-[#F8FAFC] dark:text-[#05070F] text-xs font-semibold inline-flex items-center gap-1.5 hover:opacity-90 transition cursor-pointer whitespace-nowrap shrink-0 shadow-sm"
            >
              <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{activeSection === 'chat' ? 'Inicio' : 'Iniciar Consulta'}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Slide-Over Navigation Drawer */}
      {mobileDrawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/65 backdrop-blur-xs"
            onClick={() => setMobileDrawerOpen(false)}
          />
          <aside className="relative z-10 w-76 max-w-[86vw] bg-[var(--surface)] border-r border-[var(--border)] h-full p-4 flex flex-col justify-between overflow-y-auto">
            <div>
              <div className="flex items-center justify-between border-b border-[var(--border)] pb-3.5 mb-3">
                <div className="flex items-center gap-2.5">
                  <div className="h-9 w-9 rounded-lg overflow-hidden border border-[#D6B25E]/35 bg-[#05070F] p-0.5">
                    <img src={logoSrc} alt="LexIAParaguay" className="h-full w-full object-contain" />
                  </div>
                  <span className="font-serif-display text-lg font-semibold text-[var(--text)]">
                    LexIAParaguay
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setMobileDrawerOpen(false)}
                  aria-label="Cerrar menú lateral"
                  className="w-10 h-10 rounded-xl bg-[var(--surface-2)] flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <nav className="space-y-4">
                {SIDEBAR_GROUPS.map((grp) => (
                  <div key={grp.group} className="space-y-1">
                    <div className="px-3 text-[10.5px] font-mono-tech uppercase tracking-wider text-[var(--text-3)]">
                      {grp.group}
                    </div>
                    {grp.items.map((item) => {
                      const Icon = item.icon;
                      const active = activeSection === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => navigateTo(item.id)}
                          className={`w-full px-3 min-h-[42px] py-2 rounded-xl text-xs font-medium flex items-center gap-2.5 transition cursor-pointer ${
                            active
                              ? 'bg-[#0B1020] dark:bg-[#D6B25E] text-white dark:text-[#05070F] font-semibold'
                              : 'text-[var(--text-2)] hover:bg-[var(--surface-2)] hover:text-[var(--text)]'
                          }`}
                        >
                          <Icon className="w-4 h-4 shrink-0" />
                          <span className="truncate">{item.label}</span>
                        </button>
                      );
                    })}
                  </div>
                ))}
              </nav>
            </div>

            <div className="pt-4 mt-4 border-t border-[var(--border)] space-y-2.5">
              {onOpenAuthModal && (
                <button
                  type="button"
                  onClick={() => {
                    setMobileDrawerOpen(false);
                    onOpenAuthModal();
                  }}
                  className="w-full px-3 min-h-[42px] rounded-xl border border-[var(--border)] text-xs font-medium flex items-center justify-center gap-2 cursor-pointer"
                >
                  <UserCheck className="w-3.5 h-3.5 lex-gold-text" />
                  <span>{currentUser ? currentUser.nombre : 'Iniciar Sesión'}</span>
                </button>
              )}
              <PWAInstallModal />
            </div>
          </aside>
        </div>
      )}

      {/* Unified Body: Enterprise Grouped Sidebar + Integrated Canvas */}
      <div className="flex-1 mx-auto w-full max-w-[1440px] px-4 sm:px-6 py-5 flex gap-6 items-start">
        <aside className="hidden lg:flex w-64 shrink-0 flex-col gap-4 sticky top-20 lex-card rounded-[24px] p-3.5">
          {SIDEBAR_GROUPS.map((grp) => (
            <div key={grp.group} className="space-y-1">
              <div className="px-2.5 py-1 text-[10.5px] font-mono-tech uppercase tracking-wider text-[var(--text-3)]">
                {grp.group}
              </div>
              {grp.items.map((item) => {
                const Icon = item.icon;
                const active = activeSection === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => navigateTo(item.id)}
                    className={`w-full px-3 py-2 min-h-[38px] rounded-xl text-xs font-medium flex items-center gap-2.5 transition cursor-pointer ${
                      active
                        ? 'bg-[#0B1020] dark:bg-[#111827] text-white dark:text-[#E7C878] border border-transparent dark:border-[#D6B25E]/35 font-semibold shadow-sm'
                        : 'text-[var(--text-2)] hover:bg-[var(--surface-2)] hover:text-[var(--text)]'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </div>
          ))}

          <div className="pt-3 border-t border-[var(--border)] flex flex-col gap-2">
            <PWAInstallModal />
          </div>
        </aside>

        {/* Main Content Viewport */}
        <main className="flex-1 min-w-0 space-y-8 pb-6">
          {!currentUser &&
            (activeSection === 'chat' ||
              activeSection === 'documentos' ||
              activeSection === 'redactor' ||
              activeSection === 'expedientes' ||
              activeSection === 'agentes') && (
              <div className="lex-card rounded-[24px] p-5 border border-[#D6B25E]/50 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-start gap-3">
                  <div className="w-9 h-9 rounded-xl bg-[#0B1020] text-[#E7C878] flex items-center justify-center shrink-0">
                    <Lock className="w-4 h-4" aria-hidden="true" />
                  </div>
                  <div>
                    <div className="text-sm font-semibold text-[var(--text)]">
                      Sesión autenticada requerida para operar este módulo
                    </div>
                    <p className="text-xs text-[var(--text-2)] mt-0.5 leading-relaxed">
                      Para proteger el aislamiento multi-tenant de tus expedientes, documentos OCR y consultas IA, inicia sesión o registra tu estudio jurídico.
                    </p>
                  </div>
                </div>
                {onOpenAuthModal && (
                  <button
                    type="button"
                    onClick={onOpenAuthModal}
                    className="px-4 py-2.5 min-h-[40px] rounded-xl bg-[#0B1020] dark:bg-[#D6B25E] text-white dark:text-[#05070F] text-xs font-semibold hover:opacity-90 transition cursor-pointer whitespace-nowrap shrink-0"
                  >
                    Iniciar Sesión / Crear Estudio
                  </button>
                )}
              </div>
            )}

          {activeSection === 'dashboard' && (
            <div className="space-y-8">
              {/* 1. Hero + Capacidades Centrales */}
              <div className="rounded-[28px] overflow-hidden border border-[var(--border)] shadow-[var(--shadow-lg)]">
                <HeroSection
                  onPlatformAction={handlePlatformAction}
                  onOpenSection={navigateTo}
                  onOpenChatWithQuery={openChatWithQuery}
                />
              </div>

              {/* 2. Panel Operativo Inmediato del Despacho */}
              <section
                aria-label="Panel operativo del estudio jurídico"
                className="lex-card rounded-[28px] p-6 sm:p-8 space-y-6"
              >
                <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[var(--border)] pb-5">
                  <div>
                    <p className="text-xs font-mono-tech uppercase tracking-[0.18em] lex-gold-text">
                      Espacio Operativo Activo
                    </p>
                    <h2 className="font-serif-display text-2xl sm:text-3xl font-semibold tracking-tight text-[var(--text)] mt-1">
                      Resumen del Despacho
                      {currentUser?.tenantName
                        ? ` · ${currentUser.tenantName}`
                        : currentUser?.nombre
                          ? ` · ${currentUser.nombre}`
                          : ''}
                    </h2>
                    <p className="text-xs sm:text-sm text-[var(--text-2)] mt-1 tabular-nums">
                      {currentUser
                        ? `${expedientes.length} expedientes registrados · ${documents.length} documentos en carpeta · herramientas jurídicas listas.`
                        : 'Inicia sesión o registra tu estudio para almacenar expedientes reales, documentos OCR e historial aislado.'}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2 self-start md:self-auto">
                    <button
                      type="button"
                      onClick={() => navigateTo('agentes')}
                      className="px-4 py-2.5 min-h-[40px] rounded-xl bg-[#0B1020] dark:bg-[#D6B25E] text-white dark:text-[#05070F] text-xs font-semibold hover:opacity-90 transition cursor-pointer inline-flex items-center gap-1.5"
                    >
                      <Cpu className="w-3.5 h-3.5" />
                      <span>54 Agentes y Control (#157)</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => navigateTo('modulos')}
                      className="px-4 py-2.5 min-h-[40px] rounded-xl border border-[var(--border)] bg-[var(--surface-2)] text-xs font-semibold text-[var(--text)] hover:border-[var(--border-2)] transition cursor-pointer inline-flex items-center gap-1.5"
                    >
                      <span>Explorar los 15 módulos</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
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
                      className={`text-left p-5 rounded-2xl border transition-all cursor-pointer flex flex-col justify-between gap-3 hover:-translate-y-0.5 ${
                        card.highlight
                          ? 'bg-[#05070F] text-[#F8FAFC] border-[#D6B25E]/40 shadow-lg'
                          : 'bg-[var(--surface-2)] border-[var(--border)] hover:border-[var(--border-2)] text-[var(--text)]'
                      }`}
                    >
                      <div>
                        <h3 className="font-serif-display text-xl font-semibold leading-snug">
                          {card.title}
                        </h3>
                        <p
                          className={`text-xs mt-2 leading-relaxed ${
                            card.highlight ? 'text-[#CBD5E1]' : 'text-[var(--text-2)]'
                          }`}
                        >
                          {card.desc}
                        </p>
                      </div>
                      <span
                        className={`text-xs font-semibold ${
                          card.highlight ? 'text-[#E7C878]' : 'text-[#2F5FFF] dark:text-[#E7C878]'
                        }`}
                      >
                        Abrir herramienta →
                      </span>
                    </button>
                  ))}
                </div>

                {/* Causas Registradas + Tareas del Estudio */}
                <div className="grid lg:grid-cols-[1.3fr_0.9fr] gap-5">
                  <div className="bg-[var(--surface-2)] rounded-2xl border border-[var(--border)] overflow-hidden">
                    <div className="p-4 sm:p-5 border-b border-[var(--border)] flex items-center justify-between">
                      <h3 className="font-serif-display text-lg font-semibold text-[var(--text)]">
                        Causas registradas · Memoria activa del expediente
                      </h3>
                      <button
                        type="button"
                        onClick={() => navigateTo('expedientes')}
                        className="text-xs font-semibold text-[#2F5FFF] dark:text-[#E7C878] hover:underline underline-offset-4 cursor-pointer"
                      >
                        Administrar
                      </button>
                    </div>
                    <div className="divide-y divide-[var(--border)]">
                      {expedientes.length === 0 ? (
                        <div className="p-6 text-xs text-[var(--text-2)] space-y-3">
                          <p>
                            {currentUser
                              ? 'Tu estudio aún no tiene expedientes cargados.'
                              : 'Inicia sesión para gestionar los expedientes privados de tu estudio.'}
                          </p>
                          <div className="flex flex-wrap gap-2">
                            {currentUser ? (
                              <>
                                <button
                                  type="button"
                                  onClick={() => navigateTo('expedientes')}
                                  className="px-3.5 py-2 rounded-xl bg-[#0B1020] dark:bg-[#D6B25E] text-white dark:text-[#05070F] text-xs font-semibold cursor-pointer"
                                >
                                  Crear primer expediente
                                </button>
                                <button
                                  type="button"
                                  onClick={handleLoadDemoFixtures}
                                  className="px-3.5 py-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-xs font-medium text-[var(--text)] cursor-pointer"
                                >
                                  Cargar ejemplos demostrativos
                                </button>
                              </>
                            ) : (
                              onOpenAuthModal && (
                                <button
                                  type="button"
                                  onClick={onOpenAuthModal}
                                  className="px-3.5 py-2 rounded-xl bg-[#0B1020] dark:bg-[#D6B25E] text-white dark:text-[#05070F] text-xs font-semibold cursor-pointer"
                                >
                                  Iniciar Sesión / Crear Estudio →
                                </button>
                              )
                            )}
                          </div>
                        </div>
                      ) : (
                        expedientes.slice(0, 4).map((exp) => (
                          <div
                            key={exp.id}
                            className="p-4 flex flex-wrap items-center justify-between gap-3"
                          >
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="font-mono-tech text-xs font-semibold lex-gold-text">
                                  {exp.expediente}
                                </span>
                                <span className="text-xs font-semibold text-[var(--text)] truncate">
                                  {exp.caratula}
                                </span>
                              </div>
                              <div className="text-xs text-[var(--text-3)] mt-0.5 truncate">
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
                              className="px-3.5 py-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-xs font-semibold text-[var(--text)] hover:border-[#2F5FFF] dark:hover:border-[#D6B25E] transition cursor-pointer"
                            >
                              Abrir en Chat →
                            </button>
                          </div>
                        ))
                      )}
                    </div>
                  </div>

                  <div className="bg-[var(--surface-2)] rounded-2xl border border-[var(--border)] p-5 flex flex-col justify-between gap-4">
                    <div>
                      <div className="flex items-center justify-between mb-3">
                        <h3 className="font-serif-display text-lg font-semibold text-[var(--text)]">
                          Tareas del Estudio
                        </h3>
                        <button
                          type="button"
                          onClick={() => navigateTo('expedientes')}
                          className="text-xs font-semibold text-[#2F5FFF] dark:text-[#E7C878] hover:underline underline-offset-4 cursor-pointer"
                        >
                          Ver todas
                        </button>
                      </div>
                      <div className="space-y-2">
                        {tasks.length === 0 ? (
                          <div className="p-3 rounded-xl bg-[var(--surface)] border border-[var(--border)] text-xs text-[var(--text-3)]">
                            {currentUser
                              ? 'Sin diligencias pendientes registradas en este estudio.'
                              : 'Inicia sesión para ver y asignar tareas del estudio.'}
                          </div>
                        ) : (
                          tasks.slice(0, 4).map((t) => (
                            <div
                              key={t.id}
                              className="p-3 rounded-xl bg-[var(--surface)] border border-[var(--border)] text-xs"
                            >
                              <div
                                className={
                                  t.completada
                                    ? 'line-through text-[var(--text-3)]'
                                    : 'font-medium text-[var(--text)]'
                                }
                              >
                                {t.titulo}
                              </div>
                              <div className="text-[11px] text-[var(--text-3)] mt-0.5">
                                {t.expedienteRef} · Vence: {t.vencimiento}
                              </div>
                            </div>
                          ))
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </section>

              {/* 3. Módulos Destacados, Ecosistema Completo (15 módulos) & Arquitectura */}
              <div className="rounded-[28px] overflow-hidden border border-[var(--border)] shadow-[var(--shadow)]">
                <ModulesSection onOpenSection={navigateTo} />
                <ArchitectureSection onOpenSection={navigateTo} />
                <LexiaAISection onPlatformAction={handlePlatformAction} />
                <SpecialtiesAndLibrarySection
                  onOpenLibrary={() => navigateTo('biblioteca')}
                  onSelectSpecialty={handleSpecialtyClick}
                />
              </div>

              {/* 4. Centro Interactivo Compacto por Pestañas (Plazos 2026 / Contacto Tiempo Real / FAQ) */}
              <section
                aria-label="Herramientas interactivas del despacho"
                className="space-y-4"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-mono-tech uppercase tracking-[0.18em] lex-gold-text">
                      Utilidades Inmediatas
                    </p>
                    <h2 className="font-serif-display text-2xl sm:text-3xl font-semibold text-[var(--text)]">
                      Herramientas Procesales y Atención Directa
                    </h2>
                  </div>

                  <div
                    role="tablist"
                    aria-label="Herramientas del despacho"
                    className="inline-flex flex-wrap gap-1 p-1.5 rounded-2xl bg-[var(--surface)] border border-[var(--border)]"
                  >
                    {[
                      { id: 'plazos', label: 'Plazos 2026' },
                      { id: 'contacto', label: 'Contacto Tiempo Real' },
                      { id: 'faq', label: 'Preguntas Frecuentes' },
                    ].map((tab) => {
                      const active = homeToolTab === tab.id;
                      return (
                        <button
                          key={tab.id}
                          role="tab"
                          aria-selected={active}
                          type="button"
                          onClick={() => setHomeToolTab(tab.id as typeof homeToolTab)}
                          className={`px-3.5 py-2 min-h-[38px] rounded-xl text-xs font-semibold transition cursor-pointer whitespace-nowrap shrink-0 ${
                            active
                              ? 'bg-[#0B1020] dark:bg-[#D6B25E] text-white dark:text-[#05070F]'
                              : 'text-[var(--text-2)] hover:text-[var(--text)]'
                          }`}
                        >
                          {tab.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {homeToolTab === 'plazos' && <CalculadoraPlazos2026 />}
                {homeToolTab === 'contacto' && <ContactRealtimeSection />}
                {homeToolTab === 'faq' && (
                  <FAQFuncional onOpenChatWithQuery={(q) => openChatWithQuery(q)} />
                )}
              </section>

              {/* 5. Casos de Uso, Seguridad, Stack y Planes */}
              <div className="rounded-[28px] overflow-hidden border border-[var(--border)] shadow-[var(--shadow)]">
                <PlansAndAccessSection
                  onPlatformAction={handlePlatformAction}
                  onOpenSection={navigateTo}
                />
                <SecurityAndTechSection />
              </div>
            </div>
          )}

          {activeSection === 'chat' && (
            <ChatJuridicoView
              tenantKey={currentTenantKey}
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
              onAddTasksBatch={(newTasks) => setTasks((prev) => [...newTasks, ...prev])}
              onLoadDemoFixtures={currentUser ? handleLoadDemoFixtures : undefined}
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

          {activeSection === 'agentes' && (
            <AgentesYGobernanzaView
              currentUser={currentUser}
              onAddClient={(cli) => setClientes((prev) => [cli, ...prev])}
              onAddTasksBatch={(newTasks) => setTasks((prev) => [...newTasks, ...prev])}
              onNavigateSection={navigateTo}
              onOpenChatWithQuery={(q, m) => openChatWithQuery(q, m)}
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
              workspaceRecords={{ expedientes, clientes, tasks, documents, automations, theme }}
              onNavigateSection={navigateTo}
              onBackToHome={() => navigateTo('dashboard')}
            />
          )}

          {activeSection === 'audit' && (
            <CentroAuditoriaView
              onNavigateSection={navigateTo}
              onRunInChat={(q, m) => openChatWithQuery(q, m)}
              onBackToHome={() => navigateTo('dashboard')}
            />
          )}
        </main>
      </div>

      {/* Android-first Mobile Bottom Navigation Bar (56px height <= 8.5% viewport, >=44px targets) */}
      <nav
        aria-label="Navegación móvil rápida"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 h-14 border-t border-[var(--border)] bg-[var(--surface)]/95 backdrop-blur-md grid grid-cols-5 px-1"
        style={{ paddingBottom: 'var(--safe-area-inset-bottom)' }}
      >
        {[
          { id: 'dashboard' as WorkspaceSectionId, label: 'Inicio', icon: Home },
          { id: 'chat' as WorkspaceSectionId, label: 'LEXIA AI', icon: Sparkles },
          { id: 'modulos' as WorkspaceSectionId, label: 'Módulos', icon: LayoutGrid },
          { id: 'expedientes' as WorkspaceSectionId, label: 'Causas', icon: Briefcase },
        ].map((item) => {
          const Icon = item.icon;
          const active = activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => navigateTo(item.id)}
              className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium transition-colors cursor-pointer ${
                active ? 'text-[#2F5FFF] dark:text-[#E7C878] font-semibold' : 'text-[var(--text-3)]'
              }`}
            >
              <Icon className="w-4 h-4" aria-hidden="true" />
              <span>{item.label}</span>
            </button>
          );
        })}

        <button
          type="button"
          onClick={() => setMobileDrawerOpen(true)}
          className="min-h-[44px] flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium text-[var(--text-3)] cursor-pointer"
        >
          <Menu className="w-4 h-4" aria-hidden="true" />
          <span>Más</span>
        </button>
      </nav>

      {/* Footer Único Institucional + Sede Asunción + Reloj Oficial Paraguay */}
      <InstitutionalFooter theme={theme} onOpenWorkspace={navigateTo} />
    </div>
  );
}
