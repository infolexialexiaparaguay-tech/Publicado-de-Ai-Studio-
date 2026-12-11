import React, { useState } from 'react';
import { Check, Copy, Download, Smartphone, X } from 'lucide-react';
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
    navigator.clipboard?.writeText(currentUrl);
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
        className="inline-flex items-center gap-2 px-3.5 py-2 min-h-[38px] rounded-lg border border-[#E4E7EC] dark:border-[#292D33] bg-[#F6F7F9] dark:bg-[#181B22] hover:border-[#0A1F3D] dark:hover:border-[#C0C5CC] text-[#111318] dark:text-white text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
        title="Instalar aplicación web progresiva (PWA)"
      >
        <Smartphone className="w-3.5 h-3.5 text-[#0A1F3D] dark:text-[#C0C5CC]" aria-hidden="true" />
        <span>Instalar App (PWA)</span>
      </button>

      {showModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="pwa-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs"
        >
          <div className="relative w-full max-w-md bg-white dark:bg-[#111318] text-[#111318] dark:text-white rounded-xl border border-[#E4E7EC] dark:border-[#292D33] shadow-2xl p-6">
            <div className="flex justify-between items-start border-b border-[#E4E7EC] dark:border-[#292D33] pb-4 mb-4">
              <div>
                <p className="text-[11px] font-mono-tech uppercase tracking-wider text-[#667085] dark:text-[#949CA6]">
                  Aplicación Instalable · Web / Android / iOS
                </p>
                <h3 id="pwa-modal-title" className="font-serif-display text-2xl font-semibold mt-1">
                  Instalar LexIAParaguay
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                aria-label="Cerrar instrucciones de instalación"
                className="w-8 h-8 rounded-lg border border-[#E4E7EC] dark:border-[#292D33] flex items-center justify-center text-[#475467] dark:text-[#C0C5CC] hover:text-[#111318] dark:hover:text-white cursor-pointer"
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
                  className="w-full h-11 rounded-lg bg-[#0A1F3D] dark:bg-white text-white dark:text-[#111318] font-semibold text-xs sm:text-sm flex items-center justify-center gap-2 cursor-pointer transition hover:opacity-90"
                >
                  <Download className="w-4 h-4" aria-hidden="true" />
                  <span>Instalar ahora en este dispositivo</span>
                </button>
              </div>
            )}

            <div className="space-y-3 text-xs leading-relaxed text-[#475467] dark:text-[#C0C5CC]">
              <div className="p-3.5 rounded-xl bg-[#F6F7F9] dark:bg-[#181B22] border border-[#E4E7EC] dark:border-[#292D33]">
                <div className="font-semibold text-[#111318] dark:text-white mb-1">
                  En Android (Chrome, Edge o Brave)
                </div>
                <ol className="list-decimal list-inside space-y-1">
                  <li>Abre el menú de opciones del navegador en la esquina superior derecha.</li>
                  <li>Selecciona <strong>Instalar aplicación</strong> o <strong>Agregar a la pantalla principal</strong>.</li>
                  <li>Accede al ícono de LexIAParaguay directamente desde tu dispositivo.</li>
                </ol>
              </div>

              <div className="p-3.5 rounded-xl bg-[#F6F7F9] dark:bg-[#181B22] border border-[#E4E7EC] dark:border-[#292D33]">
                <div className="font-semibold text-[#111318] dark:text-white mb-1">
                  En iPhone o iPad (Safari)
                </div>
                <ol className="list-decimal list-inside space-y-1">
                  <li>Presiona el botón <strong>Compartir</strong> en la barra inferior de Safari.</li>
                  <li>Elige <strong>Agregar a inicio</strong> y confirma con <strong>Agregar</strong>.</li>
                </ol>
              </div>
            </div>

            <div className="mt-4 pt-3 border-t border-[#E4E7EC] dark:border-[#292D33] flex items-center justify-between gap-2">
              <span className="text-[11px] text-[#667085] dark:text-[#949CA6]">
                Copiar dirección para abrir desde el móvil:
              </span>
              <button
                type="button"
                onClick={handleCopyLink}
                className="px-3 py-1.5 rounded-lg bg-[#0A1F3D] dark:bg-white text-white dark:text-[#111318] text-xs font-semibold transition cursor-pointer inline-flex items-center gap-1.5 shrink-0"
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
