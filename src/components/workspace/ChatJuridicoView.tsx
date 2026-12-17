import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  FilePlus2,
  Loader2,
  Paperclip,
  Plus,
  Send,
  ShieldAlert,
  Sparkles,
  Square,
  Trash2,
  X,
} from 'lucide-react';
import { MATERIAS } from '../../data/legalData';
import { ARCHITECTURAL_MEDIA, RAG_STEPS } from '../../data/institutionalContent';
import { buildApiEndpoint, INTEGRATION_CONFIG, type WorkspaceSectionId } from '../../config/integration';
import { WorkspaceVisualHeader } from './WorkspaceVisualHeader';
import { persistenceService, getWorkspaceRequestHeaders } from '../../services/persistence';
import type {
  CaseRecord,
  ChatConversation,
  ChatMessage,
  OrchestrationPlanInfo,
  RagTraceInfo,
  VerificationReportInfo,
} from './workspaceTypes';

interface ChatJuridicoViewProps {
  tenantKey?: string | null;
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

type ChatMode = 'Fast' | 'Pro' | 'Research';
type StreamStageKey = 'context' | 'rag' | 'thinking' | 'streaming';

interface LiveStreamProgress {
  stage: StreamStageKey;
  stepIndex: number;
  progressPct: number;
  message: string;
  detail: string;
  complexityLevel: 'estándar' | 'compleja' | 'alta_complejidad';
  complexityReasons: string[];
  modelUsed?: string;
  thinkingLevel?: string;
  ragTrace?: RagTraceInfo;
  orchestrationPlan?: OrchestrationPlanInfo;
  charCount: number;
  wordCount: number;
}

const STREAM_PIPELINE_STEPS: Array<{ key: StreamStageKey; step: number; label: string }> = [
  { key: 'context', step: 1, label: 'Contexto' },
  { key: 'rag', step: 2, label: 'Fuentes RAG' },
  { key: 'thinking', step: 3, label: 'Análisis IA' },
  { key: 'streaming', step: 4, label: 'Redacción en vivo' },
];

function createInitialConversation(materia: string): ChatConversation {
  return {
    id: `conv-${Date.now()}`,
    title: `Consulta ${materia}`,
    materia,
    updatedAt: new Date().toISOString(),
    messages: [],
  };
}

function formatComplexityLabel(level: LiveStreamProgress['complexityLevel']): string {
  if (level === 'alta_complejidad') return 'Consulta compleja · Razonamiento profundo';
  if (level === 'compleja') return 'Consulta estructurada';
  return 'Consulta directa';
}

export const ChatJuridicoView: React.FC<ChatJuridicoViewProps> = ({
  tenantKey = null,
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
  const [mode, setMode] = useState<ChatMode>('Pro');
  const [isTemporaryMode, setIsTemporaryMode] = useState(false);
  const [showRagPanel, setShowRagPanel] = useState(false);
  const [selectedRagStep, setSelectedRagStep] = useState(0);

  const [conversations, setConversations] = useState<ChatConversation[]>(() => [
    createInitialConversation('Laboral'),
  ]);

  const [activeConvId, setActiveConvId] = useState<string>(() => conversations[0]?.id || '');
  const [tempMessages, setTempMessages] = useState<ChatMessage[]>([]);
  const [chatInput, setChatInput] = useState('');
  const [attachedDocName, setAttachedDocName] = useState<string | null>(null);
  const [attachedDocText, setAttachedDocText] = useState<string>('');
  const [isTyping, setIsTyping] = useState(false);
  const [streamProgress, setStreamProgress] = useState<LiveStreamProgress | null>(null);
  const [streamingDraftText, setStreamingDraftText] = useState<string>('');
  const [elapsedSeconds, setElapsedSeconds] = useState<number>(0);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [sentReviewIds, setSentReviewIds] = useState<Record<string, boolean>>({});

  const chatEndRef = useRef<HTMLDivElement>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const activeReaderRef = useRef<ReadableStreamDefaultReader<Uint8Array> | null>(null);
  const hasUserInteractedRef = useRef<boolean>(false);
  const hydratedTenantRef = useRef<string | null>(null);

  const activeConv =
    conversations.find((c) => c.id === activeConvId) ||
    conversations[0] ||
    createInitialConversation(materia);
  const currentMessages = isTemporaryMode ? tempMessages : activeConv.messages;
  const activeExpediente = expedientes.find((e) => e.id === activeExpedienteId) || null;

  useEffect(() => {
    if (!tenantKey) {
      hydratedTenantRef.current = null;
      const fresh = createInitialConversation(materia);
      setConversations([fresh]);
      setActiveConvId(fresh.id);
      return;
    }

    let active = true;
    hydratedTenantRef.current = null;
    void persistenceService.hydrate<ChatConversation[]>('conversations').then((remote) => {
      if (!active) return;
      if (!hasUserInteractedRef.current && Array.isArray(remote) && remote.length > 0) {
        setConversations(remote);
        setActiveConvId(remote[0].id);
      }
      hydratedTenantRef.current = tenantKey;
    });
    return () => {
      active = false;
    };
  }, [tenantKey]);

  useEffect(() => {
    if (tenantKey && hydratedTenantRef.current === tenantKey) {
      void persistenceService.write('conversations', conversations.slice(0, 20));
    }
  }, [conversations, tenantKey]);

  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
      void activeReaderRef.current?.cancel().catch(() => {});
    };
  }, []);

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
  }, [currentMessages.length, isTyping, streamingDraftText, streamProgress?.stepIndex]);

  const handleStopGeneration = () => {
    abortControllerRef.current?.abort();
    void activeReaderRef.current?.cancel().catch(() => {});
  };

  const sendMessage = async (textOverride?: string, modeOverride?: ChatMode) => {
    const query = (textOverride ?? chatInput).trim();
    if (!query || isTyping) return;

    hasUserInteractedRef.current = true;
    const effectiveMode = modeOverride ?? mode;
    if (modeOverride && modeOverride !== mode) {
      setMode(modeOverride);
    }

    const targetConvId = activeConv.id;
    const targetTempMode = isTemporaryMode;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: query,
      materia,
    };

    const nextMessages = [...currentMessages, userMsg];

    if (targetTempMode) {
      setTempMessages(nextMessages);
    } else {
      setConversations((prev) =>
        prev.map((c) =>
          c.id === targetConvId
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

    const hasUrl = /https?:\/\/\S+/i.test(query);
    const initialReasons: string[] = [];
    if (effectiveMode === 'Research') initialReasons.push('Modo Research (razonamiento profundo)');
    else if (effectiveMode === 'Pro') initialReasons.push('Análisis jurídico Pro');
    if (hasUrl) initialReasons.push('Extracción web URL');
    if (attachedDocText.trim()) initialReasons.push('Documento adjunto');
    if (activeExpediente) initialReasons.push('Memoria de expediente');

    const initialComplexity: LiveStreamProgress['complexityLevel'] =
      effectiveMode === 'Research' || initialReasons.length >= 3
        ? 'alta_complejidad'
        : effectiveMode === 'Pro' || initialReasons.length >= 1
          ? 'compleja'
          : 'estándar';

    setIsTyping(true);
    setStreamingDraftText('');
    setStreamProgress({
      stage: 'context',
      stepIndex: 1,
      progressPct: 10,
      message: `Evaluando consulta en ${materia} (${effectiveMode})...`,
      detail: initialReasons.length > 0 ? initialReasons.join(' · ') : 'Consulta jurídica directa',
      complexityLevel: initialComplexity,
      complexityReasons: initialReasons,
      charCount: 0,
      wordCount: 0,
    });

    const controller = new AbortController();
    abortControllerRef.current = controller;

    const expedienteContext = activeExpediente
      ? `Expediente: ${activeExpediente.expediente} | Carátula: ${activeExpediente.caratula} | Juzgado: ${activeExpediente.juzgado} | Fuero: ${activeExpediente.fuero} | Estado: ${activeExpediente.estado} | Notas: ${activeExpediente.notasMemoria}`
      : '';

    const requestBody = {
      messages: nextMessages.filter((m) => !m.isError),
      materia,
      mode: effectiveMode,
      documentContext: attachedDocText,
      expedienteContext,
      expedienteRef: activeExpediente?.expediente,
    };

    const appendAiMessage = (aiMsg: ChatMessage) => {
      if (targetTempMode) {
        setTempMessages((prev) => [...prev, aiMsg]);
      } else {
        setConversations((prev) =>
          prev.map((c) =>
            c.id === targetConvId
              ? {
                  ...c,
                  updatedAt: new Date().toISOString(),
                  messages: [...c.messages.filter((m) => m.id !== aiMsg.id), aiMsg],
                }
              : c
          )
        );
      }
    };

    let streamedSoFar = '';
    let latestRagTrace: RagTraceInfo | undefined;
    let latestOrchestrationPlan: OrchestrationPlanInfo | undefined;
    let latestModelUsed: string | undefined;
    let latestComplexity: LiveStreamProgress['complexityLevel'] = initialComplexity;

    try {
      const streamRes = await fetch(buildApiEndpoint(INTEGRATION_CONFIG.ENDPOINTS.chatStream), {
        method: 'POST',
        credentials: 'include',
        headers: getWorkspaceRequestHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify(requestBody),
        signal: controller.signal,
      });

      const contentType = streamRes.headers.get('content-type') || '';

      if (streamRes.ok && contentType.includes('text/event-stream') && streamRes.body) {
        const reader = streamRes.body.getReader();
        activeReaderRef.current = reader;
        const decoder = new TextDecoder();
        let buffer = '';

        type SseFinalPayload = {
          text?: string;
          citation?: ChatMessage['citation'];
          materia?: string;
          modelUsed?: string;
          ragTrace?: RagTraceInfo;
          orchestrationPlan?: OrchestrationPlanInfo;
          verificationReport?: VerificationReportInfo;
          timingMs?: number;
          complexityLevel?: ChatMessage['complexityLevel'];
        };
        let finalPayload: SseFinalPayload | null = null;

        const processSseChunk = (rawEvent: string): SseFinalPayload | null => {
          const lines = rawEvent.split('\n');
          let eventType = 'message';
          let dataStr = '';
          for (const line of lines) {
            if (line.startsWith('event:')) eventType = line.slice(6).trim();
            if (line.startsWith('data:')) dataStr += line.slice(5).trim();
          }
          if (!dataStr) return null;
          let parsed: Record<string, unknown>;
          try {
            parsed = JSON.parse(dataStr) as Record<string, unknown>;
          } catch {
            return null;
          }

          if (eventType === 'status') {
            const incomingStage = parsed.stage;
            const stage: StreamStageKey =
              incomingStage === 'context' ||
              incomingStage === 'rag' ||
              incomingStage === 'thinking' ||
              incomingStage === 'streaming'
                ? incomingStage
                : 'thinking';
            const stepIndex =
              typeof parsed.stepIndex === 'number'
                ? parsed.stepIndex
                : stage === 'context'
                  ? 1
                  : stage === 'rag'
                    ? 2
                    : stage === 'thinking'
                      ? 3
                      : 4;
            const progressPct =
              typeof parsed.progressPct === 'number' ? parsed.progressPct : stepIndex * 20;

            if (parsed.ragTrace && typeof parsed.ragTrace === 'object') {
              latestRagTrace = parsed.ragTrace as RagTraceInfo;
            }
            if (parsed.orchestrationPlan && typeof parsed.orchestrationPlan === 'object') {
              latestOrchestrationPlan = parsed.orchestrationPlan as OrchestrationPlanInfo;
            }
            if (typeof parsed.modelUsed === 'string') {
              latestModelUsed = parsed.modelUsed;
            }
            if (
              parsed.complexityLevel === 'estándar' ||
              parsed.complexityLevel === 'compleja' ||
              parsed.complexityLevel === 'alta_complejidad'
            ) {
              latestComplexity = parsed.complexityLevel;
            }

            setStreamProgress((prev) => ({
              stage,
              stepIndex,
              progressPct: Math.max(prev?.progressPct ?? 0, progressPct),
              message:
                typeof parsed.message === 'string' && parsed.message
                  ? parsed.message
                  : prev?.message || 'Procesando consulta...',
              detail:
                typeof parsed.detail === 'string'
                  ? parsed.detail
                  : prev?.detail || '',
              complexityLevel: latestComplexity,
              complexityReasons: Array.isArray(parsed.complexityReasons)
                ? parsed.complexityReasons.map(String)
                : prev?.complexityReasons || initialReasons,
              modelUsed: latestModelUsed ?? prev?.modelUsed,
              thinkingLevel:
                typeof parsed.thinkingLevel === 'string'
                  ? parsed.thinkingLevel
                  : prev?.thinkingLevel,
              ragTrace: latestRagTrace ?? prev?.ragTrace,
              orchestrationPlan: latestOrchestrationPlan ?? prev?.orchestrationPlan,
              charCount: prev?.charCount ?? 0,
              wordCount: prev?.wordCount ?? 0,
            }));
          } else if (eventType === 'chunk') {
            const delta = String(parsed.delta || '');
            streamedSoFar += delta;
            setStreamingDraftText(streamedSoFar);
            const charCount =
              typeof parsed.charCount === 'number' ? parsed.charCount : streamedSoFar.length;
            const wordCount =
              typeof parsed.wordCount === 'number'
                ? parsed.wordCount
                : streamedSoFar.trim()
                  ? streamedSoFar.trim().split(/\s+/).length
                  : 0;

            setStreamProgress((prev) => {
              const dynamicPct = Math.min(96, 78 + Math.floor(charCount / 110));
              return {
                stage: 'streaming',
                stepIndex: 4,
                progressPct: Math.max(prev?.progressPct ?? 78, dynamicPct),
                message: 'Redactando respuesta jurídica fundamentada en vivo...',
                detail: prev?.modelUsed ? `Streaming activo · ${prev.modelUsed}` : 'Streaming activo',
                complexityLevel: prev?.complexityLevel ?? latestComplexity,
                complexityReasons: prev?.complexityReasons ?? initialReasons,
                modelUsed: prev?.modelUsed ?? latestModelUsed,
                thinkingLevel: prev?.thinkingLevel,
                ragTrace: prev?.ragTrace ?? latestRagTrace,
                charCount,
                wordCount,
              };
            });
          } else if (eventType === 'done') {
            return parsed as SseFinalPayload;
          } else if (eventType === 'error') {
            throw new Error(
              typeof parsed.error === 'string'
                ? parsed.error
                : 'Error en transmisión de respuesta jurídica.'
            );
          }
          return null;
        };

        while (true) {
          const { value, done } = await reader.read();
          if (done) {
            buffer += decoder.decode();
            if (buffer.trim()) {
              for (const trailing of buffer.split('\n\n')) {
                if (trailing.trim()) {
                  const maybeDone = processSseChunk(trailing);
                  if (maybeDone) finalPayload = maybeDone;
                }
              }
            }
            break;
          }
          buffer += decoder.decode(value, { stream: true });
          const events = buffer.split('\n\n');
          buffer = events.pop() || '';

          for (const rawEvent of events) {
            const maybeDone = processSseChunk(rawEvent);
            if (maybeDone) finalPayload = maybeDone;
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
          modelUsed: finalPayload?.modelUsed || latestModelUsed,
          ragTrace: finalPayload?.ragTrace || latestRagTrace,
          orchestrationPlan: finalPayload?.orchestrationPlan || latestOrchestrationPlan,
          verificationReport: finalPayload?.verificationReport,
          timingMs: finalPayload?.timingMs,
          complexityLevel: finalPayload?.complexityLevel || latestComplexity,
        });
      } else if (streamRes.ok && contentType.includes('application/json')) {
        const data = await streamRes.json().catch(() => ({}));
        if (!data?.text) {
          throw new Error(data?.error || 'El servidor devolvió una respuesta vacía.');
        }
        appendAiMessage({
          id: `a-${Date.now()}`,
          role: 'ai',
          text: data.text,
          citation: data.citation,
          materia: data.materia || materia,
          modelUsed: data.modelUsed,
          ragTrace: data.ragTrace,
          orchestrationPlan: data.orchestrationPlan,
          verificationReport: data.verificationReport,
        });
      } else {
        if (!streamRes.ok) {
          const errData = await streamRes.json().catch(() => ({}));
          throw new Error(
            errData?.error || `No se pudo completar la consulta en el servidor (HTTP ${streamRes.status}).`
          );
        }
        setStreamProgress((prev) =>
          prev
            ? {
                ...prev,
                stage: 'thinking',
                stepIndex: 3,
                progressPct: 60,
                message: 'Completando consulta mediante endpoint JSON...',
              }
            : null
        );
        const fallbackRes = await fetch(buildApiEndpoint(INTEGRATION_CONFIG.ENDPOINTS.chat), {
          method: 'POST',
          credentials: 'include',
          headers: getWorkspaceRequestHeaders({ 'Content-Type': 'application/json' }),
          body: JSON.stringify(requestBody),
          signal: controller.signal,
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
          orchestrationPlan: data.orchestrationPlan,
          verificationReport: data.verificationReport,
        });
      }
    } catch (err: unknown) {
      const isAborted =
        controller.signal.aborted ||
        (err instanceof DOMException && err.name === 'AbortError');

      if (isAborted) {
        const partial = streamedSoFar.trim();
        if (partial) {
          appendAiMessage({
            id: `a-${Date.now()}`,
            role: 'ai',
            text: `${partial}\n\n[Generación detenida por el profesional durante la redacción en vivo]`,
            materia,
            modelUsed: latestModelUsed,
            ragTrace: latestRagTrace,
            complexityLevel: latestComplexity,
            interrupted: true,
          });
        } else {
          appendAiMessage({
            id: `a-${Date.now()}`,
            role: 'ai',
            text: 'Consulta cancelada por el usuario antes de recibir contenido del modelo.',
            materia,
            ragTrace: latestRagTrace,
            interrupted: true,
          });
        }
      } else {
        const message =
          err instanceof Error
            ? err.message
            : 'Error de conexión con el servicio de IA jurídica.';

        appendAiMessage({
          id: `err-${Date.now()}`,
          role: 'ai',
          isError: true,
          materia,
          text: `No fue posible obtener respuesta del motor de IA en este momento: ${message}\n\nVerifica tu sesión, el estado del proveedor de IA configurado (Ollama local o Gemini opcional) en Seguridad e Integraciones (/api/panel), o consulta los códigos vigentes en la Biblioteca Normativa.`,
        });
      }
    } finally {
      abortControllerRef.current = null;
      activeReaderRef.current = null;
      setIsTyping(false);
      setStreamProgress(null);
      setStreamingDraftText('');
    }
  };

  useEffect(() => {
    if (pendingQuery && pendingQuery.trim()) {
      const q = pendingQuery;
      onClearPendingQuery();
      if (q.startsWith('__RESEARCH__:')) {
        void sendMessage(q.replace('__RESEARCH__:', '').trim(), 'Research');
      } else {
        void sendMessage(q);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingQuery]);

  const handleNewChat = () => {
    if (isTyping) {
      handleStopGeneration();
    }
    hasUserInteractedRef.current = true;
    setIsTemporaryMode(false);
    const created = createInitialConversation(materia);
    setConversations((prev) => [created, ...prev]);
    setActiveConvId(created.id);
  };

  const handleDeleteConversation = (id: string) => {
    hasUserInteractedRef.current = true;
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
    } finally {
      e.target.value = '';
    }
  };

  const handleExportConversation = () => {
    const lines = [
      `LexIAParaguay - HISTORIAL DE CONSULTA JURÍDICA`,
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
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1800);
  };

  const handleSendToHumanReview = async (msg: ChatMessage) => {
    try {
      const res = await fetch(buildApiEndpoint(INTEGRATION_CONFIG.ENDPOINTS.humanReview), {
        method: 'POST',
        credentials: 'include',
        headers: getWorkspaceRequestHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({
          title: `Dictamen / Respuesta LEXIA AI (${msg.materia || materia})`,
          docType: msg.orchestrationPlan?.intentLabel || 'Consulta Jurídica',
          materia: msg.materia || materia,
          expedienteRef: activeExpediente?.expediente,
          sourceAgent: msg.orchestrationPlan?.selectedAgents.map((a) => a.catalogId).join(', ') || '#151',
          riskLevel: msg.orchestrationPlan?.riskLevel === 'alto' ? 'alto' : 'medio',
          contentPreview: msg.text.slice(0, 3000),
          validationWarnings: msg.verificationReport?.requiresOfficialVerification || [],
        }),
      });
      if (res.ok) {
        setSentReviewIds((prev) => ({ ...prev, [msg.id]: true }));
      }
    } catch {
      // Mantiene UX sin bloquear
    }
  };

  const activeRagStep = RAG_STEPS[selectedRagStep];

  return (
    <div className="space-y-5">
      <WorkspaceVisualHeader
        eyebrow="Módulo 01 · Núcleo Inteligente"
        title="LEXIA AI · Asistencia Jurídica Especializada"
        description="Diálogo técnico sobre legislación y jurisprudencia paraguaya con trazabilidad normativa, progreso en tiempo real, contexto documental y memoria por expediente."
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
              Grounding actual activo: índice léxico curado y fuentes oficiales importadas en PostgreSQL + búsqueda híbrida vectorial/léxica sobre documentos OCR privados aislados por estudio.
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
                        if (isTyping) return;
                        hasUserInteractedRef.current = true;
                        setActiveConvId(conv.id);
                        onChangeMateria(conv.materia);
                      }}
                      className="flex-1 text-left truncate cursor-pointer"
                    >
                      {conv.title}
                    </button>
                    {conversations.length > 1 && !isTyping && (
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
                    disabled={isTyping}
                    title={
                      m === 'Fast'
                        ? 'Respuesta rápida con el proveedor IA activo (Ollama local o Gemini opcional)'
                        : m === 'Pro'
                          ? 'Análisis equilibrado con contexto RAG normativo y privado del estudio'
                          : 'Investigación profunda multi-criterio con verificación ampliada'
                    }
                    className={`px-3 py-1 rounded-lg text-xs font-semibold transition cursor-pointer disabled:cursor-not-allowed ${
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
                  vincula un expediente. LEXIA AI asiste tu análisis con trazabilidad normativa y
                  progreso en vivo sin sustituir tu criterio profesional.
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
                  className={`max-w-[92%] md:max-w-[80%] rounded-2xl px-4 py-3.5 text-sm leading-relaxed ${
                    msg.role === 'user'
                      ? 'bg-[#0B1020] dark:bg-[#2F5FFF] text-white shadow-sm'
                      : msg.isError
                      ? 'bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-700/60 text-amber-950 dark:text-amber-100'
                      : 'bg-[var(--surface)] border border-[var(--border)] text-[var(--text)] shadow-sm'
                  }`}
                >
                  {msg.role === 'ai' && (
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5 text-xs">
                      <div className="flex flex-wrap items-center gap-2 text-[var(--text-3)]">
                        <span className="font-semibold text-[var(--text)]">
                          {msg.isError ? 'Aviso del sistema' : `LEXIA AI · ${msg.materia || materia}`}
                        </span>
                        {msg.modelUsed && (
                          <span className="font-mono-tech text-[11px]">{msg.modelUsed}</span>
                        )}
                        {typeof msg.timingMs === 'number' && (
                          <span className="font-mono-tech tabular-nums text-[11px]">
                            · {(msg.timingMs / 1000).toFixed(1)}s
                          </span>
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

                  {(msg.citation || msg.ragTrace || msg.orchestrationPlan || msg.verificationReport) && !msg.isError && (
                    <div className="mt-3 pt-2.5 border-t border-[var(--border)] space-y-2 text-xs">
                      {msg.citation && (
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
                      )}

                      {msg.ragTrace && (
                        <div className="text-[11px] font-mono-tech text-[var(--text-3)] leading-relaxed">
                          Grounding: {msg.ragTrace.groundingMode} ({msg.ragTrace.retrievedCount}{' '}
                          {msg.ragTrace.retrievedCount === 1 ? 'fragmento' : 'fragmentos'})
                          {msg.ragTrace.retrievedRefs.length > 0 &&
                            ` · ${msg.ragTrace.retrievedRefs.map((r) => `${r.ley} ${r.numero}`).join(' | ')}`}
                        </div>
                      )}

                      {msg.orchestrationPlan && (
                        <div className="text-[11px] text-[var(--text-2)] bg-[var(--surface-2)] px-2.5 py-2 rounded-xl border border-[var(--border)] space-y-1">
                          <div className="font-semibold text-[var(--text)]">
                            Orquestador #151: {msg.orchestrationPlan.intentLabel} · Riesgo {msg.orchestrationPlan.riskLevel}
                          </div>
                          <div className="font-mono-tech text-[10.5px] text-[var(--text-3)]">
                            Agentes: {msg.orchestrationPlan.selectedAgents.map((a) => a.catalogId).join(' → ')}
                          </div>
                        </div>
                      )}

                      {msg.verificationReport && (
                        <div className="p-2.5 rounded-xl bg-[var(--surface-2)] border border-[var(--border)] text-[11px] space-y-1.5">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="font-semibold text-[var(--text)]">
                              Control Epistémico (#9/#153/#154) · Riesgo alucinación:{' '}
                              <span
                                className={
                                  msg.verificationReport.hallucinationRisk === 'bajo'
                                    ? 'text-emerald-700 dark:text-emerald-400 uppercase'
                                    : 'text-amber-700 dark:text-amber-300 uppercase'
                                }
                              >
                                {msg.verificationReport.hallucinationRisk}
                              </span>
                            </span>
                            <button
                              type="button"
                              disabled={Boolean(sentReviewIds[msg.id])}
                              onClick={() => void handleSendToHumanReview(msg)}
                              className="px-2.5 py-1 rounded-lg border border-[var(--border)] bg-[var(--surface)] hover:border-[#2F5FFF] dark:hover:border-[#D6B25E] text-[10.5px] font-semibold cursor-pointer disabled:opacity-60"
                            >
                              {sentReviewIds[msg.id]
                                ? 'En cola de Revisión Humana ✓'
                                : 'Enviar a Revisión Humana (#157)'}
                            </button>
                          </div>
                          <p className="text-[var(--text-2)] leading-relaxed">
                            {msg.verificationReport.epistemicSummary.notaIntegridad}
                          </p>
                          {msg.verificationReport.privateDocRefsUsed.length > 0 && (
                            <div className="font-mono-tech text-[10.5px] lex-gold-text">
                              Docs privados: {msg.verificationReport.privateDocRefsUsed.join(' | ')}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            ))}

            {/* Indicador de Progreso en Tiempo Real + Streaming en Vivo */}
            {isTyping && streamProgress && (
              <div className="flex justify-start" aria-live="polite">
                <div className="w-full max-w-[92%] md:max-w-[82%] rounded-2xl p-4 sm:p-5 bg-[var(--surface)] border border-[var(--border)] shadow-sm space-y-3.5">
                  {/* Cabecera de progreso y controles */}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <Loader2 className="w-4 h-4 animate-spin lex-gold-text shrink-0" aria-hidden="true" />
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-[var(--text)] truncate">
                          {formatComplexityLabel(streamProgress.complexityLevel)}
                          {streamProgress.modelUsed ? ` · ${streamProgress.modelUsed}` : ''}
                        </div>
                        {streamProgress.complexityReasons.length > 0 && (
                          <div className="text-[11px] text-[var(--text-3)] truncate">
                            {streamProgress.complexityReasons.join(' · ')}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2.5 shrink-0">
                      <span className="font-mono-tech tabular-nums text-xs lex-gold-text font-semibold">
                        {streamProgress.progressPct}% · {elapsedSeconds}s
                      </span>
                      <button
                        type="button"
                        onClick={handleStopGeneration}
                        className="px-2.5 py-1 rounded-lg border border-[var(--border)] bg-[var(--surface-2)] hover:border-red-400 text-[11px] font-semibold text-[var(--text-2)] hover:text-red-600 dark:hover:text-red-400 inline-flex items-center gap-1 transition cursor-pointer"
                      >
                        <Square className="w-2.5 h-2.5 fill-current" aria-hidden="true" />
                        <span>Detener</span>
                      </button>
                    </div>
                  </div>

                  {/* Barra de progreso real accesible */}
                  <div
                    role="progressbar"
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={streamProgress.progressPct}
                    aria-label="Progreso del análisis jurídico en tiempo real"
                    className="h-1.5 w-full rounded-full bg-[var(--surface-2)] overflow-hidden border border-[var(--border)]"
                  >
                    <div
                      className="h-full bg-[#2F5FFF] dark:bg-[#D6B25E] transition-all duration-300 ease-out"
                      style={{ width: `${streamProgress.progressPct}%` }}
                    />
                  </div>

                  {/* Pipeline de 4 etapas en tiempo real */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {STREAM_PIPELINE_STEPS.map((item) => {
                      const isDone = streamProgress.stepIndex > item.step;
                      const isActive = streamProgress.stepIndex === item.step;
                      return (
                        <div
                          key={item.key}
                          className={`px-2.5 py-2 rounded-xl border text-[11px] flex items-center gap-1.5 transition-colors ${
                            isDone
                              ? 'bg-[var(--surface-2)] border-emerald-500/40 text-emerald-700 dark:text-emerald-300 font-medium'
                              : isActive
                                ? 'bg-[var(--surface-2)] border-[#2F5FFF] dark:border-[#D6B25E] text-[var(--text)] font-semibold'
                                : 'bg-[var(--bg)] border-[var(--border)] text-[var(--text-3)]'
                          }`}
                        >
                          {isDone ? (
                            <Check className="w-3 h-3 shrink-0" aria-hidden="true" />
                          ) : isActive ? (
                            <Loader2 className="w-3 h-3 animate-spin shrink-0 lex-gold-text" aria-hidden="true" />
                          ) : (
                            <span className="font-mono-tech tabular-nums text-[10px] w-3 text-center shrink-0">
                              {item.step}
                            </span>
                          )}
                          <span className="truncate">{item.label}</span>
                        </div>
                      );
                    })}
                  </div>

                  {/* Estado detallado actual */}
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs bg-[var(--surface-2)] px-3 py-2 rounded-xl border border-[var(--border)]">
                    <div className="min-w-0">
                      <span className="font-medium text-[var(--text)]">{streamProgress.message}</span>
                      {streamProgress.detail && (
                        <span className="block text-[11px] font-mono-tech text-[var(--text-3)] mt-0.5 truncate">
                          {streamProgress.detail}
                        </span>
                      )}
                    </div>
                    {streamProgress.wordCount > 0 && (
                      <span className="font-mono-tech tabular-nums text-[11px] text-[var(--text-2)] shrink-0">
                        {streamProgress.wordCount} palabras · {streamProgress.charCount} car.
                      </span>
                    )}
                  </div>

                  {/* Previsualización inmediata de agentes y fuentes RAG recuperadas */}
                  {streamProgress.orchestrationPlan && (
                    <div className="text-[11px] font-mono-tech text-[var(--text-2)] bg-[var(--bg)] px-3 py-2 rounded-xl border border-[var(--border)]">
                      <span className="lex-gold-text font-semibold">Orquestador #151: </span>
                      {streamProgress.orchestrationPlan.selectedAgents
                        .map((a) => `${a.catalogId} ${a.name}`)
                        .join(' · ')}
                    </div>
                  )}
                  {streamProgress.ragTrace && streamProgress.ragTrace.retrievedRefs.length > 0 && (
                    <div className="text-[11px] font-mono-tech text-[var(--text-2)] bg-[var(--bg)] px-3 py-2 rounded-xl border border-[var(--border)]">
                      <span className="lex-gold-text font-semibold">
                        Normativa recuperada ({streamProgress.ragTrace.retrievedCount}):{' '}
                      </span>
                      {streamProgress.ragTrace.retrievedRefs
                        .map((r) => `${r.ley} ${r.numero}`)
                        .join(' · ')}
                    </div>
                  )}

                  {/* Redacción incremental en vivo */}
                  {streamingDraftText ? (
                    <div className="pt-2 border-t border-[var(--border)] whitespace-pre-line text-sm text-[var(--text)] leading-relaxed">
                      {streamingDraftText}
                    </div>
                  ) : (
                    <div className="text-xs text-[var(--text-2)]">
                      {streamProgress.stage === 'thinking'
                        ? 'El modelo está verificando normativa aplicable, vigencia e hipótesis procesales antes de iniciar la redacción...'
                        : 'Preparando recuperación documental y enlace normativo paraguayo...'}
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
