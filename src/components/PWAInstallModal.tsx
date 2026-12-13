import React, { useState } from 'react';
import { Check, Copy, Download, Smartphone, X } from 'lucide-react';
import { OFFICIAL_LOGOS } from '../data/institutionalContent';
import { usePWAInstall } from '../hooks/usePWAInstall';

export const PWAInstallModal: React.FC = () => {
  const { isInstallable, isInstalled, install } = usePWAInstall();
  const [showModal, setShowModal] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  if (isInstalled) {
    return null;
  }

  const handleCopyLink = () => {
    const currentUrl = window.location.href;
    navigator.clipboard?.writeText(currentUrl).catch(() => {});
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2500);
  };

  const handleTriggerInstall = async () => {
    if (isInstallable) {
      const ok = await install();
      if (ok) setShowModal(false);
    } else {
      setShowModal(true);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={handleTriggerInstall}
        className="inline-flex items-center justify-center gap-2 px-3.5 py-2 min-h-[40px] rounded-xl border border-[var(--border)] bg-[var(--surface-2)] hover:border-[var(--border-2)] text-[var(--text)] text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
        title="Instalar aplicación web progresiva (PWA)"
      >
        <Smartphone className="w-3.5 h-3.5 lex-gold-text" aria-hidden="true" />
        <span>Instalar App (PWA)</span>
      </button>

      {showModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="pwa-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs"
        >
          <div className="relative w-full max-w-md lex-card rounded-[24px] text-[var(--text)] p-6 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-start gap-3 border-b border-[var(--border)] pb-4 mb-4">
              <div className="flex items-center gap-3.5">
                <div className="h-14 w-14 rounded-2xl overflow-hidden border border-[#D6B25E]/40 bg-[#05070F] p-0.5 shrink-0 shadow-sm">
                  <img
                    src={OFFICIAL_LOGOS.official}
                    alt="Ícono oficial de escritorio LexIAParaguay"
                    className="h-full w-full object-contain"
                  />
                </div>
                <div>
                  <p className="text-[11px] font-mono-tech uppercase tracking-wider lex-gold-text">
                    Escritorio · Android · iOS
                  </p>
                  <h3 id="pwa-modal-title" className="font-serif-display text-xl sm:text-2xl font-semibold mt-0.5">
                    Instalar LexIAParaguay
                  </h3>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                aria-label="Cerrar instrucciones de instalación"
                className="w-9 h-9 rounded-xl border border-[var(--border)] flex items-center justify-center text-[var(--text-2)] hover:text-[var(--text)] cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {isInstallable && (
              <div className="mb-4">
                <button
                  type="button"
                  onClick={async () => {
                    const res = await install();
                    if (res) setShowModal(false);
                  }}
                  className="w-full h-11 rounded-xl bg-[#0B1020] dark:bg-[#D6B25E] text-white dark:text-[#05070F] font-semibold text-xs sm:text-sm flex items-center justify-center gap-2 cursor-pointer transition hover:opacity-90"
                >
                  <Download className="w-4 h-4" aria-hidden="true" />
                  <span>Instalar ahora en este dispositivo</span>
                </button>
              </div>
            )}

            <div className="space-y-3 text-xs leading-relaxed text-[var(--text-2)]">
              <div className="p-3.5 rounded-2xl bg-[var(--surface-2)] border border-[var(--border)]">
                <div className="font-semibold text-[var(--text)] mb-1">
                  En Escritorio (Windows, macOS o Linux — Chrome / Edge)
                </div>
                <ol className="list-decimal list-inside space-y-1">
                  <li>
                    Haz clic en el ícono de <strong>Instalar aplicación</strong> en la barra de
                    direcciones o abre el menú del navegador.
                  </li>
                  <li>
                    Elige <strong>Instalar LexIAParaguay</strong> para crear el acceso directo con
                    el emblema oficial en tu escritorio.
                  </li>
                </ol>
              </div>

              <div className="p-3.5 rounded-2xl bg-[var(--surface-2)] border border-[var(--border)]">
                <div className="font-semibold text-[var(--text)] mb-1">
                  En Android (Chrome, Edge o Brave)
                </div>
                <ol className="list-decimal list-inside space-y-1">
                  <li>Abre el menú de opciones del navegador en la esquina superior derecha.</li>
                  <li>
                    Selecciona <strong>Instalar aplicación</strong> o{' '}
                    <strong>Agregar a la pantalla principal</strong>.
                  </li>
                </ol>
              </div>

              <div className="p-3.5 rounded-2xl bg-[var(--surface-2)] border border-[var(--border)]">
                <div className="font-semibold text-[var(--text)] mb-1">
                  En iPhone o iPad (Safari)
                </div>
                <ol className="list-decimal list-inside space-y-1">
                  <li>
                    Presiona el botón <strong>Compartir</strong> en la barra inferior de Safari.
                  </li>
                  <li>
                    Elige <strong>Agregar a inicio</strong> y confirma con <strong>Agregar</strong>.
                  </li>
                </ol>
              </div>
            </div>

            <div className="mt-4 pt-3 border-t border-[var(--border)] flex items-center justify-between gap-2">
              <span className="text-[11px] text-[var(--text-3)]">
                Copiar dirección para abrir desde el móvil:
              </span>
              <button
                type="button"
                onClick={handleCopyLink}
                className="px-3.5 py-2 rounded-xl bg-[#0B1020] dark:bg-[#D6B25E] text-white dark:text-[#05070F] text-xs font-semibold transition cursor-pointer inline-flex items-center gap-1.5 shrink-0"
              >
                {copiedLink ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedLink ? 'Copiado' : 'Copiar enlace'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
