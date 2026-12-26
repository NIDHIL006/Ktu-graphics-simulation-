import React from 'react';
import { BaseConditionType, CuttingPlaneType, EGSimulationState, Module3DevParams } from '../types/eg';
import {
  ISO_SCALE_FACTOR,
  round1,
  solveModule2QA2,
  solveModule2QA3,
  solveModule2QA4,
  solveModule2QA5,
  solveModule2QA6,
  solveModule2QA7,
  solveModule2QA8,
  solveModule3BaseConditions,
  solveModule3CuttingPlanes,
  solveModule3QA1,
  solveModule3QA2,
  solveModule3QA3,
  solveModule3QA4,
  solveModule3QA5,
  solveModule3QA6,
  solveModule3QA7,
  solveModule3QA8,
  solveModule3QA9,
  solveModule3QA10,
  solveModule3QA11,
} from '../math/egGeometry';

interface ParameterControlsProps {
  state: EGSimulationState;
  onUpdateState: (updater: (prev: EGSimulationState) => EGSimulationState) => void;
}

interface SliderRowProps {
  label: string;
  value: number;
  unit: string;
  min: number;
  max: number;
  step?: number;
  onChange: (val: number) => void;
}

const SliderRow: React.FC<SliderRowProps> = ({
  label,
  value,
  unit,
  min,
  max,
  step = 1,
  onChange,
}) => (
  <div className="space-y-1.5">
    <div className="flex items-center justify-between text-xs">
      <label className="font-medium text-slate-700">{label}</label>
      <span className="font-mono font-semibold text-slate-900 tabular-nums">
        {value} {unit}
      </span>
    </div>
    <input
      type="range"
      className="eg-slider w-full"
      min={min}
      max={max}
      step={step}
      value={value}
      onChange={(e) => onChange(parseFloat(e.target.value))}
    />
  </div>
);

