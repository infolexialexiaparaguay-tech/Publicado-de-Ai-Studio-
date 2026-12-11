import React, { useEffect, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  FilePlus2,
  Paperclip,
  Plus,
  Send,
  ShieldAlert,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { MATERIAS } from '../../data/legalData';
import { ARCHITECTURAL_MEDIA, RAG_STEPS } from '../../data/institutionalContent';
import { buildApiEndpoint, INTEGRATION_CONFIG, type WorkspaceSectionId } from '../../config/integration';
import { WorkspaceVisualHeader } from './WorkspaceVisualHeader';
import type { CaseRecord, ChatConversation, ChatMessage } from './workspaceTypes';

interface ChatJuridicoViewProps {
  materia: string;
  onChangeMateria: (m: string) => void;
  expedientes: CaseRecord[];
  activeExpedienteId: string | null;
  onSelectExpedienteId: (id: string | null) => void;
  pendingQuery: string | null;
  onClearPendingQuery: () => void;
  onNavigateSection: (section: WorkspaceSectionId) => void;
  onBackToHome?: () => void;
}

const STORAGE_KEY = 'lexiaparaguay_chat_conversations_v1';

function createInitialConversation(materia: string): ChatConversation {
  return {
    id: `conv-${Date.now()}`,
    title: `Consulta ${materia}`,
    materia,
    updatedAt: new Date().toISOString(),
    messages: [],
  };
}

export const ChatJuridicoView: React.FC<ChatJuridicoViewProps> = ({
  materia,
  onChangeMateria,
  expedientes,
  activeExpedienteId,
  onSelectExpedienteId,
  pendingQuery,
  onClearPendingQuery,
  onNavigateSection,
  onBackToHome,
}) => {
  const [mode, setMode] = useState<'Fast' | 'Pro' | 'Research'>('Pro');
  const [isTemporaryMode, setIsTemporaryMode] = useState(false);
  const [showRagPanel, setShowRagPanel] = useState(false);
  const [selectedRagStep, setSelectedRagStep] = useState(0);

  const [conversations, setConversations] = useState<ChatConversation[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as ChatConversation[];
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {}
    return [createInitialConversation('Laboral')];
  });

  const [activeConvId, setActiveConvId] = useState<string>(() => conversations[0]?.id || '');
  const [tempMessages, setTempMessages] = useState<ChatMessage[]>([]);
  const [chatInput, setChatInput] = useState('');
  const [attachedDocName, setAttachedDocName] = useState<string | null>(null);
  const [attachedDocText, setAttachedDocText] = useState<string>('');
  const [isTyping, setIsTyping] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const chatEndRef = useRef<HTMLDivElement>(null);

  const activeConv =
    conversations.find((c) => c.id === activeConvId) || conversations[0] || createInitialConversation(materia);
  const currentMessages = isTemporaryMode ? tempMessages : activeConv.messages;
  const activeExpediente = expedientes.find((e) => e.id === activeExpedienteId) || null;

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(conversations.slice(0, 20)));
    } catch {}
  }, [conversations]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [currentMessages.length, isTyping]);

  const sendMessage = async (textOverride?: string) => {
    const query = (textOverride ?? chatInput).trim();
    if (!query || isTyping) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: query,
      materia,
    };

    const nextMessages = [...currentMessages, userMsg];

    if (isTemporaryMode) {
      setTempMessages(nextMessages);
    } else {
      setConversations((prev) =>
        prev.map((c) =>
          c.id === activeConv.id
            ? {
                ...c,
                materia,
                title: c.messages.length === 0 ? query.slice(0, 42) : c.title,
                updatedAt: new Date().toISOString(),
                messages: nextMessages,
              }
            : c
        )
      );
    }

    if (!textOverride) setChatInput('');
    setIsTyping(true);

    const expedienteContext = activeExpediente
      ? `Expediente: ${activeExpediente.expediente} | Carátula: ${activeExpediente.caratula} | Juzgado: ${activeExpediente.juzgado} | Fuero: ${activeExpediente.fuero} | Estado: ${activeExpediente.estado} | Notas: ${activeExpediente.notasMemoria}`
      : '';

    try {
      const response = await fetch(buildApiEndpoint(INTEGRATION_CONFIG.ENDPOINTS.chat), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: nextMessages.filter((m) => !m.isError),
          materia,
          mode,
          documentContext: attachedDocText,
          expedienteContext,
        }),
      });

      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        const errMsg =
          data?.error ||
          `No se pudo completar la consulta en el servidor (HTTP ${response.status}).`;
        throw new Error(errMsg);
      }

      const aiMsg: ChatMessage = {
        id: `a-${Date.now()}`,
        role: 'ai',
        text: data.text,
        citation: data.citation,
        materia: data.materia || materia,
        modelUsed: data.modelUsed,
      };

      if (isTemporaryMode) {
        setTempMessages((prev) => [...prev, aiMsg]);
      } else {
        setConversations((prev) =>
          prev.map((c) =>
            c.id === activeConv.id
              ? { ...c, updatedAt: new Date().toISOString(), messages: [...nextMessages, aiMsg] }
              : c
          )
        );
      }
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : 'Error de conexión con el servicio de IA jurídica.';

      const errorMsg: ChatMessage = {
        id: `err-${Date.now()}`,
        role: 'ai',
        isError: true,
        materia,
        text: `No fue posible obtener respuesta del motor de IA en este momento: ${message}\n\nPuedes verificar la configuración de GEMINI_API_KEY en Seguridad e Integraciones o consultar directamente los códigos vigentes indexados en la Biblioteca Normativa.`,
      };

      if (isTemporaryMode) {
        setTempMessages((prev) => [...prev, errorMsg]);
      } else {
        setConversations((prev) =>
          prev.map((c) =>
            c.id === activeConv.id
              ? { ...c, updatedAt: new Date().toISOString(), messages: [...nextMessages, errorMsg] }
              : c
          )
        );
      }
    } finally {
      setIsTyping(false);
    }
  };

  useEffect(() => {
    if (pendingQuery && pendingQuery.trim()) {
      const q = pendingQuery;
      onClearPendingQuery();
      if (q.startsWith('__RESEARCH__:')) {
        setMode('Research');
        void sendMessage(q.replace('__RESEARCH__:', '').trim());
      } else {
        void sendMessage(q);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingQuery]);

  const handleNewChat = () => {
    setIsTemporaryMode(false);
    const created = createInitialConversation(materia);
    setConversations((prev) => [created, ...prev]);
    setActiveConvId(created.id);
  };

  const handleDeleteConversation = (id: string) => {
    setConversations((prev) => {
      const filtered = prev.filter((c) => c.id !== id);
      if (filtered.length === 0) {
        const fresh = createInitialConversation(materia);
        setActiveConvId(fresh.id);
        return [fresh];
      }
      if (activeConvId === id) {
        setActiveConvId(filtered[0].id);
      }
      return filtered;
    });
  };

  const handleAttachFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const printableRatio =
        text.length > 0 ? text.replace(/[^\x20-\x7E\u00C0-\u024F\n\r\t]/g, '').length / text.length : 0;
      if (!text.trim() || printableRatio < 0.65) {
        setAttachedDocName(`${file.name} (archivo binario: pega el texto en Redactor o Visor para mejor lectura)`);
        setAttachedDocText(`Archivo adjunto: ${file.name} (${file.size} bytes). Contenido binario no legible directamente en texto plano.`);
      } else {
        setAttachedDocName(file.name);
        setAttachedDocText(text.slice(0, 10000));
      }
    } catch {
      setAttachedDocName(file.name);
      setAttachedDocText('');
    }
  };

  const handleExportConversation = () => {
    const lines = [
      `LEXIAPARAGUAY - HISTORIAL DE CONSULTA JURÍDICA`,
      `Materia: ${materia} | Modo: ${mode}`,
      `Fecha exportación: ${new Date().toLocaleString('es-PY')}`,
      `--------------------------------------------------`,
      ...currentMessages.map(
        (m) => `[${m.role === 'user' ? 'CONSULTA' : 'LEXIA AI'}]\n${m.text}\n`
      ),
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `LexIAParaguay_${materia.replace(/\s+/g, '_')}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCopyText = (id: string, text: string) => {
    navigator.clipboard?.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1800);
  };

  const activeRagStep = RAG_STEPS[selectedRagStep];

  return (
    <div className="space-y-5">
      {/* Encabezado Fotográfico Institucional */}
      <WorkspaceVisualHeader
        eyebrow="Módulo 01 · Núcleo Inteligente"
        title="LEXIA AI · Asistencia Jurídica Especializada"
        description="Diálogo técnico sobre legislación y jurisprudencia paraguaya con trazabilidad normativa, contexto documental y memoria por expediente."
        image={ARCHITECTURAL_MEDIA.despachoTecnologia}
        imageAlt="Despacho jurídico tecnológico LEXIA AI"
        onBackToHome={onBackToHome}
        actions={
          <button
            type="button"
            onClick={() => setShowRagPanel((prev) => !prev)}
            className="inline-flex items-center gap-2 px-4 py-2 min-h-[40px] rounded-lg border border-[#C0C5CC]/50 bg-[#0A1F3D]/80 text-white text-xs font-semibold hover:bg-[#0A1F3D] hover:border-white transition-colors cursor-pointer"
          >
            <span>Arquitectura RAG (8 etapas)</span>
            {showRagPanel ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>
        }
      />

      {/* Panel Desplegable Institucional de 8 Etapas RAG */}
      {showRagPanel && (
        <div className="rounded-xl bg-[#0A1F3D] text-white border border-[#292D33] p-5 sm:p-6 space-y-5">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-white/15 pb-4">
            <div>
              <p className="text-xs font-mono-tech uppercase tracking-wider text-[#C0C5CC]">
                Sistema RAG Jurídico y Compromiso de Trazabilidad
              </p>
              <h2 className="font-serif-display text-2xl font-semibold mt-0.5">
                Proceso de razonamiento en 8 etapas
              </h2>
            </div>
            <p className="text-xs text-[#C0C5CC] max-w-md">
              LEXIA AI reconoce expresamente cuando carece de fuentes verificables y no sustituye el criterio profesional del abogado.
            </p>
          </div>

          <div className="grid lg:grid-cols-12 gap-5 items-start">
            <div className="lg:col-span-7 grid sm:grid-cols-2 gap-2">
              {RAG_STEPS.map((item, idx) => {
                const isActive = idx === selectedRagStep;
                return (
                  <button
                    key={item.step}
                    type="button"
                    onClick={() => setSelectedRagStep(idx)}
                    className={`text-left p-3 rounded-lg border transition-colors cursor-pointer flex items-start gap-2.5 ${
                      isActive
                        ? 'bg-[#181B22] border-[#C0C5CC] text-white'
                        : 'bg-[#111318]/80 border-white/10 text-[#C0C5CC] hover:text-white hover:border-white/30'
                    }`}
                  >
                    <span className="font-mono-tech text-xs tabular-nums">{item.step}</span>
                    <span className="text-xs font-medium leading-snug">{item.title}</span>
                  </button>
                );
              })}
            </div>

            <div className="lg:col-span-5 p-5 rounded-xl bg-[#111318] border border-white/15 flex flex-col justify-between min-h-[160px]">
              <div>
                <div className="text-xs font-mono-tech text-[#C0C5CC] uppercase tracking-wider">
                  Etapa {activeRagStep.step} de 08
                </div>
                <h3 className="font-serif-display text-xl font-semibold text-white mt-1.5">
                  {activeRagStep.title}
                </h3>
                <p className="mt-2 text-xs sm:text-sm text-[#E4E7EC] leading-relaxed">
                  {activeRagStep.description}
                </p>
              </div>
              <div className="mt-4 pt-3 border-t border-white/15 text-xs text-[#C0C5CC] font-mono-tech">
                Verificación previa a respuesta
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Workspace Principal del Chat Jurídico */}
      <div className="bg-white dark:bg-[#111318] text-[#111318] dark:text-white rounded-xl border border-[#E4E7EC] dark:border-[#292D33] overflow-hidden flex flex-col lg:flex-row min-h-[640px] transition-colors">
        {/* Columna Izquierda: Historial + Materias + Memoria por Expediente */}
        <aside className="w-full lg:w-[290px] shrink-0 border-b lg:border-b-0 lg:border-r border-[#E4E7EC] dark:border-[#292D33] bg-[#F6F7F9] dark:bg-[#181B22] p-4 flex flex-col gap-4">
          <div className="space-y-2.5">
            <div className="flex gap-2">
              <button
                type="button"
                onClick={handleNewChat}
                className="flex-1 h-9 px-3 rounded-lg bg-[#0A1F3D] dark:bg-white text-white dark:text-[#111318] text-xs font-semibold flex items-center justify-center gap-1.5 hover:opacity-90 transition cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Nuevo chat</span>
              </button>
              <button
                type="button"
                onClick={() => setIsTemporaryMode((prev) => !prev)}
                title="Chat efímero: no guarda mensajes en el historial local"
                className={`h-9 px-3 rounded-lg border text-xs font-semibold transition cursor-pointer ${
                  isTemporaryMode
                    ? 'bg-[#0A1F3D] dark:bg-white text-white dark:text-[#111318] border-[#0A1F3D] dark:border-white'
                    : 'bg-white dark:bg-[#111318] border-[#E4E7EC] dark:border-[#292D33] text-[#475467] dark:text-[#C0C5CC]'
                }`}
              >
                Temporal
              </button>
            </div>

            {!isTemporaryMode && (
              <div className="max-h-36 overflow-y-auto space-y-1 pr-0.5">
                {conversations.map((conv) => (
                  <div
                    key={conv.id}
                    className={`flex items-center justify-between gap-1.5 px-2.5 py-2 rounded-lg text-xs border transition ${
                      conv.id === activeConv.id
                        ? 'bg-white dark:bg-[#111318] border-[#0A1F3D] dark:border-[#C0C5CC] font-semibold'
                        : 'border-transparent hover:bg-white/70 dark:hover:bg-[#111318]/70 text-[#475467] dark:text-[#C0C5CC]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setActiveConvId(conv.id);
                        onChangeMateria(conv.materia);
                      }}
                      className="flex-1 text-left truncate cursor-pointer"
                    >
                      {conv.title}
                    </button>
                    {conversations.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleDeleteConversation(conv.id)}
                        aria-label="Eliminar conversación"
                        className="text-[#667085] dark:text-[#949CA6] hover:text-red-500 p-0.5 cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="pt-3 border-t border-[#E4E7EC] dark:border-[#292D33]">
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#667085] dark:text-[#949CA6] mb-1.5">
              Memoria por expediente
            </label>
            <select
              value={activeExpedienteId || ''}
              onChange={(e) => onSelectExpedienteId(e.target.value || null)}
              className="w-full h-9 px-2.5 rounded-lg border border-[#E4E7EC] dark:border-[#292D33] bg-white dark:bg-[#111318] text-xs text-[#111318] dark:text-white outline-none cursor-pointer"
            >
              <option value="">Sin expediente vinculado</option>
              {expedientes.map((exp) => (
                <option key={exp.id} value={exp.id}>
                  {exp.expediente} · {exp.fuero}
                </option>
              ))}
            </select>
          </div>

          <div className="pt-3 border-t border-[#E4E7EC] dark:border-[#292D33] flex-1 min-h-0 flex flex-col">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[#667085] dark:text-[#949CA6] mb-2">
              Fueros Paraguayos ({MATERIAS.length})
            </div>
            <div className="flex lg:flex-col gap-1.5 overflow-x-auto lg:overflow-y-auto lg:max-h-[300px] pb-1">
              {MATERIAS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onChangeMateria(item.id)}
                  className={`text-left px-3 py-2 rounded-lg border transition text-xs shrink-0 lg:shrink cursor-pointer ${
                    materia === item.id
                      ? 'bg-[#0A1F3D] dark:bg-white text-white dark:text-[#111318] border-[#0A1F3D] dark:border-white'
                      : 'bg-white dark:bg-[#111318] border-[#E4E7EC] dark:border-[#292D33] text-[#111318] dark:text-white hover:border-[#C0C5CC]'
                  }`}
                >
                  <div className="font-semibold">{item.id}</div>
                  <div
                    className={`text-[10.5px] truncate ${
                      materia === item.id ? 'opacity-80' : 'text-[#667085] dark:text-[#949CA6]'
                    }`}
                  >
                    {item.desc}
                  </div>
                </button>
              ))}
            </div>
          </div>
        </aside>

        {/* Columna Principal del Chat */}
        <div className="flex-1 flex flex-col min-w-0">
          <div className="p-4 border-b border-[#E4E7EC] dark:border-[#292D33] flex flex-wrap items-center justify-between gap-3 bg-white dark:bg-[#111318]">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-lg bg-[#0A1F3D] text-white grid place-items-center shrink-0">
                <Sparkles className="w-4 h-4" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <div className="font-serif-display text-lg font-semibold truncate flex items-center gap-2">
                  <span>LEXIA AI · {materia}</span>
                  {isTemporaryMode && (
                    <span className="font-sans-body text-[11px] text-[#667085] dark:text-[#C0C5CC] font-normal">
                      · Sesión temporal
                    </span>
                  )}
                </div>
                <div className="text-xs text-[#667085] dark:text-[#949CA6] truncate">
                  {activeExpediente
                    ? `Contexto activo: ${activeExpediente.expediente} (${activeExpediente.fuero})`
                    : 'Asistencia jurídica especializada en Derecho paraguayo'}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <div className="flex bg-[#F6F7F9] dark:bg-[#181B22] p-0.5 rounded-lg border border-[#E4E7EC] dark:border-[#292D33]">
                {(['Fast', 'Pro', 'Research'] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setMode(m)}
                    className={`px-2.5 py-1 rounded-md text-xs font-semibold transition cursor-pointer ${
                      mode === m
                        ? 'bg-[#0A1F3D] dark:bg-white text-white dark:text-[#111318]'
                        : 'text-[#475467] dark:text-[#C0C5CC] hover:text-[#111318] dark:hover:text-white'
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={handleExportConversation}
                disabled={currentMessages.length === 0}
                className="h-8 px-3 rounded-lg border border-[#E4E7EC] dark:border-[#292D33] text-xs font-medium text-[#475467] dark:text-[#C0C5CC] hover:text-[#111318] dark:hover:text-white inline-flex items-center gap-1.5 disabled:opacity-40 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Exportar</span>
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4 bg-[#F6F7F9]/60 dark:bg-[#181B22]/40">
            {currentMessages.length === 0 && (
              <div className="max-w-xl mx-auto my-8 p-6 sm:p-7 rounded-xl bg-white dark:bg-[#111318] border border-[#E4E7EC] dark:border-[#292D33] text-center space-y-3">
                <p className="font-serif-display text-2xl sm:text-3xl font-semibold">
                  Consulta Jurídica en {materia}
                </p>
                <p className="text-xs sm:text-sm text-[#475467] dark:text-[#C0C5CC] leading-relaxed">
                  Formula una consulta sobre legislación paraguaya, adjunta el texto de un documento o
                  vincula un expediente. LEXIA AI asiste tu análisis sin sustituir tu criterio
                  profesional ni inventar normas.
                </p>
                <div className="pt-2 flex flex-wrap justify-center gap-2">
                  {[
                    `Normativa vigente aplicable en materia ${materia} en Paraguay`,
                    'Cómo computar plazos procesales según Arts. 148-150 CPC',
                    'Requisitos legales del preaviso e indemnización Art. 87 y 91 CT',
                  ].map((suggestion) => (
                    <button
                      key={suggestion}
                      type="button"
                      onClick={() => void sendMessage(suggestion)}
                      className="text-xs px-3 py-2 rounded-lg bg-[#F6F7F9] dark:bg-[#181B22] border border-[#E4E7EC] dark:border-[#292D33] hover:border-[#0A1F3D] dark:hover:border-[#C0C5CC] transition cursor-pointer"
                    >
                      {suggestion}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {currentMessages.map((msg) => (
              <div
                key={msg.id}
                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[90%] md:max-w-[78%] rounded-xl px-4 py-3 text-sm leading-relaxed ${
                    msg.role === 'user'
                      ? 'bg-[#0A1F3D] text-white'
                      : msg.isError
                      ? 'bg-amber-50 dark:bg-amber-950/30 border border-amber-300 dark:border-amber-700/60 text-amber-900 dark:text-amber-100'
                      : 'bg-white dark:bg-[#111318] border border-[#E4E7EC] dark:border-[#292D33] text-[#111318] dark:text-white'
                  }`}
                >
                  {msg.role === 'ai' && (
                    <div className="flex items-center justify-between gap-2 mb-1.5 text-xs">
                      <div className="flex items-center gap-2 text-[#667085] dark:text-[#949CA6]">
                        <span className="font-semibold text-[#111318] dark:text-white">
                          {msg.isError ? 'Aviso del sistema' : `LEXIA AI · ${msg.materia || materia}`}
                        </span>
                        {msg.modelUsed && (
                          <span className="font-mono-tech text-[11px]">{msg.modelUsed}</span>
                        )}
                      </div>
                      {!msg.isError && (
                        <button
                          type="button"
                          onClick={() => handleCopyText(msg.id, msg.text)}
                          className="inline-flex items-center gap-1 text-[#667085] dark:text-[#949CA6] hover:text-[#111318] dark:hover:text-white cursor-pointer"
                        >
                          <Copy className="w-3 h-3" />
                          <span>{copiedId === msg.id ? 'Copiado' : 'Copiar'}</span>
                        </button>
                      )}
                    </div>
                  )}

                  <div className="whitespace-pre-line">{msg.text}</div>

                  {msg.isError && (
                    <div className="mt-3 pt-2 border-t border-amber-200 dark:border-amber-800/50 flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => onNavigateSection('biblioteca')}
                        className="text-xs px-3 py-1.5 rounded-lg bg-[#0A1F3D] text-white font-semibold cursor-pointer"
                      >
                        Abrir Biblioteca Normativa →
                      </button>
                      <button
                        type="button"
                        onClick={() => onNavigateSection('configuracion')}
                        className="text-xs px-3 py-1.5 rounded-lg border border-amber-400/60 font-medium cursor-pointer"
                      >
                        Ver estado del servidor
                      </button>
                    </div>
                  )}

                  {msg.citation && !msg.isError && (
                    <div className="mt-3 pt-2.5 border-t border-[#E4E7EC] dark:border-[#292D33] flex flex-wrap gap-2 items-center text-xs">
                      {msg.citation.url && (
                        <a
                          href={msg.citation.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#F6F7F9] dark:bg-[#181B22] border border-[#E4E7EC] dark:border-[#292D33] hover:border-[#0A1F3D] dark:hover:border-[#C0C5CC] font-medium"
                        >
                          <span>Fuente: {msg.citation.label || 'Portal Oficial PY'} ↗</span>
                        </a>
                      )}
                      {msg.citation.art && (
                        <span className="font-mono-tech text-[11px] px-2 py-1 rounded-lg bg-[#0A1F3D] text-white font-medium">
                          {msg.citation.art}
                        </span>
                      )}
                    </div>
                  )}
                </div>
              </div>
            ))}

            {isTyping && (
              <div className="flex justify-start">
                <div className="rounded-xl px-4 py-3 bg-white dark:bg-[#111318] border border-[#E4E7EC] dark:border-[#292D33] text-xs text-[#475467] dark:text-[#C0C5CC]">
                  Analizando normativa paraguaya y contexto del caso...
                </div>
              </div>
            )}
            <div ref={chatEndRef} />
          </div>

          <div className="p-4 border-t border-[#E4E7EC] dark:border-[#292D33] bg-white dark:bg-[#111318] space-y-2.5">
            {attachedDocName && (
              <div className="flex items-center justify-between gap-2 px-3 py-1.5 rounded-lg bg-[#F6F7F9] dark:bg-[#181B22] border border-[#E4E7EC] dark:border-[#292D33] text-xs">
                <div className="flex items-center gap-2 truncate">
                  <FilePlus2 className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate font-medium">Documento adjunto: {attachedDocName}</span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setAttachedDocName(null);
                    setAttachedDocText('');
                  }}
                  aria-label="Quitar documento adjunto"
                  className="text-[#667085] hover:text-[#111318] dark:hover:text-white cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            <div className="flex items-center gap-2">
              <label
                title="Adjuntar documento de texto (.txt, .md, .csv) al contexto del chat"
                className="h-11 w-11 shrink-0 rounded-lg border border-[#E4E7EC] dark:border-[#292D33] bg-[#F6F7F9] dark:bg-[#181B22] hover:border-[#0A1F3D] dark:hover:border-[#C0C5CC] flex items-center justify-center cursor-pointer text-[#475467] dark:text-[#C0C5CC]"
              >
                <Paperclip className="w-4 h-4" />
                <input
                  type="file"
                  accept=".txt,.md,.csv,.json,.pdf,.doc,.docx"
                  onChange={handleAttachFile}
                  className="hidden"
                />
              </label>

              <input
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && void sendMessage()}
                placeholder={`Consultar sobre ${materia} en Paraguay...`}
                className="flex-1 min-w-0 h-11 px-4 rounded-lg border border-[#E4E7EC] dark:border-[#292D33] bg-[#F6F7F9] dark:bg-[#181B22] focus:bg-white dark:focus:bg-[#111318] focus:border-[#0A1F3D] dark:focus:border-[#C0C5CC] outline-none text-sm text-[#111318] dark:text-white"
              />

              <button
                type="button"
                onClick={() => void sendMessage()}
                disabled={isTyping || !chatInput.trim()}
                className="h-11 px-4 sm:px-5 rounded-lg bg-[#0A1F3D] dark:bg-white text-white dark:text-[#111318] text-xs font-semibold hover:opacity-90 transition cursor-pointer disabled:opacity-40 inline-flex items-center gap-1.5 shrink-0"
              >
                <Send className="w-3.5 h-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Enviar</span>
              </button>
            </div>

            <div className="flex items-center gap-2 text-[11px] text-[#667085] dark:text-[#949CA6]">
              <ShieldAlert className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>
                Asistencia técnica sujeta a verificación profesional en fuentes oficiales (BACN, PJ y CSJ).
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
