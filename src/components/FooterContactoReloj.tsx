import React, { useState, useEffect } from 'react';
import { useParaguayClock } from './ContactRealtimeSection';

// Office Location: Félix Trujillo 6737 c/ San Ramón, Asunción, Paraguay
const OFFICE_COORDS = {
  lat: -25.2965,
  lng: -57.5684,
  address: 'Félix Trujillo 6737 c/ San Ramón, Asunción',
};

// Calculate distance in kilometers using Haversine formula
function calculateDistanceKm(lat1: number, lon1: number, lat2: number, lon2: number) {
  const R = 6371; // Radius of the Earth in km
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

export const FooterContactoReloj: React.FC = () => {
  const { timeStr, dateStr, rawDate } = useParaguayClock();

  // Status of the office:
  // Lun-Vie: 08:00 - 18:00
  // Sáb: 08:00 - 12:00
  // Dom: Cerrado
  const [isOpenNow, setIsOpenNow] = useState(false);
  const [distanceKm, setDistanceKm] = useState<number | null>(null);
  const [locPermission, setLocPermission] = useState<'idle' | 'allowed' | 'denied' | 'unsupported'>('idle');

  useEffect(() => {
    // Determine Paraguay local day of week and hours
    const asuncionFormatter = new Intl.DateTimeFormat('en-US', {
      timeZone: 'America/Asuncion',
      weekday: 'short',
      hour: 'numeric',
      minute: 'numeric',
      hour12: false,
    });

    const parts = asuncionFormatter.formatToParts(rawDate);
    const weekday = parts.find((p) => p.type === 'weekday')?.value; // Mon, Tue, etc.
    const hour = parseInt(parts.find((p) => p.type === 'hour')?.value || '0', 10);
    const minute = parseInt(parts.find((p) => p.type === 'minute')?.value || '0', 10);
    const timeDec = hour + minute / 60;

    let open = false;
    if (weekday === 'Sun') {
      open = false;
    } else if (weekday === 'Sat') {
      open = timeDec >= 8.0 && timeDec < 12.0;
    } else {
      // Mon to Fri
      open = timeDec >= 8.0 && timeDec < 18.0;
    }

    setIsOpenNow(open);
  }, [rawDate]);

  // Request geolocation to calculate distance to Asunción office
  const handleGetLocation = () => {
    if (!navigator.geolocation) {
      setLocPermission('unsupported');
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const d = calculateDistanceKm(
          pos.coords.latitude,
          pos.coords.longitude,
          OFFICE_COORDS.lat,
          OFFICE_COORDS.lng
        );
        setDistanceKm(parseFloat(d.toFixed(1)));
        setLocPermission('allowed');
      },
      () => {
        setLocPermission('denied');
      }
    );
  };

  const whatsappMessage = encodeURIComponent(
    `Hola LexIAParaguay, me pongo en contacto desde la web oficial. Hora de consulta: ${timeStr} (${dateStr}). Quisiera coordinar una cita en la oficina de Asunción.`
  );

  return (
    <footer className="w-full bg-[#0f172a] text-white border-t border-slate-800 pt-10 pb-12 mt-12 relative">
      <div className="mx-auto max-w-[1360px] px-4 md:px-6">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
          {/* COLUMN 1: Datos de Contacto y Ubicación */}
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-bold tracking-wider uppercase text-blue-400 mono">
                SEDE CENTRAL Y DESPACHO ASUNCIÓN
              </span>
            </div>
            <h3 className="text-[22px] font-bold text-white tracking-tight">
              Datos de Contacto & Asistencia Legal
            </h3>

            <div className="space-y-2.5 text-[13.5px] text-slate-300">
              <div className="flex items-start gap-3">
                <span className="text-blue-400 text-lg">📍</span>
                <div>
                  <div className="font-semibold text-white">Dirección de la Sede:</div>
                  <div>Félix Trujillo 6737 c/ San Ramón, Asunción, Paraguay</div>
                  {distanceKm !== null ? (
                    <div className="text-[12px] text-emerald-400 font-semibold mt-0.5">
                      📍 Estás a aprox. {distanceKm} km de nuestro estudio en Asunción
                    </div>
                  ) : (
                    <div className="mt-0.5 space-y-1">
                      <button
                        type="button"
                        onClick={handleGetLocation}
                        className="text-[11.5px] text-blue-400 hover:text-blue-300 underline font-medium cursor-pointer"
                      >
                        Calcular distancia desde mi ubicación actual
                      </button>
                      {locPermission === 'denied' && (
                        <div className="text-[11px] text-amber-300">
                          Permiso de ubicación denegado en el navegador.
                        </div>
                      )}
                      {locPermission === 'unsupported' && (
                        <div className="text-[11px] text-amber-300">
                          La geolocalización no está disponible en este navegador.
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-3">
                <span className="text-blue-400 text-lg">✉️</span>
                <div>
                  <span className="text-slate-400 text-xs uppercase font-semibold">Correo oficial:</span>{' '}
                  <a
                    href="mailto:abgparanderi1@gmail.com"
                    className="text-white hover:text-blue-400 font-medium underline transition"
                  >
                    abgparanderi1@gmail.com
                  </a>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <span className="text-emerald-400 text-lg">📞</span>
                <div>
                  <span className="text-slate-400 text-xs uppercase font-semibold">WhatsApp & Llamadas:</span>{' '}
                  <a
                    href="tel:+595983649896"
                    className="text-white hover:text-emerald-400 font-mono font-medium transition"
                  >
                    0983 649 896 (+595 983 649 896)
                  </a>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <span className="text-amber-400 text-lg">🕒</span>
                <div>
                  <div className="font-semibold text-white">Horarios de Atención:</div>
                  <div className="text-[12.5px] text-slate-300">
                    Lunes a Viernes: 08:00 a 18:00 hs (Horario continuado)
                    <br />
                    Sábados: 08:00 a 12:00 hs
                    <br />
                    Guardia de Urgencias: 24/7 para el Fuero Penal y Niñez
                  </div>
                </div>
              </div>
            </div>

            {/* Embedded Google Maps */}
            <div className="rounded-2xl overflow-hidden border border-slate-700/80 shadow-md h-48 w-full mt-3 bg-slate-900">
              <iframe
                title="Ubicación LexIAParaguay"
                width="100%"
                height="100%"
                style={{ border: 0 }}
                loading="lazy"
                allowFullScreen
                referrerPolicy="no-referrer-when-downgrade"
                src="https://maps.google.com/maps?q=F%C3%A9lix+Trujillo+Asunci%C3%B3n+Paraguay&t=&z=15&ie=UTF8&iwloc=&output=embed"
              ></iframe>
            </div>
          </div>

          {/* COLUMN 2: Reloj Oficial Paraguay Grande & Estado Vivo */}
          <div className="space-y-4">
            <div className="bg-slate-900/90 rounded-[22px] border border-slate-700/80 p-6 md:p-8 shadow-2xl relative overflow-hidden flex flex-col justify-between min-h-[360px]">
              <div className="flex items-center justify-between gap-3 border-b border-slate-800 pb-4">
                <div className="flex items-center gap-2">
                  <span className="text-xl">🇵🇾</span>
                  <span className="text-[12px] font-bold text-slate-300 uppercase tracking-wider">
                    SISTEMA JUDICIAL PARAGUAYO
                  </span>
                </div>

                {/* Office open/closed badge */}
                <div
                  className={`px-3 py-1 rounded-full text-[11px] font-bold flex items-center gap-1.5 border ${
                    isOpenNow
                      ? 'bg-emerald-950 text-emerald-300 border-emerald-500/60'
                      : 'bg-red-950 text-red-300 border-red-500/60'
                  }`}
                >
                  <span
                    className={`w-2 h-2 rounded-full ${
                      isOpenNow ? 'bg-emerald-400 animate-ping' : 'bg-red-400'
                    }`}
                  />
                  {isOpenNow ? 'Abierto ahora' : 'Cerrado en sede física'}
                </div>
              </div>

              {/* Huge Live Clock Display */}
              <div className="my-6 text-center">
                <div className="text-[11px] font-semibold uppercase tracking-widest text-slate-400 mb-1">
                  RELOJ OFICIAL PARAGUAY (AMERICA/ASUNCION)
                </div>
                <div className="text-[44px] sm:text-[54px] font-mono font-black tracking-tight text-emerald-300 leading-none">
                  {timeStr || '12:00:00'}
                </div>
                <div className="text-[14px] text-slate-200 mt-2 font-medium capitalize">
                  {dateStr}
                </div>
                <div className="text-[11px] text-slate-400 mt-0.5">
                  Sincronizado con huso horario oficial del Tribunal de la República
                </div>
              </div>

              {/* Big WhatsApp CTA Button */}
              <div>
                <a
                  href={`https://wa.me/595983649896?text=${whatsappMessage}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full h-13 px-6 rounded-full bg-[#25D366] hover:bg-[#20ba59] text-white font-bold text-[15px] shadow-lg shadow-emerald-950/50 transition flex items-center justify-center gap-2 cursor-pointer"
                >
                  <span className="text-xl">💬</span>
                  <span>Escribir por WhatsApp (+595 983 649 896)</span>
                </a>
              </div>
            </div>

            {/* Disclaimer & legal ethics info */}
            <div className="rounded-xl bg-slate-900/60 border border-slate-800 p-4 text-[11.5px] text-slate-400 leading-relaxed">
              <span className="text-slate-200 font-semibold">LexIAParaguay</span> es una plataforma de tecnología forense e inteligencia jurídica para operadores del derecho. Respaldada por abogados matriculados ante la Excma. Corte Suprema de Justicia de la República del Paraguay.
            </div>
          </div>
        </div>

        {/* Bottom copyright line */}
        <div className="border-t border-slate-800 mt-10 pt-6 flex flex-col sm:flex-row items-center justify-between text-[12px] text-slate-500 gap-2">
          <div>
            © {new Date().getFullYear()} LexIAParaguay. Todos los derechos reservados. Asunción, Paraguay.
          </div>
          <div className="flex items-center gap-2">
            <span>Hora oficial: {timeStr}</span>
            <span>•</span>
            <span>America/Asuncion</span>
          </div>
        </div>
      </div>

      {/* Floating WhatsApp Action Button */}
      <a
        href={`https://wa.me/595983649896?text=${whatsappMessage}`}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Contactar por WhatsApp"
        className="fixed bottom-6 right-6 z-40 w-14 h-14 rounded-full bg-[#25D366] hover:bg-[#20ba59] text-white flex items-center justify-center text-3xl shadow-2xl hover:scale-105 active:scale-95 transition-all cursor-pointer border-2 border-white/40"
      >
        💬
      </a>
    </footer>
  );
};
