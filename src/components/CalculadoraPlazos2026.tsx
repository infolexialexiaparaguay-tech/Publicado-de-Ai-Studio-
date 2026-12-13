import React, { useState, useEffect, useMemo } from 'react';
import { Calendar, Clock, MessageSquare, Scale } from 'lucide-react';
import { useParaguayClock } from './ContactRealtimeSection';

export const FERIADOS_PARAGUAY_2026 = [
  { fecha: '2026-01-01', nombre: 'Año Nuevo' },
  { fecha: '2026-03-01', nombre: 'Día de los Héroes (1 de Marzo)' },
  { fecha: '2026-04-02', nombre: 'Jueves Santo' },
  { fecha: '2026-04-03', nombre: 'Viernes Santo' },
  { fecha: '2026-04-30', nombre: 'Día del Maestro (Asueto Judicial tradicional)' },
  { fecha: '2026-05-01', nombre: 'Día del Trabajador' },
  { fecha: '2026-05-14', nombre: 'Independencia Nacional (Día 1)' },
  { fecha: '2026-05-15', nombre: 'Independencia Nacional (Día 2)' },
  { fecha: '2026-06-12', nombre: 'Paz del Chaco' },
  { fecha: '2026-08-15', nombre: 'Fundación de Asunción' },
  { fecha: '2026-09-29', nombre: 'Victoria de Boquerón' },
  { fecha: '2026-12-08', nombre: 'Virgen de Caacupé' },
  { fecha: '2026-12-25', nombre: 'Navidad' },
];

export const FERIADOS_SET = new Set(FERIADOS_PARAGUAY_2026.map((f) => f.fecha));

export type PlazoType =
  | 'habiles_3'
  | 'habiles_5'
  | 'habiles_6'
  | 'habiles_9'
  | 'habiles_15'
  | 'habiles_18'
  | 'habiles_30'
  | 'horas_24'
  | 'horas_48'
  | 'corridos_5'
  | 'corridos_10'
  | 'corridos_30';

interface PlazoConfig {
  label: string;
  tipo: 'habiles' | 'horas' | 'corridos';
  valor: number;
  articuloReferencia: string;
}

const PLAZOS_MAP: Record<PlazoType, PlazoConfig> = {
  habiles_3: { label: '3 días hábiles (Reposición / Aclaratoria)', tipo: 'habiles', valor: 3, articuloReferencia: 'Art. 390 CPC' },
  habiles_5: { label: '5 días hábiles (Apelación / Excepciones juicio ejecutivo)', tipo: 'habiles', valor: 5, articuloReferencia: 'Arts. 396 y 451 CPC' },
  habiles_6: { label: '6 días hábiles (Contestación de incidentes / excepciones)', tipo: 'habiles', valor: 6, articuloReferencia: 'Art. 182 CPC' },
  habiles_9: { label: '9 días hábiles (Juicio de menor cuantía / Traslados especiales)', tipo: 'habiles', valor: 9, articuloReferencia: 'CPC Paraguayo' },
  habiles_15: { label: '15 días hábiles (Expresión de agravios 2da Instancia)', tipo: 'habiles', valor: 15, articuloReferencia: 'Art. 418 CPC' },
  habiles_18: { label: '18 días hábiles (Contestación demanda ordinaria)', tipo: 'habiles', valor: 18, articuloReferencia: 'Art. 215 CPC' },
  habiles_30: { label: '30 días hábiles (Término ordinario de prueba)', tipo: 'habiles', valor: 30, articuloReferencia: 'Art. 253 CPC' },
  horas_24: { label: '24 horas (Medidas cautelares urgentes)', tipo: 'horas', valor: 24, articuloReferencia: 'Art. 693 CPC' },
  horas_48: { label: '48 horas (Amparo constitucional / Vistas)', tipo: 'horas', valor: 48, articuloReferencia: 'Art. 570 CPC / Art. 134 CN' },
  corridos_5: { label: '5 días corridos (Plazos perentorios especiales)', tipo: 'corridos', valor: 5, articuloReferencia: 'Art. 148 CPC' },
  corridos_10: { label: '10 días corridos (Términos fatales)', tipo: 'corridos', valor: 10, articuloReferencia: 'Art. 149 CPC' },
  corridos_30: { label: '30 días corridos (Plazo de caducidad)', tipo: 'corridos', valor: 30, articuloReferencia: 'Art. 172 CPC' },
};

