import React, { useState, useEffect, useMemo } from 'react';
import { Calendar, Clock, MessageSquare, Scale } from 'lucide-react';
import { useParaguayClock } from './ContactRealtimeSection';

// Feriados Oficiales y Asuetos de la Corte Suprema de Justicia en Paraguay (Año Judicial 2026)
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
  habiles_5: { label: '5 días hábiles (Apelación ordinaria)', tipo: 'habiles', valor: 5, articuloReferencia: 'Art. 396 CPC' },
  habiles_6: { label: '6 días hábiles (Contestación de incidentes / excepciones)', tipo: 'habiles', valor: 6, articuloReferencia: 'Art. 182 CPC' },
  habiles_9: { label: '9 días hábiles (Contestación demanda ordinaria)', tipo: 'habiles', valor: 9, articuloReferencia: 'Art. 215 CPC' },
  habiles_15: { label: '15 días hábiles (Expresión de agravios 2da Instancia)', tipo: 'habiles', valor: 15, articuloReferencia: 'Art. 418 CPC' },
  habiles_18: { label: '18 días hábiles (Plazo extraordinario)', tipo: 'habiles', valor: 18, articuloReferencia: 'Acordada CSJ' },
  habiles_30: { label: '30 días hábiles (Término ordinario de prueba)', tipo: 'habiles', valor: 30, articuloReferencia: 'Art. 253 CPC' },
  horas_24: { label: '24 horas (Medidas cautelares urgentes)', tipo: 'horas', valor: 24, articuloReferencia: 'Art. 693 CPC' },
  horas_48: { label: '48 horas (Amparo constitucional / Vistas)', tipo: 'horas', valor: 48, articuloReferencia: 'Art. 570 CPC / Art. 134 CN' },
  corridos_5: { label: '5 días corridos (Plazos perentorios especiales)', tipo: 'corridos', valor: 5, articuloReferencia: 'Art. 148 CPC' },
  corridos_10: { label: '10 días corridos (Términos fatales)', tipo: 'corridos', valor: 10, articuloReferencia: 'Art. 149 CPC' },
  corridos_30: { label: '30 días corridos (Plazo de caducidad)', tipo: 'corridos', valor: 30, articuloReferencia: 'Art. 172 CPC' },
};

