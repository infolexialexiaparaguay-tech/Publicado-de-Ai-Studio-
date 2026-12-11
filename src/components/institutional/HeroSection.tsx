import React, { useState } from 'react';
import { ArrowRight, Compass, Cpu, Scale } from 'lucide-react';
import { ARCHITECTURAL_MEDIA, HERO_PILLARS } from '../../data/institutionalContent';
import { SITE_CONFIG } from '../../config/siteConfig';
import { AppEntryIntent } from '../../config/integration';
import { PlatformAction } from './PlatformAction';

interface HeroSectionProps {
  onPlatformAction: (intent: AppEntryIntent) => void;
}

export const HeroSection: React.FC<HeroSectionProps> = ({ onPlatformAction }) => {
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  return (
    <section id="inicio" className="relative overflow-hidden border-b border-[#E4E7EC] dark:border-[#292D33]">
      {/* Architectural Hero Canvas with Palacio de Justicia del Paraguay */}
      <div className="relative min-h-[600px] lg:min-h-[680px] flex items-center bg-[#0A1F3D]">
        {!heroImgFailed && (
          <img
            src={ARCHITECTURAL_MEDIA.palacioJusticia}
            alt="Palacio de Justicia de la República del Paraguay en Asunción"
            referrerPolicy="no-referrer"
            onError={() => setHeroImgFailed(true)}
            className="absolute inset-0 w-full h-full object-cover object-center"
          />
        )}

        {/* Measured gradient scrim ensuring >= 4.5:1 contrast across the hero */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#0A1F3D]/95 via-[#0A1F3D]/85 to-[#111318]/65"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#111318]/90 via-transparent to-[#0A1F3D]/50"
        />

        <div className="relative z-10 mx-auto max-w-[1280px] w-full px-4 sm:px-6 lg:px-8 py-20 lg:py-28">
          <div className="max-w-3xl">
            <p className="text-xs sm:text-sm font-medium tracking-widest uppercase text-[#C0C5CC] mb-4">
              {SITE_CONFIG.category} · {SITE_CONFIG.market}
            </p>

            <h1
              className="font-serif-display text-white font-semibold tracking-tight leading-[1.06]"
              style={{
                fontSize: 'clamp(2.35rem, 4.5vw, 4rem)',
                textWrap: 'balance',
              }}
            >
              El futuro del trabajo jurídico comienza aquí
            </h1>

            <p className="mt-6 text-base sm:text-lg text-[#E4E7EC] leading-relaxed max-w-2xl">
              Inteligencia artificial, investigación jurídica y gestión profesional en un ecosistema
              especializado en Derecho paraguayo.
            </p>

            {/* 3 Hero Action Buttons */}
            <div className="mt-9 flex flex-wrap items-center gap-3.5">
              <a
                href="#modulos"
                className="inline-flex items-center gap-2 px-5 py-3 min-h-[44px] rounded-lg bg-white text-[#0A1F3D] text-sm font-semibold hover:bg-[#F6F7F9] transition-colors whitespace-nowrap shrink-0"
              >
                <span>Explorar la plataforma</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </a>

              <PlatformAction
                intent="lexia_ai"
                onFallbackAction={onPlatformAction}
                className="inline-flex items-center gap-2 px-5 py-3 min-h-[44px] rounded-lg border border-[#C0C5CC]/60 bg-[#0A1F3D]/70 text-white text-sm font-semibold hover:bg-[#0A1F3D] hover:border-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>Acceder a LEXIA AI</span>
              </PlatformAction>

              <a
                href="#arquitectura"
                className="inline-flex items-center gap-2 px-4 py-3 min-h-[44px] rounded-lg text-[#C0C5CC] hover:text-white text-sm font-medium underline underline-offset-4 decoration-[#C0C5CC]/40 transition-colors whitespace-nowrap shrink-0"
              >
                <span>Conocer el ecosistema</span>
              </a>
            </div>

            {/* Central Concept & Human Judgment Boundary */}
            <div className="mt-10 pt-6 border-t border-white/15 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs sm:text-sm text-[#C0C5CC]">
              <p className="font-medium text-white/90">{SITE_CONFIG.centralConcept}</p>
              <p className="text-[#C0C5CC] sm:text-right max-w-md">
                {SITE_CONFIG.aiPositioningNote}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Three Pillars Institutional Strip */}
      <div className="bg-[#F6F7F9] dark:bg-[#181B22] transition-colors">
        <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-10">
            <div>
              <p className="text-xs font-medium uppercase tracking-widest text-[#667085] dark:text-[#949CA6]">
                Propuesta de valor institucional
              </p>
              <h2 className="font-serif-display text-2xl sm:text-3xl font-semibold text-[#111318] dark:text-white mt-1">
                Tres pilares para el ejercicio profesional del Derecho
              </h2>
            </div>
            <p className="text-sm text-[#475467] dark:text-[#C0C5CC] max-w-xl leading-relaxed">
              {SITE_CONFIG.valueProposition}
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            {HERO_PILLARS.map((pillar, idx) => {
              const Icon = idx === 0 ? Cpu : idx === 1 ? Scale : Compass;
              return (
                <div
                  key={pillar.index}
                  className="bg-white dark:bg-[#111318] border border-[#E4E7EC] dark:border-[#292D33] rounded-xl p-6 flex flex-col justify-between transition-colors"
                >
                  <div>
                    <div className="flex items-center justify-between text-xs text-[#667085] dark:text-[#949CA6] mb-4">
                      <span className="font-mono-tech tabular-nums">{pillar.index}</span>
                      <Icon className="w-4 h-4 text-[#0A1F3D] dark:text-[#C0C5CC]" aria-hidden="true" />
                    </div>
                    <h3 className="font-serif-display text-xl font-semibold text-[#111318] dark:text-white leading-snug">
                      {pillar.title}
                    </h3>
                    <p className="mt-3 text-sm text-[#475467] dark:text-[#C0C5CC] leading-relaxed">
                      {pillar.description}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
};
