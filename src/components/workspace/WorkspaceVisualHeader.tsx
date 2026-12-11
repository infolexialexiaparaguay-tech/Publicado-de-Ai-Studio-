import React, { useState } from 'react';
import { ArrowLeft } from 'lucide-react';

interface WorkspaceVisualHeaderProps {
  eyebrow: string;
  title: string;
  description: string;
  image: string;
  imageAlt: string;
  onBackToHome?: () => void;
  actions?: React.ReactNode;
}

export const WorkspaceVisualHeader: React.FC<WorkspaceVisualHeaderProps> = ({
  eyebrow,
  title,
  description,
  image,
  imageAlt,
  onBackToHome,
  actions,
}) => {
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <section className="relative rounded-[28px] overflow-hidden border border-[var(--border)] bg-[#05070F] text-[#F8FAFC] shadow-[var(--shadow-lg)]">
      {!imgFailed && (
        <img
          src={image}
          alt={imageAlt}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="absolute inset-0 w-full h-full object-cover object-center opacity-40"
        />
      )}

      {/* Scrims medidos para contraste >= 4.5:1 */}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-r from-[#05070F] via-[#05070F]/90 to-[#0B1020]/75"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-t from-[#05070F] via-transparent to-[#05070F]/50"
      />

      <div className="relative z-10 px-6 py-6 sm:px-8 sm:py-8 flex flex-col lg:flex-row lg:items-end justify-between gap-5">
        <div className="max-w-2xl">
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#CBD5E1] mb-2">
            {onBackToHome && (
              <>
                <button
                  type="button"
                  onClick={onBackToHome}
                  className="inline-flex items-center gap-1 hover:text-white underline underline-offset-4 decoration-white/30 transition-colors cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Inicio</span>
                </button>
                <span aria-hidden="true" className="text-[#64748B]">/</span>
              </>
            )}
            <span className="font-mono-tech uppercase tracking-[0.16em] text-[#E7C878]">
              {eyebrow}
            </span>
          </div>

          <h1
            className="font-serif-display text-2xl sm:text-3xl lg:text-[34px] font-semibold tracking-tight text-white leading-tight"
            style={{ textWrap: 'balance' }}
          >
            {title}
          </h1>

          <p className="mt-2 text-xs sm:text-sm text-[#CBD5E1] leading-relaxed">
            {description}
          </p>
        </div>

        {actions && <div className="flex flex-wrap items-center gap-2.5 shrink-0">{actions}</div>}
      </div>
    </section>
  );
};
