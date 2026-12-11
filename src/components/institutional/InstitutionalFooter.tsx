import React, { useEffect, useState } from 'react';
import {
  Clock,
  ExternalLink,
  Mail,
  MapPin,
  MessageSquare,
  Navigation,
  X,
} from 'lucide-react';
import { SITE_CONFIG } from '../../config/siteConfig';
import { INSTITUTIONAL_SOURCES } from '../../data/institutionalContent';
import type { WorkspaceSectionId } from '../../config/integration';
import { useParaguayClock } from '../ContactRealtimeSection';

interface InstitutionalFooterProps {
  onOpenWorkspace?: (section: WorkspaceSectionId) => void;
}

const OFFICE_COORDS = {
  lat: -25.2965,
  lng: -57.5684,
};

function calculateDistanceKm(lat1: number, lon1: number, lat2: number, lon2: number) {
  const R = 6371;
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

export const InstitutionalFooter: React.FC<InstitutionalFooterProps> = ({ onOpenWorkspace }) => {
  const [legalModal, setLegalModal] = useState<'privacy' | 'terms' | null>(null);
  const { timeStr, dateStr, rawDate } = useParaguayClock();
  const [isOpenNow, setIsOpenNow] = useState(false);
  const [distanceKm, setDistanceKm] = useState<number | null>(null);
  const [locPermission, setLocPermission] = useState<
    'idle' | 'allowed' | 'denied' | 'unsupported'
  >('idle');

  useEffect(() => {
    const asuncionFormatter = new Intl.DateTimeFormat('en-US', {
      timeZone: 'America/Asuncion',
      weekday: 'short',
      hour: 'numeric',
      minute: 'numeric',
      hour12: false,
    });

    const parts = asuncionFormatter.formatToParts(rawDate);
    const weekday = parts.find((p) => p.type === 'weekday')?.value;
    const hour = parseInt(parts.find((p) => p.type === 'hour')?.value || '0', 10);
    const minute = parseInt(parts.find((p) => p.type === 'minute')?.value || '0', 10);
    const timeDec = hour + minute / 60;

    let open = false;
    if (weekday === 'Sun') {
      open = false;
    } else if (weekday === 'Sat') {
      open = timeDec >= 8.0 && timeDec < 12.0;
    } else {
      open = timeDec >= 8.0 && timeDec < 18.0;
    }
    setIsOpenNow(open);
  }, [rawDate]);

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

  const configuredSocials = SITE_CONFIG.socials.filter((s) => Boolean(s.href));
  const whatsappMessage = encodeURIComponent(
    `Hola LexIAParaguay, me pongo en contacto desde la plataforma oficial. Hora de consulta: ${timeStr} (${dateStr}).`
  );

  return (
    <footer id="contacto" className="bg-[#111318] text-[#C0C5CC] border-t border-[#292D33]">
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid sm:grid-cols-2 lg:grid-cols-12 gap-8 lg:gap-10">
          {/* Identity & Workspace Shortcuts */}
          <div className="lg:col-span-4 space-y-4">
            <div className="flex items-center gap-2.5">
              <img
                src="/assets/aistudio/IMG_20261030_214428_63322ba5.png"
                alt="LexIAParaguay"
                className="h-8 w-auto object-contain rounded"
              />
              <span className="font-serif-display text-2xl font-semibold text-white tracking-tight">
                {SITE_CONFIG.brandName}
              </span>
            </div>

            <p className="text-sm text-[#C0C5CC] leading-relaxed">
              {SITE_CONFIG.centralConcept}
            </p>
            <p className="text-xs text-[#949CA6] leading-relaxed">
              {SITE_CONFIG.aiPositioningNote}
            </p>

            {/* Reloj Oficial Paraguay integrado */}
            <div className="p-4 rounded-xl bg-[#0A1F3D]/80 border border-[#292D33] space-y-2">
              <div className="flex items-center justify-between gap-2 text-[11px] font-mono-tech">
                <span className="uppercase tracking-wider text-[#C0C5CC] flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>America/Asuncion</span>
                </span>
                <span
                  className={`font-semibold ${
                    isOpenNow ? 'text-emerald-300' : 'text-[#C0C5CC]'
                  }`}
                >
                  {isOpenNow ? 'Horario de atención activo' : 'Fuera de horario de oficina'}
                </span>
              </div>
              <div className="text-2xl font-mono-tech tabular-nums font-semibold text-white">
                {timeStr || '--:--:--'}
              </div>
              <div className="text-xs text-[#C0C5CC] capitalize">{dateStr}</div>
            </div>
          </div>

          {/* Plataforma & Módulos */}
          <div className="lg:col-span-2 space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-white">
              Plataforma
            </h3>
            <ul className="space-y-2 text-sm">
              {[
                { label: 'Inicio & Ecosistema', target: 'dashboard' as WorkspaceSectionId },
                { label: 'LEXIA AI · Chat Jurídico', target: 'chat' as WorkspaceSectionId },
                { label: 'Biblioteca Normativa', target: 'biblioteca' as WorkspaceSectionId },
                { label: 'Jurisprudencia CSJ', target: 'investigacion' as WorkspaceSectionId },
                { label: 'Visor y SHA-256', target: 'documentos' as WorkspaceSectionId },
                { label: 'Redactor Forense', target: 'redactor' as WorkspaceSectionId },
                { label: 'Expedientes y CRM', target: 'expedientes' as WorkspaceSectionId },
                { label: 'Plazos 2026 y Gs.', target: 'herramientas' as WorkspaceSectionId },
                { label: 'Los 15 módulos', target: 'modulos' as WorkspaceSectionId },
              ].map((link) => (
                <li key={link.label}>
                  {onOpenWorkspace ? (
                    <button
                      type="button"
                      onClick={() => onOpenWorkspace(link.target)}
                      className="text-left hover:text-white transition-colors cursor-pointer"
                    >
                      {link.label}
                    </button>
                  ) : (
                    <a href={`#/${link.target}`} className="hover:text-white transition-colors">
                      {link.label}
                    </a>
                  )}
                </li>
              ))}
            </ul>
          </div>

          {/* Fuentes Jurídicas Oficiales */}
          <div className="lg:col-span-3 space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-white">
              Fuentes jurídicas oficiales
            </h3>
            <ul className="space-y-2.5 text-sm">
              {INSTITUTIONAL_SOURCES.map((source) => (
                <li key={source.url}>
                  <a
                    href={source.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 hover:text-white transition-colors"
                  >
                    <span>{source.linkLabel}</span>
                    <ExternalLink className="w-3 h-3 shrink-0" aria-hidden="true" />
                  </a>
                </li>
              ))}
            </ul>

            <div className="pt-2 border-t border-[#292D33] text-xs text-[#949CA6] leading-relaxed">
              <div className="font-semibold text-white mb-1">Horarios de despacho</div>
              <div>Lun a Vie: 08:00 a 18:00 hs</div>
              <div>Sábados: 08:00 a 12:00 hs</div>
              <div>Guardia urgencias Penal / Niñez: 24/7</div>
            </div>
          </div>

          {/* Contacto Institucional & Mapa Asunción */}
          <div className="lg:col-span-3 space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-white">
              Sede Central Asunción
            </h3>
            <ul className="space-y-2.5 text-sm">
              <li className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 shrink-0 mt-0.5 text-[#949CA6]" aria-hidden="true" />
                <div>
                  <div>
                    {SITE_CONFIG.contact.address}
                    <br />
                    {SITE_CONFIG.contact.city}
                  </div>
                  {distanceKm !== null ? (
                    <div className="text-xs text-emerald-300 font-medium mt-1">
                      Aprox. {distanceKm} km desde tu ubicación actual
                    </div>
                  ) : (
                    <div className="mt-1">
                      <button
                        type="button"
                        onClick={handleGetLocation}
                        className="inline-flex items-center gap-1 text-xs text-[#C0C5CC] hover:text-white underline underline-offset-4 cursor-pointer"
                      >
                        <Navigation className="w-3 h-3" aria-hidden="true" />
                        <span>Calcular distancia desde mi ubicación</span>
                      </button>
                      {locPermission === 'denied' && (
                        <div className="text-[11px] text-amber-300 mt-0.5">
                          Permiso de ubicación denegado en el navegador.
                        </div>
                      )}
                      {locPermission === 'unsupported' && (
                        <div className="text-[11px] text-amber-300 mt-0.5">
                          Geolocalización no disponible en este navegador.
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail className="w-4 h-4 shrink-0 text-[#949CA6]" aria-hidden="true" />
                <a
                  href={`mailto:${SITE_CONFIG.contact.email}`}
                  className="hover:text-white transition-colors break-all"
                >
                  {SITE_CONFIG.contact.email}
                </a>
              </li>
              <li className="flex items-center gap-2.5">
                <MessageSquare className="w-4 h-4 shrink-0 text-[#949CA6]" aria-hidden="true" />
                <a
                  href={`https://wa.me/595983649896?text=${whatsappMessage}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-white transition-colors font-mono-tech text-xs"
                >
                  {SITE_CONFIG.contact.whatsappDisplay}
                </a>
              </li>
            </ul>

            <div className="rounded-xl overflow-hidden border border-[#292D33] h-32 w-full bg-[#181B22]">
              <iframe
                title="Ubicación LexIAParaguay Asunción"
                width="100%"
                height="100%"
                style={{ border: 0 }}
                loading="lazy"
                allowFullScreen
                referrerPolicy="no-referrer-when-downgrade"
                src="https://maps.google.com/maps?q=F%C3%A9lix+Trujillo+Asunci%C3%B3n+Paraguay&t=&z=15&ie=UTF8&iwloc=&output=embed"
              />
            </div>

            {configuredSocials.length > 0 && (
              <div className="flex flex-wrap gap-3 text-xs pt-1">
                {configuredSocials.map((s) => (
                  <a
                    key={s.id}
                    href={s.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[#C0C5CC] hover:text-white underline underline-offset-4"
                  >
                    {s.label}
                  </a>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Legal Notice Bar */}
        <div className="mt-10 pt-6 border-t border-[#292D33] flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs text-[#949CA6]">
          <p>
            © {new Date().getFullYear()} {SITE_CONFIG.brandName}. Ecosistema LegalTech · Asunción,
            República del Paraguay.
          </p>
          <div className="flex items-center gap-5">
            <button
              type="button"
              onClick={() => setLegalModal('privacy')}
              className="hover:text-white transition-colors underline underline-offset-4 cursor-pointer"
            >
              Política de privacidad
            </button>
            <button
              type="button"
              onClick={() => setLegalModal('terms')}
              className="hover:text-white transition-colors underline underline-offset-4 cursor-pointer"
            >
              Términos y condiciones
            </button>
          </div>
        </div>
      </div>

      {/* Privacy & Terms Modal */}
      {legalModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="legal-modal-title"
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="bg-white dark:bg-[#111318] text-[#111318] dark:text-white border border-[#E4E7EC] dark:border-[#292D33] rounded-xl max-w-xl w-full p-6 sm:p-7 max-h-[85vh] flex flex-col">
            <div className="flex items-start justify-between gap-4 border-b border-[#E4E7EC] dark:border-[#292D33] pb-4">
              <h3 id="legal-modal-title" className="font-serif-display text-2xl font-semibold">
                {legalModal === 'privacy'
                  ? SITE_CONFIG.legalNotices.privacyTitle
                  : SITE_CONFIG.legalNotices.termsTitle}
              </h3>
              <button
                type="button"
                onClick={() => setLegalModal(null)}
                aria-label="Cerrar aviso legal"
                className="w-9 h-9 rounded-lg border border-[#E4E7EC] dark:border-[#292D33] flex items-center justify-center text-[#475467] dark:text-[#C0C5CC] hover:text-[#111318] dark:hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="py-5 overflow-auto space-y-3 text-sm text-[#475467] dark:text-[#C0C5CC] leading-relaxed">
              {(legalModal === 'privacy'
                ? SITE_CONFIG.legalNotices.privacyParagraphs
                : SITE_CONFIG.legalNotices.termsParagraphs
              ).map((paragraph, i) => (
                <p key={i}>{paragraph}</p>
              ))}
            </div>

            <div className="pt-4 border-t border-[#E4E7EC] dark:border-[#292D33] flex justify-end">
              <button
                type="button"
                onClick={() => setLegalModal(null)}
                className="px-4 py-2 min-h-[40px] rounded-lg bg-[#0A1F3D] dark:bg-white text-white dark:text-[#111318] text-xs font-semibold cursor-pointer"
              >
                Entendido
              </button>
            </div>
          </div>
        </div>
      )}
    </footer>
  );
};