export const ParameterControls: React.FC<ParameterControlsProps> = ({
  state,
  onUpdateState,
}) => {
  return (
    <div className="flex h-full flex-col overflow-y-auto bg-white px-5 py-4 space-y-5">
      {/* CONCEPT 1: 4-QUADRANT PLANES & REFERENCE LINE */}
      {state.activeSimId === 'm1_c1_planes' && (
        <div className="space-y-4">
          <h3 className="text-xs font-semibold text-slate-900">
            4-Quadrant Plane Controls
          </h3>

          <SliderRow
            label="Unfold HP Clockwise (onto VP)"
            value={state.c1.unfoldAngle}
            unit="°"
            min={0}
            max={90}
            onChange={(v) =>
              onUpdateState((s) => ({ ...s, c1: { ...s.c1, unfoldAngle: v } }))
            }
          />
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() =>
                onUpdateState((s) => ({ ...s, c1: { ...s.c1, unfoldAngle: 0 } }))
              }
              className="flex-1 rounded-md border border-slate-200 bg-slate-50 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              3D Planes (0°)
            </button>
            <button
              type="button"
              onClick={() =>
                onUpdateState((s) => ({ ...s, c1: { ...s.c1, unfoldAngle: 90 } }))
              }
              className="flex-1 rounded-md border border-sky-600 bg-sky-50 py-1.5 text-xs font-medium text-sky-800 hover:bg-sky-100 cursor-pointer"
            >
              2D Sheet (90° CW)
            </button>
          </div>

          <div className="border-t border-slate-200 pt-3">
            <div className="mb-1.5 text-xs font-medium text-slate-700">
              Highlight Quadrant
            </div>
            <div className="grid grid-cols-5 gap-1 rounded-lg bg-slate-100 p-1">
              {(['all', 1, 2, 3, 4] as const).map((q) => (
                <button
                  key={String(q)}
                  type="button"
                  onClick={() =>
                    onUpdateState((s) => ({ ...s, c1: { ...s.c1, quadrantFocus: q } }))
                  }
                  className={`rounded-md py-1.5 font-mono text-xs font-medium cursor-pointer ${
                    state.c1.quadrantFocus === q
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {q === 'all' ? 'All' : `Q${q}`}
                </button>
              ))}
            </div>
          </div>

          <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={state.c1.showSamplePoint}
              onChange={(e) =>
                onUpdateState((s) => ({
                  ...s,
                  c1: { ...s.c1, showSamplePoint: e.target.checked },
                }))
              }
              className="rounded border-slate-300 text-sky-600"
            />
            Show Sample Point P (Top View &amp; Front View)
          </label>

          {state.c1.showSamplePoint && (
            <>
              <SliderRow
                label="Distance from HP"
                value={state.c1.sampleHeightHP}
                unit="mm"
                min={10}
                max={45}
                onChange={(v) =>
                  onUpdateState((s) => ({ ...s, c1: { ...s.c1, sampleHeightHP: v } }))
                }
              />
              <SliderRow
                label="Distance from VP"
                value={state.c1.sampleDistVP}
                unit="mm"
                min={10}
                max={45}
                onChange={(v) =>
                  onUpdateState((s) => ({ ...s, c1: { ...s.c1, sampleDistVP: v } }))
                }
              />
            </>
          )}
        </div>
      )}

      {/* CONCEPT 2: LINE AB IN FIRST QUADRANT */}
      {state.activeSimId === 'm1_c2_line_q1' && (
        <div className="space-y-4">
          <h3 className="text-xs font-semibold text-slate-900">
            Line AB Parameters (First Quadrant)
          </h3>

          <SliderRow
            label="True Length (TL = a'b₁' = ab₂)"
            value={state.m1.trueLength}
            unit="mm"
            min={35}
            max={105}
            onChange={(v) =>
              onUpdateState((s) => ({ ...s, m1: { ...s.m1, trueLength: v } }))
            }
          />
          <SliderRow
            label="Inclination to HP (θ)"
            value={state.m1.theta}
            unit="°"
            min={0}
            max={75}
            onChange={(v) =>
              onUpdateState((s) => ({ ...s, m1: { ...s.m1, theta: v } }))
            }
          />
          <SliderRow
            label="Inclination to VP (φ)"
            value={state.m1.phi}
            unit="°"
            min={0}
            max={Math.max(5, 85 - state.m1.theta)}
            onChange={(v) =>
              onUpdateState((s) => ({ ...s, m1: { ...s.m1, phi: v } }))
            }
          />
          <SliderRow
            label="End A above HP"
            value={state.m1.hA}
            unit="mm"
            min={5}
            max={40}
            onChange={(v) =>
              onUpdateState((s) => ({ ...s, m1: { ...s.m1, hA: v } }))
            }
          />
          <SliderRow
            label="End A in front of VP"
            value={state.m1.dA}
            unit="mm"
            min={5}
            max={40}
            onChange={(v) =>
              onUpdateState((s) => ({ ...s, m1: { ...s.m1, dA: v } }))
            }
          />

          <div className="flex items-center justify-between pt-1">
            <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={state.m1.showLociAndArcs}
                onChange={(e) =>
                  onUpdateState((s) => ({
                    ...s,
                    m1: { ...s.m1, showLociAndArcs: e.target.checked },
                  }))
                }
                className="rounded border-slate-300 text-sky-600"
              />
              Show Loci &amp; Arcs
            </label>
            <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={state.m1.showEndProjectorDist}
                onChange={(e) =>
                  onUpdateState((s) => ({
                    ...s,
                    m1: { ...s.m1, showEndProjectorDist: e.target.checked },
                  }))
                }
                className="rounded border-slate-300 text-sky-600"
              />
              Show a₀b₀
            </label>
          </div>
        </div>
      )}

      {/* CONCEPT 3: TRAPEZOIDAL METHOD RULES (HP/VP DATA & END ON VP) */}
      {state.activeSimId === 'm1_c3_trapezoid_rules' && (
        <div className="space-y-4">
          <div className="space-y-1.5">
            <p className="text-[11px] font-semibold text-slate-600 uppercase tracking-wide">
              Quick Rule Scenarios
            </p>
            <div className="grid grid-cols-3 gap-1.5">
              <button
                type="button"
                onClick={() =>
                  onUpdateState((s) => ({
                    ...s,
                    c3: { ...s.c3, hA: 18, hB: 42, dA: 14, dB: 42, a0b0: 62 },
                  }))
                }
                className={`rounded-md border px-2 py-1.5 text-[11px] font-medium cursor-pointer transition-colors ${
                  state.c3.dA > 0 && state.c3.dB > 0
                    ? 'border-sky-500 bg-sky-50 text-sky-800'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                General
              </button>
              <button
                type="button"
                onClick={() =>
                  onUpdateState((s) => ({
                    ...s,
                    c3: { ...s.c3, hA: 20, hB: 44, dA: 0, dB: 40, a0b0: 64 },
                  }))
                }
                className={`rounded-md border px-2 py-1.5 text-[11px] font-medium cursor-pointer transition-colors ${
                  state.c3.dA === 0
                    ? 'border-violet-500 bg-violet-50 text-violet-800'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                A on VP
              </button>
              <button
                type="button"
                onClick={() =>
                  onUpdateState((s) => ({
                    ...s,
                    c3: { ...s.c3, hA: 42, hB: 18, dA: 38, dB: 0, a0b0: 64 },
                  }))
                }
                className={`rounded-md border px-2 py-1.5 text-[11px] font-medium cursor-pointer transition-colors ${
                  state.c3.dB === 0
                    ? 'border-violet-500 bg-violet-50 text-violet-800'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                B on VP
              </button>
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 bg-slate-50/80 px-3 py-2 text-[11px] leading-relaxed text-slate-700 space-y-1">
            <div>
              <span className="font-semibold text-amber-800">On HP:</span>{' '}
              <span className="font-mono">A₁B₁</span> = TL ·{' '}
              <span className="font-mono">HT = A₁B₁ ∩ ab</span> ·{' '}
              <span className="font-mono">θ = ∠(ab, A₁B₁)</span>
            </div>
            <div>
              <span className="font-semibold text-violet-800">On VP:</span>{' '}
              <span className="font-mono">A₂B₂</span> = TL ·{' '}
              <span className="font-mono">VT = A₂B₂ ∩ a&apos;b&apos;</span> ·{' '}
              <span className="font-mono">φ = ∠(A₂B₂, a&apos;b&apos;)</span>
            </div>
            {(state.c3.dA === 0 || state.c3.dB === 0) && (
              <div className="pt-0.5 text-violet-900 font-medium">
                {state.c3.dA === 0 && "A is on VP → no a₀a, no a'A₂ (A₂ = a' = VT)."}
                {state.c3.dA === 0 && state.c3.dB === 0 && ' '}
                {state.c3.dB === 0 && "B is on VP → no b₀b, no b'B₂ (B₂ = b' = VT)."}
              </div>
            )}
          </div>

          <SliderRow
            label="End A in front of VP (dA)"
            value={state.c3.dA}
            unit="mm"
            min={0}
            max={50}
            onChange={(v) =>
              onUpdateState((s) => ({ ...s, c3: { ...s.c3, dA: v } }))
            }
          />
          <SliderRow
            label="End B in front of VP (dB)"
            value={state.c3.dB}
            unit="mm"
            min={0}
            max={50}
            onChange={(v) =>
              onUpdateState((s) => ({ ...s, c3: { ...s.c3, dB: v } }))
            }
          />
          <SliderRow
            label="End A above HP (hA)"
            value={state.c3.hA}
            unit="mm"
            min={0}
            max={55}
            onChange={(v) =>
              onUpdateState((s) => ({ ...s, c3: { ...s.c3, hA: v } }))
            }
          />
          <SliderRow
            label="End B above HP (hB)"
            value={state.c3.hB}
            unit="mm"
            min={0}
            max={55}
            onChange={(v) =>
              onUpdateState((s) => ({ ...s, c3: { ...s.c3, hB: v } }))
            }
          />
          <SliderRow
            label="End Projectors (a₀b₀)"
            value={state.c3.a0b0}
            unit="mm"
            min={40}
            max={90}
            onChange={(v) =>
              onUpdateState((s) => ({ ...s, c3: { ...s.c3, a0b0: v } }))
            }
          />

          <div className="flex items-center justify-between pt-1">
            <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={state.c3.showHPData}
                onChange={(e) =>
                  onUpdateState((s) => ({
                    ...s,
                    c3: { ...s.c3, showHPData: e.target.checked },
                  }))
                }
                className="rounded border-slate-300 text-sky-600"
              />
              HP Data (A₁B₁)
            </label>
            <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={state.c3.showVPData}
                onChange={(e) =>
                  onUpdateState((s) => ({
                    ...s,
                    c3: { ...s.c3, showVPData: e.target.checked },
                  }))
                }
                className="rounded border-slate-300 text-sky-600"
              />
              VP Data (A₂B₂)
            </label>
          </div>
        </div>
      )}

      {/* QUESTION 1 & QUESTION 2: LINE AB (65mm) PROJECTIONS & TRACES */}
      {(state.activeSimId === 'm1_qa1_line_traces' ||
        state.activeSimId === 'm1_qa2_line_traces') && (() => {
        const isQ2 = state.activeSimId === 'm1_qa2_line_traces';
        const key = isQ2 ? 'm1qa2' : 'm1qa1';
        const qNum = isQ2 ? 2 : 1;
        const p = state[key];
        return (
          <div className="space-y-4">
            <h3 className="text-xs font-semibold text-slate-900">
              Question {qNum} Parameters (Quadrant 1)
            </h3>

            <SliderRow
              label="True Length (TL = a'b₁' = ab₂)"
              value={p.trueLength}
              unit="mm"
              min={50}
              max={100}
              onChange={(v) =>
                onUpdateState((s) => ({ ...s, [key]: { ...s[key], trueLength: v } }))
              }
            />
            <SliderRow
              label="End A above HP"
              value={p.hA}
              unit="mm"
              min={5}
              max={35}
              onChange={(v) =>
                onUpdateState((s) => ({ ...s, [key]: { ...s[key], hA: v } }))
              }
            />
            <SliderRow
              label="End A in front of VP"
              value={p.dA}
              unit="mm"
              min={5}
              max={40}
              onChange={(v) =>
                onUpdateState((s) => ({ ...s, [key]: { ...s[key], dA: v } }))
              }
            />
            <SliderRow
              label="End B above HP"
              value={p.hB}
              unit="mm"
              min={p.hA + 5}
              max={65}
              onChange={(v) =>
                onUpdateState((s) => ({ ...s, [key]: { ...s[key], hB: v } }))
              }
            />
            <SliderRow
              label="End B in front of VP"
              value={p.dB}
              unit="mm"
              min={p.dA + 5}
              max={75}
              onChange={(v) =>
                onUpdateState((s) => ({ ...s, [key]: { ...s[key], dB: v } }))
              }
            />

            <div className="flex items-center justify-between pt-1">
              <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={p.showTraces}
                  onChange={(e) =>
                    onUpdateState((s) => ({
                      ...s,
                      [key]: { ...s[key], showTraces: e.target.checked },
                    }))
                  }
                  className="rounded border-slate-300 text-sky-600"
                />
                Show Traces (HT, VT)
              </label>
              <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={p.showLoci}
                  onChange={(e) =>
                    onUpdateState((s) => ({
                      ...s,
                      [key]: { ...s[key], showLoci: e.target.checked },
                    }))
                  }
                  className="rounded border-slate-300 text-sky-600"
                />
                Show 4 Locus Lines
              </label>
            </div>

            <button
              type="button"
              onClick={() =>
                onUpdateState((s) => ({
                  ...s,
                  [key]: {
                    trueLength: 65,
                    hA: 20,
                    dA: 25,
                    hB: 40,
                    dB: 65,
                    showTraces: true,
                    showLoci: true,
                  },
                }))
              }
              className="w-full rounded-md border border-slate-200 bg-slate-50 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              Reset to Exact Question {qNum} Values
            </button>
          </div>
        );
      })()}

      {/* QUESTION 3: LINE AB (TL=75, TVL=65, FVL=50) END A ON HP & TRACES */}
      {state.activeSimId === 'm1_qa3_line_views' && (
        <div className="space-y-4">
          <h3 className="text-xs font-semibold text-slate-900">
            Question 3 Parameters (Given TL, TVL &amp; FVL)
          </h3>

          <SliderRow
            label="True Length (TL = a'b₁' = ab₂)"
            value={state.m1qa3.trueLength}
            unit="mm"
            min={55}
            max={100}
            onChange={(v) =>
              onUpdateState((s) => ({ ...s, m1qa3: { ...s.m1qa3, trueLength: v } }))
            }
          />
          <SliderRow
            label="Top View Length (TVL = ab = ab₁)"
            value={state.m1qa3.tvLength}
            unit="mm"
            min={25}
            max={Math.max(25, state.m1qa3.trueLength - 2)}
            onChange={(v) =>
              onUpdateState((s) => ({ ...s, m1qa3: { ...s.m1qa3, tvLength: v } }))
            }
          />
          <SliderRow
            label="Front View Length (FVL = a'b' = a'b₂')"
            value={state.m1qa3.fvLength}
            unit="mm"
            min={25}
            max={Math.max(25, state.m1qa3.trueLength - 2)}
            onChange={(v) =>
              onUpdateState((s) => ({ ...s, m1qa3: { ...s.m1qa3, fvLength: v } }))
            }
          />
          <SliderRow
            label="End A above HP (0 = On HP)"
            value={state.m1qa3.hA}
            unit="mm"
            min={0}
            max={30}
            onChange={(v) =>
              onUpdateState((s) => ({ ...s, m1qa3: { ...s.m1qa3, hA: v } }))
            }
          />
          <SliderRow
            label="End A in front of VP"
            value={state.m1qa3.dA}
            unit="mm"
            min={5}
            max={35}
            onChange={(v) =>
              onUpdateState((s) => ({ ...s, m1qa3: { ...s.m1qa3, dA: v } }))
            }
          />

          <div className="flex items-center justify-between pt-1">
            <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={state.m1qa3.showTraces}
                onChange={(e) =>
                  onUpdateState((s) => ({
                    ...s,
                    m1qa3: { ...s.m1qa3, showTraces: e.target.checked },
                  }))
                }
                className="rounded border-slate-300 text-sky-600"
              />
              Show Traces (HT, VT)
            </label>
            <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={state.m1qa3.showLoci}
                onChange={(e) =>
                  onUpdateState((s) => ({
                    ...s,
                    m1qa3: { ...s.m1qa3, showLoci: e.target.checked },
                  }))
                }
                className="rounded border-slate-300 text-sky-600"
              />
              Show 4 Locus Lines
            </label>
          </div>

          <button
            type="button"
            onClick={() =>
              onUpdateState((s) => ({
                ...s,
                m1qa3: {
                  trueLength: 75,
                  tvLength: 65,
                  fvLength: 50,
                  hA: 0,
                  dA: 12,
                  showTraces: true,
                  showLoci: true,
                },
              }))
            }
            className="w-full rounded-md border border-slate-200 bg-slate-50 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
          >
            Reset to Exact Question 3 Values
          </button>
        </div>
      )}

      {/* QUESTION 4: LINE MN (FVL=70, m0n0=60) */}
      {state.activeSimId === 'm1_qa4_line_mn' && (
        <div className="space-y-4">
          <h3 className="text-xs font-semibold text-slate-900">
            Question 4 Parameters (Line MN)
          </h3>

          <SliderRow
            label="Front View Length (FVL = m'n' = m'n₂')"
            value={state.m1qa4.fvLength}
            unit="mm"
            min={Math.max(30, state.m1qa4.m0n0 + 2)}
            max={100}
            onChange={(v) =>
              onUpdateState((s) => ({ ...s, m1qa4: { ...s.m1qa4, fvLength: v } }))
            }
          />
          <SliderRow
            label="End Projectors Distance (m₀n₀)"
            value={state.m1qa4.m0n0}
            unit="mm"
            min={25}
            max={Math.max(25, state.m1qa4.fvLength - 2)}
            onChange={(v) =>
              onUpdateState((s) => ({ ...s, m1qa4: { ...s.m1qa4, m0n0: v } }))
            }
          />
          <SliderRow
            label="End M above HP"
            value={state.m1qa4.hM}
            unit="mm"
            min={5}
            max={35}
            onChange={(v) =>
              onUpdateState((s) => ({ ...s, m1qa4: { ...s.m1qa4, hM: v } }))
            }
          />
          <SliderRow
            label="End M in front of VP"
            value={state.m1qa4.dM}
            unit="mm"
            min={5}
            max={30}
            onChange={(v) =>
              onUpdateState((s) => ({ ...s, m1qa4: { ...s.m1qa4, dM: v } }))
            }
          />
          <SliderRow
            label="End N in front of VP"
            value={state.m1qa4.dN}
            unit="mm"
            min={state.m1qa4.dM + 5}
            max={70}
            onChange={(v) =>
              onUpdateState((s) => ({ ...s, m1qa4: { ...s.m1qa4, dN: v } }))
            }
          />

          <label className="flex items-center gap-2 pt-1 text-xs text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={state.m1qa4.showLoci}
              onChange={(e) =>
                onUpdateState((s) => ({
                  ...s,
                  m1qa4: { ...s.m1qa4, showLoci: e.target.checked },
                }))
              }
              className="rounded border-slate-300 text-sky-600"
            />
            Show 4 Locus Lines
          </label>

          <button
            type="button"
            onClick={() =>
              onUpdateState((s) => ({
                ...s,
                m1qa4: {
                  m0n0: 60,
                  fvLength: 70,
                  hM: 15,
                  dM: 10,
                  dN: 50,
                  showLoci: true,
                },
              }))
            }
            className="w-full rounded-md border border-slate-200 bg-slate-50 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
          >
            Reset to Exact Question 4 Values
          </button>
        </div>
      )}

      {/* QUESTION 5: TRAPEZOIDAL METHOD (TYPE 1) */}
      {state.activeSimId === 'm1_qa5_trapezoid' && (
        <div className="space-y-4">
          <h3 className="text-xs font-semibold text-slate-900">
            Question 5 Parameters (Trapezoidal Method)
          </h3>

          <SliderRow
            label="Top View Length (TVL = ab)"
            value={state.m1qa5.tvLength}
            unit="mm"
            min={35}
            max={90}
            onChange={(v) =>
              onUpdateState((s) => ({ ...s, m1qa5: { ...s.m1qa5, tvLength: v } }))
            }
          />
          <SliderRow
            label="TVL Angle to XY (β)"
            value={state.m1qa5.beta}
            unit="°"
            min={10}
            max={60}
            onChange={(v) =>
              onUpdateState((s) => ({ ...s, m1qa5: { ...s.m1qa5, beta: v } }))
            }
          />
          <SliderRow
            label="FVL Angle to XY (α)"
            value={state.m1qa5.alpha}
            unit="°"
            min={10}
            max={55}
            onChange={(v) =>
              onUpdateState((s) => ({ ...s, m1qa5: { ...s.m1qa5, alpha: v } }))
            }
          />
          <SliderRow
            label="End A above HP"
            value={state.m1qa5.hA}
            unit="mm"
            min={5}
            max={35}
            onChange={(v) =>
              onUpdateState((s) => ({ ...s, m1qa5: { ...s.m1qa5, hA: v } }))
            }
          />
          <SliderRow
            label="End A in front of VP"
            value={state.m1qa5.dA}
            unit="mm"
            min={5}
            max={30}
            onChange={(v) =>
              onUpdateState((s) => ({ ...s, m1qa5: { ...s.m1qa5, dA: v } }))
            }
          />

          <div className="flex items-center justify-between pt-1">
            <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={state.m1qa5.showTraces}
                onChange={(e) =>
                  onUpdateState((s) => ({
                    ...s,
                    m1qa5: { ...s.m1qa5, showTraces: e.target.checked },
                  }))
                }
                className="rounded border-slate-300 text-sky-600"
              />
              Show Traces (HT, VT)
            </label>
            <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={state.m1qa5.showTrapAux}
                onChange={(e) =>
                  onUpdateState((s) => ({
                    ...s,
                    m1qa5: { ...s.m1qa5, showTrapAux: e.target.checked },
                  }))
                }
                className="rounded border-slate-300 text-sky-600"
              />
              Show Trapezoids
            </label>
          </div>

          <button
            type="button"
            onClick={() =>
              onUpdateState((s) => ({
                ...s,
                m1qa5: {
                  tvLength: 65,
                  beta: 30,
                  alpha: 35,
                  hA: 20,
                  dA: 10,
                  showTraces: true,
                  showTrapAux: true,
                },
              }))
            }
            className="w-full rounded-md border border-slate-200 bg-slate-50 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
          >
            Reset to Exact Question 5 Values
          </button>
        </div>
      )}

      {/* QUESTION 6: TRAPEZOIDAL METHOD (TYPE 2: CROSSING XY, Q1 -> Q2) */}
      {state.activeSimId === 'm1_qa6_trapezoid_cross' && (
        <div className="space-y-4">
          <h3 className="text-xs font-semibold text-slate-900">
            Question 6 Parameters (Type 2: Crossing XY)
          </h3>

          <SliderRow
            label="End Projectors Distance (a₀b₀)"
            value={state.m1qa6.a0b0}
            unit="mm"
            min={35}
            max={95}
            onChange={(v) =>
              onUpdateState((s) => ({ ...s, m1qa6: { ...s.m1qa6, a0b0: v } }))
            }
          />
          <SliderRow
            label="End A above HP (Q1)"
            value={state.m1qa6.hA}
            unit="mm"
            min={5}
            max={35}
            onChange={(v) =>
              onUpdateState((s) => ({ ...s, m1qa6: { ...s.m1qa6, hA: v } }))
            }
          />
          <SliderRow
            label="End A in front of VP (Q1)"
            value={state.m1qa6.dA}
            unit="mm"
            min={5}
            max={30}
            onChange={(v) =>
              onUpdateState((s) => ({ ...s, m1qa6: { ...s.m1qa6, dA: v } }))
            }
          />
          <SliderRow
            label="End B above HP (Q2)"
            value={state.m1qa6.hB}
            unit="mm"
            min={state.m1qa6.hA + 5}
            max={65}
            onChange={(v) =>
              onUpdateState((s) => ({ ...s, m1qa6: { ...s.m1qa6, hB: v } }))
            }
          />
          <SliderRow
            label="End B behind VP (Q2)"
            value={state.m1qa6.dBBehind}
            unit="mm"
            min={5}
            max={35}
            onChange={(v) =>
              onUpdateState((s) => ({ ...s, m1qa6: { ...s.m1qa6, dBBehind: v } }))
            }
          />

          <div className="flex items-center justify-between pt-1">
            <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={state.m1qa6.showTraces}
                onChange={(e) =>
                  onUpdateState((s) => ({
                    ...s,
                    m1qa6: { ...s.m1qa6, showTraces: e.target.checked },
                  }))
                }
                className="rounded border-slate-300 text-sky-600"
              />
              Show Traces (HT, VT)
            </label>
            <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={state.m1qa6.showTrapAux}
                onChange={(e) =>
                  onUpdateState((s) => ({
                    ...s,
                    m1qa6: { ...s.m1qa6, showTrapAux: e.target.checked },
                  }))
                }
                className="rounded border-slate-300 text-sky-600"
              />
              Show Trapezoids
            </label>
          </div>

          <button
            type="button"
            onClick={() =>
              onUpdateState((s) => ({
                ...s,
                m1qa6: {
                  hA: 20,
                  dA: 10,
                  hB: 50,
                  dBBehind: 15,
                  a0b0: 70,
                  showTraces: true,
                  showTrapAux: true,
                },
              }))
            }
            className="w-full rounded-md border border-slate-200 bg-slate-50 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
          >
            Reset to Exact Question 6 Values
          </button>
        </div>
      )}

      {/* MODULE 1 QA7: TRAPEZOIDAL METHOD — TYPE 3 (BOTH CROSSING XY, Q1 → Q3) */}
      {state.activeSimId === 'm1_qa7_trapezoid_both' && (
        <div className="space-y-4">
          <div className="rounded-lg border border-sky-200 bg-sky-50/70 px-3 py-2 text-[11px] leading-relaxed text-sky-900">
            <span className="font-semibold">Type 3 (Both Crossing XY):</span> End{' '}
            <span className="font-mono font-semibold">A</span> is in{' '}
            <span className="font-mono font-semibold">Q1</span> and end{' '}
            <span className="font-mono font-semibold">B</span> is in{' '}
            <span className="font-mono font-semibold">Q3</span>. Both{' '}
            <span className="font-mono font-semibold">A₁B₁</span> and{' '}
            <span className="font-mono font-semibold">A₂B₂</span> form bowtie trapezoids crossing{' '}
            <span className="font-mono font-semibold">ab</span> at{' '}
            <span className="font-mono font-semibold">HT</span> and{' '}
            <span className="font-mono font-semibold">a&apos;b&apos;</span> at{' '}
            <span className="font-mono font-semibold">VT</span>.
          </div>

          <SliderRow
            label="End Projectors (a₀b₀)"
            value={state.m1qa7.a0b0}
            unit="mm"
            min={40}
            max={130}
            onChange={(v) =>
              onUpdateState((s) => ({ ...s, m1qa7: { ...s.m1qa7, a0b0: v } }))
            }
          />
          <SliderRow
            label="End A above HP (Q1)"
            value={state.m1qa7.hA}
            unit="mm"
            min={5}
            max={55}
            onChange={(v) =>
              onUpdateState((s) => ({ ...s, m1qa7: { ...s.m1qa7, hA: v } }))
            }
          />
          <SliderRow
            label="End A in front of VP (Q1)"
            value={state.m1qa7.dA}
            unit="mm"
            min={5}
            max={45}
            onChange={(v) =>
              onUpdateState((s) => ({ ...s, m1qa7: { ...s.m1qa7, dA: v } }))
            }
          />
          <SliderRow
            label="End B below HP (Q3)"
            value={state.m1qa7.hBBelow}
            unit="mm"
            min={5}
            max={55}
            onChange={(v) =>
              onUpdateState((s) => ({ ...s, m1qa7: { ...s.m1qa7, hBBelow: v } }))
            }
          />
          <SliderRow
            label="End B behind VP (Q3)"
            value={state.m1qa7.dBBehind}
            unit="mm"
            min={5}
            max={65}
            onChange={(v) =>
              onUpdateState((s) => ({ ...s, m1qa7: { ...s.m1qa7, dBBehind: v } }))
            }
          />

          <div className="flex items-center justify-between pt-1">
            <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={state.m1qa7.showTraces}
                onChange={(e) =>
                  onUpdateState((s) => ({
                    ...s,
                    m1qa7: { ...s.m1qa7, showTraces: e.target.checked },
                  }))
                }
                className="rounded border-slate-300 text-sky-600"
              />
              Show Traces (HT, VT)
            </label>
            <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={state.m1qa7.showTrapAux}
                onChange={(e) =>
                  onUpdateState((s) => ({
                    ...s,
                    m1qa7: { ...s.m1qa7, showTrapAux: e.target.checked },
                  }))
                }
                className="rounded border-slate-300 text-sky-600"
              />
              Show Trapezoids
            </label>
          </div>

          <button
            type="button"
            onClick={() =>
              onUpdateState((s) => ({
                ...s,
                m1qa7: {
                  hA: 30,
                  dA: 20,
                  hBBelow: 30,
                  dBBehind: 50,
                  a0b0: 100,
                  showTraces: true,
                  showTrapAux: true,
                },
              }))
            }
            className="w-full rounded-md border border-slate-200 bg-slate-50 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
          >
            Reset to Exact Question 7 Values
          </button>
        </div>
      )}

      {/* MODULE 1 QA8: TRAPEZOIDAL METHOD (GIVEN hA, hB, FVL, VT & φ) */}
      {state.activeSimId === 'm1_qa8_trapezoid_vt' && (
        <div className="space-y-4">
          <div className="rounded-lg border border-sky-200 bg-sky-50/70 px-3 py-2 text-[11px] leading-relaxed text-sky-900">
            <span className="font-semibold">Given VT &amp; φ:</span> Extend elevation{' '}
            <span className="font-mono font-semibold">a&apos;b&apos;</span> to meet the{' '}
            <span className="font-mono font-semibold">VT</span> locus, draw the{' '}
            <span className="font-mono font-semibold">TL</span> ray at{' '}
            <span className="font-mono font-semibold">φ</span> to recover{' '}
            <span className="font-mono font-semibold">A₂B₂</span>, then project back to find{' '}
            <span className="font-mono font-semibold">ab</span>,{' '}
            <span className="font-mono font-semibold">A₁B₁</span> &amp;{' '}
            <span className="font-mono font-semibold">HT</span>.
          </div>

          <SliderRow
            label="End A above HP"
            value={state.m1qa8.hA}
            unit="mm"
            min={Math.max(25, state.m1qa8.hB + 5)}
            max={65}
            onChange={(v) =>
              onUpdateState((s) => ({ ...s, m1qa8: { ...s.m1qa8, hA: v } }))
            }
          />
          <SliderRow
            label="End B above HP"
            value={state.m1qa8.hB}
            unit="mm"
            min={Math.max(12, state.m1qa8.vtAboveHP + 2)}
            max={Math.min(45, state.m1qa8.hA - 5)}
            onChange={(v) =>
              onUpdateState((s) => ({ ...s, m1qa8: { ...s.m1qa8, hB: v } }))
            }
          />
          <SliderRow
            label="Elevation Length (FVL)"
            value={state.m1qa8.fvLength}
            unit="mm"
            min={Math.ceil(Math.abs(state.m1qa8.hA - state.m1qa8.hB) + 5)}
            max={95}
            onChange={(v) =>
              onUpdateState((s) => ({ ...s, m1qa8: { ...s.m1qa8, fvLength: v } }))
            }
          />
          <SliderRow
            label="VT above HP"
            value={state.m1qa8.vtAboveHP}
            unit="mm"
            min={0}
            max={Math.max(5, state.m1qa8.hB - 2)}
            onChange={(v) =>
              onUpdateState((s) => ({ ...s, m1qa8: { ...s.m1qa8, vtAboveHP: v } }))
            }
          />
          <SliderRow
            label="Inclination to VP (φ)"
            value={state.m1qa8.phi}
            unit="°"
            min={15}
            max={55}
            onChange={(v) =>
              onUpdateState((s) => ({ ...s, m1qa8: { ...s.m1qa8, phi: v } }))
            }
          />

          <div className="flex items-center justify-between pt-1">
            <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={state.m1qa8.showTraces}
                onChange={(e) =>
                  onUpdateState((s) => ({
                    ...s,
                    m1qa8: { ...s.m1qa8, showTraces: e.target.checked },
                  }))
                }
                className="rounded border-slate-300 text-sky-600"
              />
              Show Traces (HT, VT)
            </label>
            <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={state.m1qa8.showTrapAux}
                onChange={(e) =>
                  onUpdateState((s) => ({
                    ...s,
                    m1qa8: { ...s.m1qa8, showTrapAux: e.target.checked },
                  }))
                }
                className="rounded border-slate-300 text-sky-600"
              />
              Show Trapezoids
            </label>
          </div>

          <button
            type="button"
            onClick={() =>
              onUpdateState((s) => ({
                ...s,
                m1qa8: {
                  hA: 50,
                  hB: 20,
                  fvLength: 70,
                  vtAboveHP: 10,
                  phi: 40,
                  showTraces: true,
                  showTrapAux: true,
                },
              }))
            }
            className="w-full rounded-md border border-slate-200 bg-slate-50 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
          >
            Reset to Exact Question 8 Values
          </button>
        </div>
      )}

      {/* MODULE 1 QA9: TRAPEZOIDAL METHOD (A ON HP, FVL, α, VT & φ) */}
      {state.activeSimId === 'm1_qa9_trapezoid_onhp' && (
        <div className="space-y-4">
          <div className="rounded-lg border border-sky-200 bg-sky-50/70 px-3 py-2 text-[11px] leading-relaxed text-sky-900">
            <span className="font-semibold">A on HP (Bowtie FV):</span> Because{' '}
            <span className="font-mono font-semibold">A</span> is on HP,{' '}
            <span className="font-mono font-semibold">a&apos; = h&apos;</span> lies on XY and{' '}
            <span className="font-mono font-semibold">a = A₁ = HT</span>. The bowtie{' '}
            <span className="font-mono font-semibold">A₂B₂</span> through{' '}
            <span className="font-mono font-semibold">VT</span> at{' '}
            <span className="font-mono font-semibold">φ</span> places end{' '}
            <span className="font-mono font-semibold">B</span> in Q2.
          </div>

          <SliderRow
            label="Front View Length (FVL)"
            value={state.m1qa9.fvLength}
            unit="mm"
            min={45}
            max={95}
            onChange={(v) =>
              onUpdateState((s) => ({ ...s, m1qa9: { ...s.m1qa9, fvLength: v } }))
            }
          />
          <SliderRow
            label="FV Inclination (α)"
            value={state.m1qa9.alpha}
            unit="°"
            min={25}
            max={65}
            onChange={(v) =>
              onUpdateState((s) => ({ ...s, m1qa9: { ...s.m1qa9, alpha: v } }))
            }
          />
          <SliderRow
            label="VT above HP"
            value={state.m1qa9.vtAboveHP}
            unit="mm"
            min={8}
            max={Math.max(12, Math.floor(state.m1qa9.fvLength * Math.sin((state.m1qa9.alpha * Math.PI) / 180) - 8))}
            onChange={(v) =>
              onUpdateState((s) => ({ ...s, m1qa9: { ...s.m1qa9, vtAboveHP: v } }))
            }
          />
          <SliderRow
            label="Inclination to VP (φ)"
            value={state.m1qa9.phi}
            unit="°"
            min={15}
            max={50}
            onChange={(v) =>
              onUpdateState((s) => ({ ...s, m1qa9: { ...s.m1qa9, phi: v } }))
            }
          />

          <div className="flex items-center justify-between pt-1">
            <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={state.m1qa9.showTraces}
                onChange={(e) =>
                  onUpdateState((s) => ({
                    ...s,
                    m1qa9: { ...s.m1qa9, showTraces: e.target.checked },
                  }))
                }
                className="rounded border-slate-300 text-sky-600"
              />
              Show Traces (HT, VT)
            </label>
            <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={state.m1qa9.showTrapAux}
                onChange={(e) =>
                  onUpdateState((s) => ({
                    ...s,
                    m1qa9: { ...s.m1qa9, showTrapAux: e.target.checked },
                  }))
                }
                className="rounded border-slate-300 text-sky-600"
              />
              Show Trapezoids
            </label>
          </div>

          <button
            type="button"
            onClick={() =>
              onUpdateState((s) => ({
                ...s,
                m1qa9: {
                  fvLength: 75,
                  alpha: 50,
                  vtAboveHP: 25,
                  phi: 35,
                  showTraces: true,
                  showTrapAux: true,
                },
              }))
            }
            className="w-full rounded-md border border-slate-200 bg-slate-50 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
          >
            Reset to Exact Question 9 Values
          </button>
        </div>
      )}

      {/* MODULE 2 CONCEPT 1: RULES FOR STARTING THE DRAWING */}
      {state.activeSimId === 'm2_c1_axis_rules' && (
        <div className="space-y-4">
          <div className="space-y-1.5">
            <p className="text-[11px] font-semibold text-slate-600 uppercase tracking-wide">
              Axis Perpendicular To
            </p>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() =>
                  onUpdateState((s) => ({
                    ...s,
                    m2c1: { ...s.m2c1, axisPerpTo: 'HP' },
                  }))
                }
                className={`rounded-md border px-2.5 py-2 text-xs font-semibold cursor-pointer transition-colors ${
                  state.m2c1.axisPerpTo === 'HP'
                    ? 'border-emerald-500 bg-emerald-50 text-emerald-800'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                Axis ⊥ HP → Start TV
              </button>
              <button
                type="button"
                onClick={() =>
                  onUpdateState((s) => ({
                    ...s,
                    m2c1: { ...s.m2c1, axisPerpTo: 'VP' },
                  }))
                }
                className={`rounded-md border px-2.5 py-2 text-xs font-semibold cursor-pointer transition-colors ${
                  state.m2c1.axisPerpTo === 'VP'
                    ? 'border-sky-500 bg-sky-50 text-sky-800'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                Axis ⊥ VP → Start FV
              </button>
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 bg-slate-50/80 px-3 py-2.5 text-[11px] leading-relaxed text-slate-700 space-y-1.5">
            <div className="font-semibold text-slate-900">
              1. Start with the view of the plane to which the axis is perpendicular.
            </div>
            <div className={state.m2c1.axisPerpTo === 'HP' ? 'font-semibold text-emerald-800' : 'text-slate-500'}>
              2. Axis ⊥ HP → Start with Top View (true shape on HP).
            </div>
            <div className={state.m2c1.axisPerpTo === 'VP' ? 'font-semibold text-sky-800' : 'text-slate-500'}>
              3. Axis ⊥ VP → Start with Front View (true shape on VP).
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-[11px] font-medium text-slate-600">Solid Shape</label>
            <select
              value={state.m2c1.solid}
              onChange={(e) =>
                onUpdateState((s) => ({
                  ...s,
                  m2c1: {
                    ...s.m2c1,
                    solid: e.target.value as typeof state.m2c1.solid,
                  },
                }))
              }
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-800"
            >
              <option value="hexagonal_prism">Hexagonal Prism</option>
              <option value="pentagonal_pyramid">Pentagonal Pyramid</option>
              <option value="square_prism">Square Prism</option>
              <option value="cylinder">Cylinder</option>
              <option value="cone">Cone</option>
            </select>
          </div>

          <SliderRow
            label="Base Side / Diameter"
            value={state.m2c1.baseSide}
            unit="mm"
            min={14}
            max={34}
            onChange={(v) =>
              onUpdateState((s) => ({ ...s, m2c1: { ...s.m2c1, baseSide: v } }))
            }
          />
          <SliderRow
            label="Axis Length"
            value={state.m2c1.axisHeight}
            unit="mm"
            min={30}
            max={72}
            onChange={(v) =>
              onUpdateState((s) => ({ ...s, m2c1: { ...s.m2c1, axisHeight: v } }))
            }
          />
          <SliderRow
            label={state.m2c1.axisPerpTo === 'HP' ? 'Clearance from VP' : 'Clearance from HP'}
            value={state.m2c1.clearance}
            unit="mm"
            min={8}
            max={28}
            onChange={(v) =>
              onUpdateState((s) => ({ ...s, m2c1: { ...s.m2c1, clearance: v } }))
            }
          />
        </div>
      )}

      {/* MODULE 2 QUESTION 1: SQUARE PYRAMID (3-STAGE METHOD) */}
      {state.activeSimId === 'm2_qa1_sq_pyramid' && (
        <div className="space-y-4">
          <div className="rounded-lg border border-sky-200 bg-sky-50/70 px-3 py-2 text-[11px] leading-relaxed text-sky-900">
            <span className="font-semibold">3-Stage Pyramid:</span>{' '}
            <span className="font-mono font-semibold">θ(axis) = {state.m2qa1.thetaAxis}°</span> →{' '}
            <span className="font-mono font-semibold">θ(base) = {90 - state.m2qa1.thetaAxis}°</span> ·{' '}
            <span className="font-mono font-semibold">φ(edge ab) = {state.m2qa1.phiEdge}°</span>. Apex{' '}
            <span className="font-mono font-semibold">o</span> is away from VP (nearer to observer) on the right.
          </div>

          <div className="space-y-1.5">
            <p className="text-[11px] font-semibold text-slate-600 uppercase tracking-wide">
              Active Stage (3D &amp; 2D)
            </p>
            <div className="grid grid-cols-3 gap-1.5">
              {([1, 2, 3] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() =>
                    onUpdateState((s) => ({
                      ...s,
                      m2qa1: { ...s.m2qa1, stage: st },
                    }))
                  }
                  className={`rounded-md border px-2 py-1.5 text-xs font-semibold cursor-pointer transition-colors ${
                    state.m2qa1.stage === st
                      ? 'border-sky-500 bg-sky-50 text-sky-800'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  Stage {st}
                </button>
              ))}
            </div>
          </div>

          <SliderRow
            label="Base Edge"
            value={state.m2qa1.baseEdge}
            unit="mm"
            min={30}
            max={65}
            onChange={(v) =>
              onUpdateState((s) => ({ ...s, m2qa1: { ...s.m2qa1, baseEdge: v } }))
            }
          />
          <SliderRow
            label="Axis Height"
            value={state.m2qa1.axisHeight}
            unit="mm"
            min={45}
            max={90}
            onChange={(v) =>
              onUpdateState((s) => ({ ...s, m2qa1: { ...s.m2qa1, axisHeight: v } }))
            }
          />
          <SliderRow
            label="θ — Axis to HP"
            value={state.m2qa1.thetaAxis}
            unit="°"
            min={15}
            max={75}
            onChange={(v) =>
              onUpdateState((s) => ({ ...s, m2qa1: { ...s.m2qa1, thetaAxis: v } }))
            }
          />
          <SliderRow
            label="φ — Edge ab to VP"
            value={state.m2qa1.phiEdge}
            unit="°"
            min={15}
            max={80}
            onChange={(v) =>
              onUpdateState((s) => ({ ...s, m2qa1: { ...s.m2qa1, phiEdge: v } }))
            }
          />

          <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer pt-1">
            <input
              type="checkbox"
              checked={state.m2qa1.showHidden}
              onChange={(e) =>
                onUpdateState((s) => ({
                  ...s,
                  m2qa1: { ...s.m2qa1, showHidden: e.target.checked },
                }))
              }
              className="rounded border-slate-300 text-sky-600"
            />
            Show Hidden Edges (Dashed)
          </label>

          <button
            type="button"
            onClick={() =>
              onUpdateState((s) => ({
                ...s,
                m2qa1: {
                  baseEdge: 50,
                  axisHeight: 70,
                  thetaAxis: 45,
                  phiEdge: 60,
                  stage: 3,
                  showHidden: true,
                },
              }))
            }
            className="w-full rounded-md border border-slate-200 bg-slate-50 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
          >
            Reset to Exact Question 1 Values
          </button>
        </div>
      )}

      {/* MODULE 2 QUESTION 2: PENTAGONAL PYRAMID (RESTING ON CORNER, β CONSTRUCTION) */}
      {state.activeSimId === 'm2_qa2_pent_pyramid' && (() => {
        const sol = solveModule2QA2(state.m2qa2);
        const maxPhi = Math.max(5, 89 - state.m2qa2.thetaSlant);
        return (
          <div className="space-y-4">
            <div className="rounded-lg border border-sky-200 bg-sky-50/70 px-3 py-2 text-[11px] leading-relaxed text-sky-900">
              <span className="font-semibold">Slant Edge oa:</span>{' '}
              <span className="font-mono font-semibold">TL = {round1(sol.slantTL)} mm</span> ·{' '}
              <span className="font-mono font-semibold">TVL = {round1(sol.slantTVL)} mm</span>
              <br />
              <span className="font-mono font-semibold">
                β = sin⁻¹(sin {round1(state.m2qa2.phiSlant)}° / cos {round1(state.m2qa2.thetaSlant)}°) = {round1(sol.betaSlant)}°
              </span>
            </div>

            <div className="space-y-1.5">
              <p className="text-[11px] font-semibold text-slate-600 uppercase tracking-wide">
                Active Stage (3D &amp; 2D)
              </p>
              <div className="grid grid-cols-3 gap-1.5">
                {([1, 2, 3] as const).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() =>
                      onUpdateState((s) => ({
                        ...s,
                        m2qa2: { ...s.m2qa2, stage: st },
                      }))
                    }
                    className={`rounded-md border px-2 py-1.5 text-xs font-semibold cursor-pointer transition-colors ${
                      state.m2qa2.stage === st
                        ? 'border-sky-500 bg-sky-50 text-sky-800'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    Stage {st}
                  </button>
                ))}
              </div>
            </div>

            <SliderRow
              label="Base Edge"
              value={state.m2qa2.baseEdge}
              unit="mm"
              min={12}
              max={30}
              onChange={(v) =>
                onUpdateState((s) => ({ ...s, m2qa2: { ...s.m2qa2, baseEdge: v } }))
              }
            />
            <SliderRow
              label="Axis Height"
              value={state.m2qa2.axisHeight}
              unit="mm"
              min={35}
              max={75}
              onChange={(v) =>
                onUpdateState((s) => ({ ...s, m2qa2: { ...s.m2qa2, axisHeight: v } }))
              }
            />
            <SliderRow
              label="θ — Slant Edge to HP"
              value={state.m2qa2.thetaSlant}
              unit="°"
              min={15}
              max={70}
              onChange={(v) =>
                onUpdateState((s) => ({
                  ...s,
                  m2qa2: {
                    ...s.m2qa2,
                    thetaSlant: v,
                    phiSlant: Math.min(s.m2qa2.phiSlant, Math.max(5, 89 - v)),
                  },
                }))
              }
            />
            <SliderRow
              label="φ — Slant Edge to VP (True)"
              value={Math.min(state.m2qa2.phiSlant, maxPhi)}
              unit="°"
              min={5}
              max={maxPhi}
              onChange={(v) =>
                onUpdateState((s) => ({ ...s, m2qa2: { ...s.m2qa2, phiSlant: v } }))
              }
            />

            <div className="space-y-2 pt-1">
              <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={state.m2qa2.showHidden}
                  onChange={(e) =>
                    onUpdateState((s) => ({
                      ...s,
                      m2qa2: { ...s.m2qa2, showHidden: e.target.checked },
                    }))
                  }
                  className="rounded border-slate-300 text-sky-600"
                />
                Show Hidden Edges (Dashed)
              </label>
              <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={state.m2qa2.showBetaConstruction}
                  onChange={(e) =>
                    onUpdateState((s) => ({
                      ...s,
                      m2qa2: { ...s.m2qa2, showBetaConstruction: e.target.checked },
                    }))
                  }
                  className="rounded border-slate-300 text-sky-600"
                />
                Show β Construction (φ → β)
              </label>
            </div>

            <button
              type="button"
              onClick={() =>
                onUpdateState((s) => ({
                  ...s,
                  m2qa2: {
                    baseEdge: 20,
                    axisHeight: 60,
                    thetaSlant: 45,
                    phiSlant: 30,
                    stage: 3,
                    showHidden: true,
                    showBetaConstruction: true,
                  },
                }))
              }
              className="w-full rounded-md border border-slate-200 bg-slate-50 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              Reset to Exact Question 2 Values
            </button>
          </div>
        );
      })()}

      {/* MODULE 2 QUESTION 3: CONE (GENERATOR ON HP, φ=50° TO VP, APEX NEAR VP) */}
      {state.activeSimId === 'm2_qa3_cone' && (() => {
        const sol = solveModule2QA3(state.m2qa3);
        return (
          <div className="space-y-4">
            <div className="rounded-lg border border-sky-200 bg-sky-50/70 px-3 py-2 text-[11px] leading-relaxed text-sky-900">
              <span className="font-semibold">Resting Generator oa (in HP):</span>{' '}
              <span className="font-mono font-semibold">L = {round1(sol.generatorLength)} mm</span>
              <br />
              <span className="font-mono font-semibold">
                α(axis) = {round1(sol.halfConeAngle)}° · φ(true) = {round1(state.m2qa3.phiGenerator)}°
              </span>
              <br />
              <span>
                No β construction needed — <span className="font-mono font-semibold">oa</span> lies in HP, so TV shows true length &amp; true φ.
              </span>
            </div>

            <div className="space-y-1.5">
              <p className="text-[11px] font-semibold text-slate-600 uppercase tracking-wide">
                Active Stage (3D &amp; 2D)
              </p>
              <div className="grid grid-cols-3 gap-1.5">
                {([1, 2, 3] as const).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() =>
                      onUpdateState((s) => ({
                        ...s,
                        m2qa3: { ...s.m2qa3, stage: st },
                      }))
                    }
                    className={`rounded-md border px-2 py-1.5 text-xs font-semibold cursor-pointer transition-colors ${
                      state.m2qa3.stage === st
                        ? 'border-sky-500 bg-sky-50 text-sky-800'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    Stage {st}
                  </button>
                ))}
              </div>
            </div>

            <SliderRow
              label="Base Diameter"
              value={state.m2qa3.diameter}
              unit="mm"
              min={24}
              max={64}
              onChange={(v) =>
                onUpdateState((s) => ({ ...s, m2qa3: { ...s.m2qa3, diameter: v } }))
              }
            />
            <SliderRow
              label="Axis Height"
              value={state.m2qa3.axisHeight}
              unit="mm"
              min={35}
              max={80}
              onChange={(v) =>
                onUpdateState((s) => ({ ...s, m2qa3: { ...s.m2qa3, axisHeight: v } }))
              }
            />
            <SliderRow
              label="φ — Generator oa to VP"
              value={state.m2qa3.phiGenerator}
              unit="°"
              min={15}
              max={75}
              onChange={(v) =>
                onUpdateState((s) => ({ ...s, m2qa3: { ...s.m2qa3, phiGenerator: v } }))
              }
            />

            <div className="space-y-2 pt-1">
              <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={state.m2qa3.showHidden}
                  onChange={(e) =>
                    onUpdateState((s) => ({
                      ...s,
                      m2qa3: { ...s.m2qa3, showHidden: e.target.checked },
                    }))
                  }
                  className="rounded border-slate-300 text-sky-600"
                />
                Show Hidden Lines (Dashed)
              </label>
              <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={state.m2qa3.showGenerators}
                  onChange={(e) =>
                    onUpdateState((s) => ({
                      ...s,
                      m2qa3: { ...s.m2qa3, showGenerators: e.target.checked },
                    }))
                  }
                  className="rounded border-slate-300 text-sky-600"
                />
                Show 8 Generators (a–h)
              </label>
            </div>

            <button
              type="button"
              onClick={() =>
                onUpdateState((s) => ({
                  ...s,
                  m2qa3: {
                    diameter: 50,
                    axisHeight: 65,
                    phiGenerator: 50,
                    stage: 3,
                    showHidden: true,
                    showGenerators: true,
                  },
                }))
              }
              className="w-full rounded-md border border-slate-200 bg-slate-50 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              Reset to Exact Question 3 Values
            </button>
          </div>
        );
      })()}

      {/* MODULE 2 QUESTION 4: PENTAGONAL PYRAMID (AXIS 30° HP, TV 35° XY) */}
      {state.activeSimId === 'm2_qa4_pent_axis' && (() => {
        const sol = solveModule2QA4(state.m2qa4);
        return (
          <div className="space-y-4">
            <div className="rounded-lg border border-sky-200 bg-sky-50/70 px-3 py-2 text-[11px] leading-relaxed text-sky-900">
              <span className="font-semibold">Axis o₁o₂ (Corner a on HP):</span>{' '}
              <span className="font-mono font-semibold">TVL = {round1(sol.axisTVL)} mm</span>
              <br />
              <span className="font-mono font-semibold">
                θ(axis) = {round1(state.m2qa4.thetaAxis)}° (base = {round1(sol.thetaBase)}°) · β(TV) = {round1(state.m2qa4.betaAxis)}°
              </span>
              <br />
              <span>
                No β construction needed — the top-view inclination of the axis is given directly.
              </span>
            </div>

            <div className="space-y-1.5">
              <p className="text-[11px] font-semibold text-slate-600 uppercase tracking-wide">
                Active Stage (3D &amp; 2D)
              </p>
              <div className="grid grid-cols-3 gap-1.5">
                {([1, 2, 3] as const).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() =>
                      onUpdateState((s) => ({
                        ...s,
                        m2qa4: { ...s.m2qa4, stage: st },
                      }))
                    }
                    className={`rounded-md border px-2 py-1.5 text-xs font-semibold cursor-pointer transition-colors ${
                      state.m2qa4.stage === st
                        ? 'border-sky-500 bg-sky-50 text-sky-800'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    Stage {st}
                  </button>
                ))}
              </div>
            </div>

            <SliderRow
              label="Base Edge"
              value={state.m2qa4.baseEdge}
              unit="mm"
              min={16}
              max={38}
              onChange={(v) =>
                onUpdateState((s) => ({ ...s, m2qa4: { ...s.m2qa4, baseEdge: v } }))
              }
            />
            <SliderRow
              label="Axis Height"
              value={state.m2qa4.axisHeight}
              unit="mm"
              min={35}
              max={80}
              onChange={(v) =>
                onUpdateState((s) => ({ ...s, m2qa4: { ...s.m2qa4, axisHeight: v } }))
              }
            />
            <SliderRow
              label="θ — Axis to HP"
              value={state.m2qa4.thetaAxis}
              unit="°"
              min={15}
              max={75}
              onChange={(v) =>
                onUpdateState((s) => ({ ...s, m2qa4: { ...s.m2qa4, thetaAxis: v } }))
              }
            />
            <SliderRow
              label="β — Axis TV to XY (Direct)"
              value={state.m2qa4.betaAxis}
              unit="°"
              min={15}
              max={75}
              onChange={(v) =>
                onUpdateState((s) => ({ ...s, m2qa4: { ...s.m2qa4, betaAxis: v } }))
              }
            />

            <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={state.m2qa4.showHidden}
                onChange={(e) =>
                  onUpdateState((s) => ({
                    ...s,
                    m2qa4: { ...s.m2qa4, showHidden: e.target.checked },
                  }))
                }
                className="rounded border-slate-300 text-sky-600"
              />
              Show Hidden Edges (Dashed)
            </label>

            <button
              type="button"
              onClick={() =>
                onUpdateState((s) => ({
                  ...s,
                  m2qa4: {
                    baseEdge: 30,
                    axisHeight: 65,
                    thetaAxis: 30,
                    betaAxis: 35,
                    stage: 3,
                    showHidden: true,
                  },
                }))
              }
              className="w-full rounded-md border border-slate-200 bg-slate-50 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              Reset to Exact Question 4 Values
            </button>
          </div>
        );
      })()}

      {/* MODULE 2 QUESTION 5: PENTAGONAL PRISM (FACE 45° HP, EDGE 1-2 30° VP) */}
      {state.activeSimId === 'm2_qa5_pent_prism' && (() => {
        const sol = solveModule2QA5(state.m2qa5);
        return (
          <div className="space-y-4">
            <div className="rounded-lg border border-sky-200 bg-sky-50/70 px-3 py-2 text-[11px] leading-relaxed text-sky-900">
              <span className="font-semibold">Resting Base Edge 1–2 (in HP):</span>{' '}
              <span className="font-mono font-semibold">φ = {round1(state.m2qa5.phiEdge)}° (True)</span>
              <br />
              <span className="font-mono font-semibold">
                Face θ = {round1(state.m2qa5.thetaFace)}° · Base = {round1(sol.thetaBase)}° · TVL(axis) = {round1(sol.axisTVL)} mm
              </span>
              <br />
              <span>
                No β construction needed — edge <span className="font-mono font-semibold">1–2</span> lies in HP, so TV shows true length &amp; true φ.
              </span>
            </div>

            <div className="space-y-1.5">
              <p className="text-[11px] font-semibold text-slate-600 uppercase tracking-wide">
                Active Stage (3D &amp; 2D)
              </p>
              <div className="grid grid-cols-3 gap-1.5">
                {([1, 2, 3] as const).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() =>
                      onUpdateState((s) => ({
                        ...s,
                        m2qa5: { ...s.m2qa5, stage: st },
                      }))
                    }
                    className={`rounded-md border px-2 py-1.5 text-xs font-semibold cursor-pointer transition-colors ${
                      state.m2qa5.stage === st
                        ? 'border-sky-500 bg-sky-50 text-sky-800'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    Stage {st}
                  </button>
                ))}
              </div>
            </div>

            <SliderRow
              label="Base Edge"
              value={state.m2qa5.baseEdge}
              unit="mm"
              min={16}
              max={38}
              onChange={(v) =>
                onUpdateState((s) => ({ ...s, m2qa5: { ...s.m2qa5, baseEdge: v } }))
              }
            />
            <SliderRow
              label="Prism Height"
              value={state.m2qa5.axisHeight}
              unit="mm"
              min={40}
              max={85}
              onChange={(v) =>
                onUpdateState((s) => ({ ...s, m2qa5: { ...s.m2qa5, axisHeight: v } }))
              }
            />
            <SliderRow
              label="θ — Rectangular Face to HP"
              value={state.m2qa5.thetaFace}
              unit="°"
              min={15}
              max={75}
              onChange={(v) =>
                onUpdateState((s) => ({ ...s, m2qa5: { ...s.m2qa5, thetaFace: v } }))
              }
            />
            <SliderRow
              label="φ — Base Edge 1–2 to VP"
              value={state.m2qa5.phiEdge}
              unit="°"
              min={15}
              max={75}
              onChange={(v) =>
                onUpdateState((s) => ({ ...s, m2qa5: { ...s.m2qa5, phiEdge: v } }))
              }
            />

            <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={state.m2qa5.showHidden}
                onChange={(e) =>
                  onUpdateState((s) => ({
                    ...s,
                    m2qa5: { ...s.m2qa5, showHidden: e.target.checked },
                  }))
                }
                className="rounded border-slate-300 text-sky-600"
              />
              Show Hidden Edges (Dashed)
            </label>

            <button
              type="button"
              onClick={() =>
                onUpdateState((s) => ({
                  ...s,
                  m2qa5: {
                    baseEdge: 30,
                    axisHeight: 70,
                    thetaFace: 45,
                    phiEdge: 30,
                    stage: 3,
                    showHidden: true,
                  },
                }))
              }
              className="w-full rounded-md border border-slate-200 bg-slate-50 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              Reset to Exact Question 5 Values
            </button>
          </div>
        );
      })()}

      {/* MODULE 2 QUESTION 6: HEXAGONAL PRISM (20mm, 40mm, AXIS 30° HP & 45° VP → β=54.7°) */}
      {state.activeSimId === 'm2_qa6_hex_prism' && (() => {
        const sol = solveModule2QA6(state.m2qa6);
        const maxPhi = Math.max(5, 89 - state.m2qa6.thetaAxis);
        return (
          <div className="space-y-4">
            <div className="rounded-lg border border-sky-200 bg-sky-50/70 px-3 py-2 text-[11px] leading-relaxed text-sky-900">
              <span className="font-semibold">Axis o₁o₂ (True φ → Apparent β):</span>{' '}
              <span className="font-mono font-semibold">TL = {round1(sol.axisTL)} mm</span> ·{' '}
              <span className="font-mono font-semibold">TVL = {round1(sol.axisTVL)} mm</span>
              <br />
              <span className="font-mono font-semibold">
                β = sin⁻¹(sin {round1(state.m2qa6.phiAxis)}° / cos {round1(state.m2qa6.thetaAxis)}°) = {round1(sol.betaAxis)}°
              </span>
            </div>

            <div className="space-y-1.5">
              <p className="text-[11px] font-semibold text-slate-600 uppercase tracking-wide">
                Active Stage (3D &amp; 2D)
              </p>
              <div className="grid grid-cols-3 gap-1.5">
                {([1, 2, 3] as const).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() =>
                      onUpdateState((s) => ({
                        ...s,
                        m2qa6: { ...s.m2qa6, stage: st },
                      }))
                    }
                    className={`rounded-md border px-2 py-1.5 text-xs font-semibold cursor-pointer transition-colors ${
                      state.m2qa6.stage === st
                        ? 'border-sky-500 bg-sky-50 text-sky-800'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    Stage {st}
                  </button>
                ))}
              </div>
            </div>

            <SliderRow
              label="Base Edge"
              value={state.m2qa6.baseEdge}
              unit="mm"
              min={12}
              max={28}
              onChange={(v) =>
                onUpdateState((s) => ({ ...s, m2qa6: { ...s.m2qa6, baseEdge: v } }))
              }
            />
            <SliderRow
              label="Axis Height"
              value={state.m2qa6.axisHeight}
              unit="mm"
              min={25}
              max={65}
              onChange={(v) =>
                onUpdateState((s) => ({ ...s, m2qa6: { ...s.m2qa6, axisHeight: v } }))
              }
            />
            <SliderRow
              label="θ — Axis to HP"
              value={state.m2qa6.thetaAxis}
              unit="°"
              min={15}
              max={70}
              onChange={(v) =>
                onUpdateState((s) => ({
                  ...s,
                  m2qa6: {
                    ...s.m2qa6,
                    thetaAxis: v,
                    phiAxis: Math.min(s.m2qa6.phiAxis, Math.max(5, 89 - v)),
                  },
                }))
              }
            />
            <SliderRow
              label="φ — Axis to VP (True)"
              value={Math.min(state.m2qa6.phiAxis, maxPhi)}
              unit="°"
              min={5}
              max={maxPhi}
              onChange={(v) =>
                onUpdateState((s) => ({ ...s, m2qa6: { ...s.m2qa6, phiAxis: v } }))
              }
            />

            <div className="space-y-2 pt-1">
              <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={state.m2qa6.showHidden}
                  onChange={(e) =>
                    onUpdateState((s) => ({
                      ...s,
                      m2qa6: { ...s.m2qa6, showHidden: e.target.checked },
                    }))
                  }
                  className="rounded border-slate-300 text-sky-600"
                />
                Show Hidden Edges (Dashed)
              </label>
              <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={state.m2qa6.showBetaConstruction}
                  onChange={(e) =>
                    onUpdateState((s) => ({
                      ...s,
                      m2qa6: { ...s.m2qa6, showBetaConstruction: e.target.checked },
                    }))
                  }
                  className="rounded border-slate-300 text-sky-600"
                />
                Show β Construction (φ → β)
              </label>
            </div>

            <button
              type="button"
              onClick={() =>
                onUpdateState((s) => ({
                  ...s,
                  m2qa6: {
                    baseEdge: 20,
                    axisHeight: 40,
                    thetaAxis: 30,
                    phiAxis: 45,
                    stage: 3,
                    showHidden: true,
                    showBetaConstruction: true,
                  },
                }))
              }
              className="w-full rounded-md border border-slate-200 bg-slate-50 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              Reset to Exact Question 6 Values
            </button>
          </div>
        );
      })()}

      {/* MODULE 2 QUESTION 7: CYLINDER (Ø40mm, 60mm, AXIS 30° HP & 30° VP → β=35.3°) */}
      {state.activeSimId === 'm2_qa7_cylinder' && (() => {
        const sol = solveModule2QA7(state.m2qa7);
        const maxPhi = Math.max(5, 89 - state.m2qa7.thetaAxis);
        return (
          <div className="space-y-4">
            <div className="rounded-lg border border-sky-200 bg-sky-50/70 px-3 py-2 text-[11px] leading-relaxed text-sky-900">
              <span className="font-semibold">Axis o₁o₂ (True φ → Apparent β):</span>{' '}
              <span className="font-mono font-semibold">TL = {round1(sol.axisTL)} mm</span> ·{' '}
              <span className="font-mono font-semibold">TVL = {round1(sol.axisTVL)} mm</span>
              <br />
              <span className="font-mono font-semibold">
                β = sin⁻¹(sin {round1(state.m2qa7.phiAxis)}° / cos {round1(state.m2qa7.thetaAxis)}°) = {round1(sol.betaAxis)}°
              </span>
            </div>

            <div className="space-y-1.5">
              <p className="text-[11px] font-semibold text-slate-600 uppercase tracking-wide">
                Active Stage (3D &amp; 2D)
              </p>
              <div className="grid grid-cols-3 gap-1.5">
                {([1, 2, 3] as const).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() =>
                      onUpdateState((s) => ({
                        ...s,
                        m2qa7: { ...s.m2qa7, stage: st },
                      }))
                    }
                    className={`rounded-md border px-2 py-1.5 text-xs font-semibold cursor-pointer transition-colors ${
                      state.m2qa7.stage === st
                        ? 'border-sky-500 bg-sky-50 text-sky-800'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    Stage {st}
                  </button>
                ))}
              </div>
            </div>

            <SliderRow
              label="Base Diameter"
              value={state.m2qa7.diameter}
              unit="mm"
              min={20}
              max={54}
              onChange={(v) =>
                onUpdateState((s) => ({ ...s, m2qa7: { ...s.m2qa7, diameter: v } }))
              }
            />
            <SliderRow
              label="Axis Height"
              value={state.m2qa7.axisHeight}
              unit="mm"
              min={35}
              max={80}
              onChange={(v) =>
                onUpdateState((s) => ({ ...s, m2qa7: { ...s.m2qa7, axisHeight: v } }))
              }
            />
            <SliderRow
              label="θ — Axis to HP"
              value={state.m2qa7.thetaAxis}
              unit="°"
              min={15}
              max={70}
              onChange={(v) =>
                onUpdateState((s) => ({
                  ...s,
                  m2qa7: {
                    ...s.m2qa7,
                    thetaAxis: v,
                    phiAxis: Math.min(s.m2qa7.phiAxis, Math.max(5, 89 - v)),
                  },
                }))
              }
            />
            <SliderRow
              label="φ — Axis to VP (True)"
              value={Math.min(state.m2qa7.phiAxis, maxPhi)}
              unit="°"
              min={5}
              max={maxPhi}
              onChange={(v) =>
                onUpdateState((s) => ({ ...s, m2qa7: { ...s.m2qa7, phiAxis: v } }))
              }
            />

            <div className="space-y-2 pt-1">
              <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={state.m2qa7.showHidden}
                  onChange={(e) =>
                    onUpdateState((s) => ({
                      ...s,
                      m2qa7: { ...s.m2qa7, showHidden: e.target.checked },
                    }))
                  }
                  className="rounded border-slate-300 text-sky-600"
                />
                Show Hidden Curves (Dashed)
              </label>
              <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={state.m2qa7.showGenerators}
                  onChange={(e) =>
                    onUpdateState((s) => ({
                      ...s,
                      m2qa7: { ...s.m2qa7, showGenerators: e.target.checked },
                    }))
                  }
                  className="rounded border-slate-300 text-sky-600"
                />
                Show 8 Generators (1–8 / a–h)
              </label>
              <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={state.m2qa7.showBetaConstruction}
                  onChange={(e) =>
                    onUpdateState((s) => ({
                      ...s,
                      m2qa7: { ...s.m2qa7, showBetaConstruction: e.target.checked },
                    }))
                  }
                  className="rounded border-slate-300 text-sky-600"
                />
                Show β Construction (φ → β)
              </label>
            </div>

            <button
              type="button"
              onClick={() =>
                onUpdateState((s) => ({
                  ...s,
                  m2qa7: {
                    diameter: 40,
                    axisHeight: 60,
                    thetaAxis: 30,
                    phiAxis: 30,
                    stage: 3,
                    showHidden: true,
                    showGenerators: true,
                    showBetaConstruction: true,
                  },
                }))
              }
              className="w-full rounded-md border border-slate-200 bg-slate-50 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              Reset to Exact Question 7 Values
            </button>
          </div>
        );
      })()}

      {/* MODULE 2 QUESTION 8: RECTANGULAR PRISM RESTING ON VP (25×35mm, H=50mm) */}
      {state.activeSimId === 'm2_qa8_rect_prism_vp' && (() => {
        const sol = solveModule2QA8(state.m2qa8);
        return (
          <div className="space-y-4">
            <div className="rounded-lg border border-sky-200 bg-sky-50/70 px-3 py-2 text-[11px] leading-relaxed text-sky-900">
              <span className="font-semibold">Resting on VP (Start with Front View):</span>{' '}
              <span className="font-mono font-semibold">
                {round1(state.m2qa8.baseWidth)}×{round1(state.m2qa8.baseLength)}×{round1(state.m2qa8.axisHeight)} mm
              </span>
              <br />
              <span className="font-mono font-semibold">
                FVL(o₁o₂) = {round1(sol.axisFVL)} mm · Edge 1&apos;4&apos; = {round1(state.m2qa8.baseLength)} mm (True)
              </span>
            </div>

            <div className="space-y-1.5">
              <p className="text-[11px] font-semibold text-slate-600 uppercase tracking-wide">
                Active Stage (3D &amp; 2D)
              </p>
              <div className="grid grid-cols-3 gap-1.5">
                {([1, 2, 3] as const).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() =>
                      onUpdateState((s) => ({
                        ...s,
                        m2qa8: { ...s.m2qa8, stage: st },
                      }))
                    }
                    className={`rounded-md border px-2 py-1.5 text-xs font-semibold cursor-pointer transition-colors ${
                      state.m2qa8.stage === st
                        ? 'border-sky-500 bg-sky-50 text-sky-800'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    Stage {st}
                  </button>
                ))}
              </div>
            </div>

            <SliderRow
              label="Base Width (Shorter)"
              value={state.m2qa8.baseWidth}
              unit="mm"
              min={15}
              max={35}
              onChange={(v) =>
                onUpdateState((s) => ({ ...s, m2qa8: { ...s.m2qa8, baseWidth: v } }))
              }
            />
            <SliderRow
              label="Base Length (Resting 1–4)"
              value={state.m2qa8.baseLength}
              unit="mm"
              min={20}
              max={48}
              onChange={(v) =>
                onUpdateState((s) => ({ ...s, m2qa8: { ...s.m2qa8, baseLength: v } }))
              }
            />
            <SliderRow
              label="Axis Height"
              value={state.m2qa8.axisHeight}
              unit="mm"
              min={30}
              max={70}
              onChange={(v) =>
                onUpdateState((s) => ({ ...s, m2qa8: { ...s.m2qa8, axisHeight: v } }))
              }
            />
            <SliderRow
              label="φ — Axis to VP"
              value={state.m2qa8.phiAxis}
              unit="°"
              min={15}
              max={70}
              onChange={(v) =>
                onUpdateState((s) => ({ ...s, m2qa8: { ...s.m2qa8, phiAxis: v } }))
              }
            />
            <SliderRow
              label="θ — Edge 1–4 to HP (True)"
              value={state.m2qa8.thetaEdge}
              unit="°"
              min={15}
              max={75}
              onChange={(v) =>
                onUpdateState((s) => ({ ...s, m2qa8: { ...s.m2qa8, thetaEdge: v } }))
              }
            />

            <div className="space-y-2 pt-1">
              <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={state.m2qa8.showHidden}
                  onChange={(e) =>
                    onUpdateState((s) => ({
                      ...s,
                      m2qa8: { ...s.m2qa8, showHidden: e.target.checked },
                    }))
                  }
                  className="rounded border-slate-300 text-sky-600"
                />
                Show Hidden Edges (Dashed)
              </label>
            </div>

            <button
              type="button"
              onClick={() =>
                onUpdateState((s) => ({
                  ...s,
                  m2qa8: {
                    baseWidth: 25,
                    baseLength: 35,
                    axisHeight: 50,
                    phiAxis: 35,
                    thetaEdge: 45,
                    stage: 3,
                    showHidden: true,
                  },
                }))
              }
              className="w-full rounded-md border border-slate-200 bg-slate-50 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              Reset to Exact Question 8 Values
            </button>
          </div>
        );
      })()}

      {/* MODULE 3 CONCEPT 1: 4 TYPES OF CUTTING PLANES */}
      {state.activeSimId === 'm3_c1_cutting_planes' && (() => {
        const sol = solveModule3CuttingPlanes(state.m3c1);
        const planes: { id: CuttingPlaneType; short: string; sub: string }[] = [
          { id: 'horizontal', short: 'Horizontal', sub: '⊥ VP · ∥ HP' },
          { id: 'vertical', short: 'Vertical', sub: '⊥ HP · ∥ VP' },
          { id: 'aip', short: 'Aux Inclined', sub: '⊥ VP · ∠ HP' },
          { id: 'avp', short: 'Aux Vertical', sub: '⊥ HP · ∠ VP' },
        ];
        const usesHeight = state.m3c1.planeType === 'horizontal' || state.m3c1.planeType === 'aip';
        const isInclined = state.m3c1.planeType === 'aip' || state.m3c1.planeType === 'avp';
        return (
          <div className="space-y-4">
            <div className="rounded-lg border border-rose-200 bg-rose-50/70 px-3 py-2 text-[11px] leading-relaxed text-rose-900">
              <span className="font-semibold">{sol.planeTitle}</span>
              <br />
              <span>{sol.planeRule}</span>
              <br />
              <span className="font-mono font-semibold">
                Trace: {sol.traceLabel} in {sol.traceView} · True Shape: {sol.trueShapeLocation}
              </span>
            </div>

            <div className="space-y-1.5">
              <p className="text-[11px] font-semibold text-slate-600 uppercase tracking-wide">
                Cutting Plane Type
              </p>
              <div className="grid grid-cols-2 gap-1.5">
                {planes.map((pl) => (
                  <button
                    key={pl.id}
                    type="button"
                    onClick={() =>
                      onUpdateState((s) => ({
                        ...s,
                        m3c1: { ...s.m3c1, planeType: pl.id },
                      }))
                    }
                    className={`rounded-md border px-2 py-1.5 text-left cursor-pointer transition-colors ${
                      state.m3c1.planeType === pl.id
                        ? 'border-rose-500 bg-rose-50 text-rose-900'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <div className="text-[11px] font-semibold leading-tight">{pl.short}</div>
                    <div className="font-mono text-[9.5px] opacity-75">{pl.sub}</div>
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <p className="text-[11px] font-semibold text-slate-600 uppercase tracking-wide">
                Sample Solid
              </p>
              <select
                value={state.m3c1.solid}
                onChange={(e) =>
                  onUpdateState((s) => ({
                    ...s,
                    m3c1: {
                      ...s.m3c1,
                      solid: e.target.value as EGSimulationState['m3c1']['solid'],
                    },
                  }))
                }
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-800"
              >
                <option value="square_prism">Square Prism (36×36×60 mm)</option>
                <option value="hexagonal_prism">Hexagonal Prism (R20×60 mm)</option>
                <option value="square_pyramid">Square Pyramid (42×42×62 mm)</option>
                <option value="cylinder">Cylinder (Ø36×60 mm)</option>
              </select>
            </div>

            {usesHeight ? (
              <SliderRow
                label="Cut Height from HP"
                value={state.m3c1.cutHeight}
                unit="mm"
                min={14}
                max={48}
                onChange={(v) =>
                  onUpdateState((s) => ({ ...s, m3c1: { ...s.m3c1, cutHeight: v } }))
                }
              />
            ) : (
              <SliderRow
                label="Cut Distance from VP"
                value={state.m3c1.cutDepth}
                unit="mm"
                min={22}
                max={48}
                onChange={(v) =>
                  onUpdateState((s) => ({ ...s, m3c1: { ...s.m3c1, cutDepth: v } }))
                }
              />
            )}

            {isInclined && (
              <SliderRow
                label={state.m3c1.planeType === 'aip' ? 'θ — Plane Angle to HP' : 'φ — Plane Angle to VP'}
                value={state.m3c1.angle}
                unit="°"
                min={15}
                max={65}
                onChange={(v) =>
                  onUpdateState((s) => ({ ...s, m3c1: { ...s.m3c1, angle: v } }))
                }
              />
            )}

            <div className="space-y-2 pt-1">
              <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={state.m3c1.showRemoved}
                  onChange={(e) =>
                    onUpdateState((s) => ({
                      ...s,
                      m3c1: { ...s.m3c1, showRemoved: e.target.checked },
                    }))
                  }
                  className="rounded border-slate-300 text-rose-600"
                />
                Show Removed Portion (Ghost)
              </label>
              <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={state.m3c1.showTrueShape}
                  onChange={(e) =>
                    onUpdateState((s) => ({
                      ...s,
                      m3c1: { ...s.m3c1, showTrueShape: e.target.checked },
                    }))
                  }
                  className="rounded border-slate-300 text-rose-600"
                />
                Show True Shape Auxiliary View
              </label>
            </div>
          </div>
        );
      })()}

      {/* MODULE 3 QUESTION 1: SQUARE PRISM SECTION (40×90, 30° VP, CUT 60° HP) */}
      {state.activeSimId === 'm3_qa1_sq_prism_sec' && (() => {
        const sol = solveModule3QA1(state.m3qa1);
        return (
          <div className="space-y-4">
            <div className="rounded-lg border border-rose-200 bg-rose-50/70 px-3 py-2 text-[11px] leading-relaxed text-rose-900">
              <span className="font-semibold">Section of Square Prism (AIP):</span>{' '}
              <span className="font-mono font-semibold">{sol.cutPoints.length}-sided polygon</span>
              <br />
              <span className="font-mono font-semibold">
                Cut on axis: y = {round1(sol.cutHeight)} mm · True Shape ≈ {round1(sol.trueLengthSpan)} × {round1(sol.trueWidthSpan)} mm
              </span>
              {sol.topChordLength > 0 && (
                <>
                  <br />
                  <span className="font-mono text-[10px]">
                    Top-face chord = {round1(sol.topChordLength)} mm (corner c uncut)
                  </span>
                </>
              )}
            </div>

            <SliderRow
              label="Base Side"
              value={state.m3qa1.baseEdge}
              unit="mm"
              min={24}
              max={54}
              onChange={(v) =>
                onUpdateState((s) => ({ ...s, m3qa1: { ...s.m3qa1, baseEdge: v } }))
              }
            />
            <SliderRow
              label="Axis Height"
              value={state.m3qa1.axisHeight}
              unit="mm"
              min={60}
              max={110}
              onChange={(v) =>
                onUpdateState((s) => ({
                  ...s,
                  m3qa1: {
                    ...s.m3qa1,
                    axisHeight: v,
                    distBelowTop: Math.min(s.m3qa1.distBelowTop, v - 20),
                  },
                }))
              }
            />
            <SliderRow
              label="Face Angle to VP (φ)"
              value={state.m3qa1.faceAngle}
              unit="°"
              min={0}
              max={60}
              onChange={(v) =>
                onUpdateState((s) => ({ ...s, m3qa1: { ...s.m3qa1, faceAngle: v } }))
              }
            />
            <SliderRow
              label="Cutting Plane Angle to HP (θ)"
              value={state.m3qa1.cutAngle}
              unit="°"
              min={25}
              max={70}
              onChange={(v) =>
                onUpdateState((s) => ({ ...s, m3qa1: { ...s.m3qa1, cutAngle: v } }))
              }
            />
            <SliderRow
              label="Cut Below Top End (on Axis)"
              value={Math.min(state.m3qa1.distBelowTop, state.m3qa1.axisHeight - 20)}
              unit="mm"
              min={8}
              max={state.m3qa1.axisHeight - 20}
              onChange={(v) =>
                onUpdateState((s) => ({ ...s, m3qa1: { ...s.m3qa1, distBelowTop: v } }))
              }
            />

            <div className="space-y-2 pt-1">
              <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={state.m3qa1.showRemoved}
                  onChange={(e) =>
                    onUpdateState((s) => ({
                      ...s,
                      m3qa1: { ...s.m3qa1, showRemoved: e.target.checked },
                    }))
                  }
                  className="rounded border-slate-300 text-rose-600"
                />
                Show Removed Portion (Ghost)
              </label>
              <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={state.m3qa1.showTrueShape}
                  onChange={(e) =>
                    onUpdateState((s) => ({
                      ...s,
                      m3qa1: { ...s.m3qa1, showTrueShape: e.target.checked },
                    }))
                  }
                  className="rounded border-slate-300 text-rose-600"
                />
                Show True Shape (X₁Y₁ ∥ VT)
              </label>
            </div>

            <button
              type="button"
              onClick={() =>
                onUpdateState((s) => ({
                  ...s,
                  m3qa1: {
                    baseEdge: 40,
                    axisHeight: 90,
                    faceAngle: 30,
                    cutAngle: 60,
                    distBelowTop: 20,
                    showRemoved: true,
                    showTrueShape: true,
                  },
                }))
              }
              className="w-full rounded-md border border-slate-200 bg-slate-50 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              Reset to Exact Question 1 Values
            </button>
          </div>
        );
      })()}

      {/* MODULE 3 CONCEPT 2: CONDITION OF BASE (PENTAGON 4 & HEXAGON 2) */}
      {state.activeSimId === 'm3_c2_base_conditions' && (() => {
        const sol = solveModule3BaseConditions(state.m3c2);
        const options: { id: BaseConditionType; group: string; label: string }[] = [
          { id: 'pent_par_near', group: 'Pentagon', label: 'Type 1 · 1 Edge ∥ VP (Nearer VP)' },
          { id: 'pent_par_away', group: 'Pentagon', label: 'Type 2 · 1 Edge ∥ VP (Away VP)' },
          { id: 'pent_perp_left', group: 'Pentagon', label: 'Type 3 · 1 Edge ⊥ VP (Left Side)' },
          { id: 'pent_perp_right', group: 'Pentagon', label: 'Type 4 · 1 Edge ⊥ VP (Right Side)' },
          { id: 'hex_par', group: 'Hexagon', label: 'Type 1 · 1 Edge ∥ VP (Flat Top/Bot)' },
          { id: 'hex_perp', group: 'Hexagon', label: 'Type 2 · 1 Edge ⊥ VP (Vert L/R)' },
        ];
        return (
          <div className="space-y-4">
            <div className="rounded-lg border border-sky-200 bg-sky-50/70 px-3 py-2 text-[11px] leading-relaxed text-sky-900">
              <span className="font-semibold">{sol.title}</span>
              <br />
              <span>{sol.ruleText}</span>
            </div>

            <div className="space-y-2">
              <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                Pentagon (4 Types)
              </div>
              <div className="grid grid-cols-1 gap-1.5">
                {options
                  .filter((o) => o.group === 'Pentagon')
                  .map((o) => (
                    <button
                      key={o.id}
                      type="button"
                      onClick={() =>
                        onUpdateState((s) => ({ ...s, m3c2: { ...s.m3c2, condition: o.id } }))
                      }
                      className={`rounded-md border px-2.5 py-1.5 text-left text-xs font-medium cursor-pointer transition-colors ${
                        state.m3c2.condition === o.id
                          ? 'border-sky-600 bg-sky-600 text-white'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {o.label}
                    </button>
                  ))}
              </div>
            </div>

            <div className="space-y-2">
              <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                Hexagon (2 Types)
              </div>
              <div className="grid grid-cols-1 gap-1.5">
                {options
                  .filter((o) => o.group === 'Hexagon')
                  .map((o) => (
                    <button
                      key={o.id}
                      type="button"
                      onClick={() =>
                        onUpdateState((s) => ({ ...s, m3c2: { ...s.m3c2, condition: o.id } }))
                      }
                      className={`rounded-md border px-2.5 py-1.5 text-left text-xs font-medium cursor-pointer transition-colors ${
                        state.m3c2.condition === o.id
                          ? 'border-sky-600 bg-sky-600 text-white'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {o.label}
                    </button>
                  ))}
              </div>
            </div>

            <SliderRow
              label="Base Side"
              value={state.m3c2.baseEdge}
              unit="mm"
              min={20}
              max={42}
              onChange={(v) => onUpdateState((s) => ({ ...s, m3c2: { ...s.m3c2, baseEdge: v } }))}
            />
            <SliderRow
              label="Prism Height (Reference)"
              value={state.m3c2.axisHeight}
              unit="mm"
              min={30}
              max={80}
              onChange={(v) => onUpdateState((s) => ({ ...s, m3c2: { ...s.m3c2, axisHeight: v } }))}
            />

            <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={state.m3c2.showPrismGhost}
                onChange={(e) =>
                  onUpdateState((s) => ({
                    ...s,
                    m3c2: { ...s.m3c2, showPrismGhost: e.target.checked },
                  }))
                }
                className="rounded border-slate-300 text-sky-600"
              />
              Show 3D Prism Ghost Above Base
            </label>
          </div>
        );
      })()}

      {/* MODULE 3 QUESTION 2: PENTAGONAL PRISM SECTION */}
      {state.activeSimId === 'm3_qa2_pent_prism_sec' && (() => {
        const sol = solveModule3QA2(state.m3qa2);
        return (
          <div className="space-y-4">
            <div className="rounded-lg border border-rose-200 bg-rose-50/70 px-3 py-2 text-[11px] leading-relaxed text-rose-900">
              <span className="font-semibold">Pentagonal Prism Section (AIP):</span>{' '}
              <span className="font-mono font-semibold">{sol.sectionShapeName}</span>
              <br />
              <span className="font-mono font-semibold">
                Cut y = {round1(sol.cutHeight)} mm · True Shape ≈ {round1(sol.trueLengthSpan)} × {round1(sol.trueWidthSpan)} mm
              </span>
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {(['near', 'away'] as const).map((side) => (
                <button
                  key={side}
                  type="button"
                  onClick={() =>
                    onUpdateState((s) => ({ ...s, m3qa2: { ...s.m3qa2, edgeSide: side } }))
                  }
                  className={`rounded-md border px-2 py-1.5 text-[11px] font-medium cursor-pointer ${
                    state.m3qa2.edgeSide === side
                      ? 'border-sky-600 bg-sky-600 text-white'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {side === 'near' ? '∥ Face Nearer VP' : '∥ Face Away VP'}
                </button>
              ))}
            </div>
            <SliderRow label="Base Side" value={state.m3qa2.baseEdge} unit="mm" min={20} max={42} onChange={(v) => onUpdateState((s) => ({ ...s, m3qa2: { ...s.m3qa2, baseEdge: v } }))} />
            <SliderRow label="Axis Height" value={state.m3qa2.axisHeight} unit="mm" min={50} max={95} onChange={(v) => onUpdateState((s) => ({ ...s, m3qa2: { ...s.m3qa2, axisHeight: v, cutHeight: Math.min(s.m3qa2.cutHeight, v - 12) } }))} />
            <SliderRow label="Cut Angle to HP (θ)" value={state.m3qa2.cutAngle} unit="°" min={20} max={65} onChange={(v) => onUpdateState((s) => ({ ...s, m3qa2: { ...s.m3qa2, cutAngle: v } }))} />
            <SliderRow label="Cut Height on Axis (y)" value={Math.min(state.m3qa2.cutHeight, state.m3qa2.axisHeight - 12)} unit="mm" min={15} max={state.m3qa2.axisHeight - 12} onChange={(v) => onUpdateState((s) => ({ ...s, m3qa2: { ...s.m3qa2, cutHeight: v } }))} />
            <div className="space-y-2 pt-1">
              <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                <input type="checkbox" checked={state.m3qa2.showRemoved} onChange={(e) => onUpdateState((s) => ({ ...s, m3qa2: { ...s.m3qa2, showRemoved: e.target.checked } }))} className="rounded border-slate-300 text-rose-600" />
                Show Removed Portion (Ghost)
              </label>
              <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                <input type="checkbox" checked={state.m3qa2.showTrueShape} onChange={(e) => onUpdateState((s) => ({ ...s, m3qa2: { ...s.m3qa2, showTrueShape: e.target.checked } }))} className="rounded border-slate-300 text-rose-600" />
                Show True Shape (X₁Y₁ ∥ VT)
              </label>
            </div>
            <button
              type="button"
              onClick={() => onUpdateState((s) => ({ ...s, m3qa2: { baseEdge: 30, axisHeight: 70, edgeSide: 'near', cutAngle: 45, cutHeight: 35, showRemoved: true, showTrueShape: true } }))}
              className="w-full rounded-md border border-slate-200 bg-slate-50 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              Reset to Exact Question 2 Values
            </button>
          </div>
        );
      })()}

      {/* MODULE 3 QUESTION 3: HEXAGONAL PYRAMID (2 EDGES ⊥ VP) */}
      {state.activeSimId === 'm3_qa3_hex_pyramid_sec' && (() => {
        const sol = solveModule3QA3(state.m3qa3);
        return (
          <div className="space-y-4">
            <div className="rounded-lg border border-rose-200 bg-rose-50/70 px-3 py-2 text-[11px] leading-relaxed text-rose-900">
              <span className="font-semibold">Hexagonal Pyramid (Edges ⊥ VP):</span>{' '}
              <span className="font-mono font-semibold">{sol.sectionShapeName}</span>
              <br />
              <span className="font-mono font-semibold">
                Cut y = {round1(sol.cutHeight)} mm · True Shape ≈ {round1(sol.trueLengthSpan)} × {round1(sol.trueWidthSpan)} mm
              </span>
            </div>
            <SliderRow label="Base Side" value={state.m3qa3.baseEdge} unit="mm" min={18} max={36} onChange={(v) => onUpdateState((s) => ({ ...s, m3qa3: { ...s.m3qa3, baseEdge: v } }))} />
            <SliderRow label="Axis Height" value={state.m3qa3.axisHeight} unit="mm" min={45} max={85} onChange={(v) => onUpdateState((s) => ({ ...s, m3qa3: { ...s.m3qa3, axisHeight: v, distFromVertex: Math.min(s.m3qa3.distFromVertex, v - 12) } }))} />
            <SliderRow label="Cut Angle to HP (θ)" value={state.m3qa3.cutAngle} unit="°" min={15} max={60} onChange={(v) => onUpdateState((s) => ({ ...s, m3qa3: { ...s.m3qa3, cutAngle: v } }))} />
            <SliderRow label="Distance from Vertex" value={Math.min(state.m3qa3.distFromVertex, state.m3qa3.axisHeight - 12)} unit="mm" min={12} max={state.m3qa3.axisHeight - 12} onChange={(v) => onUpdateState((s) => ({ ...s, m3qa3: { ...s.m3qa3, distFromVertex: v } }))} />
            <div className="space-y-2 pt-1">
              <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                <input type="checkbox" checked={state.m3qa3.showRemoved} onChange={(e) => onUpdateState((s) => ({ ...s, m3qa3: { ...s.m3qa3, showRemoved: e.target.checked } }))} className="rounded border-slate-300 text-rose-600" />
                Show Removed Portion (Ghost)
              </label>
              <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                <input type="checkbox" checked={state.m3qa3.showTrueShape} onChange={(e) => onUpdateState((s) => ({ ...s, m3qa3: { ...s.m3qa3, showTrueShape: e.target.checked } }))} className="rounded border-slate-300 text-rose-600" />
                Show True Shape (X₁Y₁ ∥ VT)
              </label>
            </div>
            <button
              type="button"
              onClick={() => onUpdateState((s) => ({ ...s, m3qa3: { baseEdge: 25, axisHeight: 60, cutAngle: 30, distFromVertex: 25, showRemoved: true, showTrueShape: true } }))}
              className="w-full rounded-md border border-slate-200 bg-slate-50 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              Reset to Exact Question 3 Values
            </button>
          </div>
        );
      })()}

      {/* MODULE 3 QUESTION 4: HEXAGONAL PYRAMID (2 EDGES ∥ VP) */}
      {state.activeSimId === 'm3_qa4_hex_pyramid_sec_par' && (() => {
        const sol = solveModule3QA4(state.m3qa4);
        return (
          <div className="space-y-4">
            <div className="rounded-lg border border-rose-200 bg-rose-50/70 px-3 py-2 text-[11px] leading-relaxed text-rose-900">
              <span className="font-semibold">Hexagonal Pyramid (Edges ∥ VP):</span>{' '}
              <span className="font-mono font-semibold">{sol.sectionShapeName}</span>
              <br />
              <span className="font-mono font-semibold">
                Cut y = {round1(sol.cutHeight)} mm · True Shape ≈ {round1(sol.trueLengthSpan)} × {round1(sol.trueWidthSpan)} mm
              </span>
              {sol.cutsBaseFace && (
                <>
                  <br />
                  <span className="font-mono text-[10px]">
                    Cuts base chord = {round1(sol.baseChordLength)} mm (corner a removed)
                  </span>
                </>
              )}
            </div>
            <SliderRow label="Base Side" value={state.m3qa4.baseEdge} unit="mm" min={18} max={36} onChange={(v) => onUpdateState((s) => ({ ...s, m3qa4: { ...s.m3qa4, baseEdge: v } }))} />
            <SliderRow label="Axis Height" value={state.m3qa4.axisHeight} unit="mm" min={45} max={90} onChange={(v) => onUpdateState((s) => ({ ...s, m3qa4: { ...s.m3qa4, axisHeight: v, distFromBase: Math.min(s.m3qa4.distFromBase, v - 15) } }))} />
            <SliderRow label="Cut Angle to HP (θ)" value={state.m3qa4.cutAngle} unit="°" min={15} max={60} onChange={(v) => onUpdateState((s) => ({ ...s, m3qa4: { ...s.m3qa4, cutAngle: v } }))} />
            <SliderRow label="Cut Height from Base" value={Math.min(state.m3qa4.distFromBase, state.m3qa4.axisHeight - 15)} unit="mm" min={10} max={state.m3qa4.axisHeight - 15} onChange={(v) => onUpdateState((s) => ({ ...s, m3qa4: { ...s.m3qa4, distFromBase: v } }))} />
            <div className="space-y-2 pt-1">
              <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                <input type="checkbox" checked={state.m3qa4.showRemoved} onChange={(e) => onUpdateState((s) => ({ ...s, m3qa4: { ...s.m3qa4, showRemoved: e.target.checked } }))} className="rounded border-slate-300 text-rose-600" />
                Show Removed Portion (Ghost)
              </label>
              <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                <input type="checkbox" checked={state.m3qa4.showTrueShape} onChange={(e) => onUpdateState((s) => ({ ...s, m3qa4: { ...s.m3qa4, showTrueShape: e.target.checked } }))} className="rounded border-slate-300 text-rose-600" />
                Show True Shape (X₁Y₁ ∥ VT)
              </label>
            </div>
            <button
              type="button"
              onClick={() => onUpdateState((s) => ({ ...s, m3qa4: { baseEdge: 25, axisHeight: 70, cutAngle: 45, distFromBase: 15, showRemoved: true, showTrueShape: true } }))}
              className="w-full rounded-md border border-slate-200 bg-slate-50 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              Reset to Exact Question 4 Values
            </button>
          </div>
        );
      })()}

      {/* MODULE 3 QUESTION 5: CYLINDER SECTION */}
      {state.activeSimId === 'm3_qa5_cylinder_sec' && (() => {
        const sol = solveModule3QA5(state.m3qa5);
        return (
          <div className="space-y-4">
            <div className="rounded-lg border border-rose-200 bg-rose-50/70 px-3 py-2 text-[11px] leading-relaxed text-rose-900">
              <span className="font-semibold">Cylinder Section (AIP):</span>{' '}
              <span className="font-mono font-semibold">{sol.sectionShapeName}</span>
              <br />
              <span className="font-mono font-semibold">
                Cut y = {round1(sol.cutHeight)} mm · True Shape ≈ {round1(sol.trueLengthSpan)} × {round1(sol.trueWidthSpan)} mm
              </span>
              {sol.cutsTopFace && (
                <>
                  <br />
                  <span className="font-mono text-[10px]">
                    Top-face chord = {round1(sol.topChordLength)} mm (right half uncut)
                  </span>
                </>
              )}
            </div>
            <SliderRow label="Base Diameter (Ø)" value={state.m3qa5.diameter} unit="mm" min={40} max={76} onChange={(v) => onUpdateState((s) => ({ ...s, m3qa5: { ...s.m3qa5, diameter: v } }))} />
            <SliderRow label="Axis Height" value={state.m3qa5.axisHeight} unit="mm" min={50} max={95} onChange={(v) => onUpdateState((s) => ({ ...s, m3qa5: { ...s.m3qa5, axisHeight: v, distBelowTop: Math.min(s.m3qa5.distBelowTop, v - 20) } }))} />
            <SliderRow label="Cut Angle to HP (θ)" value={state.m3qa5.cutAngle} unit="°" min={25} max={70} onChange={(v) => onUpdateState((s) => ({ ...s, m3qa5: { ...s.m3qa5, cutAngle: v } }))} />
            <SliderRow label="Below Top End (on Axis)" value={Math.min(state.m3qa5.distBelowTop, state.m3qa5.axisHeight - 20)} unit="mm" min={0} max={state.m3qa5.axisHeight - 20} onChange={(v) => onUpdateState((s) => ({ ...s, m3qa5: { ...s.m3qa5, distBelowTop: v } }))} />
            <div className="space-y-2 pt-1">
              <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                <input type="checkbox" checked={state.m3qa5.showRemoved} onChange={(e) => onUpdateState((s) => ({ ...s, m3qa5: { ...s.m3qa5, showRemoved: e.target.checked } }))} className="rounded border-slate-300 text-rose-600" />
                Show Removed Portion (Ghost)
              </label>
              <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                <input type="checkbox" checked={state.m3qa5.showTrueShape} onChange={(e) => onUpdateState((s) => ({ ...s, m3qa5: { ...s.m3qa5, showTrueShape: e.target.checked } }))} className="rounded border-slate-300 text-rose-600" />
                Show True Shape (X₁Y₁ ∥ VT)
              </label>
            </div>
            <button
              type="button"
              onClick={() => onUpdateState((s) => ({ ...s, m3qa5: { diameter: 60, axisHeight: 70, cutAngle: 60, distBelowTop: 0, showRemoved: true, showTrueShape: true } }))}
              className="w-full rounded-md border border-slate-200 bg-slate-50 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              Reset to Exact Question 5 Values
            </button>
          </div>
        );
      })()}

      {/* MODULE 3 QUESTIONS 6–11: DEVELOPMENT OF SURFACES */}
      {(state.activeSimId === 'm3_qa6_sq_prism_dev' ||
        state.activeSimId === 'm3_qa7_pent_prism_dev' ||
        state.activeSimId === 'm3_qa8_hex_prism_dev' ||
        state.activeSimId === 'm3_qa9_cyl_dev' ||
        state.activeSimId === 'm3_qa10_hex_pyr_dev' ||
        state.activeSimId === 'm3_qa11_cone_dev') && (() => {
        const cfgMap: Record<
          string,
          {
            key: 'm3qa6' | 'm3qa7' | 'm3qa8' | 'm3qa9' | 'm3qa10' | 'm3qa11';
            title: string;
            sizeLabel: string;
            sizeMin: number;
            sizeMax: number;
            defaults: Module3DevParams;
            resetLabel: string;
            isCone?: boolean;
          }
        > = {
          m3_qa6_sq_prism_dev: {
            key: 'm3qa6',
            title: 'Q6 · Square Prism Development',
            sizeLabel: 'Base Side',
            sizeMin: 22,
            sizeMax: 46,
            defaults: { size: 35, axisHeight: 70, cutAngle: 45, cutHeight: 35, showRemoved: true, showSectionTV: true },
            resetLabel: 'Reset to Exact Question 6 Values',
          },
          m3_qa7_pent_prism_dev: {
            key: 'm3qa7',
            title: 'Q7 · Pentagonal Prism Development',
            sizeLabel: 'Base Side',
            sizeMin: 20,
            sizeMax: 40,
            defaults: { size: 30, axisHeight: 70, cutAngle: 45, cutHeight: 35, showRemoved: true, showSectionTV: true },
            resetLabel: 'Reset to Exact Question 7 Values',
          },
          m3_qa8_hex_prism_dev: {
            key: 'm3qa8',
            title: 'Q8 · Hexagonal Prism Development',
            sizeLabel: 'Base Side',
            sizeMin: 20,
            sizeMax: 38,
            defaults: { size: 30, axisHeight: 70, cutAngle: 30, cutHeight: 20, showRemoved: true, showSectionTV: true },
            resetLabel: 'Reset to Exact Question 8 Values',
          },
          m3_qa9_cyl_dev: {
            key: 'm3qa9',
            title: 'Q9 · Cylinder Development (12 Parts)',
            sizeLabel: 'Base Diameter (Ø)',
            sizeMin: 34,
            sizeMax: 66,
            defaults: { size: 50, axisHeight: 65, cutAngle: 45, cutHeight: 40, showRemoved: true, showSectionTV: true },
            resetLabel: 'Reset to Exact Question 9 Values',
          },
          m3_qa10_hex_pyr_dev: {
            key: 'm3qa10',
            title: 'Q10 · Hexagonal Pyramid Development',
            sizeLabel: 'Base Side',
            sizeMin: 20,
            sizeMax: 38,
            defaults: { size: 30, axisHeight: 60, cutAngle: 60, cutHeight: 30, showRemoved: true, showSectionTV: true },
            resetLabel: 'Reset to Exact Question 10 Values',
          },
          m3_qa11_cone_dev: {
            key: 'm3qa11',
            title: 'Q11 · Cone Development (8 Parts)',
            sizeLabel: 'Base Diameter (Ø)',
            sizeMin: 34,
            sizeMax: 66,
            defaults: { size: 50, axisHeight: 60, cutAngle: 50, cutHeight: 15, showRemoved: true, showSectionTV: true },
            resetLabel: 'Reset to Exact Question 11 Values',
            isCone: true,
          },
        };
        const cfg = cfgMap[state.activeSimId];
        const params = state[cfg.key];
        const sol =
          cfg.key === 'm3qa6'
            ? solveModule3QA6(params)
            : cfg.key === 'm3qa7'
            ? solveModule3QA7(params)
            : cfg.key === 'm3qa8'
            ? solveModule3QA8(params)
            : cfg.key === 'm3qa9'
            ? solveModule3QA9(params)
            : cfg.key === 'm3qa10'
            ? solveModule3QA10(params)
            : solveModule3QA11(params);

        const updateDev = (patch: Partial<Module3DevParams>) =>
          onUpdateState((s) => ({ ...s, [cfg.key]: { ...s[cfg.key], ...patch } }));

        const coneR = params.size * 0.5;
        const coneL = Math.hypot(coneR, params.axisHeight);
        const coneTheta = (360 * coneR) / coneL;

        return (
          <div className="space-y-4">
            <div className="rounded-lg border border-sky-200 bg-sky-50/70 px-3 py-2 text-[11px] leading-relaxed text-sky-900">
              <span className="font-semibold">{cfg.title}</span>
              <br />
              <span className="font-mono font-semibold">
                {sol.devMethod === 'radial'
                  ? `L = ${round1(sol.slantLength)} mm · θ = ${round1(sol.sectorAngleDeg)}° (${sol.numDivisions} parts)`
                  : `Stretch-out = ${round1(sol.stretchOutWidth)} mm (${sol.numDivisions} parts)`}
              </span>
              {cfg.isCone && (
                <div className="mt-1.5 rounded border border-amber-200 bg-amber-50 px-2 py-1.5 font-mono text-[10px] text-amber-950">
                  <div>L² = R² + A² = {round1(coneR)}² + {round1(params.axisHeight)}² → <strong>L = {round1(coneL)} mm</strong></div>
                  <div>θ = 360 × (R / L) = 360 × ({round1(coneR)} / {round1(coneL)}) ≈ <strong>{Math.round(coneTheta)}°</strong></div>
                  <div>Each part = {Math.round(coneTheta)}° / 8 ≈ <strong>{Math.round(coneTheta / 8)}°</strong> (note: 137/8 ≈ 17°)</div>
                </div>
              )}
            </div>

            <SliderRow label={cfg.sizeLabel} value={params.size} unit="mm" min={cfg.sizeMin} max={cfg.sizeMax} onChange={(v) => updateDev({ size: v })} />
            <SliderRow
              label="Axis Height (A)"
              value={params.axisHeight}
              unit="mm"
              min={45}
              max={95}
              onChange={(v) => updateDev({ axisHeight: v, cutHeight: Math.min(params.cutHeight, v - 12) })}
            />
            <SliderRow label="Cut Angle to HP (θ)" value={params.cutAngle} unit="°" min={18} max={68} onChange={(v) => updateDev({ cutAngle: v })} />
            <SliderRow
              label="Cut Height on Axis (y)"
              value={Math.min(params.cutHeight, params.axisHeight - 12)}
              unit="mm"
              min={10}
              max={params.axisHeight - 12}
              onChange={(v) => updateDev({ cutHeight: v })}
            />

            <div className="space-y-2 pt-1">
              <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                <input type="checkbox" checked={params.showRemoved} onChange={(e) => updateDev({ showRemoved: e.target.checked })} className="rounded border-slate-300 text-rose-600" />
                Show Removed Portion (Ghost)
              </label>
              <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                <input type="checkbox" checked={params.showSectionTV} onChange={(e) => updateDev({ showSectionTV: e.target.checked })} className="rounded border-slate-300 text-sky-600" />
                Show Sectional Top View
              </label>
            </div>

            <button
              type="button"
              onClick={() => updateDev(cfg.defaults)}
              className="w-full rounded-md border border-slate-200 bg-slate-50 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              {cfg.resetLabel}
            </button>
          </div>
        );
      })()}

      {/* MODULE 4: CONCEPT 1 + QUESTIONS 1–6 */}
      {state.activeSimId === 'm4_c1_isometric_concept' && (
        <div className="space-y-4">
          <h3 className="text-xs font-semibold text-slate-900">Isometric Concept Parameters</h3>
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-slate-700">Comparison Mode</label>
            <select
              value={state.m4c1.compareMode}
              onChange={(e) =>
                onUpdateState((s) => ({
                  ...s,
                  m4c1: {
                    ...s.m4c1,
                    compareMode: e.target.value as 'both' | 'view' | 'projection',
                  },
                }))
              }
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-800"
            >
              <option value="both">Side-by-Side (1.0× vs 0.8165×)</option>
              <option value="view">Isometric View Only (1.0× True)</option>
              <option value="projection">Isometric Projection Only (0.8165×)</option>
            </select>
          </div>
          <SliderRow
            label="Sample Cube Side"
            value={state.m4c1.sampleSize}
            unit=" mm"
            min={30}
            max={70}
            step={5}
            onChange={(val) =>
              onUpdateState((s) => ({ ...s, m4c1: { ...s.m4c1, sampleSize: val } }))
            }
          />
          <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={state.m4c1.showIsoScaleDiagram}
              onChange={(e) =>
                onUpdateState((s) => ({
                  ...s,
                  m4c1: { ...s.m4c1, showIsoScaleDiagram: e.target.checked },
                }))
              }
              className="rounded border-slate-300 text-sky-600"
            />
            Show 45° / 30° Isometric Scale Chart
          </label>
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-2.5 text-[11px] text-slate-700 font-mono">
            Iso Side = {state.m4c1.sampleSize} × 0.8165 ={' '}
            <span className="font-semibold text-emerald-700">
              {round1(state.m4c1.sampleSize * ISO_SCALE_FACTOR)} mm
            </span>
          </div>
        </div>
      )}

      {state.activeSimId === 'm4_qa1_pent_prism_iso' && (
        <div className="space-y-4">
          <h3 className="text-xs font-semibold text-slate-900">Q1: Pentagonal Prism</h3>
          <SliderRow
            label="Base Edge"
            value={state.m4qa1.baseEdge}
            unit=" mm"
            min={20}
            max={45}
            onChange={(val) =>
              onUpdateState((s) => ({ ...s, m4qa1: { ...s.m4qa1, baseEdge: val } }))
            }
          />
          <SliderRow
            label="Axis Height"
            value={state.m4qa1.axisHeight}
            unit=" mm"
            min={40}
            max={95}
            onChange={(val) =>
              onUpdateState((s) => ({ ...s, m4qa1: { ...s.m4qa1, axisHeight: val } }))
            }
          />
          <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={state.m4qa1.showHidden}
              onChange={(e) =>
                onUpdateState((s) => ({ ...s, m4qa1: { ...s.m4qa1, showHidden: e.target.checked } }))
              }
              className="rounded border-slate-300 text-sky-600"
            />
            Show Hidden Dashed Edges
          </label>
          <button
            type="button"
            onClick={() =>
              onUpdateState((s) => ({
                ...s,
                m4qa1: { baseEdge: 30, axisHeight: 70, showHidden: true },
              }))
            }
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            Reset to Q1 Defaults (30 / 70 mm)
          </button>
        </div>
      )}

      {state.activeSimId === 'm4_qa2_sphere_sq_plate' && (
        <div className="space-y-4">
          <h3 className="text-xs font-semibold text-slate-900">Q2: Sphere on Square Plate</h3>
          <SliderRow
            label="Plate Side"
            value={state.m4qa2.plateSide}
            unit=" mm"
            min={50}
            max={100}
            onChange={(val) =>
              onUpdateState((s) => ({ ...s, m4qa2: { ...s.m4qa2, plateSide: val } }))
            }
          />
          <SliderRow
            label="Plate Height"
            value={state.m4qa2.plateHeight}
            unit=" mm"
            min={10}
            max={35}
            onChange={(val) =>
              onUpdateState((s) => ({ ...s, m4qa2: { ...s.m4qa2, plateHeight: val } }))
            }
          />
          <SliderRow
            label="Sphere Radius (R)"
            value={state.m4qa2.sphereRadius}
            unit=" mm"
            min={15}
            max={40}
            onChange={(val) =>
              onUpdateState((s) => ({ ...s, m4qa2: { ...s.m4qa2, sphereRadius: val } }))
            }
          />
          <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={state.m4qa2.showIsoAxes}
              onChange={(e) =>
                onUpdateState((s) => ({ ...s, m4qa2: { ...s.m4qa2, showIsoAxes: e.target.checked } }))
              }
              className="rounded border-slate-300 text-sky-600"
            />
            Show 30° Isometric Axes
          </label>
          <div className="rounded-lg border border-rose-200 bg-rose-50 p-2.5 text-[11px] text-rose-800">
            <span className="font-semibold">Sphere Rule:</span> In <span className="font-semibold">Isometric View</span>, radius of sphere = <span className="font-mono font-semibold">1.22 × R = {round1(state.m4qa2.sphereRadius * 1.22)} mm</span> (where R is sphere radius). In <span className="font-semibold">Isometric Projection</span>, use true radius R ({state.m4qa2.sphereRadius} mm).
          </div>
          <button
            type="button"
            onClick={() =>
              onUpdateState((s) => ({
                ...s,
                m4qa2: { plateSide: 70, plateHeight: 15, sphereRadius: 30, showIsoAxes: true },
              }))
            }
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            Reset to Q2 Defaults (70 / 15 / R30)
          </button>
        </div>
      )}

      {state.activeSimId === 'm4_qa3_sphere_frustum_cone' && (
        <div className="space-y-4">
          <h3 className="text-xs font-semibold text-slate-900">Q3: Sphere on Cone Frustum</h3>
          <SliderRow
            label="Base Diameter"
            value={state.m4qa3.baseDia}
            unit=" mm"
            min={60}
            max={120}
            onChange={(val) =>
              onUpdateState((s) => ({ ...s, m4qa3: { ...s.m4qa3, baseDia: val } }))
            }
          />
          <SliderRow
            label="Top Diameter"
            value={state.m4qa3.topDia}
            unit=" mm"
            min={30}
            max={Math.max(35, state.m4qa3.baseDia - 10)}
            onChange={(val) =>
              onUpdateState((s) => ({ ...s, m4qa3: { ...s.m4qa3, topDia: val } }))
            }
          />
          <SliderRow
            label="Frustum Height"
            value={state.m4qa3.coneHeight}
            unit=" mm"
            min={45}
            max={110}
            onChange={(val) =>
              onUpdateState((s) => ({ ...s, m4qa3: { ...s.m4qa3, coneHeight: val } }))
            }
          />
          <SliderRow
            label="Sphere Diameter"
            value={state.m4qa3.sphereDia}
            unit=" mm"
            min={30}
            max={80}
            onChange={(val) =>
              onUpdateState((s) => ({ ...s, m4qa3: { ...s.m4qa3, sphereDia: val } }))
            }
          />
          <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={state.m4qa3.useIsoScale}
              onChange={(e) =>
                onUpdateState((s) => ({ ...s, m4qa3: { ...s.m4qa3, useIsoScale: e.target.checked } }))
              }
              className="rounded border-slate-300 text-sky-600"
            />
            Apply Isometric Scale (0.8165×)
          </label>
          <div className="rounded-lg border border-rose-200 bg-rose-50 p-2.5 text-[11px] text-rose-800">
            <span className="font-semibold">Sphere Rule:</span> In <span className="font-semibold">Isometric View</span>, radius of sphere = <span className="font-mono font-semibold">1.22 × R = {round1((state.m4qa3.sphereDia / 2) * 1.22)} mm</span> (where R = {state.m4qa3.sphereDia / 2} mm). In <span className="font-semibold">Isometric Projection</span>, use true radius R ({state.m4qa3.sphereDia / 2} mm).
          </div>
          <button
            type="button"
            onClick={() =>
              onUpdateState((s) => ({
                ...s,
                m4qa3: { baseDia: 90, topDia: 50, coneHeight: 80, sphereDia: 60, useIsoScale: false },
              }))
            }
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            Reset to Q3 Defaults (Ø90/50, H80, Ø60)
          </button>
        </div>
      )}

      {state.activeSimId === 'm4_qa4_hemi_hex_frustum' && (
        <div className="space-y-4">
          <h3 className="text-xs font-semibold text-slate-900">Q4: Hemisphere on Hex Frustum</h3>
          <SliderRow
            label="Base Side"
            value={state.m4qa4.baseSide}
            unit=" mm"
            min={30}
            max={60}
            onChange={(val) =>
              onUpdateState((s) => ({ ...s, m4qa4: { ...s.m4qa4, baseSide: val } }))
            }
          />
          <SliderRow
            label="Top Side"
            value={state.m4qa4.topSide}
            unit=" mm"
            min={18}
            max={Math.max(20, state.m4qa4.baseSide - 6)}
            onChange={(val) =>
              onUpdateState((s) => ({ ...s, m4qa4: { ...s.m4qa4, topSide: val } }))
            }
          />
          <SliderRow
            label="Frustum Height"
            value={state.m4qa4.frustumHeight}
            unit=" mm"
            min={40}
            max={95}
            onChange={(val) =>
              onUpdateState((s) => ({ ...s, m4qa4: { ...s.m4qa4, frustumHeight: val } }))
            }
          />
          <SliderRow
            label="Hemisphere Dia"
            value={state.m4qa4.hemiDia}
            unit=" mm"
            min={20}
            max={60}
            onChange={(val) =>
              onUpdateState((s) => ({ ...s, m4qa4: { ...s.m4qa4, hemiDia: val } }))
            }
          />
          <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={state.m4qa4.useIsoScale}
              onChange={(e) =>
                onUpdateState((s) => ({ ...s, m4qa4: { ...s.m4qa4, useIsoScale: e.target.checked } }))
              }
              className="rounded border-slate-300 text-sky-600"
            />
            Apply Isometric Scale (0.8165× — Projection)
          </label>
          <div className="rounded-lg border border-rose-200 bg-rose-50 p-2.5 text-[11px] text-rose-800">
            <span className="font-semibold">Sphere/Dome Rule:</span> In <span className="font-semibold">Isometric View</span>, radius = <span className="font-mono font-semibold">1.22 × R = {round1((state.m4qa4.hemiDia / 2) * 1.22)} mm</span> (where R = {state.m4qa4.hemiDia / 2} mm). In <span className="font-semibold">Isometric Projection</span>, use true radius R ({state.m4qa4.hemiDia / 2} mm).
          </div>
          <button
            type="button"
            onClick={() =>
              onUpdateState((s) => ({
                ...s,
                m4qa4: { baseSide: 40, topSide: 25, frustumHeight: 70, hemiDia: 40, useIsoScale: true },
              }))
            }
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            Reset to Q4 Defaults (40/25, H70, Ø40)
          </button>
        </div>
      )}

      {state.activeSimId === 'm4_qa5_sq_pyr_hex_slab' && (
        <div className="space-y-4">
          <h3 className="text-xs font-semibold text-slate-900">Q5: Square Pyramid on Hex Slab</h3>
          <SliderRow
            label="Hex Slab Side"
            value={state.m4qa5.slabSide}
            unit=" mm"
            min={20}
            max={45}
            onChange={(val) =>
              onUpdateState((s) => ({ ...s, m4qa5: { ...s.m4qa5, slabSide: val } }))
            }
          />
          <SliderRow
            label="Hex Slab Height"
            value={state.m4qa5.slabHeight}
            unit=" mm"
            min={10}
            max={40}
            onChange={(val) =>
              onUpdateState((s) => ({ ...s, m4qa5: { ...s.m4qa5, slabHeight: val } }))
            }
          />
          <SliderRow
            label="Pyramid Base Side"
            value={state.m4qa5.pyrSide}
            unit=" mm"
            min={14}
            max={40}
            onChange={(val) =>
              onUpdateState((s) => ({ ...s, m4qa5: { ...s.m4qa5, pyrSide: val } }))
            }
          />
          <SliderRow
            label="Pyramid Height"
            value={state.m4qa5.pyrHeight}
            unit=" mm"
            min={25}
            max={75}
            onChange={(val) =>
              onUpdateState((s) => ({ ...s, m4qa5: { ...s.m4qa5, pyrHeight: val } }))
            }
          />
          <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={state.m4qa5.useIsoScale}
              onChange={(e) =>
                onUpdateState((s) => ({ ...s, m4qa5: { ...s.m4qa5, useIsoScale: e.target.checked } }))
              }
              className="rounded border-slate-300 text-sky-600"
            />
            Apply Isometric Scale (0.8165×)
          </label>
          <button
            type="button"
            onClick={() =>
              onUpdateState((s) => ({
                ...s,
                m4qa5: { slabSide: 30, slabHeight: 20, pyrSide: 24, pyrHeight: 40, useIsoScale: false },
              }))
            }
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            Reset to Q5 Defaults (30/20, 24/40)
          </button>
        </div>
      )}

      {state.activeSimId === 'm4_qa6_tri_prism_disc' && (
        <div className="space-y-4">
          <h3 className="text-xs font-semibold text-slate-900">Q6: Triangular Prism on Disc</h3>
          <SliderRow
            label="Disc Diameter"
            value={state.m4qa6.discDia}
            unit=" mm"
            min={40}
            max={90}
            onChange={(val) =>
              onUpdateState((s) => ({ ...s, m4qa6: { ...s.m4qa6, discDia: val } }))
            }
          />
          <SliderRow
            label="Disc Thickness"
            value={state.m4qa6.discHeight}
            unit=" mm"
            min={15}
            max={60}
            onChange={(val) =>
              onUpdateState((s) => ({ ...s, m4qa6: { ...s.m4qa6, discHeight: val } }))
            }
          />
          <SliderRow
            label="Triangle Edge"
            value={state.m4qa6.triEdge}
            unit=" mm"
            min={18}
            max={50}
            onChange={(val) =>
              onUpdateState((s) => ({ ...s, m4qa6: { ...s.m4qa6, triEdge: val } }))
            }
          />
          <SliderRow
            label="Prism Height"
            value={state.m4qa6.triHeight}
            unit=" mm"
            min={25}
            max={80}
            onChange={(val) =>
              onUpdateState((s) => ({ ...s, m4qa6: { ...s.m4qa6, triHeight: val } }))
            }
          />
          <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={state.m4qa6.useIsoScale}
              onChange={(e) =>
                onUpdateState((s) => ({ ...s, m4qa6: { ...s.m4qa6, useIsoScale: e.target.checked } }))
              }
              className="rounded border-slate-300 text-sky-600"
            />
            Apply Isometric Scale (0.8165×)
          </label>
          <button
            type="button"
            onClick={() =>
              onUpdateState((s) => ({
                ...s,
                m4qa6: { discDia: 60, discHeight: 40, triEdge: 30, triHeight: 50, useIsoScale: false },
              }))
            }
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            Reset to Q6 Defaults (Ø60×40, 30×50)
          </button>
        </div>
      )}
    </div>
  );
};
