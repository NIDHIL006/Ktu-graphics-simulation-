import React from 'react';
import { Play, Pause, SkipBack, SkipForward, RotateCcw } from 'lucide-react';
import { ComputedMetric, ConstructionStep, SimulationItem } from '../types/eg';

interface StepAnswerPanelProps {
  item: SimulationItem;
  steps: ConstructionStep[];
  metrics: ComputedMetric[];
  activeStep: number;
  isPlaying: boolean;
  onSelectStep: (step: number) => void;
  onTogglePlay: () => void;
  onResetSteps: () => void;
}

export const StepAnswerPanel: React.FC<StepAnswerPanelProps> = ({
  item,
  steps,
  metrics,
  activeStep,
  isPlaying,
  onSelectStep,
  onTogglePlay,
  onResetSteps,
}) => {
  const total = steps.length;

  return (
    <div className="flex h-full flex-col overflow-y-auto bg-white">
      {/* Concept / Question Summary & Key Notes */}
      <div className="border-b border-slate-200 px-5 py-4">
        <div className="flex items-center gap-2 text-xs text-slate-500">
          <span className="font-mono font-semibold text-sky-700">{item.code}</span>
          <span aria-hidden="true">·</span>
          <span>{item.topicLabel}</span>
        </div>
        <h3 className="mt-1 text-sm font-semibold text-slate-900">{item.title}</h3>
        <p className="mt-1 text-xs leading-relaxed text-slate-600">{item.summary}</p>
        {item.bullets && item.bullets.length > 0 && (
          <ul className="mt-2.5 space-y-1 border-t border-slate-100 pt-2.5 text-xs text-slate-700">
            {item.bullets.map((b, i) => (
              <li key={i} className="font-mono text-[11px] leading-relaxed">
                • {b}
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Step Playback Bar */}
      <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-5 py-2.5">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => onSelectStep(Math.max(1, activeStep - 1))}
            disabled={activeStep <= 1}
            className="rounded-md border border-slate-200 bg-white p-1.5 text-slate-700 hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
          >
            <SkipBack className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={onTogglePlay}
            className="inline-flex items-center gap-1.5 rounded-md bg-sky-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-sky-700 cursor-pointer"
          >
            {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            <span>{isPlaying ? 'Pause' : 'Play Steps'}</span>
          </button>
          <button
            type="button"
            onClick={() => onSelectStep(Math.min(total, activeStep + 1))}
            disabled={activeStep >= total}
            className="rounded-md border border-slate-200 bg-white p-1.5 text-slate-700 hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
          >
            <SkipForward className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={onResetSteps}
            className="rounded-md border border-slate-200 bg-white p-1.5 text-slate-700 hover:bg-slate-100 cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        </div>
        <span className="font-mono text-xs font-medium text-slate-700 tabular-nums">
          Step {activeStep} of {total}
        </span>
      </div>

      {/* Computed Values */}
      <div className="border-b border-slate-200 px-5 py-3.5">
        <div className="grid grid-cols-2 gap-2">
          {metrics.map((m) => (
            <div key={m.label} className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1.5">
              <div className="text-[11px] text-slate-500">{m.label}</div>
              <div className="mt-0.5 font-mono text-xs font-semibold text-slate-900 tabular-nums">
                {m.value}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Steps */}
      <div className="flex-1 divide-y divide-slate-100 px-5 py-2">
        {steps.map((st) => {
          const isCurrent = st.stepNumber === activeStep;
          const isDone = st.stepNumber < activeStep;
          return (
            <button
              key={st.stepNumber}
              type="button"
              onClick={() => onSelectStep(st.stepNumber)}
              className={`w-full text-left py-3 px-3 my-1 rounded-lg transition-colors cursor-pointer ${
                isCurrent
                  ? 'bg-sky-50 border border-sky-200'
                  : isDone
                  ? 'bg-white hover:bg-slate-50 border border-transparent'
                  : 'bg-white opacity-55 hover:opacity-85 border border-transparent'
              }`}
            >
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-xs font-semibold text-slate-900">
                  {st.stepNumber}. {st.title}
                </span>
                <span className="font-mono text-[11px] text-slate-500 shrink-0">
                  {isCurrent ? 'Active' : isDone ? 'Shown' : 'Next'}
                </span>
              </div>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">{st.description}</p>
              {st.formula && (
                <div className="mt-1.5 font-mono text-[11px] font-medium text-sky-800">
                  {st.formula}
                </div>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
};
