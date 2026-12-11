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
    <section className="relative rounded-2xl overflow-hidden border border-[#E4E7EC] dark:border-[#292D33] bg-[#0A1F3D] text-white">
      {!imgFailed && (
        <img
          src={image}
          alt={imageAlt}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="absolute inset-0 w-full h-full object-cover object-center"
        />
      )}

      {/* Scrims medidos para contraste >= 4.5:1 sobre la fotografía institucional */}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-r from-[#0A1F3D]/95 via-[#0A1F3D]/85 to-[#111318]/70"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-t from-[#111318]/85 via-transparent to-[#0A1F3D]/40"
      />

      <div className="relative z-10 px-6 py-6 sm:px-8 sm:py-7 flex flex-col lg:flex-row lg:items-end justify-between gap-5">
        <div className="max-w-2xl">
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#C0C5CC] mb-2">
            {onBackToHome && (
              <>
                <button
                  type="button"
                  onClick={onBackToHome}
                  className="inline-flex items-center gap-1 hover:text-white underline underline-offset-4 decoration-[#C0C5CC]/50 transition-colors cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Inicio</span>
                </button>
                <span aria-hidden="true">/</span>
              </>
            )}
            <span className="font-mono-tech uppercase tracking-widest">{eyebrow}</span>
          </div>

          <h1
            className="font-serif-display text-2xl sm:text-3xl lg:text-[34px] font-semibold tracking-tight text-white leading-tight"
            style={{ textWrap: 'balance' }}
          >
            {title}
          </h1>

          <p className="mt-2 text-xs sm:text-sm text-[#E4E7EC] leading-relaxed">
            {description}
          </p>
        </div>

        {actions && <div className="flex flex-wrap items-center gap-2.5 shrink-0">{actions}</div>}
      </div>
    </section>
  );
};