export const CalculadoraPlazos2026: React.FC = () => {
  const { timeStr, dateStr } = useParaguayClock();

  const [fechaInicio, setFechaInicio] = useState(() => {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  });

  const [tipoPlazo, setTipoPlazo] = useState<PlazoType>('habiles_9');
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

    const config = PLAZOS_MAP[tipoPlazo];
    const [y, m, d] = fechaInicio.split('-').map(Number);
    const start = new Date(y, m - 1, d, 8, 0, 0);

    const toLocalDateKey = (date: Date) => {
      const yy = date.getFullYear();
      const mm = String(date.getMonth() + 1).padStart(2, '0');
      const dd = String(date.getDate()).padStart(2, '0');
      return `${yy}-${mm}-${dd}`;
    };

    const isHabil = (date: Date) => {
      const day = date.getDay();
      if (day === 0 || day === 6) return false;
      const dateKey = toLocalDateKey(date);
      if (FERIADOS_SET.has(dateKey)) return false;
      return true;
    };

    let deadlineDate = new Date(start);
    const feriadosIntermedios: { fecha: string; nombre: string }[] = [];

    if (config.tipo === 'horas') {
      const [nh, nm] = horaNotificacion.split(':').map(Number);
      deadlineDate = new Date(y, m - 1, d, nh, nm, 0);
      deadlineDate.setHours(deadlineDate.getHours() + config.valor);
    } else if (config.tipo === 'corridos') {
      deadlineDate.setDate(deadlineDate.getDate() + 1);
      deadlineDate.setDate(deadlineDate.getDate() + (config.valor - 1));
      deadlineDate.setHours(18, 0, 0, 0);
      while (!isHabil(deadlineDate)) {
        deadlineDate.setDate(deadlineDate.getDate() + 1);
      }
    } else {
      let diasContados = 0;
      const curr = new Date(start);
      curr.setDate(curr.getDate() + 1);

      while (diasContados < config.valor) {
        const dateKey = toLocalDateKey(curr);
        if (isHabil(curr)) {
          diasContados++;
        } else {
          const feriadoMatch = FERIADOS_PARAGUAY_2026.find((f) => f.fecha === dateKey);
          if (feriadoMatch && !feriadosIntermedios.some((f) => f.fecha === dateKey)) {
            feriadosIntermedios.push(feriadoMatch);
          }
        }

        if (diasContados < config.valor) {
          curr.setDate(curr.getDate() + 1);
        }
      }

      deadlineDate = new Date(curr);
      deadlineDate.setHours(18, 0, 0, 0);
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
    const { deadlineDate, config } = calculo;
    const title = `Vencimiento Judicial: ${config.label}`;
    const desc = `Vencimiento calculado según Art. 148 del Código Procesal Civil Paraguayo por LexIAParaguay. Hora límite: 18:00 hs. Ref: ${config.articuloReferencia}`;

    const pad = (n: number) => (n < 10 ? '0' + n : n);
    const icsDate =
      deadlineDate.getFullYear().toString() +
      pad(deadlineDate.getMonth() + 1) +
      pad(deadlineDate.getDate()) +
      'T180000Z';

    const icsContent = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//LexIAParaguay//Calculadora Plazos//ES',
      'BEGIN:VEVENT',
      `SUMMARY:${title}`,
      `DESCRIPTION:${desc}`,
      `DTSTART:${icsDate}`,
      `DTEND:${icsDate}`,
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
    <div className="bg-white dark:bg-[#181B22] text-[#111318] dark:text-white rounded-xl p-6 md:p-8 border border-[#E4E7EC] dark:border-[#292D33] transition-colors">
      {/* Header with CPC legal reference and Official Clock */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-[#E4E7EC] dark:border-[#292D33] pb-5 mb-6">
        <div>
          <p className="text-xs font-mono-tech uppercase tracking-widest text-[#667085] dark:text-[#949CA6]">
            Código Procesal Civil Paraguayo · Módulo 07
          </p>
          <h3 className="font-serif-display text-2xl sm:text-3xl font-semibold text-[#111318] dark:text-white flex items-center gap-2.5 mt-1">
            <Scale className="w-5 h-5 text-[#0A1F3D] dark:text-[#C0C5CC] shrink-0" aria-hidden="true" />
            <span>Calculadora de Plazos Judiciales 2026</span>
          </h3>
          <p className="text-xs sm:text-sm text-[#475467] dark:text-[#C0C5CC] mt-1">
            Cómputo según Arts. 148–150 CPC con exclusión de fines de semana y feriados judiciales CSJ 2026.
          </p>
        </div>

        <div className="bg-[#0A1F3D] text-white border border-[#0A1F3D] dark:border-[#292D33] rounded-xl px-4 py-3 flex items-center gap-3.5 shrink-0">
          <Clock className="w-4 h-4 text-[#C0C5CC] shrink-0" aria-hidden="true" />
          <div className="leading-tight">
            <div className="text-[10px] text-[#C0C5CC] font-mono-tech uppercase tracking-wider">
              Hora Oficial PY · America/Asuncion
            </div>
            <div className="text-lg font-mono-tech tabular-nums font-semibold text-white mt-0.5">
              {timeStr || '--:--:--'}
            </div>
            <div className="text-[11px] text-[#C0C5CC] capitalize">{dateStr}</div>
          </div>
        </div>
      </div>

      {/* Input controls */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <label className="block">
          <span className="block text-[11px] font-semibold text-[#667085] dark:text-[#949CA6] uppercase tracking-wider mb-1.5">
            Fecha de notificación (cédula / nota)
          </span>
          <input
            type="date"
            value={fechaInicio}
            onChange={(e) => setFechaInicio(e.target.value)}
            className="w-full h-11 px-3.5 rounded-lg bg-[#F6F7F9] dark:bg-[#111318] text-[#111318] dark:text-white border border-[#E4E7EC] dark:border-[#292D33] focus:outline-none focus:border-[#0A1F3D] dark:focus:border-[#C0C5CC] text-sm font-medium"
          />
        </label>

        <label className="block">
          <span className="block text-[11px] font-semibold text-[#667085] dark:text-[#949CA6] uppercase tracking-wider mb-1.5">
            Tipo de plazo procesal
          </span>
          <select
            value={tipoPlazo}
            onChange={(e) => setTipoPlazo(e.target.value as PlazoType)}
            className="w-full h-11 px-3.5 rounded-lg bg-[#F6F7F9] dark:bg-[#111318] text-[#111318] dark:text-white border border-[#E4E7EC] dark:border-[#292D33] focus:outline-none focus:border-[#0A1F3D] dark:focus:border-[#C0C5CC] text-sm font-medium cursor-pointer"
          >
            {Object.entries(PLAZOS_MAP).map(([key, item]) => (
              <option key={key} value={key}>
                {item.label}
              </option>
            ))}
          </select>
        </label>

        <label className="block">
          <span className="block text-[11px] font-semibold text-[#667085] dark:text-[#949CA6] uppercase tracking-wider mb-1.5">
            Hora de notificación (plazos por horas)
          </span>
          <input
            type="time"
            value={horaNotificacion}
            onChange={(e) => setHoraNotificacion(e.target.value)}
            className="w-full h-11 px-3.5 rounded-lg bg-[#F6F7F9] dark:bg-[#111318] text-[#111318] dark:text-white border border-[#E4E7EC] dark:border-[#292D33] focus:outline-none focus:border-[#0A1F3D] dark:focus:border-[#C0C5CC] text-sm font-medium"
          />
        </label>
      </div>

      {/* Main Results Board */}
      {calculo && (
        <div className="space-y-4">
          <div className="p-6 rounded-xl bg-[#0A1F3D] text-white border border-[#0A1F3D] dark:border-[#292D33]">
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
                  <span aria-hidden="true" className="text-[#C0C5CC]">·</span>
                  <span className="text-[#C0C5CC]">{calculo.config.articuloReferencia}</span>
                </div>

                <div className="font-serif-display text-2xl sm:text-3xl font-semibold text-white mt-2 capitalize">
                  {calculo.deadlineFormatted}
                </div>
                <div className="text-xs sm:text-sm text-[#E4E7EC] mt-1">
                  Hora límite de cargo judicial:{' '}
                  <span className="font-mono-tech font-semibold text-white tabular-nums">
                    {calculo.deadlineTimeFormatted} hs
                  </span>
                </div>
              </div>

              <div className="bg-[#111318]/80 border border-white/15 rounded-xl p-4 text-center min-w-[220px]">
                <div className="text-[10.5px] font-mono-tech uppercase text-[#C0C5CC] tracking-wider">
                  {calculo.isVencido ? 'Expiró hace' : 'Cuenta regresiva'}
                </div>
                <div className="text-xl sm:text-2xl font-mono-tech tabular-nums font-semibold text-white mt-1">
                  {calculo.cdDays}d {calculo.cdHours}h {calculo.cdMinutes}m {calculo.cdSeconds}s
                </div>
                <div className="text-[11px] text-[#C0C5CC] mt-0.5">
                  Reloj procesal en tiempo real
                </div>
              </div>
            </div>

            {calculo.feriadosIntermedios.length > 0 && (
              <div className="mt-5 pt-4 border-t border-white/15 text-xs text-[#E4E7EC] flex items-center gap-2 flex-wrap">
                <span className="font-semibold text-white">Feriados CSJ excluidos del cómputo:</span>
                {calculo.feriadosIntermedios.map((f, i) => (
                  <span key={f.fecha} className="font-mono-tech text-[#C0C5CC]">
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
              className="px-4 py-2.5 min-h-[42px] rounded-lg bg-[#0A1F3D] dark:bg-white text-white dark:text-[#111318] font-semibold text-xs hover:opacity-90 transition inline-flex items-center gap-2 cursor-pointer"
            >
              <Calendar className="w-4 h-4" aria-hidden="true" />
              <span>Exportar vencimiento (.ics)</span>
            </button>

            <a
              href={whatsappNotifyUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="px-4 py-2.5 min-h-[42px] rounded-lg border border-[#E4E7EC] dark:border-[#292D33] bg-[#F6F7F9] dark:bg-[#111318] text-[#111318] dark:text-white font-semibold text-xs hover:border-[#0A1F3D] dark:hover:border-[#C0C5CC] transition inline-flex items-center gap-2"
            >
              <MessageSquare className="w-4 h-4" aria-hidden="true" />
              <span>Enviar alerta por WhatsApp</span>
            </a>
          </div>
        </div>
      )}
    </div>
  );
};
