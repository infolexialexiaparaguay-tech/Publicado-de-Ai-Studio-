import React, { useState, useEffect } from 'react';
import { Check, Clock, MessageSquare, Send } from 'lucide-react';
import { buildApiEndpoint, INTEGRATION_CONFIG } from '../config/integration';

export function useParaguayClock() {
  const [timeStr, setTimeStr] = useState('');
  const [dateStr, setDateStr] = useState('');
  const [rawDate, setRawDate] = useState<Date>(new Date());

  useEffect(() => {
    const update = () => {
      const now = new Date();
      setRawDate(now);

      const timeFormatter = new Intl.DateTimeFormat('es-PY', {
        timeZone: 'America/Asuncion',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false,
      });

      const dateFormatter = new Intl.DateTimeFormat('es-PY', {
        timeZone: 'America/Asuncion',
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      });

      setTimeStr(timeFormatter.format(now));
      setDateStr(dateFormatter.format(now));
    };

    update();
    const interval = setInterval(update, 1000);
    return () => clearInterval(interval);
  }, []);

  return { timeStr, dateStr, rawDate };
}

interface ContactModalProps {
  onSuccess?: () => void;
}

export const ContactRealtimeSection: React.FC<ContactModalProps> = () => {
  const { timeStr, dateStr } = useParaguayClock();

  const [form, setForm] = useState({
    nombre: '',
    tipo: 'Particular',
    whatsapp: '',
    area: 'Civil y Comercial',
  });

  const [whatsappValid, setWhatsappValid] = useState<boolean | null>(null);
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState<{
    show: boolean;
    isError?: boolean;
    msg: string;
    timestamp: string;
  } | null>(null);

  const validateParaguayPhone = (val: string): boolean => {
    const clean = val.replace(/[\s\-\(\)]/g, '');
    const regex = /^(\+?595\s?9[6-9]\d{7}|09[6-9]\d{7}|9[6-9]\d{7})$/;
    return regex.test(clean);
  };

  const handlePhoneChange = (val: string) => {
    setForm((prev) => ({ ...prev, whatsapp: val }));
    if (!val.trim()) {
      setWhatsappValid(null);
    } else {
      setWhatsappValid(validateParaguayPhone(val));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.nombre.trim()) return;

    if (!validateParaguayPhone(form.whatsapp)) {
      setWhatsappValid(false);
      return;
    }

    setLoading(true);

    const leadPayload = {
      ...form,
      timestampOficialPy: `${dateStr} ${timeStr} (America/Asuncion)`,
      isoTimestamp: new Date().toISOString(),
      origen: 'Web LexIAParaguay - Contacto Tiempo Real',
    };

    try {
      const res = await fetch(buildApiEndpoint(INTEGRATION_CONFIG.ENDPOINTS.leadWebhook), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(leadPayload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(
          data?.error || `No se pudo registrar la solicitud (HTTP ${res.status}).`
        );
      }

      setToast({
        show: true,
        isError: false,
        msg: `Solicitud registrada correctamente. Contacto asignado al WhatsApp ${form.whatsapp}.`,
        timestamp: `${timeStr} - ${dateStr}`,
      });

      setForm({
        nombre: '',
        tipo: 'Particular',
        whatsapp: '',
        area: 'Civil y Comercial',
      });
      setWhatsappValid(null);
    } catch (err: unknown) {
      setToast({
        show: true,
        isError: true,
        msg:
          err instanceof Error
            ? `${err.message} Puedes escribirnos directamente por WhatsApp.`
            : 'No se pudo conectar con el servidor. Puedes escribirnos directamente por WhatsApp.',
        timestamp: `${timeStr} - ${dateStr}`,
      });
    } finally {
      setLoading(false);
      setTimeout(() => {
        setToast(null);
      }, 7000);
    }
  };

  return (
    <section
      id="contacto-tiempo-real"
      className="w-full lex-card text-[var(--text)] rounded-[28px] p-6 md:p-8 transition-colors"
    >
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-[var(--border)] pb-5 mb-6">
        <div>
          <p className="text-xs font-mono-tech uppercase tracking-widest lex-gold-text">
            Despacho y Atención en Tiempo Real
          </p>
          <h2 className="font-serif-display text-2xl sm:text-3xl font-semibold tracking-tight text-[var(--text)] mt-1">
            Coordinación de consulta profesional
          </h2>
          <p className="text-xs sm:text-sm text-[var(--text-2)] mt-1">
            Registro directo vinculado a horario oficial de la República del Paraguay.
          </p>
        </div>

        <div className="bg-[#05070F] text-white border border-white/10 rounded-2xl px-4 py-3 flex items-center gap-3.5 shrink-0">
          <Clock className="w-4 h-4 text-[#E7C878] shrink-0" aria-hidden="true" />
          <div className="leading-tight">
            <div className="text-[10px] text-[#E7C878] font-mono-tech uppercase tracking-wider">
              Hora Oficial PY · America/Asuncion
            </div>
            <div className="text-lg font-mono-tech tabular-nums font-semibold text-white mt-0.5">
              {timeStr || '--:--:--'}
            </div>
            <div className="text-[11px] text-[#CBD5E1] capitalize">{dateStr}</div>
          </div>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <label className="block">
            <span className="block text-[11px] font-semibold text-[var(--text-3)] uppercase tracking-wider mb-1.5">
              Nombre completo *
            </span>
            <input
              type="text"
              required
              value={form.nombre}
              onChange={(e) => setForm({ ...form, nombre: e.target.value })}
              placeholder="Ej: Dr. Carlos Aranda"
              className="w-full h-11 px-3.5 rounded-xl bg-[var(--surface-2)] text-[var(--text)] placeholder-[var(--text-3)] border border-[var(--border)] focus:outline-none focus:border-[#2F5FFF] dark:focus:border-[#D6B25E] text-sm transition"
            />
          </label>

          <label className="block">
            <span className="block text-[11px] font-semibold text-[var(--text-3)] uppercase tracking-wider mb-1.5">
              Tipo de solicitante
            </span>
            <select
              value={form.tipo}
              onChange={(e) => setForm({ ...form, tipo: e.target.value })}
              className="w-full h-11 px-3.5 rounded-xl bg-[var(--surface-2)] text-[var(--text)] border border-[var(--border)] focus:outline-none focus:border-[#2F5FFF] dark:focus:border-[#D6B25E] text-sm transition cursor-pointer"
            >
              <option value="Particular">Particular / Persona Física</option>
              <option value="Empresa">Empresa / Razón Social (S.A. / S.R.L.)</option>
              <option value="Estudio Jurídico">Estudio Jurídico / Colega Abogado</option>
              <option value="Gremio o Asociación">Gremio o Asociación</option>
            </select>
          </label>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-[11px] font-semibold text-[var(--text-3)] uppercase tracking-wider">
                WhatsApp *
              </label>
              {whatsappValid === true && (
                <span className="text-[11px] text-emerald-700 dark:text-emerald-400 font-semibold">
                  Formato PY válido
                </span>
              )}
              {whatsappValid === false && (
                <span className="text-[11px] text-red-600 dark:text-red-400 font-semibold">
                  Ingrese +595 o 09XX
                </span>
              )}
            </div>
            <input
              type="tel"
              required
              value={form.whatsapp}
              onChange={(e) => handlePhoneChange(e.target.value)}
              placeholder="+595 983 649 896"
              className={`w-full h-11 px-3.5 rounded-xl bg-[var(--surface-2)] text-[var(--text)] placeholder-[var(--text-3)] border text-sm font-mono-tech transition focus:outline-none ${
                whatsappValid === false
                  ? 'border-red-500'
                  : whatsappValid === true
                  ? 'border-emerald-600 dark:border-emerald-400'
                  : 'border-[var(--border)] focus:border-[#2F5FFF] dark:focus:border-[#D6B25E]'
              }`}
            />
            <p className="text-[11px] text-[var(--text-3)] mt-1">
              Formato nacional: +595 983 649 896 ó 0983 649 896.
            </p>
          </div>

          <label className="block">
            <span className="block text-[11px] font-semibold text-[var(--text-3)] uppercase tracking-wider mb-1.5">
              Área jurídica de consulta
            </span>
            <select
              value={form.area}
              onChange={(e) => setForm({ ...form, area: e.target.value })}
              className="w-full h-11 px-3.5 rounded-xl bg-[var(--surface-2)] text-[var(--text)] border border-[var(--border)] focus:outline-none focus:border-[#2F5FFF] dark:focus:border-[#D6B25E] text-sm transition cursor-pointer"
            >
              <option value="Civil y Comercial">Civil y Comercial (Contratos, Daños, Usucapión)</option>
              <option value="Penal">Penal (Defensas, Querellas, Medidas Cautelares)</option>
              <option value="Laboral">Laboral (Despidos, Preaviso, Liquidaciones)</option>
              <option value="Niñez">Niñez y Adolescencia (Alimentos, Relacionamiento)</option>
              <option value="Familia">Familia (Divorcios, Sucesiones, Homologaciones)</option>
              <option value="Administrativo">Administrativo y Contencioso</option>
              <option value="Constitucional">Constitucional (Amparos, Inconstitucionalidad)</option>
              <option value="Tributario">Tributario (DNIT, IRE, IVA, Auditoría)</option>
            </select>
          </label>
        </div>

        <div className="pt-2 flex flex-col sm:flex-row items-center gap-3">
          <button
            type="submit"
            disabled={loading}
            className="w-full sm:w-auto flex-1 h-11 px-5 rounded-xl bg-[#0B1020] dark:bg-[#D6B25E] text-white dark:text-[#05070F] font-semibold text-xs sm:text-sm hover:opacity-90 transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
          >
            <Send className="w-4 h-4" aria-hidden="true" />
            <span>{loading ? 'Registrando solicitud...' : 'Agendar consulta profesional'}</span>
          </button>

          <a
            href={`https://wa.me/595983649896?text=${encodeURIComponent(
              `Hola LexIAParaguay, deseo coordinar una consulta jurídica. Hora: ${timeStr}`
            )}`}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full sm:w-auto h-11 px-5 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] text-[var(--text)] font-semibold text-xs sm:text-sm hover:border-[var(--border-2)] transition flex items-center justify-center gap-2"
          >
            <MessageSquare className="w-4 h-4 lex-gold-text" aria-hidden="true" />
            <span>Escribir directo por WhatsApp</span>
          </a>
        </div>
      </form>

      {toast?.show && (
        <div
          className={`mt-4 p-4 rounded-2xl bg-[#05070F] text-white border flex items-start gap-3 ${
            toast.isError ? 'border-amber-500/50' : 'border-[#D6B25E]/30'
          }`}
        >
          <Check
            className={`w-5 h-5 shrink-0 mt-0.5 ${
              toast.isError ? 'text-amber-300' : 'text-emerald-300'
            }`}
            aria-hidden="true"
          />
          <div className="flex-1 text-xs sm:text-sm">
            <div className="font-semibold mb-0.5">
              {toast.isError
                ? 'No se pudo registrar automáticamente'
                : 'Solicitud registrada en el sistema'}
            </div>
            <p className="text-[#CBD5E1]">{toast.msg}</p>
            <div className="text-[11px] text-[#E7C878] mt-1 font-mono-tech">
              Registro oficial: {toast.timestamp} (Hora Oficial Paraguay)
            </div>
          </div>
          <button
            type="button"
            onClick={() => setToast(null)}
            className="text-[#94A3B8] hover:text-white text-xs font-semibold cursor-pointer"
          >
            Cerrar
          </button>
        </div>
      )}
    </section>
  );
};
