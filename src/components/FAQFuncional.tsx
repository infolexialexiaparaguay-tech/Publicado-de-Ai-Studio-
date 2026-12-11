import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';

export interface FAQItem {
  id: string;
  question: string;
  answer: string;
  categoria: string;
}

const DEFAULT_FAQS: FAQItem[] = [
  {
    id: 'faq-1',
    question: '¿Cómo agendar una consulta jurídica?',
    answer:
      'Podés agendarla directamente a través de nuestro formulario de "Contacto Tiempo Real" en esta plataforma o enviando un mensaje directo a nuestro WhatsApp oficial +595 983 649 896. Nuestro equipo de abogados y el sistema LexIAParaguay te asignan turno prioritario con confirmación en menos de 15 minutos.',
    categoria: 'Atención',
  },
  {
    id: 'faq-2',
    question: '¿Atienden urgencias penales y niñez?',
    answer:
      'Sí. Contamos con guardia profesional para medidas cautelares penales, audiencias de imposición de medidas (Art. 242 CPP), hábeas corpus, medidas de protección contra la violencia doméstica (Ley 1600/00) y medidas de urgencia en el fuero de la Niñez y la Adolescencia (Ley 1680/01) las 24 horas.',
    categoria: 'Urgencias',
  },
  {
    id: 'faq-3',
    question: '¿Qué incluye LexIAParaguay PRO?',
    answer:
      'LexIAParaguay PRO incluye acceso ilimitado al Chat Jurídico Inteligente entrenado con las leyes y jurisprudencia de la CSJ paraguaya, auditoría automática de contratos con detección de cláusulas nulas y abusivas, redactor forense con formato oficial del Poder Judicial y calculadora avanzada de liquidaciones en Guaraníes.',
    categoria: 'Servicios',
  },
  {
    id: 'faq-4',
    question: '¿Cómo funciona el cálculo de plazos?',
    answer:
      'Se basa estrictamente en los Artículos 148, 149 y 150 del Código Procesal Civil Paraguayo. El cómputo inicia el día siguiente hábil a la notificación, excluyendo fines de semana y la lista oficial de feriados y asuetos judiciales del año 2026 fijados por la Corte Suprema de Justicia, con hora límite de cargo digital a las 18:00 hs.',
    categoria: 'Técnico',
  },
  {
    id: 'faq-5',
    question: '¿Mis datos están protegidos?',
    answer:
      'Absolutamente. La información ingresada, los expedientes y los borradores generados se tratan bajo estricto secreto profesional del abogado (Art. 97 del Código de Ética Judicial y leyes concordantes). No compartimos datos con terceros y la comunicación está cifrada de extremo a extremo.',
    categoria: 'Seguridad',
  },
  {
    id: 'faq-6',
    question: '¿Puedo exportar mis expedientes?',
    answer:
      'Sí, podés descargar los escritos judiciales generados en formato editable, imprimir directamente en tamaño estándar A4 según las acordadas del Expediente Judicial Electrónico del Poder Judicial (SGT), o copiar el texto completo al portapapeles con un solo clic.',
    categoria: 'Herramientas',
  },
];

interface FAQFuncionalProps {
  onOpenChatWithQuery?: (query: string) => void;
}