const ASUNCION_PARTS_FORMATTER = new Intl.DateTimeFormat('en-US', {
  timeZone: 'America/Asuncion',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hour12: false,
});

function getAsuncionDateKey(date: Date = new Date()): string {
  const parts = ASUNCION_PARTS_FORMATTER.formatToParts(date);
  const y = parts.find((p) => p.type === 'year')?.value || '2026';
  const m = parts.find((p) => p.type === 'month')?.value || '01';
  const d = parts.find((p) => p.type === 'day')?.value || '01';
  return `${y}-${m}-${d}`;
}

function buildAsuncionDate(year: number, month: number, day: number, hour: number, minute: number): Date {
  const utcGuess = Date.UTC(year, month - 1, day, hour, minute, 0);
  const parts = ASUNCION_PARTS_FORMATTER.formatToParts(new Date(utcGuess));
  const aY = Number(parts.find((p) => p.type === 'year')?.value || year);
  const aM = Number(parts.find((p) => p.type === 'month')?.value || month);
  const aD = Number(parts.find((p) => p.type === 'day')?.value || day);
  const rawHour = Number(parts.find((p) => p.type === 'hour')?.value || hour);
  const aH = rawHour === 24 ? 0 : rawHour;
  const aMin = Number(parts.find((p) => p.type === 'minute')?.value || minute);
  const asuncionAsUtc = Date.UTC(aY, aM - 1, aD, aH, aMin, 0);
  const offsetMs = asuncionAsUtc - utcGuess;
  return new Date(utcGuess - offsetMs);
}

