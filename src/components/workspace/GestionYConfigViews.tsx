import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Briefcase,
  Building2,
  CheckCircle2,
  Plus,
  RefreshCw,
  ShieldCheck,
  Trash2,
  Users,
  Workflow,
} from 'lucide-react';
import { CalculadoraPlazos2026 } from '../CalculadoraPlazos2026';
import { ContactRealtimeSection } from '../ContactRealtimeSection';
import { PWAInstallModal } from '../PWAInstallModal';
import type { UserSession } from '../AccesoUsuarioModal';
import { SecurityAndTechSection } from '../institutional/SecurityAndTechSection';
import { buildApiEndpoint, INTEGRATION_CONFIG, type WorkspaceSectionId } from '../../config/integration';
import { MATERIAS } from '../../data/legalData';
import {
  ARCHITECTURAL_MEDIA,
  PLATFORM_MODULES,
  type ModuleCategory,
} from '../../data/institutionalContent';
import { WorkspaceVisualHeader } from './WorkspaceVisualHeader';
import type {
  AutomationRule,
  CaseRecord,
  ClientRecord,
  PanelStatusResponse,
  StudyTask,
} from './workspaceTypes';

/* ============================================================================
   EXPEDIENTES, CLIENTES CRM Y ESTUDIO JURIDICO (Módulos 05, 06, 12)
   ============================================================================ */
interface ExpedientesViewProps {
  expedientes: CaseRecord[];
  onSaveExpedientes: (next: CaseRecord[]) => void;
  clientes: ClientRecord[];
  onSaveClientes: (next: ClientRecord[]) => void;
  tasks: StudyTask[];
  onSaveTasks: (next: StudyTask[]) => void;
  onOpenCaseInChat: (exp: CaseRecord) => void;
  onOpenCaseInRedactor: (exp: CaseRecord) => void;
  onBackToHome?: () => void;
}

