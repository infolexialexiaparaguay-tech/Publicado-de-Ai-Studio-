import React, { useState } from 'react';
import { AlertCircle, CheckCircle2, Sparkles } from 'lucide-react';
import {
  ARCHITECTURAL_MEDIA,
  LEXIA_AI_CAPABILITIES,
  RAG_STEPS,
} from '../../data/institutionalContent';
import { AppEntryIntent } from '../../config/integration';
import { PlatformAction } from './PlatformAction';

interface LexiaAISectionProps {
  onPlatformAction: (intent: AppEntryIntent) => void;
}

export const LexiaAISection: React.FC<LexiaAISectionProps> = ({ onPlatformAction }) => {
  const [selectedStep, setSelectedStep] = useState(0);
  const [imgFailed, setImgFailed] = useState(false);

  const activeRagStep = RAG_STEPS[selectedStep];

  return (
    <section
      id="lexia-ai"
      className="py-16 lg:py-20 bg-[#05070F] text-[#F8FAFC] border-b border-white/10"
    >
      <div className="mx-auto max-w-[1280px] px-5 sm:px-8 space-y-14">
        {/* Top split: Overview + Architectural Visual */}
        <div className="grid lg:grid-cols-12 gap-8 items-stretch">
          <div className="lg:col-span-7 flex flex-col justify-between">
            <div>
              <p className="text-xs font-mono-tech uppercase tracking-[0.18em] text-[#E7C878]">
                LEXIA AI · El Núcleo Inteligente
              </p>
              <h2 className="font-serif-display text-3xl sm:text-4xl font-semibold text-white mt-2 leading-tight">
                Inteligencia artificial diseñada para la responsabilidad forense
              </h2>
              <p className="mt-4 text-sm sm:text-base text-[#CBD5E1] leading-relaxed max-w-2xl">
                LEXIA AI combina modelos lingüísticos avanzados con recuperación normativa y
                documental acotada al ordenamiento jurídico paraguayo. Su diseño prioriza el rigor
                técnico y la verificabilidad por encima de respuestas genéricas.
              </p>

              {/* Epistemic Honesty Notice */}
              <div className="mt-6 p-5 rounded-2xl bg-[#0B1020] border border-[#D6B25E]/30 flex items-start gap-3.5">
                <AlertCircle
                  className="w-5 h-5 text-[#E7C878] shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <div className="text-sm text-[#CBD5E1] leading-relaxed">
                  <span className="font-semibold text-white block mb-1">
                    Compromiso contra la alucinación normativa
                  </span>
                  LEXIA AI está diseñada para reconocer expresamente cuando no dispone de fuentes
                  suficientes y evitar inventar artículos, sentencias o fundamentos jurídicos. Su
                  función es asistir al criterio profesional del abogado, nunca reemplazarlo.
                </div>
              </div>
            </div>

            <div className="mt-8 flex flex-wrap gap-3">
              <PlatformAction
                intent="lexia_ai"
                onFallbackAction={onPlatformAction}
                className="inline-flex items-center gap-2 px-5 py-3 min-h-[44px] rounded-xl bg-[#D6B25E] hover:bg-[#E7C878] text-[#05070F] text-sm font-semibold transition-colors cursor-pointer"
              >
                <Sparkles className="w-4 h-4" aria-hidden="true" />
                <span>Ingresar a LEXIA AI</span>
              </PlatformAction>
              <PlatformAction
                intent="trial"
                onFallbackAction={onPlatformAction}
                className="inline-flex items-center gap-2 px-5 py-3 min-h-[44px] rounded-xl border border-white/20 bg-white/[0.05] text-white text-sm font-medium hover:bg-white/[0.1] transition-colors cursor-pointer"
              >
                <span>Probar la plataforma</span>
              </PlatformAction>
            </div>
          </div>

          <div className="lg:col-span-5 relative rounded-[24px] overflow-hidden border border-white/15 min-h-[280px] bg-[#0B1020]">
            {!imgFailed && (
              <img
                src={ARCHITECTURAL_MEDIA.despachoTecnologia}
                alt="Entorno tecnológico jurídico LEXIA AI"
                referrerPolicy="no-referrer"
                onError={() => setImgFailed(true)}
                className="w-full h-full object-cover"
              />
            )}
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-t from-[#05070F] via-[#05070F]/45 to-transparent"
            />
            <div className="absolute bottom-0 left-0 right-0 p-6">
              <p className="text-xs font-mono-tech uppercase tracking-wider text-[#E7C878]">
                Asistencia profesional · Trazabilidad documental
              </p>
              <p className="font-serif-display text-xl text-white mt-1">
                Contexto jurídico cerrado, citas auditables y memoria por expediente.
              </p>
            </div>
          </div>
        </div>

        {/* 10 Core Capabilities Grid */}
        <div>
          <h3 className="font-serif-display text-2xl font-semibold text-white mb-5">
            Capacidades de asistencia de LEXIA AI
          </h3>
          <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {LEXIA_AI_CAPABILITIES.map((cap) => (
              <div
                key={cap.title}
                className="p-4 rounded-2xl bg-[#0B1020] border border-white/10 flex flex-col justify-between hover:border-[#D6B25E]/40 transition-colors"
              >
                <div>
                  <CheckCircle2
                    className="w-4 h-4 text-[#E7C878] mb-2.5"
                    aria-hidden="true"
                  />
                  <h4 className="text-sm font-semibold text-white leading-snug">
                    {cap.title}
                  </h4>
                  <p className="mt-1.5 text-xs text-[#94A3B8] leading-relaxed">
                    {cap.detail}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* 8-Step Interactive RAG Architecture */}
        <div className="rounded-[24px] bg-[#0B1020] border border-white/10 p-6 sm:p-8">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-white/10 pb-5 mb-6">
            <div>
              <p className="text-xs font-mono-tech uppercase tracking-wider text-[#E7C878]">
                Sistema RAG Jurídico
              </p>
              <h3 className="font-serif-display text-2xl sm:text-3xl font-semibold text-white mt-1">
                Proceso de razonamiento y validación en 8 etapas
              </h3>
            </div>
            <p className="text-xs sm:text-sm text-[#CBD5E1] max-w-md">
              Selecciona cada etapa para inspeccionar cómo LEXIA AI recupera normas, verifica su
              vigencia y valida citas antes de responder.
            </p>
          </div>

          <div className="grid lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-7 grid sm:grid-cols-2 gap-2.5">
              {RAG_STEPS.map((item, idx) => {
                const isActive = idx === selectedStep;
                return (
                  <button
                    key={item.step}
                    type="button"
                    onClick={() => setSelectedStep(idx)}
                    className={`text-left p-3.5 rounded-xl border transition-colors cursor-pointer flex items-start gap-3 ${
                      isActive
                        ? 'bg-[#111827] border-[#D6B25E] text-white'
                        : 'bg-[#05070F]/70 border-white/10 text-[#94A3B8] hover:border-white/25 hover:text-white'
                    }`}
                  >
                    <span
                      className={`font-mono-tech text-xs mt-0.5 tabular-nums ${
                        isActive ? 'text-[#E7C878]' : 'text-[#64748B]'
                      }`}
                    >
                      {item.step}
                    </span>
                    <span className="text-sm font-medium leading-snug">{item.title}</span>
                  </button>
                );
              })}
            </div>

            <div className="lg:col-span-5 p-6 rounded-2xl bg-[#111827] border border-[#D6B25E]/30 flex flex-col justify-between min-h-[220px]">
              <div>
                <div className="text-xs font-mono-tech text-[#E7C878] uppercase tracking-wider">
                  Etapa {activeRagStep.step} de 08
                </div>
                <h4 className="font-serif-display text-2xl font-semibold text-white mt-2">
                  {activeRagStep.title}
                </h4>
                <p className="mt-3 text-sm text-[#CBD5E1] leading-relaxed">
                  {activeRagStep.description}
                </p>
              </div>
              <div className="mt-6 pt-4 border-t border-white/10 flex items-center justify-between text-xs text-[#94A3B8]">
                <span>Control de trazabilidad</span>
                <span className="font-mono-tech text-[#E7C878]">Verificación previa</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