export const CalculadoraPlazos2026: React.FC = () => {
  const { timeStr, dateStr } = useParaguayClock();

  const [fechaInicio, setFechaInicio] = useState(() => getAsuncionDateKey());

  const [tipoPlazo, setTipoPlazo] = useState<PlazoType>('habiles_18');
  const [horaNotificacion, setHoraNotificacion] = useState('12:00');
  const [nowMinute, setNowMinute] = useState(Date.now());

  useEffect(() => {
    const timer = setInterval(() => {
      setNowMinute(Date.now());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const calculo = useMemo(() => {
    if (!fechaInicio) return null;

    const parsedParts = fechaInicio.split('-').map(Number);
    if (parsedParts.length !== 3 || parsedParts.some((n) => !Number.isFinite(n))) return null;
    const [y, m, d] = parsedParts;

    const config = PLAZOS_MAP[tipoPlazo];

    const toUtcDateKey = (date: Date) => {
      const yy = date.getUTCFullYear();
      const mm = String(date.getUTCMonth() + 1).padStart(2, '0');
      const dd = String(date.getUTCDate()).padStart(2, '0');
      return `${yy}-${mm}-${dd}`;
    };

    const isHabil = (date: Date) => {
      const day = date.getUTCDay();
      if (day === 0 || day === 6) return false;
      const dateKey = toUtcDateKey(date);
      if (FERIADOS_SET.has(dateKey)) return false;
      return true;
    };

    let deadlineDate: Date;
    const feriadosIntermedios: { fecha: string; nombre: string }[] = [];

    if (config.tipo === 'horas') {
      const [rawNh, rawNm] = horaNotificacion.split(':').map(Number);
      const nh = Number.isFinite(rawNh) ? rawNh : 12;
      const nm = Number.isFinite(rawNm) ? rawNm : 0;
      const baseDate = buildAsuncionDate(y, m, d, nh, nm);
      deadlineDate = new Date(baseDate.getTime() + config.valor * 60 * 60 * 1000);
    } else if (config.tipo === 'corridos') {
      const cursor = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
      cursor.setUTCDate(cursor.getUTCDate() + config.valor);
      while (!isHabil(cursor)) {
        const dateKey = toUtcDateKey(cursor);
        const feriadoMatch = FERIADOS_PARAGUAY_2026.find((f) => f.fecha === dateKey);
        if (feriadoMatch && !feriadosIntermedios.some((f) => f.fecha === dateKey)) {
          feriadosIntermedios.push(feriadoMatch);
        }
        cursor.setUTCDate(cursor.getUTCDate() + 1);
      }
      deadlineDate = buildAsuncionDate(
        cursor.getUTCFullYear(),
        cursor.getUTCMonth() + 1,
        cursor.getUTCDate(),
        18,
        0
      );
    } else {
      let diasContados = 0;
      const curr = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
      curr.setUTCDate(curr.getUTCDate() + 1);

      while (diasContados < config.valor) {
        const dateKey = toUtcDateKey(curr);
        if (isHabil(curr)) {
          diasContados++;
        } else {
          const feriadoMatch = FERIADOS_PARAGUAY_2026.find((f) => f.fecha === dateKey);
          if (feriadoMatch && !feriadosIntermedios.some((f) => f.fecha === dateKey)) {
            feriadosIntermedios.push(feriadoMatch);
          }
        }

        if (diasContados < config.valor) {
          curr.setUTCDate(curr.getUTCDate() + 1);
        }
      }

      deadlineDate = buildAsuncionDate(
        curr.getUTCFullYear(),
        curr.getUTCMonth() + 1,
        curr.getUTCDate(),
        18,
        0
      );
    }

    const diffMs = deadlineDate.getTime() - nowMinute;
    const isVencido = diffMs <= 0;
    const totalHoursLeft = diffMs / (1000 * 60 * 60);

    const semaforo: 'verde' | 'amarillo' | 'rojo' = isVencido
      ? 'rojo'
      : totalHoursLeft < 48
      ? 'amarillo'
      : 'verde';

    const absDiff = Math.abs(diffMs);
    const cdDays = Math.floor(absDiff / (1000 * 60 * 60 * 24));
    const cdHours = Math.floor((absDiff / (1000 * 60 * 60)) % 24);
    const cdMinutes = Math.floor((absDiff / (1000 * 60)) % 60);
    const cdSeconds = Math.floor((absDiff / 1000) % 60);

    const deadlineFormatted = new Intl.DateTimeFormat('es-PY', {
      timeZone: 'America/Asuncion',
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(deadlineDate);

    const deadlineTimeFormatted = new Intl.DateTimeFormat('es-PY', {
      timeZone: 'America/Asuncion',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).format(deadlineDate);

    return {
      deadlineDate,
      deadlineFormatted,
      deadlineTimeFormatted,
      isVencido,
      totalHoursLeft,
      semaforo,
      cdDays,
      cdHours,
      cdMinutes,
      cdSeconds,
      config,
      feriadosIntermedios,
    };
  }, [fechaInicio, tipoPlazo, horaNotificacion, nowMinute]);

  const handleAddToCalendar = () => {
    if (!calculo) return;
    const { deadlineDate, deadlineTimeFormatted, config } = calculo;
    const title = `Vencimiento Judicial: ${config.label}`;
    const desc = `Vencimiento calculado según Art. 148 del Código Procesal Civil Paraguayo por LexIAParaguay. Hora límite PY: ${deadlineTimeFormatted} hs. Ref: ${config.articuloReferencia}`;

    const formatIcsUtc = (date: Date) =>
      date.toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z';

    const icsStart = formatIcsUtc(deadlineDate);
    const icsEnd = formatIcsUtc(new Date(deadlineDate.getTime() + 60 * 60 * 1000));

    const icsContent = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//LexIAParaguay//Calculadora Plazos//ES',
      'BEGIN:VEVENT',
      `SUMMARY:${title}`,
      `DESCRIPTION:${desc}`,
      `DTSTART:${icsStart}`,
      `DTEND:${icsEnd}`,
      'STATUS:CONFIRMED',
      'END:VEVENT',
      'END:VCALENDAR',
    ].join('\r\n');

    const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Vencimiento_Judicial_${fechaInicio}.ics`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const whatsappNotifyUrl = useMemo(() => {
    if (!calculo) return 'https://wa.me/595983649896';
    const msg = `Alerta de Plazo Judicial - LexIAParaguay\nPlazo: ${calculo.config.label}\nFecha Notificación: ${fechaInicio}\nFecha de Vencimiento: ${calculo.deadlineFormatted} a las ${calculo.deadlineTimeFormatted} hs\nEstado: ${calculo.isVencido ? 'VENCIDO' : `${calculo.cdDays}d ${calculo.cdHours}h ${calculo.cdMinutes}m restantes`}\nFundamento: Art. 148 CPC Paraguayo.\nHora oficial PY: ${timeStr}`;
    return `https://wa.me/595983649896?text=${encodeURIComponent(msg)}`;
  }, [calculo, fechaInicio, timeStr]);

  return (
    <div className="lex-card text-[var(--text)] rounded-[28px] p-6 md:p-8 transition-colors">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-[var(--border)] pb-5 mb-6">
        <div>
          <p className="text-xs font-mono-tech uppercase tracking-widest lex-gold-text">
            Código Procesal Civil Paraguayo · Módulo 07
          </p>
          <h3 className="font-serif-display text-2xl sm:text-3xl font-semibold text-[var(--text)] flex items-center gap-2.5 mt-1">
            <Scale className="w-5 h-5 text-[#2F5FFF] dark:text-[#E7C878] shrink-0" aria-hidden="true" />
            <span>Calculadora de Plazos Judiciales 2026</span>
          </h3>
          <p className="text-xs sm:text-sm text-[var(--text-2)] mt-1">
            Cómputo según Arts. 148–150 CPC con exclusión de fines de semana y feriados judiciales CSJ 2026.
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

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <label className="block">
          <span className="block text-[11px] font-semibold text-[var(--text-3)] uppercase tracking-wider mb-1.5">
            Fecha de notificación (cédula / nota)
          </span>
          <input
            type="date"
            value={fechaInicio}
            onChange={(e) => setFechaInicio(e.target.value)}
            className="w-full h-11 px-3.5 rounded-xl bg-[var(--surface-2)] text-[var(--text)] border border-[var(--border)] focus:outline-none focus:border-[#2F5FFF] dark:focus:border-[#D6B25E] text-sm font-medium"
          />
        </label>

        <label className="block">
          <span className="block text-[11px] font-semibold text-[var(--text-3)] uppercase tracking-wider mb-1.5">
            Tipo de plazo procesal
          </span>
          <select
            value={tipoPlazo}
            onChange={(e) => setTipoPlazo(e.target.value as PlazoType)}
            className="w-full h-11 px-3.5 rounded-xl bg-[var(--surface-2)] text-[var(--text)] border border-[var(--border)] focus:outline-none focus:border-[#2F5FFF] dark:focus:border-[#D6B25E] text-sm font-medium cursor-pointer"
          >
            {Object.entries(PLAZOS_MAP).map(([key, item]) => (
              <option key={key} value={key}>
                {item.label}
              </option>
            ))}
          </select>
        </label>

        <label className="block">
          <span className="block text-[11px] font-semibold text-[var(--text-3)] uppercase tracking-wider mb-1.5">
            Hora de notificación (plazos por horas)
          </span>
          <input
            type="time"
            value={horaNotificacion}
            onChange={(e) => setHoraNotificacion(e.target.value)}
            className="w-full h-11 px-3.5 rounded-xl bg-[var(--surface-2)] text-[var(--text)] border border-[var(--border)] focus:outline-none focus:border-[#2F5FFF] dark:focus:border-[#D6B25E] text-sm font-medium"
          />
        </label>
      </div>

      {calculo && (
        <div className="space-y-4">
          <div className="p-6 rounded-2xl bg-[#05070F] text-white border border-[#D6B25E]/30">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
              <div>
                <div className="flex flex-wrap items-center gap-2 text-xs font-mono-tech">
                  <span
                    className={`font-semibold uppercase tracking-wider ${
                      calculo.semaforo === 'verde'
                        ? 'text-emerald-300'
                        : calculo.semaforo === 'amarillo'
                        ? 'text-amber-300'
                        : 'text-red-300'
                    }`}
                  >
                    {calculo.isVencido
                      ? 'Estado: Plazo vencido'
                      : calculo.semaforo === 'amarillo'
                      ? 'Estado: Plazo crítico (< 48 horas)'
                      : 'Estado: Plazo en término (> 48 horas)'}
                  </span>
                  <span aria-hidden="true" className="text-[#64748B]">·</span>
                  <span className="text-[#E7C878]">{calculo.config.articuloReferencia}</span>
                </div>

                <div className="font-serif-display text-2xl sm:text-3xl font-semibold text-white mt-2 capitalize">
                  {calculo.deadlineFormatted}
                </div>
                <div className="text-xs sm:text-sm text-[#CBD5E1] mt-1">
                  Hora límite de cargo judicial:{' '}
                  <span className="font-mono-tech font-semibold text-white tabular-nums">
                    {calculo.deadlineTimeFormatted} hs
                  </span>
                </div>
              </div>

              <div className="bg-[#0B1020] border border-white/15 rounded-2xl p-4 text-center min-w-[220px]">
                <div className="text-[10.5px] font-mono-tech uppercase text-[#E7C878] tracking-wider">
                  {calculo.isVencido ? 'Expiró hace' : 'Cuenta regresiva'}
                </div>
                <div className="text-xl sm:text-2xl font-mono-tech tabular-nums font-semibold text-white mt-1">
                  {calculo.cdDays}d {calculo.cdHours}h {calculo.cdMinutes}m {calculo.cdSeconds}s
                </div>
                <div className="text-[11px] text-[#94A3B8] mt-0.5">
                  Reloj procesal en tiempo real
                </div>
              </div>
            </div>

            {calculo.feriadosIntermedios.length > 0 && (
              <div className="mt-5 pt-4 border-t border-white/10 text-xs text-[#CBD5E1] flex items-center gap-2 flex-wrap">
                <span className="font-semibold text-white">Feriados CSJ excluidos del cómputo:</span>
                {calculo.feriadosIntermedios.map((f, i) => (
                  <span key={f.fecha} className="font-mono-tech text-[#E7C878]">
                    {i > 0 && '· '}
                    {f.nombre} ({f.fecha})
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={handleAddToCalendar}
              className="px-4 py-2.5 min-h-[42px] rounded-xl bg-[#0B1020] dark:bg-[#D6B25E] text-white dark:text-[#05070F] font-semibold text-xs hover:opacity-90 transition inline-flex items-center gap-2 cursor-pointer"
            >
              <Calendar className="w-4 h-4" aria-hidden="true" />
              <span>Exportar vencimiento (.ics)</span>
            </button>

            <a
              href={whatsappNotifyUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="px-4 py-2.5 min-h-[42px] rounded-xl border border-[var(--border)] bg-[var(--surface-2)] text-[var(--text)] font-semibold text-xs hover:border-[var(--border-2)] transition inline-flex items-center gap-2"
            >
              <MessageSquare className="w-4 h-4 lex-gold-text" aria-hidden="true" />
              <span>Enviar alerta por WhatsApp</span>
            </a>
          </div>
        </div>
      )}
    </div>
  );
};