export const ExpedientesView: React.FC<ExpedientesViewProps> = ({
  expedientes,
  onSaveExpedientes,
  clientes,
  onSaveClientes,
  tasks,
  onSaveTasks,
  onOpenCaseInChat,
  onOpenCaseInRedactor,
  onBackToHome,
}) => {
  const [subTab, setSubTab] = useState<'expedientes' | 'clientes' | 'estudio'>('expedientes');

  const [newExp, setNewExp] = useState({
    expediente: '',
    caratula: '',
    juzgado: '',
    fuero: 'Civil',
    notasMemoria: '',
  });

  const [newClient, setNewClient] = useState({
    nombre: '',
    documento: '',
    telefono: '',
    email: '',
    tipo: 'Persona Física' as ClientRecord['tipo'],
  });

  const [newTask, setNewTask] = useState({
    titulo: '',
    responsable: '',
    expedienteRef: expedientes[0]?.expediente || '',
    vencimiento: '',
  });

  const handleAddExpediente = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newExp.caratula.trim()) return;
    const item: CaseRecord = {
      id: `exp-${Date.now()}`,
      expediente:
        newExp.expediente.trim() ||
        `EXP-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 900)}`,
      caratula: newExp.caratula.trim(),
      juzgado: newExp.juzgado.trim() || 'Juzgado de Turno',
      fuero: newExp.fuero,
      estado: 'En trámite',
      notasMemoria: newExp.notasMemoria.trim() || 'Sin notas adicionales.',
    };
    onSaveExpedientes([item, ...expedientes]);
    setNewExp({ expediente: '', caratula: '', juzgado: '', fuero: 'Civil', notasMemoria: '' });
  };

  const handleAddClient = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newClient.nombre.trim()) return;
    const item: ClientRecord = {
      id: `cli-${Date.now()}`,
      nombre: newClient.nombre.trim(),
      documento: newClient.documento.trim() || '[COMPLETAR]',
      telefono: newClient.telefono.trim() || '[COMPLETAR]',
      email: newClient.email.trim() || '[COMPLETAR]',
      tipo: newClient.tipo,
    };
    onSaveClientes([item, ...clientes]);
    setNewClient({ nombre: '', documento: '', telefono: '', email: '', tipo: 'Persona Física' });
  };

  const handleAddTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTask.titulo.trim()) return;
    const item: StudyTask = {
      id: `tsk-${Date.now()}`,
      titulo: newTask.titulo.trim(),
      responsable: newTask.responsable.trim() || 'Abogado responsable',
      expedienteRef: newTask.expedienteRef || 'General',
      vencimiento: newTask.vencimiento || 'Sin fecha',
      completada: false,
    };
    onSaveTasks([item, ...tasks]);
    setNewTask({
      titulo: '',
      responsable: '',
      expedienteRef: expedientes[0]?.expediente || '',
      vencimiento: '',
    });
  };

  return (
    <div className="space-y-6">
      <WorkspaceVisualHeader
        eyebrow="Módulos 05, 06 y 12 · Motor de Gestión Jurídica"
        title="Expedientes, Clientes CRM y Operación del Estudio"
        description="Centraliza carátulas, juzgados, partes vinculadas, memoria por causa y tareas operativas conectadas directamente con LEXIA AI y el Redactor Forense."
        image={ARCHITECTURAL_MEDIA.tribunalSala}
        imageAlt="Sala judicial y gestión de causas en Paraguay"
        onBackToHome={onBackToHome}
      />

      {/* Sub-navigation */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: 'expedientes', label: `Expedientes (${expedientes.length})`, icon: Briefcase },
          { id: 'clientes', label: `Clientes y CRM (${clientes.length})`, icon: Users },
          { id: 'estudio', label: `Tareas del Estudio (${tasks.length})`, icon: Building2 },
        ].map((t) => {
          const Icon = t.icon;
          const active = subTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubTab(t.id as typeof subTab)}
              className={`px-4 py-2.5 rounded-lg text-xs font-semibold border transition inline-flex items-center gap-2 cursor-pointer ${
                active
                  ? 'bg-[#0A1F3D] dark:bg-white text-white dark:text-[#111318] border-[#0A1F3D] dark:border-white'
                  : 'bg-white dark:bg-[#111318] border-[#E4E7EC] dark:border-[#292D33] text-[#475467] dark:text-[#C0C5CC] hover:text-[#111318] dark:hover:text-white'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* EXPEDIENTES */}
      {subTab === 'expedientes' && (
        <div className="grid lg:grid-cols-[0.9fr_1.3fr] gap-5">
          <form
            onSubmit={handleAddExpediente}
            className="bg-white dark:bg-[#111318] rounded-xl border border-[#E4E7EC] dark:border-[#292D33] p-5 space-y-3"
          >
            <h3 className="font-serif-display text-xl font-semibold">Nuevo Expediente</h3>
            <input
              value={newExp.expediente}
              onChange={(e) => setNewExp({ ...newExp, expediente: e.target.value })}
              placeholder="N° de expediente (ej: EXP-2026-412)"
              className="w-full h-10 px-3 rounded-lg border border-[#E4E7EC] dark:border-[#292D33] bg-[#F6F7F9] dark:bg-[#181B22] text-xs text-[#111318] dark:text-white outline-none"
            />
            <input
              required
              value={newExp.caratula}
              onChange={(e) => setNewExp({ ...newExp, caratula: e.target.value })}
              placeholder="Carátula de la causa *"
              className="w-full h-10 px-3 rounded-lg border border-[#E4E7EC] dark:border-[#292D33] bg-[#F6F7F9] dark:bg-[#181B22] text-xs text-[#111318] dark:text-white outline-none"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                value={newExp.juzgado}
                onChange={(e) => setNewExp({ ...newExp, juzgado: e.target.value })}
                placeholder="Juzgado y Turno"
                className="h-10 px-3 rounded-lg border border-[#E4E7EC] dark:border-[#292D33] bg-[#F6F7F9] dark:bg-[#181B22] text-xs text-[#111318] dark:text-white outline-none"
              />
              <select
                value={newExp.fuero}
                onChange={(e) => setNewExp({ ...newExp, fuero: e.target.value })}
                className="h-10 px-3 rounded-lg border border-[#E4E7EC] dark:border-[#292D33] bg-[#F6F7F9] dark:bg-[#181B22] text-xs text-[#111318] dark:text-white outline-none cursor-pointer"
              >
                {MATERIAS.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.id}
                  </option>
                ))}
              </select>
            </div>
            <textarea
              rows={3}
              value={newExp.notasMemoria}
              onChange={(e) => setNewExp({ ...newExp, notasMemoria: e.target.value })}
              placeholder="Memoria jurídica del expediente (hechos clave, plazos, estrategia)..."
              className="w-full p-3 rounded-lg border border-[#E4E7EC] dark:border-[#292D33] bg-[#F6F7F9] dark:bg-[#181B22] text-xs text-[#111318] dark:text-white outline-none"
            />
            <button
              type="submit"
              className="w-full h-10 rounded-lg bg-[#0A1F3D] dark:bg-white text-white dark:text-[#111318] text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer hover:opacity-90 transition"
            >
              <Plus className="w-4 h-4" />
              <span>Registrar Expediente</span>
            </button>
          </form>

          <div className="space-y-3">
            {expedientes.map((exp) => (
              <div
                key={exp.id}
                className="bg-white dark:bg-[#111318] rounded-xl border border-[#E4E7EC] dark:border-[#292D33] p-5 space-y-2.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 flex-wrap text-xs text-[#667085] dark:text-[#949CA6]">
                    <span className="font-mono-tech font-semibold text-[#0A1F3D] dark:text-white">
                      {exp.expediente}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{exp.fuero}</span>
                    <span aria-hidden="true">·</span>
                    <span>{exp.estado}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onSaveExpedientes(expedientes.filter((x) => x.id !== exp.id))}
                    aria-label="Eliminar expediente"
                    className="text-[#667085] dark:text-[#949CA6] hover:text-red-500 p-1 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div>
                  <h4 className="font-serif-display text-lg font-semibold">{exp.caratula}</h4>
                  <p className="text-xs text-[#667085] dark:text-[#949CA6]">{exp.juzgado}</p>
                  <p className="text-xs sm:text-sm text-[#475467] dark:text-[#C0C5CC] mt-2 leading-relaxed">
                    {exp.notasMemoria}
                  </p>
                </div>

                <div className="pt-3 border-t border-[#E4E7EC] dark:border-[#292D33] flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => onOpenCaseInChat(exp)}
                    className="px-3.5 py-1.5 rounded-lg bg-[#0A1F3D] dark:bg-white text-white dark:text-[#111318] text-xs font-semibold cursor-pointer"
                  >
                    Consultar en Chat con memoria →
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenCaseInRedactor(exp)}
                    className="px-3.5 py-1.5 rounded-lg border border-[#E4E7EC] dark:border-[#292D33] text-xs font-medium hover:border-[#0A1F3D] dark:hover:border-[#C0C5CC] cursor-pointer"
                  >
                    Redactar escrito
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* CLIENTES */}
      {subTab === 'clientes' && (
        <div className="grid lg:grid-cols-[0.9fr_1.3fr] gap-5">
          <form
            onSubmit={handleAddClient}
            className="bg-white dark:bg-[#111318] rounded-xl border border-[#E4E7EC] dark:border-[#292D33] p-5 space-y-3"
          >
            <h3 className="font-serif-display text-xl font-semibold">Nuevo Cliente / Parte</h3>
            <input
              required
              value={newClient.nombre}
              onChange={(e) => setNewClient({ ...newClient, nombre: e.target.value })}
              placeholder="Nombre o Razón Social *"
              className="w-full h-10 px-3 rounded-lg border border-[#E4E7EC] dark:border-[#292D33] bg-[#F6F7F9] dark:bg-[#181B22] text-xs text-[#111318] dark:text-white outline-none"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                value={newClient.documento}
                onChange={(e) => setNewClient({ ...newClient, documento: e.target.value })}
                placeholder="CI o RUC"
                className="h-10 px-3 rounded-lg border border-[#E4E7EC] dark:border-[#292D33] bg-[#F6F7F9] dark:bg-[#181B22] text-xs text-[#111318] dark:text-white outline-none"
              />
              <select
                value={newClient.tipo}
                onChange={(e) =>
                  setNewClient({ ...newClient, tipo: e.target.value as ClientRecord['tipo'] })
                }
                className="h-10 px-3 rounded-lg border border-[#E4E7EC] dark:border-[#292D33] bg-[#F6F7F9] dark:bg-[#181B22] text-xs text-[#111318] dark:text-white outline-none cursor-pointer"
              >
                <option value="Persona Física">Persona Física</option>
                <option value="Persona Jurídica">Persona Jurídica</option>
              </select>
            </div>
            <input
              value={newClient.telefono}
              onChange={(e) => setNewClient({ ...newClient, telefono: e.target.value })}
              placeholder="Teléfono / WhatsApp"
              className="w-full h-10 px-3 rounded-lg border border-[#E4E7EC] dark:border-[#292D33] bg-[#F6F7F9] dark:bg-[#181B22] text-xs text-[#111318] dark:text-white outline-none"
            />
            <input
              value={newClient.email}
              onChange={(e) => setNewClient({ ...newClient, email: e.target.value })}
              placeholder="Correo electrónico"
              className="w-full h-10 px-3 rounded-lg border border-[#E4E7EC] dark:border-[#292D33] bg-[#F6F7F9] dark:bg-[#181B22] text-xs text-[#111318] dark:text-white outline-none"
            />
            <button
              type="submit"
              className="w-full h-10 rounded-lg bg-[#0A1F3D] dark:bg-white text-white dark:text-[#111318] text-xs font-semibold cursor-pointer hover:opacity-90 transition"
            >
              Guardar Cliente
            </button>
          </form>

          <div className="grid sm:grid-cols-2 gap-3">
            {clientes.map((cli) => (
              <div
                key={cli.id}
                className="bg-white dark:bg-[#111318] rounded-xl border border-[#E4E7EC] dark:border-[#292D33] p-4 flex flex-col justify-between gap-2"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-mono-tech text-[#667085] dark:text-[#949CA6]">
                      {cli.tipo}
                    </span>
                    <button
                      type="button"
                      onClick={() => onSaveClientes(clientes.filter((x) => x.id !== cli.id))}
                      aria-label="Eliminar cliente"
                      className="text-[#667085] dark:text-[#949CA6] hover:text-red-500 p-1 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <h4 className="font-serif-display text-lg font-semibold mt-1">{cli.nombre}</h4>
                  <div className="text-xs text-[#475467] dark:text-[#C0C5CC] mt-1.5 space-y-0.5 font-mono-tech">
                    <div>Doc: {cli.documento}</div>
                    <div>Tel: {cli.telefono}</div>
                    <div className="truncate">Email: {cli.email}</div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAREAS ESTUDIO JURIDICO */}
      {subTab === 'estudio' && (
        <div className="grid lg:grid-cols-[0.9fr_1.3fr] gap-5">
          <form
            onSubmit={handleAddTask}
            className="bg-white dark:bg-[#111318] rounded-xl border border-[#E4E7EC] dark:border-[#292D33] p-5 space-y-3"
          >
            <h3 className="font-serif-display text-xl font-semibold">Nueva Tarea del Estudio</h3>
            <input
              required
              value={newTask.titulo}
              onChange={(e) => setNewTask({ ...newTask, titulo: e.target.value })}
              placeholder="Descripción de la diligencia *"
              className="w-full h-10 px-3 rounded-lg border border-[#E4E7EC] dark:border-[#292D33] bg-[#F6F7F9] dark:bg-[#181B22] text-xs text-[#111318] dark:text-white outline-none"
            />
            <input
              value={newTask.responsable}
              onChange={(e) => setNewTask({ ...newTask, responsable: e.target.value })}
              placeholder="Responsable asignado"
              className="w-full h-10 px-3 rounded-lg border border-[#E4E7EC] dark:border-[#292D33] bg-[#F6F7F9] dark:bg-[#181B22] text-xs text-[#111318] dark:text-white outline-none"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                value={newTask.expedienteRef}
                onChange={(e) => setNewTask({ ...newTask, expedienteRef: e.target.value })}
                placeholder="Expediente"
                className="h-10 px-3 rounded-lg border border-[#E4E7EC] dark:border-[#292D33] bg-[#F6F7F9] dark:bg-[#181B22] text-xs text-[#111318] dark:text-white outline-none"
              />
              <input
                type="date"
                value={newTask.vencimiento}
                onChange={(e) => setNewTask({ ...newTask, vencimiento: e.target.value })}
                className="h-10 px-3 rounded-lg border border-[#E4E7EC] dark:border-[#292D33] bg-[#F6F7F9] dark:bg-[#181B22] text-xs text-[#111318] dark:text-white outline-none"
              />
            </div>
            <button
              type="submit"
              className="w-full h-10 rounded-lg bg-[#0A1F3D] dark:bg-white text-white dark:text-[#111318] text-xs font-semibold cursor-pointer hover:opacity-90 transition"
            >
              Asignar Tarea
            </button>
          </form>

          <div className="space-y-2.5">
            {tasks.map((task) => (
              <div
                key={task.id}
                className="bg-white dark:bg-[#111318] rounded-xl border border-[#E4E7EC] dark:border-[#292D33] p-4 flex items-center justify-between gap-3"
              >
                <label className="flex items-start gap-3 cursor-pointer flex-1 min-w-0">
                  <input
                    type="checkbox"
                    checked={task.completada}
                    onChange={() =>
                      onSaveTasks(
                        tasks.map((t) =>
                          t.id === task.id ? { ...t, completada: !t.completada } : t
                        )
                      )
                    }
                    className="mt-1 w-4 h-4 rounded"
                  />
                  <div className="min-w-0">
                    <div
                      className={`text-sm font-medium ${
                        task.completada ? 'line-through text-[#667085] dark:text-[#949CA6]' : ''
                      }`}
                    >
                      {task.titulo}
                    </div>
                    <div className="text-xs text-[#667085] dark:text-[#949CA6] mt-0.5">
                      {task.responsable} · {task.expedienteRef} · Vence: {task.vencimiento}
                    </div>
                  </div>
                </label>
                <button
                  type="button"
                  onClick={() => onSaveTasks(tasks.filter((t) => t.id !== task.id))}
                  aria-label="Eliminar tarea"
                  className="text-[#667085] dark:text-[#949CA6] hover:text-red-500 p-1 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

/* ============================================================================
   HERRAMIENTAS JURIDICAS: PLAZOS 2026 + CALCULADORA LABORAL GS. (Módulos 07, 10)
   ============================================================================ */
interface HerramientasViewProps {
  onApplyLiquidationToRedactor: (montoGs: string, resumenHechos: string) => void;
  onBackToHome?: () => void;
}

export const HerramientasView: React.FC<HerramientasViewProps> = ({
  onApplyLiquidationToRedactor,
  onBackToHome,
}) => {
  const [subTab, setSubTab] = useState<'plazos' | 'liquidacion'>('plazos');
  const [calcData, setCalcData] = useState({
    salario: 3500000,
    anos: 3,
    meses: 6,
    causa: 'sin' as 'sin' | 'con',
    preavisoPagado: false,
  });

  const calcResults = useMemo(() => {
    const s = Math.max(0, calcData.salario || 0);
    const totalMeses = calcData.anos * 12 + calcData.meses;
    const preavisoDias = totalMeses < 12 ? 30 : totalMeses < 60 ? 45 : totalMeses < 120 ? 60 : 90;
    const preavisoMonto = calcData.preavisoPagado ? 0 : (s / 30) * preavisoDias;
    const anosComputables = calcData.anos + (calcData.meses > 6 ? 1 : 0);
    const indemnizacion =
      calcData.causa === 'sin' ? (s / 30) * 15 * Math.max(1, anosComputables) : 0;
    const aguinaldo = (s * (calcData.meses + 1)) / 12;
    const diasVacaciones = calcData.anos < 5 ? 12 : calcData.anos < 10 ? 18 : 30;
    const vacaciones = (s / 30) * diasVacaciones * (calcData.meses / 12);
    const total = preavisoMonto + indemnizacion + aguinaldo + vacaciones;
    return { preavisoDias, preavisoMonto, indemnizacion, aguinaldo, vacaciones, total };
  }, [calcData]);

  const formatGs = (num: number) =>
    `${new Intl.NumberFormat('es-PY').format(Math.round(num))} Gs.`;

  return (
    <div className="space-y-6">
      <WorkspaceVisualHeader
        eyebrow="Módulos 07 y 10 · Cómputo y Liquidación"
        title="Plazos Judiciales 2026 y Calculadora Laboral"
        description="Cálculo de términos conforme al Código Procesal Civil con calendario CSJ 2026 y liquidación referencial en Guaraníes."
        image={ARCHITECTURAL_MEDIA.congresoNacional}
        imageAlt="Congreso Nacional de la República del Paraguay"
        onBackToHome={onBackToHome}
      />

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setSubTab('plazos')}
          className={`px-4 py-2.5 rounded-lg text-xs font-semibold border transition cursor-pointer ${
            subTab === 'plazos'
              ? 'bg-[#0A1F3D] dark:bg-white text-white dark:text-[#111318] border-[#0A1F3D] dark:border-white'
              : 'bg-white dark:bg-[#111318] border-[#E4E7EC] dark:border-[#292D33] text-[#475467] dark:text-[#C0C5CC]'
          }`}
        >
          Calculadora Plazos Procesales 2026
        </button>
        <button
          type="button"
          onClick={() => setSubTab('liquidacion')}
          className={`px-4 py-2.5 rounded-lg text-xs font-semibold border transition cursor-pointer ${
            subTab === 'liquidacion'
              ? 'bg-[#0A1F3D] dark:bg-white text-white dark:text-[#111318] border-[#0A1F3D] dark:border-white'
              : 'bg-white dark:bg-[#111318] border-[#E4E7EC] dark:border-[#292D33] text-[#475467] dark:text-[#C0C5CC]'
          }`}
        >
          Calculadora Liquidación Laboral (Gs.)
        </button>
      </div>

      {subTab === 'plazos' && (
        <div className="space-y-5">
          <CalculadoraPlazos2026 />
          <div className="bg-white dark:bg-[#111318] rounded-xl border border-[#E4E7EC] dark:border-[#292D33] p-5 sm:p-6">
            <h4 className="font-serif-display text-xl font-semibold mb-4">
              Reglas Procesales de Cómputo de Plazos (Arts. 148, 149 y 150 CPC Paraguayo)
            </h4>
            <div className="grid md:grid-cols-3 gap-4 text-xs sm:text-sm text-[#475467] dark:text-[#C0C5CC] leading-relaxed">
              <div className="p-4 rounded-xl bg-[#F6F7F9] dark:bg-[#181B22] border border-[#E4E7EC] dark:border-[#292D33]">
                <strong className="block text-[#111318] dark:text-white mb-1">
                  Art. 148 CPC · Inicio
                </strong>
                Los plazos corren desde el día siguiente hábil al de la notificación respectiva.
              </div>
              <div className="p-4 rounded-xl bg-[#F6F7F9] dark:bg-[#181B22] border border-[#E4E7EC] dark:border-[#292D33]">
                <strong className="block text-[#111318] dark:text-white mb-1">
                  Art. 149 CPC · Prórroga
                </strong>
                Si el último día fuere inhábil o feriado judicial, el vencimiento se prorroga al primer día hábil siguiente.
              </div>
              <div className="p-4 rounded-xl bg-[#F6F7F9] dark:bg-[#181B22] border border-[#E4E7EC] dark:border-[#292D33]">
                <strong className="block text-[#111318] dark:text-white mb-1">
                  Art. 150 CPC · Días Hábiles
                </strong>
                En plazos fijados por días se computan únicamente días hábiles judiciales salvo disposición contraria.
              </div>
            </div>
          </div>
        </div>
      )}

      {subTab === 'liquidacion' && (
        <div className="grid lg:grid-cols-[0.95fr_1.05fr] gap-5">
          <div className="bg-white dark:bg-[#111318] rounded-xl border border-[#E4E7EC] dark:border-[#292D33] p-5 sm:p-6 space-y-4">
            <div>
              <h3 className="font-serif-display text-2xl font-semibold">
                Liquidación Laboral Referencial · Paraguay
              </h3>
              <p className="text-xs text-[#475467] dark:text-[#C0C5CC] mt-1">
                Cálculo orientativo en Guaraníes conforme Código del Trabajo (Arts. 87, 91, 221 y 243).
              </p>
            </div>

            <label className="block">
              <span className="text-[11px] font-semibold uppercase tracking-wide text-[#667085] dark:text-[#949CA6]">
                Última remuneración mensual (Gs.)
              </span>
              <input
                type="number"
                value={calcData.salario}
                onChange={(e) => setCalcData({ ...calcData, salario: Number(e.target.value) })}
                className="mt-1 w-full h-11 px-3 rounded-lg border border-[#E4E7EC] dark:border-[#292D33] bg-[#F6F7F9] dark:bg-[#181B22] text-sm text-[#111318] dark:text-white font-mono-tech outline-none"
              />
            </label>

            <div className="grid grid-cols-2 gap-3">
              <label className="block">
                <span className="text-[11px] font-semibold uppercase tracking-wide text-[#667085] dark:text-[#949CA6]">
                  Años completos
                </span>
                <input
                  type="number"
                  min={0}
                  value={calcData.anos}
                  onChange={(e) =>
                    setCalcData({ ...calcData, anos: Math.max(0, Number(e.target.value)) })
                  }
                  className="mt-1 w-full h-11 px-3 rounded-lg border border-[#E4E7EC] dark:border-[#292D33] bg-[#F6F7F9] dark:bg-[#181B22] text-sm text-[#111318] dark:text-white outline-none"
                />
              </label>
              <label className="block">
                <span className="text-[11px] font-semibold uppercase tracking-wide text-[#667085] dark:text-[#949CA6]">
                  Meses adicionales
                </span>
                <input
                  type="number"
                  min={0}
                  max={11}
                  value={calcData.meses}
                  onChange={(e) =>
                    setCalcData({
                      ...calcData,
                      meses: Math.min(11, Math.max(0, Number(e.target.value))),
                    })
                  }
                  className="mt-1 w-full h-11 px-3 rounded-lg border border-[#E4E7EC] dark:border-[#292D33] bg-[#F6F7F9] dark:bg-[#181B22] text-sm text-[#111318] dark:text-white outline-none"
                />
              </label>
            </div>

            <div className="flex gap-2">
              {(['sin', 'con'] as const).map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setCalcData({ ...calcData, causa: c })}
                  className={`flex-1 h-10 rounded-lg border text-xs font-semibold cursor-pointer ${
                    calcData.causa === c
                      ? 'bg-[#0A1F3D] dark:bg-white text-white dark:text-[#111318] border-[#0A1F3D] dark:border-white'
                      : 'bg-[#F6F7F9] dark:bg-[#181B22] border-[#E4E7EC] dark:border-[#292D33] text-[#475467] dark:text-[#C0C5CC]'
                  }`}
                >
                  {c === 'sin' ? 'Despido sin causa' : 'Con causa justificada'}
                </button>
              ))}
            </div>

            <label className="flex items-center gap-2 text-xs cursor-pointer">
              <input
                type="checkbox"
                checked={calcData.preavisoPagado}
                onChange={(e) => setCalcData({ ...calcData, preavisoPagado: e.target.checked })}
                className="w-4 h-4 rounded"
              />
              <span>Preaviso ya otorgado o abonado</span>
            </label>
          </div>

          <div className="bg-[#0A1F3D] text-white rounded-xl p-5 sm:p-6 flex flex-col justify-between gap-4 border border-[#0A1F3D] dark:border-[#292D33]">
            <div className="space-y-3">
              <h4 className="font-serif-display text-xl font-semibold">
                Desglose estimado en Guaraníes
              </h4>
              {[
                {
                  label: `Preaviso (${calcResults.preavisoDias} días)`,
                  val: calcResults.preavisoMonto,
                  ref: 'Art. 87 CT',
                },
                { label: 'Indemnización por despido', val: calcResults.indemnizacion, ref: 'Art. 91 CT' },
                { label: 'Aguinaldo proporcional', val: calcResults.aguinaldo, ref: 'Art. 243 CT' },
                { label: 'Vacaciones proporcionales', val: calcResults.vacaciones, ref: 'Art. 221 CT' },
              ].map((row) => (
                <div
                  key={row.label}
                  className="flex items-center justify-between p-3 rounded-lg bg-white/5 border border-white/10"
                >
                  <div>
                    <div className="text-xs font-medium">{row.label}</div>
                    <div className="text-[11px] font-mono-tech text-[#C0C5CC]">{row.ref}</div>
                  </div>
                  <div className="font-mono-tech tabular-nums font-bold text-sm">
                    {formatGs(row.val)}
                  </div>
                </div>
              ))}

              <div className="flex items-center justify-between p-4 rounded-lg bg-white text-[#0A1F3D]">
                <div className="font-bold text-sm">Total referencial</div>
                <div className="font-mono-tech tabular-nums font-bold text-base">
                  {formatGs(calcResults.total)}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() =>
                onApplyLiquidationToRedactor(
                  String(Math.round(calcResults.total)),
                  `Antigüedad de ${calcData.anos} años y ${calcData.meses} meses con última remuneración de ${formatGs(calcData.salario)}. Liquidación referencial estimada en ${formatGs(calcResults.total)} conforme Arts. 87, 91, 221 y 243 del Código del Trabajo.`
                )
              }
              className="w-full h-11 rounded-lg bg-white/15 hover:bg-white/25 border border-white/25 text-white text-xs font-semibold cursor-pointer transition"
            >
              Aplicar liquidación al Redactor Jurídico →
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

/* ============================================================================
   AUTOMATIZACIONES (Módulo 13)
   ============================================================================ */
interface AutomatizacionesViewProps {
  rules: AutomationRule[];
  onToggleRule: (id: string) => void;
  onBackToHome?: () => void;
}

export const AutomatizacionesView: React.FC<AutomatizacionesViewProps> = ({
  rules,
  onToggleRule,
  onBackToHome,
}) => {
  return (
    <div className="space-y-6">
      <WorkspaceVisualHeader
        eyebrow="Módulo 13 · Automatización Jurídica"
        title="Reglas de Alertas Procesales y Despacho en Tiempo Real"
        description="Orquestación de recordatorios de vencimientos, alertas sobre plazos CPC y recepción prioritaria de consultas."
        image={ARCHITECTURAL_MEDIA.despachoTecnologia}
        imageAlt="Automatización y coordinación del estudio jurídico"
        onBackToHome={onBackToHome}
      />

      <div className="bg-white dark:bg-[#111318] rounded-xl border border-[#E4E7EC] dark:border-[#292D33] p-5 sm:p-6 space-y-4">
        <div className="flex items-center gap-2.5 border-b border-[#E4E7EC] dark:border-[#292D33] pb-4">
          <Workflow className="w-5 h-5 text-[#0A1F3D] dark:text-[#C0C5CC]" />
          <h2 className="font-serif-display text-2xl font-semibold">
            Reglas de automatización configuradas
          </h2>
        </div>

        <div className="grid md:grid-cols-3 gap-4">
          {rules.map((rule) => (
            <div
              key={rule.id}
              className="p-4 rounded-xl bg-[#F6F7F9] dark:bg-[#181B22] border border-[#E4E7EC] dark:border-[#292D33] flex flex-col justify-between gap-3"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="text-[11px] font-mono-tech text-[#667085] dark:text-[#949CA6]">
                    {rule.alcance}
                  </span>
                  <input
                    type="checkbox"
                    checked={rule.activa}
                    onChange={() => onToggleRule(rule.id)}
                    aria-label={rule.nombre}
                    className="w-4 h-4 rounded cursor-pointer"
                  />
                </div>
                <h3 className="font-semibold text-sm">{rule.nombre}</h3>
                <p className="text-xs text-[#475467] dark:text-[#C0C5CC] mt-1.5 leading-relaxed">
                  {rule.descripcion}
                </p>
              </div>
              <div className="text-xs font-medium pt-2 border-t border-[#E4E7EC] dark:border-[#292D33]">
                Estado:{' '}
                <span
                  className={
                    rule.activa
                      ? 'text-emerald-700 dark:text-emerald-400'
                      : 'text-[#667085] dark:text-[#949CA6]'
                  }
                >
                  {rule.activa ? 'Activa en este navegador' : 'Pausada'}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      <ContactRealtimeSection />
    </div>
  );
};

/* ============================================================================
   DIRECTORIO DE LOS 15 MODULOS DENTRO DEL ESPACIO DE TRABAJO
   ============================================================================ */
interface ModulosDirectoryViewProps {
  onNavigateSection: (section: WorkspaceSectionId) => void;
  onBackToHome?: () => void;
}

export const ModulosDirectoryView: React.FC<ModulosDirectoryViewProps> = ({
  onNavigateSection,
  onBackToHome,
}) => {
  const [cat, setCat] = useState<ModuleCategory>('Todos');
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const categories: ModuleCategory[] = [
    'Todos',
    'IA y Conocimiento',
    'Documentos y Redacción',
    'Gestión y Seguridad',
  ];

  const filtered =
    cat === 'Todos' ? PLATFORM_MODULES : PLATFORM_MODULES.filter((m) => m.category === cat);

  return (
    <div className="space-y-6">
      <WorkspaceVisualHeader
        eyebrow="Arquitectura Modular · 15 Componentes"
        title="Los 15 Módulos Integrados de LexIAParaguay"
        description="Cada módulo responde a una fase concreta del ejercicio jurídico paraguayo y opera integrado dentro de esta plataforma."
        image={ARCHITECTURAL_MEDIA.palacioJusticia}
        imageAlt="Palacio de Justicia de Paraguay y arquitectura modular"
        onBackToHome={onBackToHome}
      />

      <div className="flex flex-wrap gap-1.5">
        {categories.map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => setCat(c)}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold border cursor-pointer transition ${
              cat === c
                ? 'bg-[#0A1F3D] dark:bg-white text-white dark:text-[#111318] border-[#0A1F3D] dark:border-white'
                : 'bg-white dark:bg-[#111318] border-[#E4E7EC] dark:border-[#292D33] text-[#475467] dark:text-[#C0C5CC]'
            }`}
          >
            {c}
          </button>
        ))}
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {filtered.map((mod) => {
          const showPhoto = mod.image && !failedImages[mod.number];
          return (
            <article
              key={mod.number}
              className="bg-white dark:bg-[#111318] rounded-xl border border-[#E4E7EC] dark:border-[#292D33] overflow-hidden flex flex-col justify-between transition hover:border-[#0A1F3D] dark:hover:border-[#C0C5CC]"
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

              <div className="p-5 sm:p-6 flex-1 flex flex-col justify-between gap-4">
                <div>
                  <div className="flex items-center justify-between text-xs text-[#667085] dark:text-[#949CA6] mb-2">
                    <span className="font-mono-tech tabular-nums">
                      {mod.number} · {mod.category}
                    </span>
                    <span
                      className={`font-medium ${
                        mod.operationalBadge === 'Operativo'
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : 'text-amber-700 dark:text-amber-400'
                      }`}
                    >
                      {mod.operationalBadge}
                    </span>
                  </div>
                  <h3 className="font-serif-display text-xl font-semibold text-[#111318] dark:text-white leading-snug">
                    {mod.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-[#475467] dark:text-[#C0C5CC] mt-2 leading-relaxed">
                    {mod.description}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => onNavigateSection(mod.workspaceTarget)}
                  className="w-full py-2.5 rounded-lg bg-[#0A1F3D] dark:bg-white text-white dark:text-[#111318] text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer hover:opacity-90 transition"
                >
                  <span>Abrir módulo</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
};

/* ============================================================================
   CONFIGURACION, SEGURIDAD E INTEGRACIONES REALES (Módulo 15)
   ============================================================================ */
interface ConfiguracionViewProps {
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  currentUser: UserSession | null;
  onOpenAuthModal: () => void;
  onLogout: () => void;
  onBackToHome?: () => void;
}

export const ConfiguracionView: React.FC<ConfiguracionViewProps> = ({
  theme,
  onToggleTheme,
  currentUser,
  onOpenAuthModal,
  onLogout,
  onBackToHome,
}) => {
  const [panelData, setPanelData] = useState<PanelStatusResponse | null>(null);
  const [loadingPanel, setLoadingPanel] = useState(false);
  const [panelError, setPanelError] = useState<string | null>(null);

  const loadPanelStatus = async () => {
    setLoadingPanel(true);
    setPanelError(null);
    try {
      const res = await fetch(buildApiEndpoint(INTEGRATION_CONFIG.ENDPOINTS.panel));
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = (await res.json()) as PanelStatusResponse;
      setPanelData(json);
    } catch (err: unknown) {
      setPanelError(
        err instanceof Error
          ? `No se pudo consultar /api/panel: ${err.message}`
          : 'No se pudo consultar el estado del servidor.'
      );
    } finally {
      setLoadingPanel(false);
    }
  };

  useEffect(() => {
    void loadPanelStatus();
  }, []);

  return (
    <div className="space-y-6">
      <WorkspaceVisualHeader
        eyebrow="Módulo 15 · Seguridad, Sesión e Infraestructura"
        title="Administración, Seguridad e Integraciones Reales"
        description="Gobierno de sesión local, diagnóstico en vivo del backend Node.js/Express, stack modular y controles institucionales de confidencialidad."
        image={ARCHITECTURAL_MEDIA.arquitecturaTech}
        imageAlt="Arquitectura e infraestructura de seguridad LexIAParaguay"
        onBackToHome={onBackToHome}
      />

      <div className="grid lg:grid-cols-2 gap-5">
        {/* Perfil de Sesión y Preferencias */}
        <div className="bg-white dark:bg-[#111318] rounded-xl border border-[#E4E7EC] dark:border-[#292D33] p-5 sm:p-6 space-y-4">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="w-5 h-5 text-[#0A1F3D] dark:text-[#C0C5CC]" />
            <div>
              <p className="text-[11px] font-mono-tech uppercase tracking-wider text-[#667085] dark:text-[#949CA6]">
                Perfil, Apariencia y PWA
              </p>
              <h2 className="font-serif-display text-2xl font-semibold">
                Sesión de Espacio de Trabajo
              </h2>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-[#F6F7F9] dark:bg-[#181B22] border border-[#E4E7EC] dark:border-[#292D33] text-xs space-y-1.5">
            {currentUser ? (
              <>
                <div className="font-semibold text-sm">{currentUser.nombre}</div>
                <div className="text-[#475467] dark:text-[#C0C5CC]">Rol: {currentUser.rol}</div>
                <div className="text-[#475467] dark:text-[#C0C5CC] font-mono-tech">
                  Matrícula: {currentUser.matricula}
                </div>
                <div className="text-[#475467] dark:text-[#C0C5CC]">Correo: {currentUser.email}</div>
                <div className="pt-2 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={onOpenAuthModal}
                    className="px-3.5 py-1.5 rounded-lg bg-[#0A1F3D] dark:bg-white text-white dark:text-[#111318] font-semibold cursor-pointer"
                  >
                    Editar perfil local
                  </button>
                  <button
                    type="button"
                    onClick={onLogout}
                    className="px-3.5 py-1.5 rounded-lg border border-[#E4E7EC] dark:border-[#292D33] text-[#475467] dark:text-[#C0C5CC] hover:text-red-500 cursor-pointer"
                  >
                    Cerrar sesión local
                  </button>
                </div>
              </>
            ) : (
              <div className="space-y-2">
                <p className="text-[#475467] dark:text-[#C0C5CC] leading-relaxed">
                  No hay un perfil profesional activo guardado en este navegador. Puedes operar de
                  forma directa o configurar tu perfil local para tus escritos.
                </p>
                <button
                  type="button"
                  onClick={onOpenAuthModal}
                  className="px-4 py-2 rounded-lg bg-[#0A1F3D] dark:bg-white text-white dark:text-[#111318] font-semibold cursor-pointer"
                >
                  Configurar perfil local →
                </button>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#E4E7EC] dark:border-[#292D33]">
            <button
              type="button"
              onClick={onToggleTheme}
              className="px-4 py-2 rounded-lg border border-[#E4E7EC] dark:border-[#292D33] bg-[#F6F7F9] dark:bg-[#181B22] text-xs font-semibold cursor-pointer"
            >
              Tema actual: {theme === 'dark' ? 'Modo Oscuro' : 'Modo Claro'} (Cambiar)
            </button>
            <PWAInstallModal />
          </div>
        </div>

        {/* Estado Real de Integraciones (/api/panel) */}
        <div className="bg-white dark:bg-[#111318] rounded-xl border border-[#E4E7EC] dark:border-[#292D33] p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-[11px] font-mono-tech uppercase tracking-wider text-[#667085] dark:text-[#949CA6]">
                Diagnóstico Real del Servidor (/api/panel)
              </p>
              <h2 className="font-serif-display text-2xl font-semibold">
                Integraciones y Variables de Entorno
              </h2>
            </div>
            <button
              type="button"
              onClick={() => void loadPanelStatus()}
              disabled={loadingPanel}
              className="p-2 rounded-lg border border-[#E4E7EC] dark:border-[#292D33] bg-[#F6F7F9] dark:bg-[#181B22] hover:border-[#0A1F3D] dark:hover:border-[#C0C5CC] cursor-pointer"
              aria-label="Actualizar diagnóstico"
            >
              <RefreshCw className={`w-4 h-4 ${loadingPanel ? 'animate-spin' : ''}`} />
            </button>
          </div>

          {panelError && (
            <div className="p-3 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-300 text-xs text-amber-900 dark:text-amber-100">
              {panelError}
            </div>
          )}

          {panelData && (
            <div className="space-y-3">
              <div className="p-3 rounded-lg bg-[#F6F7F9] dark:bg-[#181B22] border border-[#E4E7EC] dark:border-[#292D33] text-xs flex flex-wrap items-center justify-between gap-2">
                <span className="font-medium">
                  Modo de comunicación:{' '}
                  <span className="font-mono-tech font-semibold">
                    {INTEGRATION_CONFIG.API_URL
                      ? INTEGRATION_CONFIG.API_URL
                      : 'Rutas relativas (/api/* -> Express)'}
                  </span>
                </span>
                {panelData.backendMode && (
                  <span className="font-mono-tech text-[11px] px-2 py-0.5 rounded bg-white dark:bg-[#111318] border border-[#E4E7EC] dark:border-[#292D33]">
                    {panelData.backendMode}
                  </span>
                )}
              </div>

              <div className="grid sm:grid-cols-2 gap-2.5">
                {Object.entries(panelData.integrations).map(([key, info]) => (
                  <div
                    key={key}
                    className="p-3 rounded-lg bg-[#F6F7F9] dark:bg-[#181B22] border border-[#E4E7EC] dark:border-[#292D33] text-xs space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold capitalize">{key}</span>
                      {info.configured ? (
                        <span className="inline-flex items-center gap-1 text-[11px] text-emerald-700 dark:text-emerald-400 font-semibold">
                          <CheckCircle2 className="w-3 h-3" />
                          {info.status === 'operativo' ? 'Operativo' : 'Configurado'}
                        </span>
                      ) : info.status === 'opcional_no_utilizado' ? (
                        <span className="text-[11px] text-[#667085] dark:text-[#949CA6] font-medium">
                          Opcional (no requerido)
                        </span>
                      ) : (
                        <span className="text-[11px] text-amber-700 dark:text-amber-300 font-medium">
                          Pendiente de credenciales
                        </span>
                      )}
                    </div>
                    <div className="font-mono-tech text-[10.5px] text-[#667085] dark:text-[#949CA6]">
                      Vars: {info.envVars.join(', ')}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <p className="text-[11px] text-[#667085] dark:text-[#949CA6] leading-relaxed">
            Por seguridad, ninguna clave privada ni secreto del servidor se expone al navegador.
            VITE_API_URL y LEXIAPY_FASTAPI_BASE_URL son opcionales y permanecen vacías por defecto.
          </p>
        </div>
      </div>

      {/* Seguridad y Arquitectura Institucional Integrada */}
      <div className="rounded-xl overflow-hidden border border-[#E4E7EC] dark:border-[#292D33]">
        <SecurityAndTechSection />
      </div>
    </div>
  );
};