export const FAQFuncional: React.FC<FAQFuncionalProps> = ({ onOpenChatWithQuery }) => {
  const [faqs, setFaqs] = useState<FAQItem[]>(() => {
    // Check localStorage for admin custom FAQs
    try {
      const stored = localStorage.getItem('lexia_custom_faqs');
      if (stored) {
        return [...DEFAULT_FAQS, ...JSON.parse(stored)];
      }
    } catch {
      // fallback
    }
    return DEFAULT_FAQS;
  });

  const [search, setSearch] = useState('');
  const [openId, setOpenId] = useState<string | null>('faq-1');

  // Track views count in localStorage
  const [views, setViews] = useState<Record<string, number>>(() => {
    try {
      const v = localStorage.getItem('lexia_faq_views');
      return v ? JSON.parse(v) : {};
    } catch {
      return {};
    }
  });

  // Admin modal state for adding new FAQs from JSON
  const [showAdminModal, setShowAdminModal] = useState(false);
  const [adminJsonInput, setAdminJsonInput] = useState('');
  const [adminError, setAdminError] = useState('');

  const handleToggle = (id: string) => {
    if (openId === id) {
      setOpenId(null);
    } else {
      setOpenId(id);
      // increment view count
      const updatedViews = { ...views, [id]: (views[id] || 0) + 1 };
      setViews(updatedViews);
      try {
        localStorage.setItem('lexia_faq_views', JSON.stringify(updatedViews));
      } catch {}
    }
  };

  const filteredFaqs = faqs.filter(
    (f) =>
      f.question.toLowerCase().includes(search.toLowerCase()) ||
      f.answer.toLowerCase().includes(search.toLowerCase()) ||
      f.categoria.toLowerCase().includes(search.toLowerCase())
  );

  const handleAddFaqFromJson = () => {
    try {
      const parsed = JSON.parse(adminJsonInput);
      const itemsToAdd: FAQItem[] = Array.isArray(parsed) ? parsed : [parsed];

      // Validate structure
      for (const item of itemsToAdd) {
        if (!item.question || !item.answer) {
          throw new Error('Cada item debe contener al menos "question" y "answer"');
        }
        item.id = item.id || `custom-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`;
        item.categoria = item.categoria || 'General';
      }

      const updated = [...faqs, ...itemsToAdd];
      setFaqs(updated);
      const customOnly = updated.filter((item) => !DEFAULT_FAQS.some((d) => d.id === item.id));
      localStorage.setItem('lexia_custom_faqs', JSON.stringify(customOnly));
      setShowAdminModal(false);
      setAdminJsonInput('');
      setAdminError('');
    } catch (err: any) {
      setAdminError(`Error en el formato JSON: ${err.message}`);
    }
  };

  return (
    <section className="bg-white dark:bg-[#181B22] rounded-[20px] border border-[#E4E7EC] dark:border-[#292D33] p-6 md:p-8 shadow-[var(--shadow)] transition-colors">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#E4E7EC] dark:border-[#292D33] pb-5 mb-6">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-[#667085] dark:text-[#949CA6]">
            Respuestas Frecuentes
          </p>
          <h2 className="font-serif-display text-2xl md:text-3xl font-semibold tracking-tight text-[#111318] dark:text-white mt-1">
            Preguntas frecuentes de la plataforma
          </h2>
          <p className="text-xs sm:text-sm text-[#475467] dark:text-[#C0C5CC] mt-1">
            Dudas recurrentes sobre atención, plazos procesales, fueros y confidencialidad.
          </p>
        </div>

        <div className="w-full md:w-80 relative">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar pregunta o tema..."
            className="w-full h-11 pl-4 pr-9 rounded-xl border border-[#E4E7EC] dark:border-[#292D33] bg-[#F6F7F9] dark:bg-[#111318] text-sm text-[#111318] dark:text-white placeholder-[#667085] dark:placeholder-[#949CA6] focus:outline-none focus:border-[#0A1F3D] dark:focus:border-[#C0C5CC] transition"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#667085] hover:text-[#111318] dark:hover:text-white text-xs font-bold cursor-pointer"
            >
              ✕
            </button>
          )}
        </div>
      </div>

      {/* Accordion List with Motion */}
      <div className="space-y-3">
        {filteredFaqs.length === 0 ? (
          <div className="text-center py-8 text-slate-400 text-[13.5px]">
            No se encontraron preguntas que coincidan con "<span className="text-slate-700 font-semibold">{search}</span>".
          </div>
        ) : (
          filteredFaqs.map((faq) => {
            const isOpen = openId === faq.id;
            const viewCount = views[faq.id] || 0;

            return (
              <div
                key={faq.id}
                className="border border-[#E4E7EC] dark:border-[#292D33] hover:border-[#0A1F3D] dark:hover:border-[#C0C5CC] rounded-xl transition overflow-hidden bg-white dark:bg-[#111318]"
              >
                <button
                  type="button"
                  onClick={() => handleToggle(faq.id)}
                  className="w-full text-left p-4 md:px-5 flex items-center justify-between gap-4 cursor-pointer focus:outline-none"
                >
                  <div className="flex items-center gap-3">
                    <span className="font-semibold text-sm md:text-[15px] text-[#111318] dark:text-white">
                      {faq.question}
                    </span>
                    {viewCount > 2 && (
                      <span className="hidden sm:inline-block text-xs text-[#667085] dark:text-[#949CA6] font-mono-tech">
                        · {viewCount} consultas
                      </span>
                    )}
                  </div>
                  <div
                    className={`w-8 h-8 rounded-lg flex items-center justify-center font-bold text-sm transition-colors shrink-0 ${
                      isOpen
                        ? 'bg-[#0A1F3D] text-white dark:bg-white dark:text-[#111318]'
                        : 'bg-[#F6F7F9] dark:bg-[#181B22] text-[#475467] dark:text-[#C0C5CC]'
                    }`}
                  >
                    {isOpen ? '−' : '+'}
                  </div>
                </button>

                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.2, ease: 'easeInOut' }}
                      className="overflow-hidden"
                    >
                      <div className="px-5 pb-5 pt-3 text-sm leading-relaxed text-[#475467] dark:text-[#C0C5CC] border-t border-[#E4E7EC] dark:border-[#292D33] bg-[#F6F7F9]/60 dark:bg-[#181B22]/60">
                        {faq.answer}
                        <div className="mt-3 flex items-center justify-between text-xs text-[#667085] dark:text-[#949CA6]">
                          <span>Categoría: {faq.categoria}</span>
                          <button
                            type="button"
                            onClick={() => onOpenChatWithQuery && onOpenChatWithQuery(faq.question)}
                            className="text-[#0A1F3D] dark:text-white hover:underline font-semibold cursor-pointer"
                          >
                            Profundizar en LEXIA AI →
                          </button>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })
        )}
      </div>

      <div className="mt-6 pt-5 border-t border-[#E4E7EC] dark:border-[#292D33] flex flex-col sm:flex-row items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => {
            if (onOpenChatWithQuery) {
              onOpenChatWithQuery('Hola LEXIA AI, necesito orientación jurídica conforme a la legislación paraguaya.');
            }
          }}
          className="w-full sm:w-auto px-5 py-2.5 min-h-[42px] rounded-lg bg-[#0A1F3D] dark:bg-white hover:bg-[#13325f] dark:hover:bg-[#E4E7EC] text-white dark:text-[#111318] font-semibold text-xs transition flex items-center justify-center gap-2 cursor-pointer"
        >
          <span>¿No encontraste tu duda? Consultar con LEXIA AI</span>
          <span>→</span>
        </button>

        <button
          type="button"
          onClick={() => setShowAdminModal(true)}
          className="text-xs text-[#667085] dark:text-[#949CA6] hover:text-[#111318] dark:hover:text-white underline cursor-pointer"
        >
          Administrar / Agregar FAQs (JSON)
        </button>
      </div>

      {showAdminModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#111318] text-[#111318] dark:text-white rounded-xl max-w-lg w-full p-6 shadow-2xl border border-[#E4E7EC] dark:border-[#292D33]">
            <div className="flex justify-between items-center mb-3">
              <h3 className="font-semibold text-base">Agregar FAQs desde JSON</h3>
              <button
                type="button"
                onClick={() => setShowAdminModal(false)}
                className="w-8 h-8 rounded-lg bg-[#F6F7F9] dark:bg-[#181B22] text-[#475467] dark:text-[#C0C5CC] grid place-items-center font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>
            <p className="text-xs text-[#667085] dark:text-[#949CA6] mb-2">
              Ingresá un objeto JSON o array de FAQs con <code>question</code> y <code>answer</code>:
            </p>
            <textarea
              rows={6}
              value={adminJsonInput}
              onChange={(e) => setAdminJsonInput(e.target.value)}
              placeholder={`[
  {
    "question": "¿Tienen sede en Ciudad del Este?",
    "answer": "Sí, atendemos casos en Alto Paraná y coordinamos por medios telemáticos.",
    "categoria": "Sedes"
  }
]`}
              className="w-full p-3 font-mono text-[12px] rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            {adminError && (
              <div className="text-red-500 text-[11px] mt-1 font-semibold">{adminError}</div>
            )}
            <div className="mt-4 flex justify-end gap-2">
              <button
                onClick={() => setShowAdminModal(false)}
                className="px-4 py-2 rounded-full border border-slate-300 text-slate-600 text-[12px] font-medium"
              >
                Cancelar
              </button>
              <button
                onClick={handleAddFaqFromJson}
                className="px-5 py-2 rounded-full bg-blue-600 text-white text-[12px] font-semibold"
              >
                Guardar FAQs
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
