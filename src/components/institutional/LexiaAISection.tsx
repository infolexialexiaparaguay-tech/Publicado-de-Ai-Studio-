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
      className="py-20 lg:py-24 bg-[#0A1F3D] text-white border-b border-[#292D33]"
    >
      <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8">
        {/* Top split: Overview + Architectural Visual */}
        <div className="grid lg:grid-cols-12 gap-10 items-stretch mb-16">
          <div className="lg:col-span-7 flex flex-col justify-between">
            <div>
              <p className="text-xs font-medium uppercase tracking-widest text-[#C0C5CC]">
                LEXIA AI · El Núcleo Inteligente
              </p>
              <h2 className="font-serif-display text-3xl sm:text-4xl lg:text-[42px] font-semibold text-white mt-2 leading-tight">
                Inteligencia artificial diseñada para la responsabilidad forense
              </h2>
              <p className="mt-4 text-base text-[#E4E7EC] leading-relaxed max-w-2xl">
                LEXIA AI combina modelos lingüísticos avanzados con recuperación normativa y
                documental acotada al ordenamiento jurídico paraguayo. Su diseño prioriza el rigor
                técnico y la verificabilidad por encima de respuestas genéricas.
              </p>

              {/* Epistemic Honesty Notice */}
              <div className="mt-6 p-5 rounded-xl bg-[#111318]/80 border border-[#C0C5CC]/25 flex items-start gap-3.5">
                <AlertCircle
                  className="w-5 h-5 text-[#C0C5CC] shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <div className="text-sm text-[#E4E7EC] leading-relaxed">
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
                className="inline-flex items-center gap-2 px-5 py-3 min-h-[44px] rounded-lg bg-white text-[#0A1F3D] text-sm font-semibold hover:bg-[#E4E7EC] transition-colors cursor-pointer"
              >
                <Sparkles className="w-4 h-4" aria-hidden="true" />
                <span>Ingresar a LEXIA AI</span>
              </PlatformAction>
              <PlatformAction
                intent="trial"
                onFallbackAction={onPlatformAction}
                className="inline-flex items-center gap-2 px-5 py-3 min-h-[44px] rounded-lg border border-[#C0C5CC]/50 text-white text-sm font-medium hover:bg-white/10 transition-colors cursor-pointer"
              >
                <span>Probar la plataforma</span>
              </PlatformAction>
            </div>
          </div>

          <div className="lg:col-span-5 relative rounded-xl overflow-hidden border border-white/15 min-h-[280px] bg-[#111318]">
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
              className="absolute inset-0 bg-gradient-to-t from-[#0A1F3D]/90 via-[#0A1F3D]/25 to-transparent"
            />
            <div className="absolute bottom-0 left-0 right-0 p-6">
              <p className="text-xs font-mono-tech uppercase tracking-wider text-[#C0C5CC]">
                Asistencia profesional · Trazabilidad documental
              </p>
              <p className="font-serif-display text-xl text-white mt-1">
                Contexto jurídico cerrado, citas auditables y memoria por expediente.
              </p>
            </div>
          </div>
        </div>

        {/* 10 Core Capabilities Grid */}
        <div className="mb-16">
          <h3 className="font-serif-display text-2xl font-semibold text-white mb-6">
            Capacidades de asistencia de LEXIA AI
          </h3>
          <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {LEXIA_AI_CAPABILITIES.map((cap) => (
              <div
                key={cap.title}
                className="p-4 rounded-xl bg-[#111318]/75 border border-white/15 flex flex-col justify-between"
              >
                <div>
                  <CheckCircle2
                    className="w-4 h-4 text-[#C0C5CC] mb-3"
                    aria-hidden="true"
                  />
                  <h4 className="text-sm font-semibold text-white leading-snug">
                    {cap.title}
                  </h4>
                  <p className="mt-2 text-xs text-[#C0C5CC] leading-relaxed">
                    {cap.detail}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* 8-Step Interactive RAG Architecture */}
        <div className="rounded-xl bg-[#111318] border border-[#292D33] p-6 sm:p-8">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-[#292D33] pb-6 mb-6">
            <div>
              <p className="text-xs font-mono-tech uppercase tracking-wider text-[#C0C5CC]">
                Sistema RAG Jurídico
              </p>
              <h3 className="font-serif-display text-2xl sm:text-3xl font-semibold text-white mt-1">
                Proceso de razonamiento y validación en 8 etapas
              </h3>
            </div>
            <p className="text-xs sm:text-sm text-[#C0C5CC] max-w-md">
              Selecciona cada etapa para inspeccionar cómo LEXIA AI recupera normas, verifica su
              vigencia y valida citas antes de responder.
            </p>
          </div>

          <div className="grid lg:grid-cols-12 gap-6 items-start">
            {/* Step buttons */}
            <div className="lg:col-span-7 grid sm:grid-cols-2 gap-2.5">
              {RAG_STEPS.map((item, idx) => {
                const isActive = idx === selectedStep;
                return (
                  <button
                    key={item.step}
                    type="button"
                    onClick={() => setSelectedStep(idx)}
                    className={`text-left p-3.5 rounded-lg border transition-colors cursor-pointer flex items-start gap-3 ${
                      isActive
                        ? 'bg-[#0A1F3D] border-[#C0C5CC] text-white'
                        : 'bg-[#181B22] border-[#292D33] text-[#C0C5CC] hover:border-[#475467] hover:text-white'
                    }`}
                  >
                    <span className="font-mono-tech text-xs text-[#C0C5CC] mt-0.5 tabular-nums">
                      {item.step}
                    </span>
                    <span className="text-sm font-medium leading-snug">{item.title}</span>
                  </button>
                );
              })}
            </div>

            {/* Active Step Detail Card */}
            <div className="lg:col-span-5 p-6 rounded-xl bg-[#0A1F3D]/60 border border-[#C0C5CC]/30 flex flex-col justify-between min-h-[220px]">
              <div>
                <div className="text-xs font-mono-tech text-[#C0C5CC] uppercase tracking-wider">
                  Etapa {activeRagStep.step} de 08
                </div>
                <h4 className="font-serif-display text-2xl font-semibold text-white mt-2">
                  {activeRagStep.title}
                </h4>
                <p className="mt-3 text-sm text-[#E4E7EC] leading-relaxed">
                  {activeRagStep.description}
                </p>
              </div>
              <div className="mt-6 pt-4 border-t border-white/15 flex items-center justify-between text-xs text-[#C0C5CC]">
                <span>Control de trazabilidad</span>
                <span className="font-mono-tech">Verificación previa a respuesta</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
