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
import { persistenceService } from '../../services/persistence';
import type { CaseRecord, ChatConversation, ChatMessage, RagTraceInfo } from './workspaceTypes';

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
    const parsed = persistenceService.readSync<ChatConversation[]>('conversations', []);
    if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    return [createInitialConversation('Laboral')];
  });

  const [activeConvId, setActiveConvId] = useState<string>(() => conversations[0]?.id || '');
  const [tempMessages, setTempMessages] = useState<ChatMessage[]>([]);
  const [chatInput, setChatInput] = useState('');
  const [attachedDocName, setAttachedDocName] = useState<string | null>(null);
  const [attachedDocText, setAttachedDocText] = useState<string>('');
  const [isTyping, setIsTyping] = useState(false);
  const [streamStageText, setStreamStageText] = useState<string>('Iniciando consulta jurídica...');
  const [streamingDraftText, setStreamingDraftText] = useState<string>('');
  const [elapsedSeconds, setElapsedSeconds] = useState<number>(0);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const chatEndRef = useRef<HTMLDivElement>(null);

  const activeConv =
    conversations.find((c) => c.id === activeConvId) || conversations[0] || createInitialConversation(materia);
  const currentMessages = isTemporaryMode ? tempMessages : activeConv.messages;
  const activeExpediente = expedientes.find((e) => e.id === activeExpedienteId) || null;

  useEffect(() => {
    let active = true;
    void persistenceService.hydrate<ChatConversation[]>('conversations').then((remote) => {
      if (active && Array.isArray(remote) && remote.length > 0) {
        setConversations(remote);
        setActiveConvId(remote[0].id);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    persistenceService.write('conversations', conversations.slice(0, 20));
  }, [conversations]);

  useEffect(() => {
    if (!isTyping) {
      setElapsedSeconds(0);
      return;
    }
    const timer = setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [isTyping]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [currentMessages.length, isTyping, streamingDraftText]);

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
    setStreamingDraftText('');
    setStreamStageText(`Consultando índice normativo en ${materia}...`);

    const expedienteContext = activeExpediente
      ? `Expediente: ${activeExpediente.expediente} | Carátula: ${activeExpediente.caratula} | Juzgado: ${activeExpediente.juzgado} | Fuero: ${activeExpediente.fuero} | Estado: ${activeExpediente.estado} | Notas: ${activeExpediente.notasMemoria}`
      : '';

    const requestBody = {
      messages: nextMessages.filter((m) => !m.isError),
      materia,
      mode,
      documentContext: attachedDocText,
      expedienteContext,
    };

    const appendAiMessage = (aiMsg: ChatMessage) => {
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
    };

    try {
      const streamRes = await fetch(buildApiEndpoint(INTEGRATION_CONFIG.ENDPOINTS.chatStream), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(requestBody),
      });

      const contentType = streamRes.headers.get('content-type') || '';

      if (streamRes.ok && contentType.includes('text/event-stream') && streamRes.body) {
        const reader = streamRes.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';
        let finalPayload: {
          text?: string;
          citation?: ChatMessage['citation'];
          materia?: string;
          modelUsed?: string;
          ragTrace?: RagTraceInfo;
        } | null = null;
        let streamedSoFar = '';

        while (true) {
          const { value, done } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const events = buffer.split('\n\n');
          buffer = events.pop() || '';

          for (const rawEvent of events) {
            const lines = rawEvent.split('\n');
            let eventType = 'message';
            let dataStr = '';
            for (const line of lines) {
              if (line.startsWith('event:')) eventType = line.slice(6).trim();
              if (line.startsWith('data:')) dataStr += line.slice(5).trim();
            }
            if (!dataStr) continue;
            const parsed = JSON.parse(dataStr);

            if (eventType === 'status') {
              if (parsed.message) setStreamStageText(parsed.message);
            } else if (eventType === 'chunk') {
              const delta = String(parsed.delta || '');
              streamedSoFar += delta;
              setStreamingDraftText(streamedSoFar);
            } else if (eventType === 'done') {
              finalPayload = parsed;
            } else if (eventType === 'error') {
              throw new Error(parsed.error || 'Error en transmisión de respuesta jurídica.');
            }
          }
        }

        const resolvedText = finalPayload?.text || streamedSoFar.trim();
        if (!resolvedText) {
          throw new Error('El modelo no devolvió contenido legible para esta consulta.');
        }

        appendAiMessage({
          id: `a-${Date.now()}`,
          role: 'ai',
          text: resolvedText,
          citation: finalPayload?.citation,
          materia: finalPayload?.materia || materia,
          modelUsed: finalPayload?.modelUsed,
          ragTrace: finalPayload?.ragTrace,
        });
      } else {
        if (!streamRes.ok) {
          const errData = await streamRes.json().catch(() => ({}));
          throw new Error(
            errData?.error || `No se pudo completar la consulta en el servidor (HTTP ${streamRes.status}).`
          );
        }
        const fallbackRes = await fetch(buildApiEndpoint(INTEGRATION_CONFIG.ENDPOINTS.chat), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(requestBody),
        });
        const data = await fallbackRes.json().catch(() => ({}));
        if (!fallbackRes.ok) {
          throw new Error(
            data?.error || `No se pudo completar la consulta en el servidor (HTTP ${fallbackRes.status}).`
          );
        }
        appendAiMessage({
          id: `a-${Date.now()}`,
          role: 'ai',
          text: data.text,
          citation: data.citation,
          materia: data.materia || materia,
          modelUsed: data.modelUsed,
          ragTrace: data.ragTrace,
        });
      }
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : 'Error de conexión con el servicio de IA jurídica.';

      appendAiMessage({
        id: `err-${Date.now()}`,
        role: 'ai',
        isError: true,
        materia,
        text: `No fue posible obtener respuesta del motor de IA en este momento: ${message}\n\nPuedes verificar la configuración de GEMINI_API_KEY en Seguridad e Integraciones o consultar directamente los códigos vigentes indexados en la Biblioteca Normativa.`,
      });
    } finally {
      setIsTyping(false);
      setStreamingDraftText('');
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
            className="inline-flex items-center gap-2 px-4 py-2 min-h-[40px] rounded-xl border border-white/20 bg-white/[0.06] text-white text-xs font-semibold hover:bg-white/[0.12] transition-colors cursor-pointer"
          >
            <span>Arquitectura RAG (8 etapas)</span>
            {showRagPanel ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>
        }
      />

      {showRagPanel && (
        <div className="rounded-[24px] bg-[#05070F] text-[#F8FAFC] border border-white/15 p-5 sm:p-6 space-y-5 shadow-lg">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-white/10 pb-4">
            <div>
              <p className="text-xs font-mono-tech uppercase tracking-wider text-[#E7C878]">
                Sistema RAG Jurídico y Compromiso de Trazabilidad
              </p>
              <h2 className="font-serif-display text-2xl font-semibold mt-0.5 text-white">
                Proceso de razonamiento en 8 etapas
              </h2>
            </div>
            <p className="text-xs text-[#CBD5E1] max-w-md leading-relaxed">
              Grounding actual activo: índice léxico curado sobre legislación paraguaya + contexto de expediente/documento. Conectores vectoriales externos (Supabase pgvector / Firecrawl / MCP) se activan al cargar credenciales.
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
                    className={`text-left p-3 rounded-xl border transition-colors cursor-pointer flex items-start gap-2.5 ${
                      isActive
                        ? 'bg-[#111827] border-[#D6B25E] text-white'
                        : 'bg-[#0B1020] border-white/10 text-[#94A3B8] hover:text-white hover:border-white/25'
                    }`}
                  >
                    <span className="font-mono-tech text-xs tabular-nums text-[#E7C878]">
                      {item.step}
                    </span>
                    <span className="text-xs font-medium leading-snug">{item.title}</span>
                  </button>
                );
              })}
            </div>

            <div className="lg:col-span-5 p-5 rounded-2xl bg-[#0B1020] border border-[#D6B25E]/30 flex flex-col justify-between min-h-[160px]">
              <div>
                <div className="text-xs font-mono-tech text-[#E7C878] uppercase tracking-wider">
                  Etapa {activeRagStep.step} de 08
                </div>
                <h3 className="font-serif-display text-xl font-semibold text-white mt-1.5">
                  {activeRagStep.title}
                </h3>
                <p className="mt-2 text-xs sm:text-sm text-[#CBD5E1] leading-relaxed">
                  {activeRagStep.description}
                </p>
              </div>
              <div className="mt-4 pt-3 border-t border-white/10 text-xs text-[#94A3B8] font-mono-tech">
                Verificación previa a respuesta
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Workspace Principal del Chat Jurídico */}
      <div className="lex-card text-[var(--text)] rounded-[28px] overflow-hidden flex flex-col lg:flex-row min-h-[640px] transition-colors">
        <aside className="w-full lg:w-[290px] shrink-0 border-b lg:border-b-0 lg:border-r border-[var(--border)] bg-[var(--surface-2)] p-4 flex flex-col gap-4">
          <div className="space-y-2.5">
            <div className="flex gap-2">
              <button
                type="button"
                onClick={handleNewChat}
                className="flex-1 h-10 px-3 rounded-xl bg-[#0B1020] dark:bg-[#D6B25E] text-white dark:text-[#05070F] text-xs font-semibold flex items-center justify-center gap-1.5 hover:opacity-90 transition cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Nuevo chat</span>
              </button>
              <button
                type="button"
                onClick={() => setIsTemporaryMode((prev) => !prev)}
                title="Chat efímero: no guarda mensajes en el historial local"
                className={`h-10 px-3 rounded-xl border text-xs font-semibold transition cursor-pointer ${
                  isTemporaryMode
                    ? 'bg-[#2F5FFF] dark:bg-[#4F7CFF] text-white border-transparent'
                    : 'bg-[var(--surface)] border-[var(--border)] text-[var(--text-2)]'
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
                    className={`flex items-center justify-between gap-1.5 px-2.5 py-2 rounded-xl text-xs border transition ${
                      conv.id === activeConv.id
                        ? 'bg-[var(--surface)] border-[#2F5FFF] dark:border-[#D6B25E] font-semibold text-[var(--text)]'
                        : 'border-transparent hover:bg-[var(--surface)] text-[var(--text-2)]'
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
                        className="text-[var(--text-3)] hover:text-red-500 p-0.5 cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="pt-3 border-t border-[var(--border)]">
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-[var(--text-3)] mb-1.5">
              Memoria por expediente
            </label>
            <select
              value={activeExpedienteId || ''}
              onChange={(e) => onSelectExpedienteId(e.target.value || null)}
              className="w-full h-10 px-2.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-xs text-[var(--text)] outline-none cursor-pointer"
            >
              <option value="">Sin expediente vinculado</option>
              {expedientes.map((exp) => (
                <option key={exp.id} value={exp.id}>
                  {exp.expediente} · {exp.fuero}
                </option>
              ))}
            </select>
          </div>

          <div className="pt-3 border-t border-[var(--border)] flex-1 min-h-0 flex flex-col">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-3)] mb-2">
              Fueros Paraguayos ({MATERIAS.length})
            </div>
            <div className="flex lg:flex-col gap-1.5 overflow-x-auto lg:overflow-y-auto lg:max-h-[300px] pb-1">
              {MATERIAS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onChangeMateria(item.id)}
                  className={`text-left px-3 py-2 rounded-xl border transition text-xs shrink-0 lg:shrink cursor-pointer ${
                    materia === item.id
                      ? 'bg-[#0B1020] dark:bg-[#D6B25E] text-white dark:text-[#05070F] border-transparent font-semibold'
                      : 'bg-[var(--surface)] border-[var(--border)] text-[var(--text)] hover:border-[var(--border-2)]'
                  }`}
                >
                  <div className="font-semibold">{item.id}</div>
                  <div
                    className={`text-[10.5px] truncate ${
                      materia === item.id ? 'opacity-80' : 'text-[var(--text-3)]'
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
        <div className="flex-1 flex flex-col min-w-0 bg-[var(--surface)]">
          <div className="p-4 border-b border-[var(--border)] flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-[#0B1020] text-[#E7C878] border border-white/10 grid place-items-center shrink-0">
                <Sparkles className="w-4 h-4" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <div className="font-serif-display text-lg font-semibold truncate flex items-center gap-2 text-[var(--text)]">
                  <span>LEXIA AI · {materia}</span>
                  {isTemporaryMode && (
                    <span className="font-sans-body text-[11px] text-[var(--text-3)] font-normal">
                      · Sesión temporal
                    </span>
                  )}
                </div>
                <div className="text-xs text-[var(--text-3)] truncate">
                  {activeExpediente
                    ? `Contexto activo: ${activeExpediente.expediente} (${activeExpediente.fuero})`
                    : 'Asistencia jurídica especializada en Derecho paraguayo'}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <div className="flex bg-[var(--surface-2)] p-1 rounded-xl border border-[var(--border)]">
                {(['Fast', 'Pro', 'Research'] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setMode(m)}
                    className={`px-3 py-1 rounded-lg text-xs font-semibold transition cursor-pointer ${
                      mode === m
                        ? 'bg-[#0B1020] dark:bg-[#D6B25E] text-white dark:text-[#05070F]'
                        : 'text-[var(--text-2)] hover:text-[var(--text)]'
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
                className="h-9 px-3 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] text-xs font-medium text-[var(--text-2)] hover:text-[var(--text)] inline-flex items-center gap-1.5 disabled:opacity-40 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Exportar</span>
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4 bg-[var(--bg)]">
            {currentMessages.length === 0 && (
              <div className="max-w-xl mx-auto my-8 p-6 sm:p-8 rounded-[24px] lex-card text-center space-y-3">
                <p className="font-serif-display text-2xl sm:text-3xl font-semibold text-[var(--text)]">
                  Consulta Jurídica en {materia}
                </p>
                <p className="text-xs sm:text-sm text-[var(--text-2)] leading-relaxed">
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
                      className="text-xs px-3.5 py-2.5 rounded-xl bg-[var(--surface-2)] border border-[var(--border)] hover:border-[#2F5FFF] dark:hover:border-[#D6B25E] text-[var(--text)] transition cursor-pointer"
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
                  className={`max-w-[90%] md:max-w-[78%] rounded-2xl px-4 py-3.5 text-sm leading-relaxed ${
                    msg.role === 'user'
                      ? 'bg-[#0B1020] dark:bg-[#2F5FFF] text-white shadow-sm'
                      : msg.isError
                      ? 'bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-700/60 text-amber-950 dark:text-amber-100'
                      : 'bg-[var(--surface)] border border-[var(--border)] text-[var(--text)] shadow-sm'
                  }`}
                >
                  {msg.role === 'ai' && (
                    <div className="flex items-center justify-between gap-2 mb-1.5 text-xs">
                      <div className="flex items-center gap-2 text-[var(--text-3)]">
                        <span className="font-semibold text-[var(--text)]">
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
                          className="inline-flex items-center gap-1 text-[var(--text-3)] hover:text-[var(--text)] cursor-pointer"
                        >
                          <Copy className="w-3 h-3" />
                          <span>{copiedId === msg.id ? 'Copiado' : 'Copiar'}</span>
                        </button>
                      )}
                    </div>
                  )}

                  <div className="whitespace-pre-line">{msg.text}</div>

                  {msg.isError && (
                    <div className="mt-3 pt-2 border-t border-amber-300/60 dark:border-amber-800/50 flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => onNavigateSection('biblioteca')}
                        className="text-xs px-3 py-1.5 rounded-xl bg-[#0B1020] text-white font-semibold cursor-pointer"
                      >
                        Abrir Biblioteca Normativa →
                      </button>
                      <button
                        type="button"
                        onClick={() => onNavigateSection('configuracion')}
                        className="text-xs px-3 py-1.5 rounded-xl border border-amber-400/60 font-medium cursor-pointer"
                      >
                        Ver estado del servidor
                      </button>
                    </div>
                  )}

                  {msg.citation && !msg.isError && (
                    <div className="mt-3 pt-2.5 border-t border-[var(--border)] space-y-2 text-xs">
                      <div className="flex flex-wrap gap-2 items-center">
                        {msg.citation.url && (
                          <a
                            href={msg.citation.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[var(--surface-2)] border border-[var(--border)] hover:border-[#2F5FFF] dark:hover:border-[#D6B25E] font-medium"
                          >
                            <span>Fuente: {msg.citation.label || 'Portal Oficial PY'} ↗</span>
                          </a>
                        )}
                        {msg.citation.art && (
                          <span className="font-mono-tech text-[11px] px-2.5 py-1 rounded-lg bg-[#0B1020] text-[#E7C878] font-medium">
                            {msg.citation.art}
                          </span>
                        )}
                      </div>

                      {msg.ragTrace && (
                        <div className="text-[11px] font-mono-tech text-[var(--text-3)] leading-relaxed">
                          Grounding: {msg.ragTrace.groundingMode} ({msg.ragTrace.retrievedCount}{' '}
                          {msg.ragTrace.retrievedCount === 1 ? 'fragmento' : 'fragmentos'})
                          {msg.ragTrace.retrievedRefs.length > 0 &&
                            ` · ${msg.ragTrace.retrievedRefs.map((r) => `${r.ley} ${r.numero}`).join(' | ')}`}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            ))}

            {isTyping && (
              <div className="flex justify-start">
                <div className="max-w-[90%] md:max-w-[78%] rounded-2xl px-4 py-3.5 bg-[var(--surface)] border border-[var(--border)] text-sm space-y-2">
                  <div className="flex items-center justify-between gap-3 text-xs lex-gold-text font-mono-tech">
                    <span>{streamStageText}</span>
                    <span className="tabular-nums">{elapsedSeconds}s</span>
                  </div>
                  {streamingDraftText ? (
                    <div className="whitespace-pre-line text-[var(--text)] leading-relaxed">
                      {streamingDraftText}
                    </div>
                  ) : (
                    <div className="text-xs text-[var(--text-2)]">
                      Procesando normativa paraguaya vigente y generando respuesta en tiempo real...
                    </div>
                  )}
                </div>
              </div>
            )}
            <div ref={chatEndRef} />
          </div>

          <div className="p-4 border-t border-[var(--border)] bg-[var(--surface)] space-y-2.5">
            {attachedDocName && (
              <div className="flex items-center justify-between gap-2 px-3 py-1.5 rounded-xl bg-[var(--surface-2)] border border-[var(--border)] text-xs">
                <div className="flex items-center gap-2 truncate">
                  <FilePlus2 className="w-3.5 h-3.5 shrink-0 lex-gold-text" />
                  <span className="truncate font-medium">Documento adjunto: {attachedDocName}</span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setAttachedDocName(null);
                    setAttachedDocText('');
                  }}
                  aria-label="Quitar documento adjunto"
                  className="text-[var(--text-3)] hover:text-[var(--text)] cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            <div className="flex items-center gap-2">
              <label
                title="Adjuntar documento de texto (.txt, .md, .csv) al contexto del chat"
                className="h-11 w-11 shrink-0 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] hover:border-[var(--border-2)] flex items-center justify-center cursor-pointer text-[var(--text-2)]"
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
                className="flex-1 min-w-0 h-11 px-4 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] focus:bg-[var(--surface)] focus:border-[#2F5FFF] dark:focus:border-[#D6B25E] outline-none text-sm text-[var(--text)]"
              />

              <button
                type="button"
                onClick={() => void sendMessage()}
                disabled={isTyping || !chatInput.trim()}
                className="h-11 px-4 sm:px-5 rounded-xl bg-[#0B1020] dark:bg-[#D6B25E] text-white dark:text-[#05070F] text-xs font-semibold hover:opacity-90 transition cursor-pointer disabled:opacity-40 inline-flex items-center gap-1.5 shrink-0"
              >
                <Send className="w-3.5 h-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Enviar</span>
              </button>
            </div>

            <div className="flex items-center gap-2 text-[11px] text-[var(--text-3)]">
              <ShieldAlert className="w-3.5 h-3.5 shrink-0 lex-gold-text" aria-hidden="true" />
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
