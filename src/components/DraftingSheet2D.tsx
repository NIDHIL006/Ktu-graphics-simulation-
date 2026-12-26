import React, { useMemo, useState } from 'react';
import { ZoomIn, ZoomOut, RotateCcw } from 'lucide-react';
import { BaseConditionType, EGSimulationState } from '../types/eg';
import {
  getBasePolygonXZ,
  round1,
  solveConcept1,
  solveConcept3,
  solveModule1Line,
  solveModule1QA1,
  solveModule1QA3,
  solveModule1QA4,
  solveModule1QA5,
  solveModule1QA6,
  solveModule1QA7,
  solveModule1QA8,
  solveModule1QA9,
  solveModule2AxisRules,
  solveModule2QA1,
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
  ISO_SCALE_FACTOR,
  isoProject2D,
  IsoSolidPart,
  solveModule4Concept1,
  solveModule4QA1,
  solveModule4QA2,
  solveModule4QA3,
  solveModule4QA4,
  solveModule4QA5,
  solveModule4QA6,
  Vec3,
} from '../math/egGeometry';

interface DraftingSheet2DProps {
  state: EGSimulationState;
  activeStep: number;
}

function projEdges2D(
  vertices: Vec3[],
  edges: [number, number][],
  view: 'fv' | 'tv'
): { x1: number; y1: number; x2: number; y2: number }[] {
  return edges.map(([i, j]) => {
    const a = vertices[i];
    const b = vertices[j];
    if (view === 'fv') {
      return { x1: a.x, y1: a.y, x2: b.x, y2: b.y };
    }
    return { x1: a.x, y1: -a.z, x2: b.x, y2: -b.z };
  });
}

export const DraftingSheet2D: React.FC<DraftingSheet2DProps> = ({ state, activeStep }) => {
  const [zoom, setZoom] = useState(1);

  const baseW = 680;
  const baseH = 480;
  const vbW = baseW / zoom;
  const vbH = baseH / zoom;
  const vbX = -vbW / 2;
  const vbY = -vbH / 2;

  const content = useMemo(() => {
    const isVis = (key: string) => state.lineVisibility[key] !== false;

    // =========================================================================
    // MODULE 1 - CONCEPT 1: 4-QUADRANT PLANE CROSS-SECTION & 2D X-Y SHEET
    // =========================================================================
    if (state.activeSimId === 'm1_c1_planes') {
      const c1 = state.c1;
      const sol = solveConcept1(c1);
      const profX = -155;
      const profY = 0;
      const L = 125;
      const unfoldRad = (c1.unfoldAngle * Math.PI) / 180;

      // In side profile (viewed from -X):
      // VP is vertical: (0, -L) to (0, +L)
      // HP rotates clockwise: Front (+Z, right) goes down (+Y in SVG = cos*x, sin*y)
      const hpFrontX = profX + L * Math.cos(unfoldRad);
      const hpFrontY = profY + L * Math.sin(unfoldRad);
      const hpRearX = profX - L * Math.cos(unfoldRad);
      const hpRearY = profY - L * Math.sin(unfoldRad);

      // Sample point coordinates in profile
      const ptScale = 1.9;
      const pZ = sol.sample3D.z * ptScale; // + front (right), - back (left)
      const pY = -sol.sample3D.y * ptScale; // SVG y: - is up, + is down
      const px = profX + pZ;
      const py = profY + pY;
      // Top View point on HP rotates CW by unfoldRad
      const tvRotX = profX + pZ * Math.cos(unfoldRad);
      const tvRotY = profY + pZ * Math.sin(unfoldRad);

      // Right Side: Resulting 2D Orthographic X-Y Sheet
      const sheetX = 165;
      const sheetW = 135;

      return (
        <g>
          {/* LEFT: End-On Quadrant Profile (Looking along X-Y line) */}
          <text x={profX} y={-165} textAnchor="middle" className="fill-slate-800 font-mono text-[11px] font-semibold">
            Side Profile (Looking Along X–Y)
          </text>

          {/* Quadrant labels */}
          <text x={profX + 68} y={-78} textAnchor="middle" className="fill-slate-400 font-mono text-[10px]">Q1</text>
          <text x={profX - 68} y={-78} textAnchor="middle" className="fill-slate-400 font-mono text-[10px]">Q2</text>
          <text x={profX - 68} y={86} textAnchor="middle" className="fill-slate-400 font-mono text-[10px]">Q3</text>
          <text x={profX + 68} y={86} textAnchor="middle" className="fill-slate-400 font-mono text-[10px]">Q4</text>

          {/* VP Vertical */}
          {isVis('vpPlane') && (
            <g>
              <line x1={profX} y1={profY - L} x2={profX} y2={profY + L} stroke="#0284C7" strokeWidth={2.4} />
              <text x={profX + 8} y={profY - L + 12} className="fill-sky-700 font-mono text-[10px] font-semibold">VP</text>
            </g>
          )}

          {/* HP Rotating Clockwise */}
          {isVis('hpPlane') && (
            <g>
              <line x1={hpRearX} y1={hpRearY} x2={hpFrontX} y2={hpFrontY} stroke="#059669" strokeWidth={2.4} />
              <text x={hpFrontX - 18} y={hpFrontY - 8} className="fill-emerald-700 font-mono text-[10px] font-semibold">HP</text>
            </g>
          )}

          {/* Clockwise Rotation Arc Indicator */}
          {c1.unfoldAngle > 2 && isVis('arcCW') && (
            <path
              d={`M ${profX + 46} ${profY} A 46 46 0 0 1 ${profX + 46 * Math.cos(unfoldRad)} ${profY + 46 * Math.sin(unfoldRad)}`}
              fill="none"
              stroke="#D97706"
              strokeWidth={1.5}
              strokeDasharray="3 2"
            />
          )}

          {/* X-Y Intersection Point (always visible as reference) */}
          <circle cx={profX} cy={profY} r={4.5} fill="#0F172A" />
          <text x={profX - 36} y={profY - 8} className="fill-slate-900 font-mono text-[10px] font-semibold">X–Y</text>

          {/* Sample Point & Projections in Profile */}
          {c1.showSamplePoint && isVis('projRays') && (
            <g>
              <line x1={px} y1={py} x2={profX} y2={py} stroke="#0284C7" strokeWidth={1} strokeDasharray="3 3" />
              {c1.unfoldAngle < 5 && (
                <line x1={px} y1={py} x2={px} y2={profY} stroke="#059669" strokeWidth={1} strokeDasharray="3 3" />
              )}
              <circle cx={px} cy={py} r={4} fill="#D97706" />
              <text x={px + 7} y={py - 5} className="fill-amber-700 font-mono text-[10px] font-semibold">P</text>

              <circle cx={profX} cy={py} r={3.5} fill="#0284C7" />
              <text x={profX - 20} y={py + 3} className="fill-sky-700 font-mono text-[10px] font-semibold">p&apos;</text>

              <circle cx={tvRotX} cy={tvRotY} r={3.5} fill="#059669" />
              <text x={tvRotX + 7} y={tvRotY + 11} className="fill-emerald-700 font-mono text-[10px] font-semibold">p</text>
            </g>
          )}

          {/* Divider */}
          <line x1={10} y1={-190} x2={10} y2={190} stroke="#E2E8F0" strokeWidth={1} />

          {/* RIGHT: Unfolded 2D Projection Sheet (X-Y Reference Line) */}
          <text x={sheetX} y={-165} textAnchor="middle" className="fill-slate-800 font-mono text-[11px] font-semibold">
            2D Drawing Sheet (After 90° CW)
          </text>

          <line x1={sheetX - sheetW} y1={0} x2={sheetX + sheetW} y2={0} stroke="#0F172A" strokeWidth={1.8} />
          <text x={sheetX - sheetW - 14} y={4} className="fill-slate-900 font-mono text-[11px] font-semibold">X</text>
          <text x={sheetX + sheetW + 6} y={4} className="fill-slate-900 font-mono text-[11px] font-semibold">Y</text>

          <text x={sheetX - sheetW + 8} y={-12} className="fill-sky-700 font-mono text-[10px]">
            Front View / Elevation (VP)
          </text>
          <text x={sheetX - sheetW + 8} y={18} className="fill-emerald-700 font-mono text-[10px]">
            Top View / Plan (HP)
          </text>

          {c1.showSamplePoint && isVis('projRays') && (
            <g>
              <line
                x1={sheetX}
                y1={Math.min(0, py, pZ) - 10}
                x2={sheetX}
                y2={Math.max(0, py, pZ) + 10}
                stroke="#94A3B8"
                strokeWidth={1}
                strokeDasharray="3 3"
              />
              <circle cx={sheetX} cy={py} r={4} fill="#0284C7" />
              <text x={sheetX + 10} y={py + 4} className="fill-sky-700 font-mono text-[11px] font-semibold">
                p&apos; (FV)
              </text>

              <circle cx={sheetX} cy={pZ} r={4} fill="#059669" />
              <text x={sheetX + 10} y={pZ + 4} className="fill-emerald-700 font-mono text-[11px] font-semibold">
                p (TV)
              </text>
            </g>
          )}
        </g>
      );
    }

    // =========================================================================
    // MODULE 1 - CONCEPT 2: LINE AB IN FIRST QUADRANT (EXACT USER NOTATION)
    // =========================================================================
    if (state.activeSimId === 'm1_c2_line_q1') {
      const sol = solveModule1Line(state.m1);
      const scale = 2.15;
      const sx = (x: number) => x * scale;
      const xyY = 18;
      const sy = (y: number) => -y * scale + xyY;

      const ax = sx(sol.aPrime.x);
      const ayP = sy(sol.aPrime.y);
      const bxP = sx(sol.bPrime.x);
      const byP = sy(sol.bPrime.y);
      const b1xP = sx(sol.b1Prime.x);
      const b1yP = sy(sol.b1Prime.y);
      const b2xP = sx(sol.b2Prime.x);
      const b2yP = sy(sol.b2Prime.y);

      const ay = sy(sol.a.y);
      const bx = sx(sol.b.x);
      const by = sy(sol.b.y);
      const b2x = sx(sol.b2.x);
      const b2y = sy(sol.b2.y);
      const b1x = sx(sol.b1.x);
      const b1y = sy(sol.b1.y);

      const rFVL = Math.hypot(bxP - ax, byP - ayP);
      const rTVL = Math.hypot(bx - ax, by - ay);
      const rightEdge = Math.max(b1xP, b2x, bxP, bx) + 48;
      const showAnyEndpointA = isVis('projectors') || isVis('tl') || isVis('fvl') || isVis('tvl');

      return (
        <g>
          {/* XY Reference Line (always visible) */}
          <line x1={-300} y1={xyY} x2={300} y2={xyY} stroke="#0F172A" strokeWidth={1.6} />
          <text x={-316} y={xyY + 4} className="fill-slate-900 font-mono text-[11px] font-semibold">X</text>
          <text x={306} y={xyY + 4} className="fill-slate-900 font-mono text-[11px] font-semibold">Y</text>
          <text x={-295} y={xyY - 10} className="fill-sky-700 font-mono text-[10px]">VP</text>
          <text x={-295} y={xyY + 18} className="fill-emerald-700 font-mono text-[10px]">HP</text>

          {/* 4 Horizontal Locus Lines (always visible when loci are enabled) */}
          {state.m1.showLociAndArcs && (
            <g>
              <line x1={ax - 15} y1={ayP} x2={rightEdge} y2={ayP} stroke="#CBD5E1" strokeWidth={0.95} strokeDasharray="6 3" />
              <text x={rightEdge + 6} y={ayP + 3} className="fill-slate-500 font-mono text-[9px]">locus of a&apos; FV</text>

              <line x1={ax - 20} y1={b1yP} x2={rightEdge} y2={b1yP} stroke="#64748B" strokeWidth={0.95} strokeDasharray="8 3 2 3" />
              <text x={rightEdge + 6} y={b1yP + 3} className="fill-slate-600 font-mono text-[9px]">locus of b&apos; FV</text>

              <line x1={ax - 15} y1={ay} x2={rightEdge} y2={ay} stroke="#CBD5E1" strokeWidth={0.95} strokeDasharray="6 3" />
              <text x={rightEdge + 6} y={ay + 3} className="fill-slate-500 font-mono text-[9px]">locus of a TV</text>

              <line x1={ax - 20} y1={b2y} x2={rightEdge} y2={b2y} stroke="#64748B" strokeWidth={0.95} strokeDasharray="8 3 2 3" />
              <text x={rightEdge + 6} y={b2y + 3} className="fill-slate-600 font-mono text-[9px]">locus of b TV</text>
            </g>
          )}

          {/* Step 1: a', a, a0 projector */}
          {isVis('projectors') && (
            <g>
              <line x1={ax} y1={ayP} x2={ax} y2={ay} stroke="#94A3B8" strokeWidth={1} strokeDasharray="3 3" />
              <circle cx={ax} cy={xyY} r={2.5} fill="#0F172A" />
              <text x={ax - 14} y={xyY + 12} className="fill-slate-700 font-mono text-[10px] font-semibold">a₀</text>
            </g>
          )}
          {showAnyEndpointA && (
            <g>
              <circle cx={ax} cy={ayP} r={3.5} fill="#0284C7" />
              <text x={ax - 18} y={ayP - 5} className="fill-sky-700 font-mono text-[11px] font-semibold">a&apos;</text>
              <circle cx={ax} cy={ay} r={3.5} fill="#059669" />
              <text x={ax - 16} y={ay + 14} className="fill-emerald-700 font-mono text-[11px] font-semibold">a</text>
            </g>
          )}

          {/* Step 2: TL = a'b1' at theta & TVL = ab1 */}
          {activeStep >= 2 && state.m1.showLociAndArcs && (
            <g>
              {isVis('tl') && (
                <g>
                  <line x1={ax} y1={ayP} x2={b1xP} y2={b1yP} stroke="#D97706" strokeWidth={1.5} strokeDasharray="5 3" />
                  <circle cx={b1xP} cy={b1yP} r={3} fill="#D97706" />
                  <text x={b1xP + 6} y={b1yP - 4} className="fill-amber-700 font-mono text-[10px] font-semibold">
                    b₁&apos; (TL, θ={round1(state.m1.theta)}°)
                  </text>
                  <line x1={b1xP} y1={b1yP} x2={b1x} y2={b1y} stroke="#94A3B8" strokeWidth={0.9} strokeDasharray="3 3" />
                </g>
              )}
              {isVis('tvl') && (
                <g>
                  <line x1={ax} y1={ay} x2={b1x} y2={b1y} stroke="#10B981" strokeWidth={1.1} strokeDasharray="3 2" />
                  <circle cx={b1x} cy={b1y} r={2.6} fill="#059669" />
                  <text x={b1x + 5} y={b1y - 4} className="fill-emerald-700 font-mono text-[10px]">b₁ (TVL)</text>
                </g>
              )}
            </g>
          )}

          {/* Step 3: TL = ab2 at phi & FVL = a'b2' */}
          {activeStep >= 3 && state.m1.showLociAndArcs && (
            <g>
              {isVis('tl') && (
                <g>
                  <line x1={ax} y1={ay} x2={b2x} y2={b2y} stroke="#D97706" strokeWidth={1.5} strokeDasharray="5 3" />
                  <circle cx={b2x} cy={b2y} r={3} fill="#D97706" />
                  <text x={b2x + 6} y={b2y + 12} className="fill-amber-700 font-mono text-[10px] font-semibold">
                    b₂ (TL, φ={round1(sol.effectivePhi)}°)
                  </text>
                  <line x1={b2x} y1={b2y} x2={b2xP} y2={b2yP} stroke="#94A3B8" strokeWidth={0.9} strokeDasharray="3 3" />
                </g>
              )}
              {isVis('fvl') && (
                <g>
                  <line x1={ax} y1={ayP} x2={b2xP} y2={b2yP} stroke="#0284C7" strokeWidth={1.1} strokeDasharray="3 2" />
                  <circle cx={b2xP} cy={b2yP} r={2.6} fill="#0284C7" />
                  <text x={b2xP + 5} y={b2yP + 11} className="fill-sky-700 font-mono text-[10px]">b₂&apos; (FVL)</text>
                </g>
              )}
            </g>
          )}

          {/* Step 4: Rotating Arcs & End Projector b0 */}
          {activeStep >= 4 && state.m1.showLociAndArcs && (
            <g>
              {isVis('tvl') && (
                <path
                  d={`M ${b1x} ${b1y} A ${rTVL} ${rTVL} 0 0 1 ${bx} ${by}`}
                  fill="none"
                  stroke="#059669"
                  strokeWidth={1.1}
                  strokeDasharray="3 2"
                />
              )}
              {isVis('fvl') && (
                <path
                  d={`M ${b2xP} ${b2yP} A ${rFVL} ${rFVL} 0 0 0 ${bxP} ${byP}`}
                  fill="none"
                  stroke="#0284C7"
                  strokeWidth={1.1}
                  strokeDasharray="3 2"
                />
              )}
              {isVis('projectors') && (
                <g>
                  <line x1={bxP} y1={byP} x2={bx} y2={by} stroke="#64748B" strokeWidth={1} strokeDasharray="3 3" />
                  <circle cx={bx} cy={xyY} r={2.5} fill="#0F172A" />
                  <text x={bx + 5} y={xyY + 12} className="fill-slate-700 font-mono text-[10px] font-semibold">b₀</text>
                </g>
              )}
            </g>
          )}

          {/* Step 5: Final FVL (a'b'), TVL (ab), and a0b0 span */}
          {activeStep >= 5 && (
            <g>
              {isVis('fvl') && (
                <g>
                  <line x1={ax} y1={ayP} x2={bxP} y2={byP} stroke="#0284C7" strokeWidth={2.5} />
                  <circle cx={bxP} cy={byP} r={3.6} fill="#0284C7" />
                  <text x={bxP + 6} y={byP - 5} className="fill-sky-700 font-mono text-[11px] font-semibold">
                    b&apos; (FVL, α={round1(sol.alpha)}°)
                  </text>
                </g>
              )}

              {isVis('tvl') && (
                <g>
                  <line x1={ax} y1={ay} x2={bx} y2={by} stroke="#059669" strokeWidth={2.5} />
                  <circle cx={bx} cy={by} r={3.6} fill="#059669" />
                  <text x={bx + 6} y={by + 13} className="fill-emerald-700 font-mono text-[11px] font-semibold">
                    b (TVL, β={round1(sol.beta)}°)
                  </text>
                </g>
              )}

              {state.m1.showEndProjectorDist && isVis('projectors') && (
                <g>
                  <line x1={ax} y1={xyY} x2={bx} y2={xyY} stroke="#0F172A" strokeWidth={2.2} />
                  <text
                    x={(ax + bx) / 2}
                    y={xyY - 5}
                    textAnchor="middle"
                    className="fill-slate-900 font-mono text-[10px] font-semibold"
                  >
                    a₀b₀ = {round1(sol.a0b0)} mm
                  </text>
                </g>
              )}
            </g>
          )}
        </g>
      );
    }

    // =========================================================================
    // CONCEPT 3: POSSIBLE DATA ON HP & VP (TRAPEZOIDAL METHOD RULES)
    // =========================================================================
    if (state.activeSimId === 'm1_c3_trapezoid_rules') {
      const sol = solveConcept3(state.c3);
      const scale = 1.68;
      const xyY = 18;
      const sx = (x: number) => x * scale;
      const sy = (y: number) => xyY - y * scale;

      const ax = sx(sol.aPrime.x);
      const ayP = sy(sol.aPrime.y);
      const ay = sy(sol.a.y);
      const bx = sx(sol.bPrime.x);
      const byP = sy(sol.bPrime.y);
      const by = sy(sol.b.y);

      const A1x = sx(sol.A1.x);
      const A1y = sy(sol.A1.y);
      const B1x = sx(sol.B1.x);
      const B1y = sy(sol.B1.y);
      const A2x = sx(sol.A2.x);
      const A2y = sy(sol.A2.y);
      const B2x = sx(sol.B2.x);
      const B2y = sy(sol.B2.y);

      const aOnVP = state.c3.dA < 0.05;
      const bOnVP = state.c3.dB < 0.05;
      const aOnHP = state.c3.hA < 0.05;
      const bOnHP = state.c3.hB < 0.05;

      const renderRightAngle = (
        px: number,
        py: number,
        ux: number,
        uy: number,
        vx: number,
        vy: number,
        size = 6
      ) => {
        const p1x = px + ux * size;
        const p1y = py + uy * size;
        const p2x = p1x + vx * size;
        const p2y = p1y + vy * size;
        const p3x = px + vx * size;
        const p3y = py + vy * size;
        return (
          <path
            d={`M ${p1x} ${p1y} L ${p2x} ${p2y} L ${p3x} ${p3y}`}
            fill="none"
            stroke="#64748B"
            strokeWidth={0.9}
          />
        );
      };

      const renderAcuteArc = (
        px: number,
        py: number,
        x1: number,
        y1: number,
        x2: number,
        y2: number,
        r: number,
        color: string,
        label: string
      ) => {
        let a1 = Math.atan2(y1 - py, x1 - px);
        let a2 = Math.atan2(y2 - py, x2 - px);
        let diff = a2 - a1;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        if (Math.abs(diff) < 0.03) return null;
        const sweep = diff > 0 ? 1 : 0;
        const mid = a1 + diff / 2;
        return (
          <g>
            <path
              d={`M ${px + r * Math.cos(a1)} ${py + r * Math.sin(a1)} A ${r} ${r} 0 0 ${sweep} ${px + r * Math.cos(a2)} ${py + r * Math.sin(a2)}`}
              fill="none"
              stroke={color}
              strokeWidth={1.1}
            />
            <text
              x={px + (r + 9) * Math.cos(mid)}
              y={py + (r + 9) * Math.sin(mid) + 3}
              textAnchor="middle"
              fill={color}
              className="font-mono text-[9px] font-semibold"
            >
              {label}
            </text>
          </g>
        );
      };

      const fvLen2D = Math.hypot(bx - ax, byP - ayP) || 1;
      const fvUx = (bx - ax) / fvLen2D;
      const fvUy = (byP - ayP) / fvLen2D;
      const a2Len = Math.hypot(A2x - ax, A2y - ayP) || 1;
      const b2Len = Math.hypot(B2x - bx, B2y - byP) || 1;

      const tvLen2D = Math.hypot(bx - ax, by - ay) || 1;
      const tvUx = (bx - ax) / tvLen2D;
      const tvUy = (by - ay) / tvLen2D;
      const a1Len = Math.hypot(A1x - ax, A1y - ay) || 1;
      const b1Len = Math.hypot(B1x - bx, B1y - by) || 1;

      const showAnyEndpoint =
        isVis('projectors') || isVis('tl') || isVis('fvl') || isVis('tvl') || isVis('traces');

      return (
        <g>
          {/* XY Reference Line (always visible) */}
          <line x1={-310} y1={xyY} x2={310} y2={xyY} stroke="#0F172A" strokeWidth={1.6} />
          <text x={-324} y={xyY + 4} className="fill-slate-900 font-mono text-[11px] font-semibold">X</text>
          <text x={315} y={xyY + 4} className="fill-slate-900 font-mono text-[11px] font-semibold">Y</text>
          <text x={-305} y={xyY - 10} className="fill-sky-700 font-mono text-[10px]">VP</text>
          <text x={-305} y={xyY + 18} className="fill-emerald-700 font-mono text-[10px]">HP</text>

          {/* Subtle horizontal loci */}
          <line x1={ax - 22} y1={ayP} x2={bx + 26} y2={ayP} stroke="#E2E8F0" strokeWidth={0.9} strokeDasharray="5 3" />
          <line x1={ax - 22} y1={byP} x2={bx + 26} y2={byP} stroke="#E2E8F0" strokeWidth={0.9} strokeDasharray="5 3" />
          {!aOnVP && (
            <line x1={ax - 22} y1={ay} x2={bx + 26} y2={ay} stroke="#E2E8F0" strokeWidth={0.9} strokeDasharray="5 3" />
          )}
          {!bOnVP && (
            <line x1={ax - 22} y1={by} x2={bx + 26} y2={by} stroke="#E2E8F0" strokeWidth={0.9} strokeDasharray="5 3" />
          )}

          {/* Projectors a0a and b0b (vanish when A or B is on VP!) */}
          {isVis('projectors') && (
            <g>
              <line x1={ax} y1={ayP} x2={ax} y2={xyY} stroke="#94A3B8" strokeWidth={1} strokeDasharray="3 3" />
              {!aOnVP && (
                <line x1={ax} y1={xyY} x2={ax} y2={ay} stroke="#94A3B8" strokeWidth={1.1} strokeDasharray="3 3" />
              )}
              <circle cx={ax} cy={xyY} r={2.5} fill="#0F172A" />
              <text x={ax - 13} y={xyY + 12} className="fill-slate-700 font-mono text-[9.5px] font-semibold">
                {aOnVP ? 'a₀=a' : 'a₀'}
              </text>

              <line x1={bx} y1={byP} x2={bx} y2={xyY} stroke="#94A3B8" strokeWidth={1} strokeDasharray="3 3" />
              {!bOnVP && (
                <line x1={bx} y1={xyY} x2={bx} y2={by} stroke="#94A3B8" strokeWidth={1.1} strokeDasharray="3 3" />
              )}
              <circle cx={bx} cy={xyY} r={2.5} fill="#0F172A" />
              <text x={bx + 6} y={xyY + 12} className="fill-slate-700 font-mono text-[9.5px] font-semibold">
                {bOnVP ? 'b₀=b' : 'b₀'}
              </text>
            </g>
          )}

          {/* FVL (a'b') */}
          {isVis('fvl') && (
            <g>
              <line x1={ax} y1={ayP} x2={bx} y2={byP} stroke="#0284C7" strokeWidth={2.4} />
              <text x={(ax + bx) / 2 + 8} y={(ayP + byP) / 2 + 12} className="fill-sky-700 font-mono text-[9px] font-semibold">
                a&apos;b&apos; (FVL)
              </text>
            </g>
          )}

          {/* TVL (ab) */}
          {isVis('tvl') && (
            <g>
              <line x1={ax} y1={ay} x2={bx} y2={by} stroke="#059669" strokeWidth={2.4} />
              <text x={(ax + bx) / 2 + 10} y={(ay + by) / 2 - 6} className="fill-emerald-700 font-mono text-[9px] font-semibold">
                ab (TVL)
              </text>
            </g>
          )}

          {/* VP Data: A2B2, VT, φ (collapses edge when A or B is on VP!) */}
          {state.c3.showVPData && isVis('tl') && (
            <g>
              <polygon
                points={`${ax},${ayP} ${A2x},${A2y} ${B2x},${B2y} ${bx},${byP}`}
                fill="rgba(124, 58, 237, 0.06)"
                stroke="none"
              />
              {!aOnVP && (
                <>
                  <line x1={ax} y1={ayP} x2={A2x} y2={A2y} stroke="#7C3AED" strokeWidth={1.05} />
                  {renderRightAngle(ax, ayP, fvUx, fvUy, (A2x - ax) / a2Len, (A2y - ayP) / a2Len)}
                </>
              )}
              {!bOnVP && (
                <>
                  <line x1={bx} y1={byP} x2={B2x} y2={B2y} stroke="#7C3AED" strokeWidth={1.05} />
                  {renderRightAngle(bx, byP, -fvUx, -fvUy, (B2x - bx) / b2Len, (B2y - byP) / b2Len)}
                </>
              )}
              <line x1={A2x} y1={A2y} x2={B2x} y2={B2y} stroke="#7C3AED" strokeWidth={2.0} />
              <circle cx={A2x} cy={A2y} r={2.8} fill="#7C3AED" />
              <circle cx={B2x} cy={B2y} r={2.8} fill="#7C3AED" />
              <text x={A2x - 16} y={A2y - 4} className="fill-violet-700 font-mono text-[9.5px] font-semibold">
                {aOnVP ? "A₂=a'" : 'A₂'}
              </text>
              <text x={B2x + 6} y={B2y - 4} className="fill-violet-700 font-mono text-[9.5px] font-semibold">
                {bOnVP ? "B₂=b'" : 'B₂'}
              </text>
              <text x={(A2x + B2x) / 2 - 4} y={(A2y + B2y) / 2 - 7} textAnchor="middle" className="fill-violet-700 font-mono text-[9px] font-semibold">
                A₂B₂ (TL on VP)
              </text>
              {sol.vt && isVis('traces') && (() => {
                const vtx = sx(sol.vt.x);
                const vty = sy(sol.vt.y);
                const vx = sol.vX !== null ? sx(sol.vX) : vtx;
                const farFx = Math.hypot(bx - vtx, byP - vty) >= Math.hypot(ax - vtx, ayP - vty) ? bx : ax;
                const farFy = farFx === bx ? byP : ayP;
                const farTx = farFx === bx ? B2x : A2x;
                const farTy = farFx === bx ? B2y : A2y;
                return (
                  <g>
                    {!aOnVP && !bOnVP && (
                      <>
                        <line x1={ax} y1={ayP} x2={vtx} y2={vty} stroke="#93C5FD" strokeWidth={1.15} strokeDasharray="4 2" />
                        <line x1={A2x} y1={A2y} x2={vtx} y2={vty} stroke="#C4B5FD" strokeWidth={1.15} strokeDasharray="4 2" />
                      </>
                    )}
                    <line x1={vx} y1={xyY} x2={vtx} y2={vty} stroke="#7C3AED" strokeWidth={1.2} strokeDasharray="3 2" />
                    <circle cx={vtx} cy={vty} r={3.5} fill="#7C3AED" />
                    <text x={vtx - 6} y={vty - 7} textAnchor="end" className="fill-violet-700 font-mono text-[9.5px] font-semibold">
                      VT
                    </text>
                    {renderAcuteArc(vtx, vty, farFx, farFy, farTx, farTy, 24, '#7C3AED', `φ=${round1(sol.phi)}°`)}
                  </g>
                );
              })()}
            </g>
          )}

          {/* HP Data: A1B1, HT, θ */}
          {state.c3.showHPData && isVis('tl') && (
            <g>
              <polygon
                points={`${ax},${ay} ${A1x},${A1y} ${B1x},${B1y} ${bx},${by}`}
                fill="rgba(217, 119, 6, 0.06)"
                stroke="none"
              />
              {!aOnHP && (
                <>
                  <line x1={ax} y1={ay} x2={A1x} y2={A1y} stroke="#D97706" strokeWidth={1.05} />
                  {renderRightAngle(ax, ay, tvUx, tvUy, (A1x - ax) / a1Len, (A1y - ay) / a1Len)}
                </>
              )}
              {!bOnHP && (
                <>
                  <line x1={bx} y1={by} x2={B1x} y2={B1y} stroke="#D97706" strokeWidth={1.05} />
                  {renderRightAngle(bx, by, -tvUx, -tvUy, (B1x - bx) / b1Len, (B1y - by) / b1Len)}
                </>
              )}
              <line x1={A1x} y1={A1y} x2={B1x} y2={B1y} stroke="#D97706" strokeWidth={2.0} />
              <circle cx={A1x} cy={A1y} r={2.8} fill="#D97706" />
              <circle cx={B1x} cy={B1y} r={2.8} fill="#D97706" />
              <text x={A1x - 16} y={A1y + 12} className="fill-amber-700 font-mono text-[9.5px] font-semibold">A₁</text>
              <text x={B1x + 6} y={B1y + 10} className="fill-amber-700 font-mono text-[9.5px] font-semibold">B₁</text>
              <text x={(A1x + B1x) / 2} y={(A1y + B1y) / 2 + 13} textAnchor="middle" className="fill-amber-700 font-mono text-[9px] font-semibold">
                A₁B₁ (TL on HP)
              </text>
              {sol.ht && isVis('traces') && (() => {
                const htx = sx(sol.ht.x);
                const hty = sy(sol.ht.y);
                const hpx = sol.hPrimeX !== null ? sx(sol.hPrimeX) : htx;
                const farTx = Math.hypot(bx - htx, by - hty) >= Math.hypot(ax - htx, ay - hty) ? bx : ax;
                const farTy = farTx === bx ? by : ay;
                const farTLx = farTx === bx ? B1x : A1x;
                const farTLy = farTx === bx ? B1y : A1y;
                return (
                  <g>
                    {!aOnHP && !bOnHP && (
                      <>
                        <line x1={ax} y1={ay} x2={htx} y2={hty} stroke="#6EE7B7" strokeWidth={1.15} strokeDasharray="4 2" />
                        <line x1={A1x} y1={A1y} x2={htx} y2={hty} stroke="#FCD34D" strokeWidth={1.15} strokeDasharray="4 2" />
                      </>
                    )}
                    <line x1={hpx} y1={xyY} x2={htx} y2={hty} stroke="#DC2626" strokeWidth={1.2} strokeDasharray="3 2" />
                    <circle cx={hpx} cy={xyY} r={2.4} fill="#DC2626" />
                    <text x={hpx} y={xyY + 12} textAnchor="middle" className="fill-red-600 font-mono text-[9px] font-semibold">h&apos;</text>
                    <circle cx={htx} cy={hty} r={3.5} fill="#DC2626" />
                    <text x={htx - 6} y={hty - 6} textAnchor="end" className="fill-red-600 font-mono text-[9.5px] font-semibold">
                      HT
                    </text>
                    {renderAcuteArc(htx, hty, farTx, farTy, farTLx, farTLy, 24, '#D97706', `θ=${round1(sol.theta)}°`)}
                  </g>
                );
              })()}
            </g>
          )}

          {/* Endpoints */}
          {showAnyEndpoint && (
            <g>
              <circle cx={ax} cy={ayP} r={3.2} fill="#0284C7" />
              <text x={ax - 13} y={ayP + 3} className="fill-sky-700 font-mono text-[9.5px] font-semibold">a&apos;</text>
              <circle cx={bx} cy={byP} r={3.2} fill="#0284C7" />
              <text x={bx + 6} y={byP + 3} className="fill-sky-700 font-mono text-[9.5px] font-semibold">b&apos;</text>
              <circle cx={ax} cy={ay} r={3.2} fill="#059669" />
              {!aOnVP && (
                <text x={ax - 13} y={ay + 5} className="fill-emerald-700 font-mono text-[9.5px] font-semibold">a</text>
              )}
              <circle cx={bx} cy={by} r={3.2} fill="#059669" />
              {!bOnVP && (
                <text x={bx + 6} y={by + 5} className="fill-emerald-700 font-mono text-[9.5px] font-semibold">b</text>
              )}
            </g>
          )}

          {/* Bottom Rule Callout Banner */}
          <g transform="translate(0, 178)">
            <rect x={-295} y={-14} width={590} height={26} rx={6} fill="#F8FAFC" stroke="#CBD5E1" strokeWidth={0.9} />
            <text x={0} y={3} textAnchor="middle" className="fill-slate-800 font-mono text-[9.5px]">
              {aOnVP
                ? "A ON VP: a lies on xy → NO a₀a and NO a'A₂  (A₂ = a' = VT)"
                : bOnVP
                ? "B ON VP: b lies on xy → NO b₀b and NO b'B₂  (B₂ = b' = VT)"
                : "HP: A₁B₁ = TL, HT = A₁B₁∩ab, θ = ∠(ab, A₁B₁)  ·  VP: A₂B₂ = TL, VT = A₂B₂∩a'b', φ = ∠(A₂B₂, a'b')"}
            </text>
          </g>
          <text x={0} y={208} textAnchor="middle" className="fill-slate-500 font-mono text-[9.5px]">
            Try &quot;A on VP&quot; or &quot;B on VP&quot; presets (or drag dA / dB to 0 mm)
          </text>
        </g>
      );
    }

    // =========================================================================
    // QUESTION 1, QUESTION 2 & QUESTION 3: LINE AB PROJECTIONS & TRACES (HT, VT)
    // =========================================================================
    if (
      state.activeSimId === 'm1_qa1_line_traces' ||
      state.activeSimId === 'm1_qa2_line_traces' ||
      state.activeSimId === 'm1_qa3_line_views'
    ) {
      const isQA3 = state.activeSimId === 'm1_qa3_line_views';
      const qaTracesParams =
        state.activeSimId === 'm1_qa2_line_traces' ? state.m1qa2 : state.m1qa1;
      const sol = isQA3 ? solveModule1QA3(state.m1qa3) : solveModule1QA1(qaTracesParams);
      const showLoci = isQA3 ? state.m1qa3.showLoci : qaTracesParams.showLoci;
      const showTraces = isQA3 ? state.m1qa3.showTraces : qaTracesParams.showTraces;
      const hAVal = isQA3 ? state.m1qa3.hA : qaTracesParams.hA;
      const dAVal = isQA3 ? state.m1qa3.dA : qaTracesParams.dA;
      const hBVal = Math.round(sol.B3D.y * 10) / 10;
      const dBVal = Math.round(sol.B3D.z * 10) / 10;

      const scale = isQA3 ? 1.85 : 2.05;
      const sx = (x: number) => x * scale;
      const xyY = isQA3 ? -22 : -20;
      const sy = (y: number) => -y * scale + xyY;

      const ax = sx(sol.aPrime.x);
      const ayP = sy(sol.aPrime.y);
      const bxP = sx(sol.bPrime.x);
      const byP = sy(sol.bPrime.y);
      const b1xP = sx(sol.b1Prime.x);
      const b1yP = sy(sol.b1Prime.y);
      const b2xP = sx(sol.b2Prime.x);
      const b2yP = sy(sol.b2Prime.y);

      const ay = sy(sol.a.y);
      const bx = sx(sol.b.x);
      const by = sy(sol.b.y);
      const b1x = sx(sol.b1.x);
      const b1y = sy(sol.b1.y);
      const b2x = sx(sol.b2.x);
      const b2y = sy(sol.b2.y);

      const rFVL = Math.hypot(bxP - ax, byP - ayP);
      const rTVL = Math.hypot(bx - ax, by - ay);

      const xDim1 = Math.max(b1xP, b2xP, b2x, bxP, bx) + 18;
      const xDim2 = xDim1 + 28;
      const rightEdge = xDim2 + 16;

      // Aligned dimension helper
      const renderAlignedDim = (
        x1: number,
        y1: number,
        x2: number,
        y2: number,
        offsetPx: number,
        label: string,
        color = '#334155'
      ) => {
        const dx = x2 - x1;
        const dy = y2 - y1;
        const lenPx = Math.max(1, Math.hypot(dx, dy));
        // Positive offset pushes to the up-left of an up-right line, or down-left of a down-right line when inverted
        const nx = dy / lenPx;
        const ny = -dx / lenPx;
        const ext = Math.abs(offsetPx) + 5;
        const sign = offsetPx >= 0 ? 1 : -1;
        const ox1 = x1 + nx * offsetPx;
        const oy1 = y1 + ny * offsetPx;
        const ox2 = x2 + nx * offsetPx;
        const oy2 = y2 + ny * offsetPx;
        const midX = (ox1 + ox2) / 2 + nx * sign * 7;
        const midY = (oy1 + oy2) / 2 + ny * sign * 7;
        const rotDeg = (Math.atan2(dy, dx) * 180) / Math.PI;
        return (
          <g>
            <line
              x1={x1 + nx * sign * 4}
              y1={y1 + ny * sign * 4}
              x2={x1 + nx * sign * ext}
              y2={y1 + ny * sign * ext}
              stroke="#64748B"
              strokeWidth={0.8}
            />
            <line
              x1={x2 + nx * sign * 4}
              y1={y2 + ny * sign * 4}
              x2={x2 + nx * sign * ext}
              y2={y2 + ny * sign * ext}
              stroke="#64748B"
              strokeWidth={0.8}
            />
            <line
              x1={ox1}
              y1={oy1}
              x2={ox2}
              y2={oy2}
              stroke={color}
              strokeWidth={0.95}
              markerStart="url(#egDimArrowStart)"
              markerEnd="url(#egDimArrowEnd)"
            />
            <text
              x={midX}
              y={midY}
              textAnchor="middle"
              transform={`rotate(${rotDeg} ${midX} ${midY})`}
              className="fill-slate-800 font-mono text-[10px] font-semibold tabular-nums"
            >
              {label}
            </text>
          </g>
        );
      };

      // Angle arc geometry (θ, α at a'; φ, β at a)
      const thRad = (sol.theta * Math.PI) / 180;
      const alRad = (sol.alpha * Math.PI) / 180;
      const phRad = (sol.phi * Math.PI) / 180;
      const beRad = (sol.beta * Math.PI) / 180;
      const rTh = 26;
      const rAl = 44;
      const rPh = 26;
      const rBe = 44;

      const showAnyEndpointA =
        isVis('projectors') || isVis('tl') || isVis('fvl') || isVis('tvl') || isVis('traces');

      return (
        <g>
          {/* XY Reference Line (always visible) */}
          <line x1={-310} y1={xyY} x2={310} y2={xyY} stroke="#0F172A" strokeWidth={1.6} />
          <text x={-324} y={xyY + 4} className="fill-slate-900 font-mono text-[11px] font-semibold">X</text>
          <text x={315} y={xyY + 4} className="fill-slate-900 font-mono text-[11px] font-semibold">Y</text>
          <text x={-305} y={xyY - 10} className="fill-sky-700 font-mono text-[10px]">VP</text>
          <text x={-305} y={xyY + 18} className="fill-emerald-700 font-mono text-[10px]">HP</text>

          {/* 4 Locus Lines + Right-Side Vertical Dimension Arrows (always visible when showLoci is true) */}
          {showLoci && (
            <g>
              {hAVal > 0.5 && (
                <line x1={ax} y1={ayP} x2={rightEdge} y2={ayP} stroke="#CBD5E1" strokeWidth={1} strokeDasharray="6 3" />
              )}
              <text
                x={rightEdge + 6}
                y={hAVal <= 0.5 ? xyY - 6 : ayP + 3}
                className="fill-slate-500 font-mono text-[9px]"
              >
                {hAVal <= 0.5 ? "locus of a' FV (on XY)" : "locus of a' FV"}
              </text>

              <line x1={ax - 25} y1={byP} x2={rightEdge} y2={byP} stroke="#94A3B8" strokeWidth={1} strokeDasharray="8 3 2 3" />
              <text x={rightEdge + 6} y={byP + 3} className="fill-slate-600 font-mono text-[9px]">locus of b&apos; FV</text>

              <line x1={ax} y1={ay} x2={rightEdge} y2={ay} stroke="#CBD5E1" strokeWidth={1} strokeDasharray="6 3" />
              <text x={rightEdge + 6} y={ay + 3} className="fill-slate-500 font-mono text-[9px]">locus of a TV</text>

              <line x1={ax - 25} y1={by} x2={rightEdge} y2={by} stroke="#94A3B8" strokeWidth={1} strokeDasharray="8 3 2 3" />
              <text x={rightEdge + 6} y={by + 3} className="fill-slate-600 font-mono text-[9px]">locus of b TV</text>

              {/* Vertical dimension arrows on the right */}
              {hAVal > 1 && (
                <g>
                  <line
                    x1={xDim1}
                    y1={xyY}
                    x2={xDim1}
                    y2={ayP}
                    stroke="#475569"
                    strokeWidth={0.95}
                    markerStart="url(#egDimArrowStart)"
                    markerEnd="url(#egDimArrowEnd)"
                  />
                  <text x={xDim1 + 4} y={(xyY + ayP) / 2 + 3} className="fill-slate-700 font-mono text-[9px] tabular-nums">
                    {round1(hAVal)}
                  </text>
                </g>
              )}

              {!isQA3 && (
                <g>
                  <line
                    x1={xDim2}
                    y1={xyY}
                    x2={xDim2}
                    y2={byP}
                    stroke="#475569"
                    strokeWidth={0.95}
                    markerStart="url(#egDimArrowStart)"
                    markerEnd="url(#egDimArrowEnd)"
                  />
                  <text x={xDim2 + 4} y={(xyY + byP) / 2 + 3} className="fill-slate-700 font-mono text-[9px] tabular-nums">
                    {round1(hBVal)}
                  </text>
                </g>
              )}

              {dAVal > 1 && (
                <g>
                  <line
                    x1={xDim1}
                    y1={xyY}
                    x2={xDim1}
                    y2={ay}
                    stroke="#475569"
                    strokeWidth={0.95}
                    markerStart="url(#egDimArrowStart)"
                    markerEnd="url(#egDimArrowEnd)"
                  />
                  <text x={xDim1 + 4} y={(xyY + ay) / 2 + 3} className="fill-slate-700 font-mono text-[9px] tabular-nums">
                    {round1(dAVal)}
                  </text>
                </g>
              )}

              {!isQA3 && (
                <g>
                  <line
                    x1={xDim2}
                    y1={xyY}
                    x2={xDim2}
                    y2={by}
                    stroke="#475569"
                    strokeWidth={0.95}
                    markerStart="url(#egDimArrowStart)"
                    markerEnd="url(#egDimArrowEnd)"
                  />
                  <text x={xDim2 + 4} y={(xyY + by) / 2 + 3} className="fill-slate-700 font-mono text-[9px] tabular-nums">
                    {round1(dBVal)}
                  </text>
                </g>
              )}
            </g>
          )}

          {/* Step 1: End A, Projector a0 */}
          {isVis('projectors') && (
            <g>
              <line x1={ax} y1={ayP} x2={ax} y2={ay} stroke="#94A3B8" strokeWidth={1} strokeDasharray="3 3" />
              <circle cx={ax} cy={xyY} r={2.5} fill="#0F172A" />
              {hAVal > 1 && (
                <text x={ax - 15} y={xyY - 5} className="fill-slate-700 font-mono text-[10px] font-semibold">a₀</text>
              )}
            </g>
          )}
          {showAnyEndpointA && (
            <g>
              <circle cx={ax} cy={ayP} r={3.4} fill="#0284C7" />
              <text x={ax - 14} y={ayP - 5} className="fill-sky-700 font-mono text-[11px] font-semibold">a&apos;</text>
              <circle cx={ax} cy={ay} r={3.4} fill="#059669" />
              <text x={ax - 14} y={ay + 12} className="fill-emerald-700 font-mono text-[11px] font-semibold">a</text>
            </g>
          )}

          {/* Step 2: TL = a'b1' & TVL = ab1 */}
          {activeStep >= 2 && (
            <g>
              {isVis('tl') && (
                <g>
                  <line x1={ax} y1={ayP} x2={b1xP} y2={b1yP} stroke="#D97706" strokeWidth={1.65} strokeDasharray="5 3" />
                  <circle cx={b1xP} cy={b1yP} r={3} fill="#D97706" />
                  <text x={b1xP + 5} y={b1yP - 5} className="fill-amber-700 font-mono text-[10px] font-semibold">
                    b₁&apos;
                  </text>
                  <text
                    x={(ax + b1xP) / 2 + 12}
                    y={(ayP + b1yP) / 2 + 11}
                    className="fill-amber-700 font-mono text-[9px] font-semibold"
                  >
                    TL
                  </text>
                  <line x1={b1xP} y1={b1yP} x2={b1x} y2={b1y} stroke="#94A3B8" strokeWidth={0.9} strokeDasharray="3 3" />

                  {/* Aligned True Length dimension bar above a'b1' */}
                  {renderAlignedDim(
                    ax,
                    ayP,
                    b1xP,
                    b1yP,
                    isQA3 ? 62 : 36,
                    `${round1(sol.effectiveTL)}`
                  )}

                  {/* Angle arc for θ */}
                  {sol.theta > 1 && (
                    <g>
                      <path
                        d={`M ${ax + rTh} ${ayP} A ${rTh} ${rTh} 0 0 0 ${ax + rTh * Math.cos(thRad)} ${ayP - rTh * Math.sin(thRad)}`}
                        fill="none"
                        stroke="#D97706"
                        strokeWidth={1.1}
                      />
                      <text
                        x={ax + (rTh + 6) * Math.cos(thRad / 2)}
                        y={ayP - (rTh + 6) * Math.sin(thRad / 2) + 3}
                        className="fill-amber-700 font-mono text-[10px] font-semibold"
                      >
                        θ
                      </text>
                    </g>
                  )}
                </g>
              )}
              {isVis('tvl') && (
                <g>
                  <line x1={ax} y1={ay} x2={b1x} y2={b1y} stroke="#10B981" strokeWidth={1.1} strokeDasharray="3 2" />
                  <circle cx={b1x} cy={b1y} r={2.6} fill="#059669" />
                  <text x={b1x + 5} y={b1y + 11} className="fill-emerald-700 font-mono text-[10px]">b₁</text>
                </g>
              )}
            </g>
          )}

          {/* Step 3: TL = ab2 & FVL = a'b2' */}
          {activeStep >= 3 && (
            <g>
              {isVis('tl') && (
                <g>
                  <line x1={ax} y1={ay} x2={b2x} y2={b2y} stroke="#D97706" strokeWidth={1.65} strokeDasharray="5 3" />
                  <circle cx={b2x} cy={b2y} r={3} fill="#D97706" />
                  <text x={b2x + 5} y={b2y + 12} className="fill-amber-700 font-mono text-[10px] font-semibold">
                    b₂
                  </text>
                  <text
                    x={(ax + b2x) / 2 + 12}
                    y={(ay + b2y) / 2 - 4}
                    className="fill-amber-700 font-mono text-[9px] font-semibold"
                  >
                    TL
                  </text>
                  <line x1={b2x} y1={b2y} x2={b2xP} y2={b2yP} stroke="#94A3B8" strokeWidth={0.9} strokeDasharray="3 3" />

                  {/* Angle arc for φ */}
                  {sol.phi > 1 && (
                    <g>
                      <path
                        d={`M ${ax + rPh} ${ay} A ${rPh} ${rPh} 0 0 1 ${ax + rPh * Math.cos(phRad)} ${ay + rPh * Math.sin(phRad)}`}
                        fill="none"
                        stroke="#D97706"
                        strokeWidth={1.1}
                      />
                      <text
                        x={ax + (rPh + 6) * Math.cos(phRad / 2)}
                        y={ay + (rPh + 6) * Math.sin(phRad / 2) + 4}
                        className="fill-amber-700 font-mono text-[10px] font-semibold"
                      >
                        φ
                      </text>
                    </g>
                  )}
                </g>
              )}
              {isVis('fvl') && (
                <g>
                  <line x1={ax} y1={ayP} x2={b2xP} y2={b2yP} stroke="#0284C7" strokeWidth={1.1} strokeDasharray="3 2" />
                  <circle cx={b2xP} cy={b2yP} r={2.6} fill="#0284C7" />
                  <text x={b2xP + 4} y={hAVal <= 0.5 ? b2yP - 6 : b2yP + 11} className="fill-sky-700 font-mono text-[10px]">
                    b₂&apos;
                  </text>
                </g>
              )}
            </g>
          )}

          {/* Step 4: Swing arcs and draw FVL (a'b') & TVL (ab) */}
          {activeStep >= 4 && (
            <g>
              {isVis('tvl') && (
                <g>
                  <path
                    d={`M ${b1x} ${b1y} A ${rTVL} ${rTVL} 0 0 1 ${bx} ${by}`}
                    fill="none"
                    stroke="#059669"
                    strokeWidth={1.1}
                    strokeDasharray="3 2"
                  />
                  <line x1={ax} y1={ay} x2={bx} y2={by} stroke="#059669" strokeWidth={2.4} />
                  <circle cx={bx} cy={by} r={3.5} fill="#059669" />
                  <text x={bx - 8} y={by + 14} textAnchor="middle" className="fill-emerald-700 font-mono text-[11px] font-semibold">
                    b
                  </text>
                  <text
                    x={(ax + bx) / 2 - 14}
                    y={(ay + by) / 2 + 12}
                    className="fill-emerald-700 font-mono text-[9px] font-semibold"
                  >
                    TVL
                  </text>

                  {/* Aligned TVL dimension bar for Q3 */}
                  {isQA3 &&
                    renderAlignedDim(ax, ay, bx, by, -22, `${round1(sol.tvLength)}`, '#047857')}

                  {/* Angle arc for β */}
                  {sol.beta > 1 && (
                    <g>
                      <path
                        d={`M ${ax + rBe} ${ay} A ${rBe} ${rBe} 0 0 1 ${ax + rBe * Math.cos(beRad)} ${ay + rBe * Math.sin(beRad)}`}
                        fill="none"
                        stroke="#059669"
                        strokeWidth={1.1}
                      />
                      <text
                        x={ax + (rBe + 7) * Math.cos(beRad / 2)}
                        y={ay + (rBe + 7) * Math.sin(beRad / 2) + 4}
                        className="fill-emerald-700 font-mono text-[10px] font-semibold"
                      >
                        β
                      </text>
                    </g>
                  )}
                </g>
              )}

              {isVis('fvl') && (
                <g>
                  <path
                    d={`M ${b2xP} ${b2yP} A ${rFVL} ${rFVL} 0 0 0 ${bxP} ${byP}`}
                    fill="none"
                    stroke="#0284C7"
                    strokeWidth={1.1}
                    strokeDasharray="3 2"
                  />
                  <line x1={ax} y1={ayP} x2={bxP} y2={byP} stroke="#0284C7" strokeWidth={2.4} />
                  <circle cx={bxP} cy={byP} r={3.5} fill="#0284C7" />
                  <text x={bxP} y={byP - 8} textAnchor="middle" className="fill-sky-700 font-mono text-[11px] font-semibold">
                    b&apos;
                  </text>
                  <text
                    x={(ax + bxP) / 2 - 14}
                    y={(ayP + byP) / 2 - 6}
                    className="fill-sky-700 font-mono text-[9px] font-semibold"
                  >
                    FVL
                  </text>

                  {/* Aligned FVL dimension bar for Q3 */}
                  {isQA3 &&
                    renderAlignedDim(ax, ayP, bxP, byP, 20, `${round1(sol.fvLength)}`, '#0369A1')}

                  {/* Angle arc for α */}
                  {sol.alpha > 1 && (
                    <g>
                      <path
                        d={`M ${ax + rAl} ${ayP} A ${rAl} ${rAl} 0 0 0 ${ax + rAl * Math.cos(alRad)} ${ayP - rAl * Math.sin(alRad)}`}
                        fill="none"
                        stroke="#0284C7"
                        strokeWidth={1.1}
                      />
                      <text
                        x={ax + (rAl + 7) * Math.cos(alRad / 2)}
                        y={ayP - (rAl + 7) * Math.sin(alRad / 2) + 3}
                        className="fill-sky-700 font-mono text-[10px] font-semibold"
                      >
                        α
                      </text>
                    </g>
                  )}
                </g>
              )}

              {isVis('projectors') && (
                <g>
                  <line x1={bxP} y1={byP} x2={bx} y2={by} stroke="#64748B" strokeWidth={1} strokeDasharray="3 3" />
                  <circle cx={bx} cy={xyY} r={2.5} fill="#0F172A" />
                  <text x={bx + 5} y={xyY - 5} className="fill-slate-700 font-mono text-[10px] font-semibold">b₀</text>
                </g>
              )}
            </g>
          )}

          {/* Step 5: Extend FV & TV backwards to locate HT and VT */}
          {activeStep >= 5 && showTraces && isVis('traces') && (
            <g>
              {sol.ht && sol.hPrimeX !== null && (() => {
                const htx = sx(sol.ht.x);
                const hty = sy(sol.ht.y);
                const hpx = sx(sol.hPrimeX);
                const coincidesWithA = Math.abs(hpx - ax) < 1.5;
                const tdx = htx - ax;
                const tdy = hty - ay;
                const tlen = Math.hypot(tdx, tdy);
                const extX = tlen > 1 ? htx + (tdx / tlen) * 20 : htx;
                const extY = tlen > 1 ? hty + (tdy / tlen) * 20 : hty;
                return (
                  <g>
                    {!coincidesWithA && (
                      <line x1={ax} y1={ayP} x2={hpx} y2={xyY} stroke="#93C5FD" strokeWidth={1.3} strokeDasharray="4 2" />
                    )}
                    {tlen > 1 && (
                      <line x1={ax} y1={ay} x2={extX} y2={extY} stroke="#6EE7B7" strokeWidth={1.3} strokeDasharray="4 2" />
                    )}
                    <line x1={hpx} y1={xyY} x2={htx} y2={hty} stroke="#DC2626" strokeWidth={1.4} />
                    <circle cx={hpx} cy={xyY} r={2.8} fill="#DC2626" />
                    <text
                      x={coincidesWithA ? hpx + 5 : hpx - 6}
                      y={coincidesWithA ? xyY - 6 : xyY + 13}
                      className="fill-red-600 font-mono text-[10px] font-semibold"
                    >
                      h&apos;
                    </text>
                    <circle cx={htx} cy={hty} r={3.6} fill="#DC2626" />
                    <text
                      x={coincidesWithA ? htx + 6 : htx - 6}
                      y={coincidesWithA ? hty + 13 : hty - 6}
                      textAnchor={coincidesWithA ? 'start' : 'end'}
                      className="fill-red-600 font-mono text-[10px] font-semibold"
                    >
                      HT ({round1(sol.hPrimeHTDist ?? 0)} mm)
                    </text>
                  </g>
                );
              })()}

              {sol.vt && sol.vX !== null && (() => {
                const vx = sx(sol.vX);
                const vtx = sx(sol.vt.x);
                const vty = sy(sol.vt.y);
                const vtBelowXY = sol.vt.y < -0.1;
                return (
                  <g>
                    <line x1={ax} y1={ay} x2={vx} y2={xyY} stroke="#6EE7B7" strokeWidth={1.3} strokeDasharray="4 2" />
                    <line x1={ax} y1={ayP} x2={vtx} y2={vty} stroke="#93C5FD" strokeWidth={1.3} strokeDasharray="4 2" />
                    <line x1={vx} y1={xyY} x2={vtx} y2={vty} stroke="#7C3AED" strokeWidth={1.4} />
                    <circle cx={vx} cy={xyY} r={2.8} fill="#7C3AED" />
                    <text
                      x={vx - 5}
                      y={vtBelowXY ? xyY - 6 : xyY + 13}
                      textAnchor="end"
                      className="fill-violet-700 font-mono text-[10px] font-semibold"
                    >
                      v
                    </text>
                    <circle cx={vtx} cy={vty} r={3.6} fill="#7C3AED" />
                    <text
                      x={vtBelowXY ? vtx - 7 : vtx + 2}
                      y={vtBelowXY ? vty + 11 : vty - 8}
                      textAnchor={vtBelowXY ? 'end' : 'middle'}
                      className="fill-violet-700 font-mono text-[10px] font-semibold"
                    >
                      VT ({round1(sol.vVTDist ?? 0)} mm)
                    </text>
                  </g>
                );
              })()}
            </g>
          )}

          {/* Sheet Scale Note */}
          <text x={0} y={195} textAnchor="middle" className="fill-slate-500 font-mono text-[10px]">
            ALL DIMENSIONS ARE IN mm · SCALE = 1:1
          </text>
        </g>
      );
    }

    // =========================================================================
    // QUESTION 4: LINE MN (FVL=70, m0n0=60)
    // =========================================================================
    if (state.activeSimId === 'm1_qa4_line_mn') {
      const sol = solveModule1QA4(state.m1qa4);
      const scale = 2.0;
      const sx = (x: number) => x * scale;
      const xyY = 12;
      const sy = (y: number) => -y * scale + xyY;

      const mx = sx(sol.aPrime.x);
      const myP = sy(sol.aPrime.y);
      const nxP = sx(sol.bPrime.x);
      const nyP = sy(sol.bPrime.y);
      const n1xP = sx(sol.b1Prime.x);
      const n1yP = sy(sol.b1Prime.y);
      const n2xP = sx(sol.b2Prime.x);
      const n2yP = sy(sol.b2Prime.y);

      const my = sy(sol.a.y);
      const nx = sx(sol.b.x);
      const ny = sy(sol.b.y);
      const n1x = sx(sol.b1.x);
      const n1y = sy(sol.b1.y);
      const n2x = sx(sol.b2.x);
      const n2y = sy(sol.b2.y);

      const rTVL = Math.hypot(nx - mx, ny - my);
      const xDim1 = Math.max(n1xP, n2xP, n2x, nxP, nx) + 22;
      const xDim2 = xDim1 + 30;
      const rightEdge = xDim2 + 16;

      // Aligned dimension helper for FVL = 70 above m'n'
      const renderAlignedDim = (
        x1: number,
        y1: number,
        x2: number,
        y2: number,
        offsetPx: number,
        label: string,
        color = '#334155'
      ) => {
        const dx = x2 - x1;
        const dy = y2 - y1;
        const lenPx = Math.max(1, Math.hypot(dx, dy));
        const nxVec = dy / lenPx;
        const nyVec = -dx / lenPx;
        const ext = Math.abs(offsetPx) + 5;
        const sign = offsetPx >= 0 ? 1 : -1;
        const ox1 = x1 + nxVec * offsetPx;
        const oy1 = y1 + nyVec * offsetPx;
        const ox2 = x2 + nxVec * offsetPx;
        const oy2 = y2 + nyVec * offsetPx;
        const midX = (ox1 + ox2) / 2 + nxVec * sign * 7;
        const midY = (oy1 + oy2) / 2 + nyVec * sign * 7;
        const rotDeg = (Math.atan2(dy, dx) * 180) / Math.PI;
        return (
          <g>
            <line
              x1={x1 + nxVec * sign * 4}
              y1={y1 + nyVec * sign * 4}
              x2={x1 + nxVec * sign * ext}
              y2={y1 + nyVec * sign * ext}
              stroke="#64748B"
              strokeWidth={0.8}
            />
            <line
              x1={x2 + nxVec * sign * 4}
              y1={y2 + nyVec * sign * 4}
              x2={x2 + nxVec * sign * ext}
              y2={y2 + nyVec * sign * ext}
              stroke="#64748B"
              strokeWidth={0.8}
            />
            <line
              x1={ox1}
              y1={oy1}
              x2={ox2}
              y2={oy2}
              stroke={color}
              strokeWidth={0.95}
              markerStart="url(#egDimArrowStart)"
              markerEnd="url(#egDimArrowEnd)"
            />
            <text
              x={midX}
              y={midY}
              textAnchor="middle"
              transform={`rotate(${rotDeg} ${midX} ${midY})`}
              className="fill-slate-800 font-mono text-[10px] font-semibold tabular-nums"
            >
              {label}
            </text>
          </g>
        );
      };

      const thRad = (sol.theta * Math.PI) / 180;
      const alRad = (sol.alpha * Math.PI) / 180;
      const phRad = (sol.phi * Math.PI) / 180;
      const beRad = (sol.beta * Math.PI) / 180;
      const rTh = 26;
      const rAl = 44;
      const rPh = 26;
      const rBe = 44;

      const showAnyEndpointM =
        isVis('projectors') || isVis('tl') || isVis('fvl') || isVis('tvl');

      return (
        <g>
          {/* XY Reference Line (always visible) */}
          <line x1={-310} y1={xyY} x2={310} y2={xyY} stroke="#0F172A" strokeWidth={1.6} />
          <text x={-324} y={xyY + 4} className="fill-slate-900 font-mono text-[11px] font-semibold">X</text>
          <text x={315} y={xyY + 4} className="fill-slate-900 font-mono text-[11px] font-semibold">Y</text>
          <text x={-305} y={xyY - 10} className="fill-sky-700 font-mono text-[10px]">VP</text>
          <text x={-305} y={xyY + 18} className="fill-emerald-700 font-mono text-[10px]">HP</text>

          {/* 4 Horizontal Locus Lines + Right-Side Vertical Dimensions (always visible when loci on) */}
          {state.m1qa4.showLoci && (
            <g>
              <line x1={mx} y1={myP} x2={rightEdge} y2={myP} stroke="#CBD5E1" strokeWidth={1} strokeDasharray="6 3" />
              <text x={rightEdge + 6} y={myP + 3} className="fill-slate-500 font-mono text-[9px]">locus of m&apos; FV</text>

              <line x1={mx - 20} y1={nyP} x2={rightEdge} y2={nyP} stroke="#94A3B8" strokeWidth={1} strokeDasharray="8 3 2 3" />
              <text x={rightEdge + 6} y={nyP + 3} className="fill-slate-600 font-mono text-[9px]">locus of n&apos; FV</text>

              <line x1={mx} y1={my} x2={rightEdge} y2={my} stroke="#CBD5E1" strokeWidth={1} strokeDasharray="6 3" />
              <text x={rightEdge + 6} y={my + 3} className="fill-slate-500 font-mono text-[9px]">locus of m TV</text>

              <line x1={mx - 20} y1={ny} x2={rightEdge} y2={ny} stroke="#94A3B8" strokeWidth={1} strokeDasharray="8 3 2 3" />
              <text x={rightEdge + 6} y={ny + 3} className="fill-slate-600 font-mono text-[9px]">locus of n TV</text>

              {/* Vertical dimension arrows: 15 (m'), 10 (m), 50 (n) */}
              <g>
                <line
                  x1={xDim1}
                  y1={xyY}
                  x2={xDim1}
                  y2={myP}
                  stroke="#475569"
                  strokeWidth={0.95}
                  markerStart="url(#egDimArrowStart)"
                  markerEnd="url(#egDimArrowEnd)"
                />
                <text x={xDim1 + 4} y={(xyY + myP) / 2 + 3} className="fill-slate-700 font-mono text-[9px] tabular-nums">
                  {round1(state.m1qa4.hM)}
                </text>
              </g>
              <g>
                <line
                  x1={xDim1}
                  y1={xyY}
                  x2={xDim1}
                  y2={my}
                  stroke="#475569"
                  strokeWidth={0.95}
                  markerStart="url(#egDimArrowStart)"
                  markerEnd="url(#egDimArrowEnd)"
                />
                <text x={xDim1 + 4} y={(xyY + my) / 2 + 3} className="fill-slate-700 font-mono text-[9px] tabular-nums">
                  {round1(state.m1qa4.dM)}
                </text>
              </g>
              <g>
                <line
                  x1={xDim2}
                  y1={xyY}
                  x2={xDim2}
                  y2={ny}
                  stroke="#475569"
                  strokeWidth={0.95}
                  markerStart="url(#egDimArrowStart)"
                  markerEnd="url(#egDimArrowEnd)"
                />
                <text x={xDim2 + 4} y={(xyY + ny) / 2 + 3} className="fill-slate-700 font-mono text-[9px] tabular-nums">
                  {round1(state.m1qa4.dN)}
                </text>
              </g>
            </g>
          )}

          {/* Step 1: End M & projector m0 */}
          {isVis('projectors') && (
            <g>
              <line x1={mx} y1={myP} x2={mx} y2={my} stroke="#94A3B8" strokeWidth={1} strokeDasharray="3 3" />
              <circle cx={mx} cy={xyY} r={2.5} fill="#0F172A" />
              <text x={mx - 15} y={xyY - 5} className="fill-slate-700 font-mono text-[10px] font-semibold">m₀</text>
            </g>
          )}
          {showAnyEndpointM && (
            <g>
              <circle cx={mx} cy={myP} r={3.4} fill="#0284C7" />
              <text x={mx - 15} y={myP - 5} className="fill-sky-700 font-mono text-[11px] font-semibold">m&apos;</text>
              <circle cx={mx} cy={my} r={3.4} fill="#059669" />
              <text x={mx - 15} y={my + 13} className="fill-emerald-700 font-mono text-[11px] font-semibold">m</text>
            </g>
          )}

          {/* Step 2: End projector n0 (m0n0 = 60) & TVL (mn) */}
          {activeStep >= 2 && (
            <g>
              {isVis('projectors') && (
                <g>
                  <line x1={nx} y1={nyP} x2={nx} y2={ny} stroke="#64748B" strokeWidth={1} strokeDasharray="3 3" />
                  <circle cx={nx} cy={xyY} r={2.5} fill="#0F172A" />
                  <text x={nx + 6} y={xyY + 13} className="fill-slate-700 font-mono text-[10px] font-semibold">n₀</text>
                  {/* Horizontal m0n0 = 60 dimension arrow */}
                  <line
                    x1={mx + 2}
                    y1={xyY - 12}
                    x2={nx - 2}
                    y2={xyY - 12}
                    stroke="#334155"
                    strokeWidth={0.95}
                    markerStart="url(#egDimArrowStart)"
                    markerEnd="url(#egDimArrowEnd)"
                  />
                  <text
                    x={(mx + nx) / 2}
                    y={xyY - 16}
                    textAnchor="middle"
                    className="fill-slate-900 font-mono text-[10px] font-semibold tabular-nums"
                  >
                    {round1(sol.a0b0)}
                  </text>
                </g>
              )}

              {isVis('tvl') && (
                <g>
                  <line x1={mx} y1={my} x2={nx} y2={ny} stroke="#059669" strokeWidth={2.4} />
                  <circle cx={nx} cy={ny} r={3.5} fill="#059669" />
                  <text x={nx - 8} y={ny + 14} textAnchor="middle" className="fill-emerald-700 font-mono text-[11px] font-semibold">n</text>
                  <text
                    x={(mx + nx) / 2 - 14}
                    y={(my + ny) / 2 + 12}
                    className="fill-emerald-700 font-mono text-[9px] font-semibold"
                  >
                    TVL
                  </text>
                  {sol.beta > 1 && (
                    <g>
                      <path
                        d={`M ${mx + rBe} ${my} A ${rBe} ${rBe} 0 0 1 ${mx + rBe * Math.cos(beRad)} ${my + rBe * Math.sin(beRad)}`}
                        fill="none"
                        stroke="#059669"
                        strokeWidth={1.1}
                      />
                      <text
                        x={mx + (rBe + 7) * Math.cos(beRad / 2)}
                        y={my + (rBe + 7) * Math.sin(beRad / 2) + 4}
                        className="fill-emerald-700 font-mono text-[10px] font-semibold"
                      >
                        β
                      </text>
                    </g>
                  )}
                </g>
              )}
            </g>
          )}

          {/* Step 3: Cut FVL = m'n' = 70 on projector n0 & mark n2' */}
          {activeStep >= 3 && isVis('fvl') && (
            <g>
              <line x1={mx} y1={myP} x2={nxP} y2={nyP} stroke="#0284C7" strokeWidth={2.4} />
              <circle cx={nxP} cy={nyP} r={3.5} fill="#0284C7" />
              <text x={nxP - 6} y={nyP - 8} textAnchor="middle" className="fill-sky-700 font-mono text-[11px] font-semibold">
                n&apos;
              </text>
              <text
                x={(mx + nxP) / 2 - 14}
                y={(myP + nyP) / 2 - 6}
                className="fill-sky-700 font-mono text-[9px] font-semibold"
              >
                FVL
              </text>
              {renderAlignedDim(mx, myP, nxP, nyP, 36, `${round1(sol.fvLength)}`, '#0369A1')}
              <line x1={mx} y1={myP} x2={n2xP} y2={n2yP} stroke="#0284C7" strokeWidth={1.1} strokeDasharray="3 2" />
              <circle cx={n2xP} cy={n2yP} r={2.6} fill="#0284C7" />
              <text x={n2xP + 4} y={n2yP - 5} className="fill-sky-700 font-mono text-[10px]">n₂&apos;</text>
              {sol.alpha > 1 && (
                <g>
                  <path
                    d={`M ${mx + rAl} ${myP} A ${rAl} ${rAl} 0 0 0 ${mx + rAl * Math.cos(alRad)} ${myP - rAl * Math.sin(alRad)}`}
                    fill="none"
                    stroke="#0284C7"
                    strokeWidth={1.1}
                  />
                  <text
                    x={mx + (rAl + 7) * Math.cos(alRad / 2)}
                    y={myP - (rAl + 7) * Math.sin(alRad / 2) + 3}
                    className="fill-sky-700 font-mono text-[10px] font-semibold"
                  >
                    α
                  </text>
                </g>
              )}
            </g>
          )}

          {/* Step 4: Project n2' down to locus of n TV -> TL = mn2 & phi */}
          {activeStep >= 4 && isVis('tl') && (
            <g>
              <line x1={n2xP} y1={n2yP} x2={n2x} y2={n2y} stroke="#94A3B8" strokeWidth={0.9} strokeDasharray="3 3" />
              <line x1={mx} y1={my} x2={n2x} y2={n2y} stroke="#D97706" strokeWidth={1.65} strokeDasharray="5 3" />
              <circle cx={n2x} cy={n2y} r={3} fill="#D97706" />
              <text x={n2x + 5} y={n2y + 12} className="fill-amber-700 font-mono text-[10px] font-semibold">n₂</text>
              <text
                x={(mx + n2x) / 2 + 12}
                y={(my + n2y) / 2 - 4}
                className="fill-amber-700 font-mono text-[9px] font-semibold"
              >
                TL
              </text>
              {sol.phi > 1 && (
                <g>
                  <path
                    d={`M ${mx + rPh} ${my} A ${rPh} ${rPh} 0 0 1 ${mx + rPh * Math.cos(phRad)} ${my + rPh * Math.sin(phRad)}`}
                    fill="none"
                    stroke="#D97706"
                    strokeWidth={1.1}
                  />
                  <text
                    x={mx + (rPh + 6) * Math.cos(phRad / 2)}
                    y={my + (rPh + 6) * Math.sin(phRad / 2) + 4}
                    className="fill-amber-700 font-mono text-[10px] font-semibold"
                  >
                    φ
                  </text>
                </g>
              )}
            </g>
          )}

          {/* Step 5: TL = m'n1', theta & check arc n1 -> n */}
          {activeStep >= 5 && (
            <g>
              {isVis('tl') && (
                <g>
                  <line x1={mx} y1={myP} x2={n1xP} y2={n1yP} stroke="#D97706" strokeWidth={1.65} strokeDasharray="5 3" />
                  <circle cx={n1xP} cy={n1yP} r={3} fill="#D97706" />
                  <text x={n1xP + 5} y={n1yP - 5} className="fill-amber-700 font-mono text-[10px] font-semibold">n₁&apos;</text>
                  <text
                    x={(mx + n1xP) / 2 + 12}
                    y={(myP + n1yP) / 2 + 11}
                    className="fill-amber-700 font-mono text-[9px] font-semibold"
                  >
                    TL
                  </text>
                  <line x1={n1xP} y1={n1yP} x2={n1x} y2={n1y} stroke="#94A3B8" strokeWidth={0.9} strokeDasharray="3 3" />
                  {sol.theta > 1 && (
                    <g>
                      <path
                        d={`M ${mx + rTh} ${myP} A ${rTh} ${rTh} 0 0 0 ${mx + rTh * Math.cos(thRad)} ${myP - rTh * Math.sin(thRad)}`}
                        fill="none"
                        stroke="#D97706"
                        strokeWidth={1.1}
                      />
                      <text
                        x={mx + (rTh + 6) * Math.cos(thRad / 2)}
                        y={myP - (rTh + 6) * Math.sin(thRad / 2) + 3}
                        className="fill-amber-700 font-mono text-[10px] font-semibold"
                      >
                        θ
                      </text>
                    </g>
                  )}
                </g>
              )}
              {isVis('tvl') && (
                <g>
                  <line x1={mx} y1={my} x2={n1x} y2={n1y} stroke="#10B981" strokeWidth={1.1} strokeDasharray="3 2" />
                  <circle cx={n1x} cy={n1y} r={2.6} fill="#059669" />
                  <text x={n1x + 5} y={n1y + 11} className="fill-emerald-700 font-mono text-[10px]">n₁</text>
                  <path
                    d={`M ${n1x} ${n1y} A ${rTVL} ${rTVL} 0 0 1 ${nx} ${ny}`}
                    fill="none"
                    stroke="#059669"
                    strokeWidth={1.1}
                    strokeDasharray="3 2"
                  />
                </g>
              )}
            </g>
          )}

          {/* Sheet Scale Note */}
          <text x={0} y={195} textAnchor="middle" className="fill-slate-500 font-mono text-[10px]">
            ALL DIMENSIONS ARE IN mm · SCALE = 1:1
          </text>
        </g>
      );
    }

    // =========================================================================
    // QUESTION 5: TRAPEZOIDAL METHOD (TYPE 1: LINE NOT CROSSING XY)
    // =========================================================================
    if (state.activeSimId === 'm1_qa5_trapezoid') {
      const sol = solveModule1QA5(state.m1qa5);
      const scale = 1.6;
      const sx = (x: number) => x * scale;
      const xyY = 16;
      const sy = (y: number) => -y * scale + xyY;

      const ax = sx(sol.aPrime.x);
      const ayP = sy(sol.aPrime.y);
      const bxP = sx(sol.bPrime.x);
      const byP = sy(sol.bPrime.y);
      const ay = sy(sol.a.y);
      const bx = sx(sol.b.x);
      const by = sy(sol.b.y);

      const A1x = sx(sol.A1.x);
      const A1y = sy(sol.A1.y);
      const B1x = sx(sol.B1.x);
      const B1y = sy(sol.B1.y);

      const A2x = sx(sol.A2.x);
      const A2y = sy(sol.A2.y);
      const B2x = sx(sol.B2.x);
      const B2y = sy(sol.B2.y);

      // Right-angle marker helper at vertex P along unit vectors u (along line) and v (perp)
      const renderRightAngle = (
        px: number,
        py: number,
        ux: number,
        uy: number,
        vx: number,
        vy: number,
        size = 6.5
      ) => {
        const p1x = px + ux * size;
        const p1y = py + uy * size;
        const p2x = p1x + vx * size;
        const p2y = p1y + vy * size;
        const p3x = px + vx * size;
        const p3y = py + vy * size;
        return (
          <path
            d={`M ${p1x} ${p1y} L ${p2x} ${p2y} L ${p3x} ${p3y}`}
            fill="none"
            stroke="#64748B"
            strokeWidth={0.9}
          />
        );
      };

      // Unit vectors in SVG coords for TV and FV
      const tvDx = bx - ax;
      const tvDy = by - ay;
      const tvPx = Math.max(1, Math.hypot(tvDx, tvDy));
      const tvUx = tvDx / tvPx;
      const tvUy = tvDy / tvPx;
      const tvVx = (A1x - ax) / Math.max(1, Math.hypot(A1x - ax, A1y - ay));
      const tvVy = (A1y - ay) / Math.max(1, Math.hypot(A1x - ax, A1y - ay));

      const fvDx = bxP - ax;
      const fvDy = byP - ayP;
      const fvPx = Math.max(1, Math.hypot(fvDx, fvDy));
      const fvUx = fvDx / fvPx;
      const fvUy = fvDy / fvPx;
      const fvVx = (A2x - ax) / Math.max(1, Math.hypot(A2x - ax, A2y - ayP));
      const fvVy = (A2y - ayP) / Math.max(1, Math.hypot(A2x - ax, A2y - ayP));

      // Aligned TVL = 65 dimension bar parallel to ab (below A1B1 side)
      const renderAlignedDim = (
        x1: number,
        y1: number,
        x2: number,
        y2: number,
        offsetPx: number,
        label: string,
        color = '#047857'
      ) => {
        const dx = x2 - x1;
        const dy = y2 - y1;
        const lenPx = Math.max(1, Math.hypot(dx, dy));
        const nxVec = -dy / lenPx;
        const nyVec = dx / lenPx;
        const sign = offsetPx >= 0 ? 1 : -1;
        const ext = Math.abs(offsetPx) + 5;
        const ox1 = x1 + nxVec * offsetPx;
        const oy1 = y1 + nyVec * offsetPx;
        const ox2 = x2 + nxVec * offsetPx;
        const oy2 = y2 + nyVec * offsetPx;
        const midX = (ox1 + ox2) / 2 + nxVec * sign * 8;
        const midY = (oy1 + oy2) / 2 + nyVec * sign * 8;
        const rotDeg = (Math.atan2(dy, dx) * 180) / Math.PI;
        return (
          <g>
            <line
              x1={x1 + nxVec * sign * 4}
              y1={y1 + nyVec * sign * 4}
              x2={x1 + nxVec * sign * ext}
              y2={y1 + nyVec * sign * ext}
              stroke="#64748B"
              strokeWidth={0.8}
            />
            <line
              x1={x2 + nxVec * sign * 4}
              y1={y2 + nyVec * sign * 4}
              x2={x2 + nxVec * sign * ext}
              y2={y2 + nyVec * sign * ext}
              stroke="#64748B"
              strokeWidth={0.8}
            />
            <line
              x1={ox1}
              y1={oy1}
              x2={ox2}
              y2={oy2}
              stroke={color}
              strokeWidth={0.95}
              markerStart="url(#egDimArrowStart)"
              markerEnd="url(#egDimArrowEnd)"
            />
            <text
              x={midX}
              y={midY}
              textAnchor="middle"
              transform={`rotate(${rotDeg} ${midX} ${midY})`}
              className="fill-emerald-800 font-mono text-[10px] font-semibold tabular-nums"
            >
              {label}
            </text>
          </g>
        );
      };

      const alRad = (sol.alpha * Math.PI) / 180;
      const beRad = (sol.beta * Math.PI) / 180;
      const rAng = 26;
      const dimLeftX = ax - 96;

      const showAnyEndpointA =
        isVis('projectors') || isVis('tl') || isVis('fvl') || isVis('tvl') || isVis('traces');

      return (
        <g>
          {/* XY Reference Line (always visible) */}
          <line x1={-310} y1={xyY} x2={310} y2={xyY} stroke="#0F172A" strokeWidth={1.6} />
          <text x={-324} y={xyY + 4} className="fill-slate-900 font-mono text-[11px] font-semibold">X</text>
          <text x={315} y={xyY + 4} className="fill-slate-900 font-mono text-[11px] font-semibold">Y</text>
          <text x={-305} y={xyY - 10} className="fill-sky-700 font-mono text-[10px]">VP</text>
          <text x={-305} y={xyY + 18} className="fill-emerald-700 font-mono text-[10px]">HP</text>

          {/* Subtle horizontal locus guide lines through a' and a (always visible as reference) */}
          <line x1={dimLeftX - 4} y1={ayP} x2={bxP + 45} y2={ayP} stroke="#E2E8F0" strokeWidth={0.9} strokeDasharray="6 3" />
          <line x1={dimLeftX - 4} y1={ay} x2={bx + 45} y2={ay} stroke="#E2E8F0" strokeWidth={0.9} strokeDasharray="6 3" />

          {/* Left vertical dimension arrows: 20 (a') and 10 (a) */}
          <g>
            <line
              x1={dimLeftX}
              y1={xyY}
              x2={dimLeftX}
              y2={ayP}
              stroke="#475569"
              strokeWidth={0.95}
              markerStart="url(#egDimArrowStart)"
              markerEnd="url(#egDimArrowEnd)"
            />
            <text x={dimLeftX - 6} y={(xyY + ayP) / 2 + 3} textAnchor="end" className="fill-slate-700 font-mono text-[9px] tabular-nums">
              {round1(sol.hA)}
            </text>
            <line
              x1={dimLeftX}
              y1={xyY}
              x2={dimLeftX}
              y2={ay}
              stroke="#475569"
              strokeWidth={0.95}
              markerStart="url(#egDimArrowStart)"
              markerEnd="url(#egDimArrowEnd)"
            />
            <text x={dimLeftX - 6} y={(xyY + ay) / 2 + 3} textAnchor="end" className="fill-slate-700 font-mono text-[9px] tabular-nums">
              {round1(sol.dA)}
            </text>
          </g>

          {/* Step 1: End A & projector a0 */}
          {isVis('projectors') && (
            <g>
              <line x1={ax} y1={ayP} x2={ax} y2={ay} stroke="#94A3B8" strokeWidth={1} strokeDasharray="3 3" />
              <circle cx={ax} cy={xyY} r={2.4} fill="#0F172A" />
              <text x={ax - 12} y={xyY - 5} className="fill-slate-700 font-mono text-[10px] font-semibold">a₀</text>
            </g>
          )}
          {showAnyEndpointA && (
            <g>
              <circle cx={ax} cy={ayP} r={3.2} fill="#0284C7" />
              <text x={ax - 14} y={ayP - 5} className="fill-sky-700 font-mono text-[10px] font-semibold">a&apos;</text>
              <circle cx={ax} cy={ay} r={3.2} fill="#059669" />
              <text x={ax - 13} y={ay + 12} className="fill-emerald-700 font-mono text-[10px] font-semibold">a</text>
            </g>
          )}

          {/* Step 2: Top View ab (TVL = 65 at beta = 30°) + projector b0 */}
          {activeStep >= 2 && (
            <g>
              {isVis('projectors') && (
                <g>
                  <line x1={bx} y1={byP} x2={bx} y2={by} stroke="#64748B" strokeWidth={1} strokeDasharray="3 3" />
                  <circle cx={bx} cy={xyY} r={2.4} fill="#0F172A" />
                  <text x={bx + 6} y={xyY - 5} className="fill-slate-700 font-mono text-[10px] font-semibold">b₀</text>
                </g>
              )}
              {isVis('tvl') && (
                <g>
                  <line x1={ax} y1={ay} x2={bx} y2={by} stroke="#059669" strokeWidth={2.4} />
                  <circle cx={bx} cy={by} r={3.4} fill="#059669" />
                  <text x={bx + 6} y={by + 11} className="fill-emerald-700 font-mono text-[11px] font-semibold">b</text>
                  <text
                    x={(ax + bx) / 2 - 14}
                    y={(ay + by) / 2 + 13}
                    className="fill-emerald-700 font-mono text-[9px] font-semibold"
                  >
                    TVL
                  </text>
                  <path
                    d={`M ${ax + rAng} ${ay} A ${rAng} ${rAng} 0 0 1 ${ax + rAng * Math.cos(beRad)} ${ay + rAng * Math.sin(beRad)}`}
                    fill="none"
                    stroke="#059669"
                    strokeWidth={1.1}
                  />
                  <text
                    x={ax + (rAng + 7) * Math.cos(beRad / 2)}
                    y={ay + (rAng + 7) * Math.sin(beRad / 2) + 4}
                    className="fill-emerald-700 font-mono text-[9px] font-semibold"
                  >
                    {round1(sol.beta)}°
                  </text>
                  {renderAlignedDim(ax, ay, bx, by, -22, `${round1(sol.tvLength)}`, '#047857')}
                </g>
              )}
            </g>
          )}

          {/* Step 3: Front View a'b' (FVL) at alpha */}
          {activeStep >= 3 && isVis('fvl') && (
            <g>
              <line x1={ax} y1={ayP} x2={bxP} y2={byP} stroke="#0284C7" strokeWidth={2.4} />
              <circle cx={bxP} cy={byP} r={3.4} fill="#0284C7" />
              <text x={bxP + 6} y={byP + 3} className="fill-sky-700 font-mono text-[11px] font-semibold">b&apos;</text>
              <text
                x={(ax + bxP) / 2 + 8}
                y={(ayP + byP) / 2 + 12}
                className="fill-sky-700 font-mono text-[9px] font-semibold"
              >
                FVL
              </text>
              <path
                d={`M ${ax + rAng} ${ayP} A ${rAng} ${rAng} 0 0 0 ${ax + rAng * Math.cos(alRad)} ${ayP - rAng * Math.sin(alRad)}`}
                fill="none"
                stroke="#0284C7"
                strokeWidth={1.1}
              />
              <text
                x={ax + (rAng + 8) * Math.cos(alRad / 2)}
                y={ayP - (rAng + 8) * Math.sin(alRad / 2) + 3}
                className="fill-sky-700 font-mono text-[9px] font-semibold"
              >
                α
              </text>
            </g>
          )}

          {/* Step 4: Trapezoidal auxiliary constructions → TL = A1B1 = A2B2 */}
          {activeStep >= 4 && state.m1qa5.showTrapAux && isVis('tl') && (
            <g>
              {/* Bottom Trapezoid: a A1 B1 b */}
              <polygon
                points={`${ax},${ay} ${A1x},${A1y} ${B1x},${B1y} ${bx},${by}`}
                fill="rgba(217, 119, 6, 0.06)"
                stroke="none"
              />
              <line x1={ax} y1={ay} x2={A1x} y2={A1y} stroke="#94A3B8" strokeWidth={1.05} />
              <line x1={bx} y1={by} x2={B1x} y2={B1y} stroke="#94A3B8" strokeWidth={1.05} />
              {renderRightAngle(ax, ay, tvUx, tvUy, tvVx, tvVy)}
              {renderRightAngle(bx, by, -tvUx, -tvUy, tvVx, tvVy)}
              <line x1={A1x} y1={A1y} x2={B1x} y2={B1y} stroke="#D97706" strokeWidth={2.0} />
              <circle cx={A1x} cy={A1y} r={2.8} fill="#D97706" />
              <circle cx={B1x} cy={B1y} r={2.8} fill="#D97706" />
              <text x={A1x - 14} y={A1y + 11} className="fill-amber-700 font-mono text-[10px] font-semibold">A₁</text>
              <text x={B1x - 14} y={B1y + 13} className="fill-amber-700 font-mono text-[10px] font-semibold">B₁</text>
              <text
                x={(A1x + B1x) / 2 - 14}
                y={(A1y + B1y) / 2 + 12}
                className="fill-amber-700 font-mono text-[9px] font-semibold"
              >
                TL
              </text>

              {/* Top Trapezoid: a' A2 B2 b' */}
              <polygon
                points={`${ax},${ayP} ${A2x},${A2y} ${B2x},${B2y} ${bxP},${byP}`}
                fill="rgba(217, 119, 6, 0.06)"
                stroke="none"
              />
              <line x1={ax} y1={ayP} x2={A2x} y2={A2y} stroke="#94A3B8" strokeWidth={1.05} />
              <line x1={bxP} y1={byP} x2={B2x} y2={B2y} stroke="#94A3B8" strokeWidth={1.05} />
              {renderRightAngle(ax, ayP, fvUx, fvUy, fvVx, fvVy)}
              {renderRightAngle(bxP, byP, -fvUx, -fvUy, fvVx, fvVy)}
              <line x1={A2x} y1={A2y} x2={B2x} y2={B2y} stroke="#D97706" strokeWidth={2.0} />
              <circle cx={A2x} cy={A2y} r={2.8} fill="#D97706" />
              <circle cx={B2x} cy={B2y} r={2.8} fill="#D97706" />
              <text x={A2x - 16} y={A2y - 4} className="fill-amber-700 font-mono text-[10px] font-semibold">A₂</text>
              <text x={B2x - 16} y={B2y - 6} className="fill-amber-700 font-mono text-[10px] font-semibold">B₂</text>
              <text
                x={(A2x + B2x) / 2 - 14}
                y={(A2y + B2y) / 2 - 6}
                className="fill-amber-700 font-mono text-[9px] font-semibold"
              >
                TL
              </text>
            </g>
          )}

          {/* Step 5: Extend backwards to locate HT & VT (where trapezoids & views meet!) */}
          {activeStep >= 5 && state.m1qa5.showTraces && isVis('traces') && (
            <g>
              {sol.ht && sol.hPrimeX !== null && (() => {
                const htx = sx(sol.ht.x);
                const hty = sy(sol.ht.y);
                const hpx = sx(sol.hPrimeX);
                return (
                  <g>
                    <line x1={ax} y1={ayP} x2={hpx} y2={xyY} stroke="#93C5FD" strokeWidth={1.2} strokeDasharray="4 2" />
                    <line x1={ax} y1={ay} x2={htx} y2={hty} stroke="#6EE7B7" strokeWidth={1.2} strokeDasharray="4 2" />
                    {state.m1qa5.showTrapAux && isVis('tl') && (
                      <line x1={A1x} y1={A1y} x2={htx} y2={hty} stroke="#FCD34D" strokeWidth={1.2} strokeDasharray="4 2" />
                    )}
                    <line x1={hpx} y1={xyY} x2={htx} y2={hty} stroke="#DC2626" strokeWidth={1.35} />
                    <circle cx={hpx} cy={xyY} r={2.6} fill="#DC2626" />
                    <text x={hpx - 5} y={xyY + 13} textAnchor="end" className="fill-red-600 font-mono text-[9px] font-semibold">h&apos;</text>
                    <circle cx={htx} cy={hty} r={3.3} fill="#DC2626" />
                    <text x={htx - 6} y={hty - 5} textAnchor="end" className="fill-red-600 font-mono text-[9px] font-semibold">
                      HT (θ={round1(sol.theta)}°)
                    </text>
                  </g>
                );
              })()}

              {sol.vt && sol.vX !== null && (() => {
                const vx = sx(sol.vX);
                const vtx = sx(sol.vt.x);
                const vty = sy(sol.vt.y);
                return (
                  <g>
                    <line x1={ax} y1={ay} x2={vx} y2={xyY} stroke="#6EE7B7" strokeWidth={1.2} strokeDasharray="4 2" />
                    <line x1={ax} y1={ayP} x2={vtx} y2={vty} stroke="#93C5FD" strokeWidth={1.2} strokeDasharray="4 2" />
                    {state.m1qa5.showTrapAux && isVis('tl') && (
                      <line x1={A2x} y1={A2y} x2={vtx} y2={vty} stroke="#FCD34D" strokeWidth={1.2} strokeDasharray="4 2" />
                    )}
                    <line x1={vx} y1={xyY} x2={vtx} y2={vty} stroke="#7C3AED" strokeWidth={1.35} />
                    <circle cx={vx} cy={xyY} r={2.6} fill="#7C3AED" />
                    <text x={vx + 2} y={xyY + 13} textAnchor="middle" className="fill-violet-700 font-mono text-[9px] font-semibold">v</text>
                    <circle cx={vtx} cy={vty} r={3.3} fill="#7C3AED" />
                    <text x={vtx + 4} y={vty - 7} textAnchor="start" className="fill-violet-700 font-mono text-[9px] font-semibold">
                      VT (φ={round1(sol.phi)}°)
                    </text>
                  </g>
                );
              })()}
            </g>
          )}

          {/* Sheet Scale Note */}
          <text x={0} y={208} textAnchor="middle" className="fill-slate-500 font-mono text-[10px]">
            ALL DIMENSIONS ARE IN mm · SCALE = 1:1
          </text>
        </g>
      );
    }

    // =========================================================================
    // QUESTION 6: TRAPEZOIDAL METHOD (TYPE 2: CROSSING XY, Q1 -> Q2)
    // =========================================================================
    if (state.activeSimId === 'm1_qa6_trapezoid_cross') {
      const sol = solveModule1QA6(state.m1qa6);
      const scale = 1.85;
      const sx = (x: number) => x * scale;
      const xyY = 30;
      const sy = (y: number) => -y * scale + xyY;

      const ax = sx(sol.aPrime.x);
      const ayP = sy(sol.aPrime.y);
      const bxP = sx(sol.bPrime.x);
      const byP = sy(sol.bPrime.y);
      const ay = sy(sol.a.y);
      const bx = sx(sol.b.x);
      const by = sy(sol.b.y);

      const A1x = sx(sol.A1.x);
      const A1y = sy(sol.A1.y);
      const B1x = sx(sol.B1.x);
      const B1y = sy(sol.B1.y);

      const A2x = sx(sol.A2.x);
      const A2y = sy(sol.A2.y);
      const B2x = sx(sol.B2.x);
      const B2y = sy(sol.B2.y);

      const renderRightAngle = (
        px: number,
        py: number,
        ux: number,
        uy: number,
        vx: number,
        vy: number,
        size = 6.5
      ) => {
        const p1x = px + ux * size;
        const p1y = py + uy * size;
        const p2x = p1x + vx * size;
        const p2y = p1y + vy * size;
        const p3x = px + vx * size;
        const p3y = py + vy * size;
        return (
          <path
            d={`M ${p1x} ${p1y} L ${p2x} ${p2y} L ${p3x} ${p3y}`}
            fill="none"
            stroke="#64748B"
            strokeWidth={0.9}
          />
        );
      };

      const tvDx = bx - ax;
      const tvDy = by - ay;
      const tvPx = Math.max(1, Math.hypot(tvDx, tvDy));
      const tvUx = tvDx / tvPx;
      const tvUy = tvDy / tvPx;
      const tvVx = (A1x - ax) / Math.max(1, Math.hypot(A1x - ax, A1y - ay));
      const tvVy = (A1y - ay) / Math.max(1, Math.hypot(A1x - ax, A1y - ay));

      const fvDx = bxP - ax;
      const fvDy = byP - ayP;
      const fvPx = Math.max(1, Math.hypot(fvDx, fvDy));
      const fvUx = fvDx / fvPx;
      const fvUy = fvDy / fvPx;
      const a2Len = Math.max(1, Math.hypot(A2x - ax, A2y - ayP));
      const a2Vx = (A2x - ax) / a2Len;
      const a2Vy = (A2y - ayP) / a2Len;
      const b2Len = Math.max(1, Math.hypot(B2x - bxP, B2y - byP));
      const b2Vx = (B2x - bxP) / b2Len;
      const b2Vy = (B2y - byP) / b2Len;

      const alRad = (sol.alpha * Math.PI) / 180;
      const beRad = (sol.beta * Math.PI) / 180;
      const rAng = 26;
      const xLeftDim = ax - 28;
      const xRightDim1 = Math.max(bx, B1x, B2x) + 18;
      const xRightDim2 = xRightDim1 + 28;

      const showAnyEndpoint =
        isVis('projectors') || isVis('tl') || isVis('fvl') || isVis('tvl') || isVis('traces');

      return (
        <g>
          {/* XY Reference Line (always visible) */}
          <line x1={-310} y1={xyY} x2={310} y2={xyY} stroke="#0F172A" strokeWidth={1.6} />
          <text x={-324} y={xyY + 4} className="fill-slate-900 font-mono text-[11px] font-semibold">X</text>
          <text x={315} y={xyY + 4} className="fill-slate-900 font-mono text-[11px] font-semibold">Y</text>
          <text x={-305} y={xyY - 10} className="fill-sky-700 font-mono text-[10px]">VP</text>
          <text x={-305} y={xyY + 18} className="fill-emerald-700 font-mono text-[10px]">HP</text>

          {/* Reference locus guide lines (always visible) */}
          <line x1={xLeftDim - 4} y1={ayP} x2={bxP + 16} y2={ayP} stroke="#E2E8F0" strokeWidth={0.9} strokeDasharray="6 3" />
          <line x1={xLeftDim - 4} y1={ay} x2={bx + 16} y2={ay} stroke="#E2E8F0" strokeWidth={0.9} strokeDasharray="6 3" />
          <line x1={bxP} y1={byP} x2={xRightDim2 + 8} y2={byP} stroke="#E2E8F0" strokeWidth={0.9} strokeDasharray="6 3" />
          <line x1={bx} y1={by} x2={xRightDim1 + 8} y2={by} stroke="#E2E8F0" strokeWidth={0.9} strokeDasharray="6 3" />

          {/* Vertical dimensions: Left 20 (a') & 10 (a); Right 15 (b) & 50 (b') */}
          <g>
            <line
              x1={xLeftDim}
              y1={xyY}
              x2={xLeftDim}
              y2={ayP}
              stroke="#475569"
              strokeWidth={0.95}
              markerStart="url(#egDimArrowStart)"
              markerEnd="url(#egDimArrowEnd)"
            />
            <text x={xLeftDim - 5} y={(xyY + ayP) / 2 + 3} textAnchor="end" className="fill-slate-700 font-mono text-[9px] tabular-nums">
              {round1(sol.hA)}
            </text>
            <line
              x1={xLeftDim}
              y1={xyY}
              x2={xLeftDim}
              y2={ay}
              stroke="#475569"
              strokeWidth={0.95}
              markerStart="url(#egDimArrowStart)"
              markerEnd="url(#egDimArrowEnd)"
            />
            <text x={xLeftDim - 5} y={(xyY + ay) / 2 + 3} textAnchor="end" className="fill-slate-700 font-mono text-[9px] tabular-nums">
              {round1(sol.dA)}
            </text>
            <line
              x1={xRightDim1}
              y1={xyY}
              x2={xRightDim1}
              y2={by}
              stroke="#475569"
              strokeWidth={0.95}
              markerStart="url(#egDimArrowStart)"
              markerEnd="url(#egDimArrowEnd)"
            />
            <text x={xRightDim1 + 4} y={(xyY + by) / 2 + 3} className="fill-slate-700 font-mono text-[9px] tabular-nums">
              {round1(sol.dB)}
            </text>
            <line
              x1={xRightDim2}
              y1={xyY}
              x2={xRightDim2}
              y2={byP}
              stroke="#475569"
              strokeWidth={0.95}
              markerStart="url(#egDimArrowStart)"
              markerEnd="url(#egDimArrowEnd)"
            />
            <text x={xRightDim2 + 4} y={(xyY + byP) / 2 + 3} className="fill-slate-700 font-mono text-[9px] tabular-nums">
              {round1(sol.hB)}
            </text>
          </g>

          {/* Step 1: Projectors a0, b0, span 70 & points a', a, b', b */}
          {isVis('projectors') && (
            <g>
              <line x1={ax} y1={ayP} x2={ax} y2={ay} stroke="#94A3B8" strokeWidth={1} strokeDasharray="3 3" />
              <circle cx={ax} cy={xyY} r={2.4} fill="#0F172A" />
              <text x={ax - 13} y={xyY - 5} className="fill-slate-700 font-mono text-[10px] font-semibold">a₀</text>

              <line x1={bxP} y1={byP} x2={bxP} y2={xyY} stroke="#94A3B8" strokeWidth={1} strokeDasharray="3 3" />
              <circle cx={bxP} cy={xyY} r={2.4} fill="#0F172A" />
              <text x={bxP + 6} y={xyY + 12} className="fill-slate-700 font-mono text-[10px] font-semibold">b₀</text>

              {/* Bottom horizontal dimension bar: a0b0 = 70 */}
              <line
                x1={ax}
                y1={124}
                x2={bxP}
                y2={124}
                stroke="#334155"
                strokeWidth={0.95}
                markerStart="url(#egDimArrowStart)"
                markerEnd="url(#egDimArrowEnd)"
              />
              <text x={(ax + bxP) / 2} y={118} textAnchor="middle" className="fill-slate-900 font-mono text-[10px] font-semibold tabular-nums">
                {round1(sol.a0b0)}
              </text>
            </g>
          )}
          {showAnyEndpoint && (
            <g>
              <circle cx={ax} cy={ayP} r={3.2} fill="#0284C7" />
              <text x={ax - 14} y={ayP + 3} className="fill-sky-700 font-mono text-[10px] font-semibold">a&apos;</text>
              <circle cx={ax} cy={ay} r={3.2} fill="#059669" />
              <text x={ax - 13} y={ay + 5} className="fill-emerald-700 font-mono text-[10px] font-semibold">a</text>
              <circle cx={bxP} cy={byP} r={3.2} fill="#0284C7" />
              <text x={bxP + 6} y={byP - 3} className="fill-sky-700 font-mono text-[10px] font-semibold">b&apos;</text>
              <circle cx={bx} cy={by} r={3.2} fill="#059669" />
              <text x={bx + 6} y={by + 3} className="fill-emerald-700 font-mono text-[10px] font-semibold">b</text>
            </g>
          )}

          {/* Step 2: FVL (a'b') & TVL (ab crossing XY at v) */}
          {activeStep >= 2 && (
            <g>
              {isVis('fvl') && (
                <g>
                  <line x1={ax} y1={ayP} x2={bxP} y2={byP} stroke="#0284C7" strokeWidth={2.4} />
                  <text
                    x={(ax + bxP) / 2 + 12}
                    y={(ayP + byP) / 2 - 8}
                    className="fill-sky-700 font-mono text-[9px] font-semibold"
                  >
                    FVL
                  </text>
                  <path
                    d={`M ${ax + rAng} ${ayP} A ${rAng} ${rAng} 0 0 0 ${ax + rAng * Math.cos(alRad)} ${ayP - rAng * Math.sin(alRad)}`}
                    fill="none"
                    stroke="#0284C7"
                    strokeWidth={1.1}
                  />
                  <text
                    x={ax + (rAng + 7) * Math.cos(alRad / 2)}
                    y={ayP - (rAng + 7) * Math.sin(alRad / 2) + 3}
                    className="fill-sky-700 font-mono text-[9px] font-semibold"
                  >
                    α
                  </text>
                </g>
              )}

              {isVis('tvl') && (
                <g>
                  <line x1={ax} y1={ay} x2={bx} y2={by} stroke="#059669" strokeWidth={2.4} />
                  <text
                    x={(ax + bx) / 2 + 12}
                    y={(ay + by) / 2 - 10}
                    className="fill-emerald-700 font-mono text-[9px] font-semibold"
                  >
                    TVL
                  </text>
                  {sol.vX !== null && (() => {
                    const vx = sx(sol.vX);
                    return (
                      <g>
                        <path
                          d={`M ${vx + rAng} ${xyY} A ${rAng} ${rAng} 0 0 0 ${vx + rAng * Math.cos(beRad)} ${xyY - rAng * Math.sin(beRad)}`}
                          fill="none"
                          stroke="#059669"
                          strokeWidth={1.1}
                        />
                        <text
                          x={vx + (rAng + 7) * Math.cos(beRad / 2)}
                          y={xyY - (rAng + 7) * Math.sin(beRad / 2) + 3}
                          className="fill-emerald-700 font-mono text-[9px] font-semibold"
                        >
                          β
                        </text>
                      </g>
                    );
                  })()}
                </g>
              )}
            </g>
          )}

          {/* Step 3: TV Trapezoid (same side, down-right) -> TL = A1B1 */}
          {activeStep >= 3 && state.m1qa6.showTrapAux && isVis('tl') && (
            <g>
              <polygon
                points={`${ax},${ay} ${A1x},${A1y} ${B1x},${B1y} ${bx},${by}`}
                fill="rgba(217, 119, 6, 0.06)"
                stroke="none"
              />
              <line x1={ax} y1={ay} x2={A1x} y2={A1y} stroke="#94A3B8" strokeWidth={1.05} />
              <line x1={bx} y1={by} x2={B1x} y2={B1y} stroke="#94A3B8" strokeWidth={1.05} />
              {renderRightAngle(ax, ay, tvUx, tvUy, tvVx, tvVy)}
              {renderRightAngle(bx, by, -tvUx, -tvUy, tvVx, tvVy)}
              <line x1={A1x} y1={A1y} x2={B1x} y2={B1y} stroke="#D97706" strokeWidth={2.0} />
              <circle cx={A1x} cy={A1y} r={2.8} fill="#D97706" />
              <circle cx={B1x} cy={B1y} r={2.8} fill="#D97706" />
              <text x={A1x - 10} y={A1y + 13} className="fill-amber-700 font-mono text-[10px] font-semibold">A₁</text>
              <text x={B1x + 5} y={B1y + 10} className="fill-amber-700 font-mono text-[10px] font-semibold">B₁</text>
              <text
                x={(A1x + B1x) / 2}
                y={(A1y + B1y) / 2 - 6}
                textAnchor="middle"
                className="fill-amber-700 font-mono text-[9px] font-semibold"
              >
                TL
              </text>
            </g>
          )}

          {/* Step 4: Opposite-Side FV Bowtie Trapezoid (A2B2 crosses a'b' at VT!) */}
          {activeStep >= 4 && state.m1qa6.showTrapAux && isVis('tl') && (
            <g>
              <line x1={ax} y1={ayP} x2={A2x} y2={A2y} stroke="#94A3B8" strokeWidth={1.05} />
              <line x1={bxP} y1={byP} x2={B2x} y2={B2y} stroke="#94A3B8" strokeWidth={1.05} />
              {renderRightAngle(ax, ayP, fvUx, fvUy, a2Vx, a2Vy)}
              {renderRightAngle(bxP, byP, -fvUx, -fvUy, b2Vx, b2Vy)}
              <line x1={A2x} y1={A2y} x2={B2x} y2={B2y} stroke="#D97706" strokeWidth={2.0} />
              <circle cx={A2x} cy={A2y} r={2.8} fill="#D97706" />
              <circle cx={B2x} cy={B2y} r={2.8} fill="#D97706" />
              <text x={A2x - 16} y={A2y - 3} className="fill-amber-700 font-mono text-[10px] font-semibold">A₂</text>
              <text x={B2x + 6} y={B2y + 4} className="fill-amber-700 font-mono text-[10px] font-semibold">B₂</text>
              <text
                x={(A2x + B2x) / 2 + 24}
                y={(A2y + B2y) / 2 + 12}
                className="fill-amber-700 font-mono text-[9px] font-semibold"
              >
                TL
              </text>
            </g>
          )}

          {/* Step 5: Traces VT (on a'b' x A2B2 above v) and HT (extended ba x B1A1 below h') */}
          {activeStep >= 5 && state.m1qa6.showTraces && isVis('traces') && (
            <g>
              {sol.vt && sol.vX !== null && (() => {
                const vx = sx(sol.vX);
                const vtx = sx(sol.vt.x);
                const vty = sy(sol.vt.y);
                return (
                  <g>
                    <line x1={vx} y1={xyY} x2={vtx} y2={vty} stroke="#7C3AED" strokeWidth={1.35} strokeDasharray="4 2" />
                    <circle cx={vx} cy={xyY} r={2.8} fill="#7C3AED" />
                    <text x={vx + 2} y={xyY + 13} textAnchor="middle" className="fill-violet-700 font-mono text-[10px] font-semibold">v</text>
                    <circle cx={vtx} cy={vty} r={3.5} fill="#7C3AED" />
                    <text x={vtx - 6} y={vty - 9} textAnchor="end" className="fill-violet-700 font-mono text-[10px] font-semibold">
                      VT ({round1(sol.vVTDist ?? 0)}, φ={round1(sol.phi)}°)
                    </text>
                  </g>
                );
              })()}

              {sol.ht && sol.hPrimeX !== null && (() => {
                const htx = sx(sol.ht.x);
                const hty = sy(sol.ht.y);
                const hpx = sx(sol.hPrimeX);
                return (
                  <g>
                    <line x1={ax} y1={ayP} x2={hpx} y2={xyY} stroke="#93C5FD" strokeWidth={1.2} strokeDasharray="4 2" />
                    <line x1={ax} y1={ay} x2={htx} y2={hty} stroke="#6EE7B7" strokeWidth={1.2} strokeDasharray="4 2" />
                    {state.m1qa6.showTrapAux && isVis('tl') && (
                      <line x1={A1x} y1={A1y} x2={htx} y2={hty} stroke="#FCD34D" strokeWidth={1.2} strokeDasharray="4 2" />
                    )}
                    <line x1={hpx} y1={xyY} x2={htx} y2={hty} stroke="#DC2626" strokeWidth={1.35} />
                    <circle cx={hpx} cy={xyY} r={2.8} fill="#DC2626" />
                    <text x={hpx} y={xyY - 6} textAnchor="middle" className="fill-red-600 font-mono text-[10px] font-semibold">h&apos;</text>
                    <circle cx={htx} cy={hty} r={3.5} fill="#DC2626" />
                    <text x={htx} y={hty + 13} textAnchor="middle" className="fill-red-600 font-mono text-[10px] font-semibold">
                      HT ({round1(sol.hPrimeHTDist ?? 0)}, θ={round1(sol.theta)}°)
                    </text>
                  </g>
                );
              })()}
            </g>
          )}

          {/* Sheet Scale Note */}
          <text x={0} y={195} textAnchor="middle" className="fill-slate-500 font-mono text-[10px]">
            ALL DIMENSIONS ARE IN mm · SCALE = 1:1
          </text>
        </g>
      );
    }

    // =========================================================================
    // QUESTION 7: TRAPEZOIDAL METHOD — TYPE 3 (BOTH CROSSING XY, Q1 → Q3)
    // =========================================================================
    if (state.activeSimId === 'm1_qa7_trapezoid_both') {
      const sol = solveModule1QA7(state.m1qa7);
      const scale = 1.65;
      const xyY = 12;
      const sx = (x: number) => x * scale;
      const sy = (y: number) => xyY - y * scale;

      const ax = sx(sol.aPrime.x);
      const ayP = sy(sol.aPrime.y);
      const ay = sy(sol.a.y);
      const bxP = sx(sol.bPrime.x);
      const byP = sy(sol.bPrime.y);
      const bx = sx(sol.b.x);
      const by = sy(sol.b.y);

      const A1x = sx(sol.A1.x);
      const A1y = sy(sol.A1.y);
      const B1x = sx(sol.B1.x);
      const B1y = sy(sol.B1.y);
      const A2x = sx(sol.A2.x);
      const A2y = sy(sol.A2.y);
      const B2x = sx(sol.B2.x);
      const B2y = sy(sol.B2.y);

      const renderRightAngle = (
        px: number,
        py: number,
        ux: number,
        uy: number,
        vx: number,
        vy: number,
        size = 6.5
      ) => {
        const p1x = px + ux * size;
        const p1y = py + uy * size;
        const p2x = p1x + vx * size;
        const p2y = p1y + vy * size;
        const p3x = px + vx * size;
        const p3y = py + vy * size;
        return (
          <path
            d={`M ${p1x} ${p1y} L ${p2x} ${p2y} L ${p3x} ${p3y}`}
            fill="none"
            stroke="#64748B"
            strokeWidth={0.9}
          />
        );
      };

      const tvLen2D = Math.hypot(bx - ax, by - ay) || 1;
      const tvUx = (bx - ax) / tvLen2D;
      const tvUy = (by - ay) / tvLen2D;
      const a1Len = Math.hypot(A1x - ax, A1y - ay) || 1;
      const a1Vx = (A1x - ax) / a1Len;
      const a1Vy = (A1y - ay) / a1Len;
      const b1Len = Math.hypot(B1x - bx, B1y - by) || 1;
      const b1Vx = (B1x - bx) / b1Len;
      const b1Vy = (B1y - by) / b1Len;

      const fvLen2D = Math.hypot(bxP - ax, byP - ayP) || 1;
      const fvUx = (bxP - ax) / fvLen2D;
      const fvUy = (byP - ayP) / fvLen2D;
      const a2Len = Math.hypot(A2x - ax, A2y - ayP) || 1;
      const a2Vx = (A2x - ax) / a2Len;
      const a2Vy = (A2y - ayP) / a2Len;
      const b2Len = Math.hypot(B2x - bxP, B2y - byP) || 1;
      const b2Vx = (B2x - bxP) / b2Len;
      const b2Vy = (B2y - byP) / b2Len;

      const alRad = (sol.alpha * Math.PI) / 180;
      const beRad = (sol.beta * Math.PI) / 180;
      const rAng = 22;
      const xLeftDim = ax - 28;
      const xRightDim = bx + 28;
      const dimY = Math.max(158, Math.min(182, Math.max(B2y, A1y, byP) + 26));

      const showAnyEndpoint =
        isVis('projectors') || isVis('tl') || isVis('fvl') || isVis('tvl') || isVis('traces');

      return (
        <g>
          {/* XY Reference Line (always visible) */}
          <line x1={-310} y1={xyY} x2={310} y2={xyY} stroke="#0F172A" strokeWidth={1.6} />
          <text x={-324} y={xyY + 4} className="fill-slate-900 font-mono text-[11px] font-semibold">X</text>
          <text x={315} y={xyY + 4} className="fill-slate-900 font-mono text-[11px] font-semibold">Y</text>
          <text x={-305} y={xyY - 10} className="fill-sky-700 font-mono text-[10px]">VP</text>
          <text x={-305} y={xyY + 18} className="fill-emerald-700 font-mono text-[10px]">HP</text>

          {/* Reference locus guide lines (always visible) */}
          <line x1={xLeftDim - 4} y1={ayP} x2={ax + 12} y2={ayP} stroke="#E2E8F0" strokeWidth={0.9} strokeDasharray="6 3" />
          <line x1={xLeftDim - 4} y1={ay} x2={ax + 12} y2={ay} stroke="#E2E8F0" strokeWidth={0.9} strokeDasharray="6 3" />
          <line x1={bx - 12} y1={by} x2={xRightDim + 4} y2={by} stroke="#E2E8F0" strokeWidth={0.9} strokeDasharray="6 3" />
          <line x1={bxP - 12} y1={byP} x2={xRightDim + 4} y2={byP} stroke="#E2E8F0" strokeWidth={0.9} strokeDasharray="6 3" />

          {/* Vertical dimensions: Left hA (above) & dA (below); Right dB (above) & hB (below) */}
          <g>
            <line
              x1={xLeftDim}
              y1={xyY}
              x2={xLeftDim}
              y2={ayP}
              stroke="#475569"
              strokeWidth={0.95}
              markerStart="url(#egDimArrowStart)"
              markerEnd="url(#egDimArrowEnd)"
            />
            <text x={xLeftDim - 5} y={(xyY + ayP) / 2 + 3} textAnchor="end" className="fill-slate-700 font-mono text-[9px] tabular-nums">
              {round1(sol.hA)}
            </text>
            <line
              x1={xLeftDim}
              y1={xyY}
              x2={xLeftDim}
              y2={ay}
              stroke="#475569"
              strokeWidth={0.95}
              markerStart="url(#egDimArrowStart)"
              markerEnd="url(#egDimArrowEnd)"
            />
            <text x={xLeftDim - 5} y={(xyY + ay) / 2 + 3} textAnchor="end" className="fill-slate-700 font-mono text-[9px] tabular-nums">
              {round1(sol.dA)}
            </text>
            <line
              x1={xRightDim}
              y1={xyY}
              x2={xRightDim}
              y2={by}
              stroke="#475569"
              strokeWidth={0.95}
              markerStart="url(#egDimArrowStart)"
              markerEnd="url(#egDimArrowEnd)"
            />
            <text x={xRightDim + 5} y={(xyY + by) / 2 + 3} className="fill-slate-700 font-mono text-[9px] tabular-nums">
              {round1(sol.dB)}
            </text>
            <line
              x1={xRightDim}
              y1={xyY}
              x2={xRightDim}
              y2={byP}
              stroke="#475569"
              strokeWidth={0.95}
              markerStart="url(#egDimArrowStart)"
              markerEnd="url(#egDimArrowEnd)"
            />
            <text x={xRightDim + 5} y={(xyY + byP) / 2 + 3} className="fill-slate-700 font-mono text-[9px] tabular-nums">
              {round1(sol.hB)}
            </text>
          </g>

          {/* Step 1: Projectors a0, b0, bottom span 100 & endpoints */}
          {isVis('projectors') && (
            <g>
              <line x1={ax} y1={ayP} x2={ax} y2={ay} stroke="#94A3B8" strokeWidth={1} strokeDasharray="3 3" />
              <line x1={ax} y1={ay} x2={ax} y2={dimY + 6} stroke="#CBD5E1" strokeWidth={0.8} strokeDasharray="2 3" />
              <circle cx={ax} cy={xyY} r={2.4} fill="#0F172A" />
              <text x={ax - 12} y={xyY - 5} className="fill-slate-700 font-mono text-[10px] font-semibold">a₀</text>

              <line x1={bx} y1={by} x2={bxP} y2={byP} stroke="#94A3B8" strokeWidth={1} strokeDasharray="3 3" />
              <line x1={bxP} y1={byP} x2={bxP} y2={dimY + 6} stroke="#CBD5E1" strokeWidth={0.8} strokeDasharray="2 3" />
              <circle cx={bx} cy={xyY} r={2.4} fill="#0F172A" />
              <text x={bx + 6} y={xyY - 5} className="fill-slate-700 font-mono text-[10px] font-semibold">b₀</text>

              {/* Bottom horizontal dimension bar: a0b0 */}
              <line
                x1={ax}
                y1={dimY}
                x2={bxP}
                y2={dimY}
                stroke="#334155"
                strokeWidth={0.95}
                markerStart="url(#egDimArrowStart)"
                markerEnd="url(#egDimArrowEnd)"
              />
              <text x={(ax + bxP) / 2} y={dimY - 5} textAnchor="middle" className="fill-slate-900 font-mono text-[10px] font-semibold tabular-nums">
                {round1(sol.a0b0)}
              </text>
            </g>
          )}
          {showAnyEndpoint && (
            <g>
              <circle cx={ax} cy={ayP} r={3.2} fill="#0284C7" />
              <text x={ax - 13} y={ayP - 3} className="fill-sky-700 font-mono text-[10px] font-semibold">a&apos;</text>
              <circle cx={ax} cy={ay} r={3.2} fill="#059669" />
              <text x={ax - 12} y={ay + 10} className="fill-emerald-700 font-mono text-[10px] font-semibold">a</text>
              <circle cx={bxP} cy={byP} r={3.2} fill="#0284C7" />
              <text x={bxP + 6} y={byP + 4} className="fill-sky-700 font-mono text-[10px] font-semibold">b&apos;</text>
              <circle cx={bx} cy={by} r={3.2} fill="#059669" />
              <text x={bx + 6} y={by - 2} className="fill-emerald-700 font-mono text-[10px] font-semibold">b</text>
            </g>
          )}

          {/* Step 2: FVL (a'b' crossing XY at h') & TVL (ab crossing XY at v) */}
          {activeStep >= 2 && (
            <g>
              {isVis('fvl') && (
                <g>
                  <line x1={ax} y1={ayP} x2={bxP} y2={byP} stroke="#0284C7" strokeWidth={2.4} />
                  <text
                    x={bxP - 28}
                    y={byP - 14}
                    className="fill-sky-700 font-mono text-[9px] font-semibold"
                  >
                    FVL
                  </text>
                  {sol.hPrimeX !== null && (() => {
                    const hpx = sx(sol.hPrimeX);
                    return (
                      <g>
                        <path
                          d={`M ${hpx + rAng} ${xyY} A ${rAng} ${rAng} 0 0 1 ${hpx + rAng * Math.cos(alRad)} ${xyY + rAng * Math.sin(alRad)}`}
                          fill="none"
                          stroke="#0284C7"
                          strokeWidth={1.1}
                        />
                        <text
                          x={hpx + (rAng + 7) * Math.cos(alRad / 2)}
                          y={xyY + (rAng + 7) * Math.sin(alRad / 2) + 3}
                          className="fill-sky-700 font-mono text-[9px] font-semibold"
                        >
                          α
                        </text>
                      </g>
                    );
                  })()}
                </g>
              )}

              {isVis('tvl') && (
                <g>
                  <line x1={ax} y1={ay} x2={bx} y2={by} stroke="#059669" strokeWidth={2.4} />
                  <text
                    x={bx - 34}
                    y={by + 16}
                    className="fill-emerald-700 font-mono text-[9px] font-semibold"
                  >
                    TVL
                  </text>
                  {sol.vX !== null && (() => {
                    const vx = sx(sol.vX);
                    return (
                      <g>
                        <path
                          d={`M ${vx - rAng} ${xyY} A ${rAng} ${rAng} 0 0 0 ${vx - rAng * Math.cos(beRad)} ${xyY + rAng * Math.sin(beRad)}`}
                          fill="none"
                          stroke="#059669"
                          strokeWidth={1.1}
                        />
                        <text
                          x={vx - (rAng + 10) * Math.cos(beRad / 2)}
                          y={xyY + (rAng + 7) * Math.sin(beRad / 2) + 3}
                          className="fill-emerald-700 font-mono text-[9px] font-semibold"
                        >
                          β
                        </text>
                      </g>
                    );
                  })()}
                </g>
              )}
            </g>
          )}

          {/* Step 3: Opposite-Side TV Bowtie Trapezoid (A1B1 crosses ab at HT) */}
          {activeStep >= 3 && state.m1qa7.showTrapAux && isVis('tl') && (
            <g>
              <line x1={ax} y1={ay} x2={A1x} y2={A1y} stroke="#94A3B8" strokeWidth={1.05} />
              <line x1={bx} y1={by} x2={B1x} y2={B1y} stroke="#94A3B8" strokeWidth={1.05} />
              {renderRightAngle(ax, ay, tvUx, tvUy, a1Vx, a1Vy)}
              {renderRightAngle(bx, by, -tvUx, -tvUy, b1Vx, b1Vy)}
              <line x1={A1x} y1={A1y} x2={B1x} y2={B1y} stroke="#D97706" strokeWidth={2.0} />
              <circle cx={A1x} cy={A1y} r={2.8} fill="#D97706" />
              <circle cx={B1x} cy={B1y} r={2.8} fill="#D97706" />
              <text x={A1x - 10} y={A1y + 13} className="fill-amber-700 font-mono text-[10px] font-semibold">A₁</text>
              <text x={B1x + 5} y={B1y - 4} className="fill-amber-700 font-mono text-[10px] font-semibold">B₁</text>
              <text
                x={(A1x + B1x) / 2 + 18}
                y={(A1y + B1y) / 2 - 44}
                className="fill-amber-700 font-mono text-[9px] font-semibold"
              >
                TL
              </text>
              {sol.ht && (() => {
                const htx = sx(sol.ht.x);
                const hty = sy(sol.ht.y);
                const abAng = Math.atan2(by - ay, bx - ax);
                const tlAng = Math.atan2(B1y - A1y, B1x - A1x);
                const midAng = (abAng + tlAng) / 2;
                const rT = 22;
                return (
                  <g>
                    <path
                      d={`M ${htx + rT * Math.cos(abAng)} ${hty + rT * Math.sin(abAng)} A ${rT} ${rT} 0 0 0 ${htx + rT * Math.cos(tlAng)} ${hty + rT * Math.sin(tlAng)}`}
                      fill="none"
                      stroke="#D97706"
                      strokeWidth={1.05}
                    />
                    <text
                      x={htx + (rT + 8) * Math.cos(midAng)}
                      y={hty + (rT + 8) * Math.sin(midAng) + 3}
                      className="fill-amber-700 font-mono text-[9px] font-semibold"
                    >
                      θ
                    </text>
                  </g>
                );
              })()}
            </g>
          )}

          {/* Step 4: Opposite-Side FV Bowtie Trapezoid (A2B2 crosses a'b' at VT) */}
          {activeStep >= 4 && state.m1qa7.showTrapAux && isVis('tl') && (
            <g>
              <line x1={ax} y1={ayP} x2={A2x} y2={A2y} stroke="#94A3B8" strokeWidth={1.05} />
              <line x1={bxP} y1={byP} x2={B2x} y2={B2y} stroke="#94A3B8" strokeWidth={1.05} />
              {renderRightAngle(ax, ayP, fvUx, fvUy, a2Vx, a2Vy)}
              {renderRightAngle(bxP, byP, -fvUx, -fvUy, b2Vx, b2Vy)}
              <line x1={A2x} y1={A2y} x2={B2x} y2={B2y} stroke="#D97706" strokeWidth={2.0} />
              <circle cx={A2x} cy={A2y} r={2.8} fill="#D97706" />
              <circle cx={B2x} cy={B2y} r={2.8} fill="#D97706" />
              <text x={A2x - 10} y={A2y - 6} className="fill-amber-700 font-mono text-[10px] font-semibold">A₂</text>
              <text x={B2x + 6} y={B2y + 4} className="fill-amber-700 font-mono text-[10px] font-semibold">B₂</text>
              <text
                x={(A2x + B2x) / 2 - 26}
                y={(A2y + B2y) / 2 - 42}
                className="fill-amber-700 font-mono text-[9px] font-semibold"
              >
                TL
              </text>
              {sol.vt && (() => {
                const vtx = sx(sol.vt.x);
                const vty = sy(sol.vt.y);
                const fvAng = Math.atan2(ayP - byP, ax - bxP);
                const tlAng = Math.atan2(A2y - B2y, A2x - B2x);
                const midAng = (fvAng + tlAng) / 2;
                const rP = 22;
                return (
                  <g>
                    <path
                      d={`M ${vtx + rP * Math.cos(fvAng)} ${vty + rP * Math.sin(fvAng)} A ${rP} ${rP} 0 0 1 ${vtx + rP * Math.cos(tlAng)} ${vty + rP * Math.sin(tlAng)}`}
                      fill="none"
                      stroke="#7C3AED"
                      strokeWidth={1.05}
                    />
                    <text
                      x={vtx + (rP + 8) * Math.cos(midAng) - 2}
                      y={vty + (rP + 8) * Math.sin(midAng) + 3}
                      className="fill-violet-700 font-mono text-[9px] font-semibold"
                    >
                      φ
                    </text>
                  </g>
                );
              })()}
            </g>
          )}

          {/* Step 5: Traces HT (above h') and VT (above v) */}
          {activeStep >= 5 && state.m1qa7.showTraces && isVis('traces') && (
            <g>
              {sol.ht && sol.hPrimeX !== null && (() => {
                const hpx = sx(sol.hPrimeX);
                const htx = sx(sol.ht.x);
                const hty = sy(sol.ht.y);
                return (
                  <g>
                    <line x1={hpx} y1={xyY} x2={htx} y2={hty} stroke="#DC2626" strokeWidth={1.35} strokeDasharray="4 2" />
                    <circle cx={hpx} cy={xyY} r={2.8} fill="#DC2626" />
                    <text x={hpx} y={xyY + 13} textAnchor="middle" className="fill-red-600 font-mono text-[10px] font-semibold">h&apos;</text>
                    <circle cx={htx} cy={hty} r={3.5} fill="#DC2626" />
                    <text x={htx + 5} y={hty - 9} className="fill-red-600 font-mono text-[10px] font-semibold">
                      HT ({round1(sol.hPrimeHTDist ?? 0)})
                    </text>
                  </g>
                );
              })()}

              {sol.vt && sol.vX !== null && (() => {
                const vx = sx(sol.vX);
                const vtx = sx(sol.vt.x);
                const vty = sy(sol.vt.y);
                return (
                  <g>
                    <line x1={vx} y1={xyY} x2={vtx} y2={vty} stroke="#7C3AED" strokeWidth={1.35} strokeDasharray="4 2" />
                    <circle cx={vx} cy={xyY} r={2.8} fill="#7C3AED" />
                    <text x={vx} y={xyY + 13} textAnchor="middle" className="fill-violet-700 font-mono text-[10px] font-semibold">v</text>
                    <circle cx={vtx} cy={vty} r={3.5} fill="#7C3AED" />
                    <text x={vtx - 6} y={vty - 9} textAnchor="end" className="fill-violet-700 font-mono text-[10px] font-semibold">
                      VT ({round1(sol.vVTDist ?? 0)})
                    </text>
                  </g>
                );
              })()}
            </g>
          )}

          {/* Sheet Scale Note */}
          <text x={0} y={Math.max(198, dimY + 28)} textAnchor="middle" className="fill-slate-500 font-mono text-[10px]">
            ALL DIMENSIONS ARE IN mm · SCALE = 1:1
          </text>
        </g>
      );
    }

    // =========================================================================
    // QUESTION 8: TRAPEZOIDAL METHOD (GIVEN hA, hB, FVL, VT ABOVE HP & φ)
    // =========================================================================
    if (state.activeSimId === 'm1_qa8_trapezoid_vt') {
      const sol = solveModule1QA8(state.m1qa8);
      const scale = 1.62;
      const xyY = 32;
      const sx = (x: number) => x * scale;
      const sy = (y: number) => xyY - y * scale;

      const ax = sx(sol.aPrime.x);
      const ayP = sy(sol.aPrime.y);
      const ay = sy(sol.a.y);
      const bxP = sx(sol.bPrime.x);
      const byP = sy(sol.bPrime.y);
      const bx = sx(sol.b.x);
      const by = sy(sol.b.y);

      const A1x = sx(sol.A1.x);
      const A1y = sy(sol.A1.y);
      const B1x = sx(sol.B1.x);
      const B1y = sy(sol.B1.y);
      const A2x = sx(sol.A2.x);
      const A2y = sy(sol.A2.y);
      const B2x = sx(sol.B2.x);
      const B2y = sy(sol.B2.y);

      const renderRightAngle = (
        px: number,
        py: number,
        ux: number,
        uy: number,
        vx: number,
        vy: number,
        size = 6.5
      ) => {
        const p1x = px + ux * size;
        const p1y = py + uy * size;
        const p2x = p1x + vx * size;
        const p2y = p1y + vy * size;
        const p3x = px + vx * size;
        const p3y = py + vy * size;
        return (
          <path
            d={`M ${p1x} ${p1y} L ${p2x} ${p2y} L ${p3x} ${p3y}`}
            fill="none"
            stroke="#64748B"
            strokeWidth={0.9}
          />
        );
      };

      const fvLen2D = Math.hypot(bxP - ax, byP - ayP) || 1;
      const fvUx = (bxP - ax) / fvLen2D;
      const fvUy = (byP - ayP) / fvLen2D;
      const a2Len = Math.hypot(A2x - ax, A2y - ayP) || 1;
      const a2Vx = (A2x - ax) / a2Len;
      const a2Vy = (A2y - ayP) / a2Len;
      const b2Len = Math.hypot(B2x - bxP, B2y - byP) || 1;
      const b2Vx = (B2x - bxP) / b2Len;
      const b2Vy = (B2y - byP) / b2Len;

      const tvLen2D = Math.hypot(bx - ax, by - ay) || 1;
      const tvUx = (bx - ax) / tvLen2D;
      const tvUy = (by - ay) / tvLen2D;
      const a1Len = Math.hypot(A1x - ax, A1y - ay) || 1;
      const a1Vx = (A1x - ax) / a1Len;
      const a1Vy = (A1y - ay) / a1Len;
      const b1Len = Math.hypot(B1x - bx, B1y - by) || 1;
      const b1Vx = (B1x - bx) / b1Len;
      const b1Vy = (B1y - by) / b1Len;

      const alRad = (sol.alpha * Math.PI) / 180;
      const beRad = (sol.beta * Math.PI) / 180;
      const rAng = 22;

      const xDimB = ax - 22;
      const xDimA = ax - 42;
      const yVTLocus = sy(state.m1qa8.vtAboveHP);
      const dimY = Math.max(182, Math.min(200, ay + 24));
      const vtx = sol.vt ? sx(sol.vt.x) : bxP + 30;
      const vty = sol.vt ? sy(sol.vt.y) : yVTLocus;
      const vx = sol.vX !== null ? sx(sol.vX) : vtx;
      const hpx = sol.hPrimeX !== null ? sx(sol.hPrimeX) : vx + 30;
      const htx = sol.ht ? sx(sol.ht.x) : hpx;
      const hty = sol.ht ? sy(sol.ht.y) : xyY;

      const showAnyEndpoint =
        isVis('projectors') || isVis('tl') || isVis('fvl') || isVis('tvl') || isVis('traces');

      return (
        <g>
          {/* XY Reference Line (always visible) */}
          <line x1={-310} y1={xyY} x2={310} y2={xyY} stroke="#0F172A" strokeWidth={1.6} />
          <text x={-324} y={xyY + 4} className="fill-slate-900 font-mono text-[11px] font-semibold">X</text>
          <text x={315} y={xyY + 4} className="fill-slate-900 font-mono text-[11px] font-semibold">Y</text>
          <text x={-305} y={xyY - 10} className="fill-sky-700 font-mono text-[10px]">VP</text>
          <text x={-305} y={xyY + 18} className="fill-emerald-700 font-mono text-[10px]">HP</text>

          {/* Reference locus lines (always visible) */}
          <line x1={xDimA - 6} y1={ayP} x2={bxP + 40} y2={ayP} stroke="#CBD5E1" strokeWidth={0.9} strokeDasharray="6 3" />
          <text x={-218} y={ayP - 4} className="fill-slate-400 font-mono text-[8.5px]">locus of a&apos;</text>
          <line x1={xDimB - 6} y1={byP} x2={bxP + 40} y2={byP} stroke="#CBD5E1" strokeWidth={0.9} strokeDasharray="6 3" />
          <line x1={ax - 12} y1={yVTLocus} x2={Math.max(htx + 55, 195)} y2={yVTLocus} stroke="#C4B5FD" strokeWidth={1} strokeDasharray="6 3" />
          <text x={Math.max(htx + 14, 148)} y={yVTLocus - 4} className="fill-violet-600 font-mono text-[8.5px]">locus of VT</text>

          {/* Vertical height dimensions: 50 (a'), 20 (b'), 10 (VT) */}
          <g>
            <line
              x1={xDimA}
              y1={xyY}
              x2={xDimA}
              y2={ayP}
              stroke="#475569"
              strokeWidth={0.95}
              markerStart="url(#egDimArrowStart)"
              markerEnd="url(#egDimArrowEnd)"
            />
            <text x={xDimA - 5} y={(xyY + ayP) / 2 + 3} textAnchor="end" className="fill-slate-700 font-mono text-[9px] tabular-nums">
              {round1(sol.hA)}
            </text>
            <line
              x1={xDimB}
              y1={xyY}
              x2={xDimB}
              y2={byP}
              stroke="#475569"
              strokeWidth={0.95}
              markerStart="url(#egDimArrowStart)"
              markerEnd="url(#egDimArrowEnd)"
            />
            <text x={xDimB - 5} y={(xyY + byP) / 2 + 3} textAnchor="end" className="fill-slate-700 font-mono text-[9px] tabular-nums">
              {round1(sol.hB)}
            </text>
            {state.m1qa8.vtAboveHP > 0 && (
              <g>
                <line
                  x1={vtx + 12}
                  y1={xyY}
                  x2={vtx + 12}
                  y2={yVTLocus}
                  stroke="#7C3AED"
                  strokeWidth={0.9}
                  markerStart="url(#egDimArrowStart)"
                  markerEnd="url(#egDimArrowEnd)"
                />
                <text x={vtx + 16} y={(xyY + yVTLocus) / 2 + 3} className="fill-violet-700 font-mono text-[8.5px] tabular-nums">
                  {round1(state.m1qa8.vtAboveHP)}
                </text>
              </g>
            )}
          </g>

          {/* Step 1: Projectors a0, b0, bottom span & endpoints */}
          {isVis('projectors') && (
            <g>
              <line x1={ax} y1={ayP} x2={ax} y2={ay} stroke="#94A3B8" strokeWidth={1} strokeDasharray="3 3" />
              <line x1={ax} y1={ay} x2={ax} y2={dimY + 5} stroke="#CBD5E1" strokeWidth={0.8} strokeDasharray="2 3" />
              <circle cx={ax} cy={xyY} r={2.4} fill="#0F172A" />
              <text x={ax + 5} y={xyY - 5} className="fill-slate-700 font-mono text-[10px] font-semibold">a₀</text>

              <line x1={bxP} y1={byP} x2={bx} y2={by} stroke="#94A3B8" strokeWidth={1} strokeDasharray="3 3" />
              <line x1={bx} y1={by} x2={bx} y2={dimY + 5} stroke="#CBD5E1" strokeWidth={0.8} strokeDasharray="2 3" />
              <circle cx={bx} cy={xyY} r={2.4} fill="#0F172A" />
              <text x={bx + 5} y={xyY - 5} className="fill-slate-700 font-mono text-[10px] font-semibold">b₀</text>

              <line
                x1={ax}
                y1={dimY}
                x2={bx}
                y2={dimY}
                stroke="#334155"
                strokeWidth={0.95}
                markerStart="url(#egDimArrowStart)"
                markerEnd="url(#egDimArrowEnd)"
              />
              <text x={(ax + bx) / 2} y={dimY - 5} textAnchor="middle" className="fill-slate-900 font-mono text-[9.5px] font-semibold tabular-nums">
                a₀b₀={round1(sol.a0b0)}
              </text>
            </g>
          )}
          {showAnyEndpoint && (
            <g>
              <circle cx={ax} cy={ayP} r={3.2} fill="#0284C7" />
              <text x={ax - 12} y={ayP - 4} className="fill-sky-700 font-mono text-[10px] font-semibold">a&apos;</text>
              <circle cx={bxP} cy={byP} r={3.2} fill="#0284C7" />
              <text x={bxP + 6} y={byP - 3} className="fill-sky-700 font-mono text-[10px] font-semibold">b&apos;</text>
              <circle cx={ax} cy={ay} r={3.2} fill="#059669" />
              <text x={ax - 12} y={ay + 5} className="fill-emerald-700 font-mono text-[10px] font-semibold">a</text>
              <circle cx={bx} cy={by} r={3.2} fill="#059669" />
              <text x={bx + 6} y={by + 5} className="fill-emerald-700 font-mono text-[10px] font-semibold">b</text>
            </g>
          )}

          {/* Step 1-2: Front View (a'b') & extended ray to VT and h' */}
          {isVis('fvl') && (
            <g>
              <line x1={ax} y1={ayP} x2={bxP} y2={byP} stroke="#0284C7" strokeWidth={2.5} />
              <text x={(ax + bxP) / 2 + 2} y={(ayP + byP) / 2 - 7} className="fill-sky-700 font-mono text-[9px] font-semibold">
                FVL={round1(sol.fvLength)}
              </text>
              {activeStep >= 2 && (
                <line x1={bxP} y1={byP} x2={hpx} y2={xyY} stroke="#0284C7" strokeWidth={1.25} strokeDasharray="4 2" />
              )}
              <path
                d={`M ${bxP - rAng} ${byP} A ${rAng} ${rAng} 0 0 1 ${bxP - rAng * Math.cos(alRad)} ${byP - rAng * Math.sin(alRad)}`}
                fill="none"
                stroke="#0284C7"
                strokeWidth={1.05}
              />
              <text
                x={bxP - (rAng + 9) * Math.cos(alRad / 2)}
                y={byP - (rAng + 7) * Math.sin(alRad / 2) + 3}
                className="fill-sky-700 font-mono text-[9px] font-semibold"
              >
                α
              </text>
            </g>
          )}

          {/* Step 3: FV Trapezoid (a'A2, b'B2) & TL ray at φ from VT */}
          {activeStep >= 3 && state.m1qa8.showTrapAux && isVis('tl') && (
            <g>
              <polygon
                points={`${ax},${ayP} ${A2x},${A2y} ${B2x},${B2y} ${bxP},${byP}`}
                fill="rgba(217, 119, 6, 0.06)"
                stroke="none"
              />
              <line x1={ax} y1={ayP} x2={A2x} y2={A2y} stroke="#94A3B8" strokeWidth={1.05} />
              <line x1={bxP} y1={byP} x2={B2x} y2={B2y} stroke="#94A3B8" strokeWidth={1.05} />
              {renderRightAngle(ax, ayP, fvUx, fvUy, a2Vx, a2Vy)}
              {renderRightAngle(bxP, byP, -fvUx, -fvUy, b2Vx, b2Vy)}
              <line x1={A2x} y1={A2y} x2={B2x} y2={B2y} stroke="#D97706" strokeWidth={2.1} />
              <line x1={B2x} y1={B2y} x2={vtx} y2={vty} stroke="#D97706" strokeWidth={1.15} strokeDasharray="4 2" />
              <circle cx={A2x} cy={A2y} r={2.8} fill="#D97706" />
              <circle cx={B2x} cy={B2y} r={2.8} fill="#D97706" />
              <text x={A2x + 6} y={A2y + 3} className="fill-amber-700 font-mono text-[10px] font-semibold">A₂</text>
              <text x={B2x + 6} y={B2y + 3} className="fill-amber-700 font-mono text-[10px] font-semibold">B₂</text>
              <text x={(A2x + B2x) / 2 + 8} y={(A2y + B2y) / 2 - 2} className="fill-amber-700 font-mono text-[9px] font-semibold">
                TL
              </text>
              {sol.vt && (() => {
                const fvAng = Math.atan2(ayP - vty, ax - vtx);
                const tlAng = Math.atan2(A2y - vty, A2x - vtx);
                const midAng = (fvAng + tlAng) / 2;
                const rP = 24;
                return (
                  <g>
                    <path
                      d={`M ${vtx + rP * Math.cos(fvAng)} ${vty + rP * Math.sin(fvAng)} A ${rP} ${rP} 0 0 1 ${vtx + rP * Math.cos(tlAng)} ${vty + rP * Math.sin(tlAng)}`}
                      fill="none"
                      stroke="#7C3AED"
                      strokeWidth={1.05}
                    />
                    <text
                      x={vtx + (rP + 11) * Math.cos(midAng) - 8}
                      y={vty + (rP + 8) * Math.sin(midAng) + 3}
                      className="fill-violet-700 font-mono text-[9px] font-semibold"
                    >
                      φ={round1(sol.phi)}°
                    </text>
                  </g>
                );
              })()}
            </g>
          )}

          {/* Step 4: Top View (ab) extended through v to HT */}
          {activeStep >= 4 && isVis('tvl') && (
            <g>
              <line x1={ax} y1={ay} x2={bx} y2={by} stroke="#059669" strokeWidth={2.5} />
              <line x1={bx} y1={by} x2={htx} y2={hty} stroke="#059669" strokeWidth={1.25} strokeDasharray="4 2" />
              <text x={(ax + bx) / 2 + 6} y={(ay + by) / 2 + 12} className="fill-emerald-700 font-mono text-[9px] font-semibold">
                TVL
              </text>
              <path
                d={`M ${vx - rAng} ${xyY} A ${rAng} ${rAng} 0 0 0 ${vx - rAng * Math.cos(beRad)} ${xyY + rAng * Math.sin(beRad)}`}
                fill="none"
                stroke="#059669"
                strokeWidth={1.05}
              />
              <text
                x={vx - (rAng + 10) * Math.cos(beRad / 2)}
                y={xyY + (rAng + 9) * Math.sin(beRad / 2) + 3}
                className="fill-emerald-700 font-mono text-[9px] font-semibold"
              >
                β
              </text>
            </g>
          )}

          {/* Step 5: TV Trapezoid (aA1, bB1) up-left -> TL & θ at HT */}
          {activeStep >= 5 && state.m1qa8.showTrapAux && isVis('tl') && (
            <g>
              <polygon
                points={`${ax},${ay} ${A1x},${A1y} ${B1x},${B1y} ${bx},${by}`}
                fill="rgba(217, 119, 6, 0.06)"
                stroke="none"
              />
              <line x1={ax} y1={ay} x2={A1x} y2={A1y} stroke="#94A3B8" strokeWidth={1.05} />
              <line x1={bx} y1={by} x2={B1x} y2={B1y} stroke="#94A3B8" strokeWidth={1.05} />
              {renderRightAngle(ax, ay, tvUx, tvUy, a1Vx, a1Vy)}
              {renderRightAngle(bx, by, -tvUx, -tvUy, b1Vx, b1Vy)}
              <line x1={A1x} y1={A1y} x2={B1x} y2={B1y} stroke="#D97706" strokeWidth={2.1} />
              <line x1={B1x} y1={B1y} x2={htx} y2={hty} stroke="#D97706" strokeWidth={1.15} strokeDasharray="4 2" />
              <circle cx={A1x} cy={A1y} r={2.8} fill="#D97706" />
              <circle cx={B1x} cy={B1y} r={2.8} fill="#D97706" />
              <text x={A1x - 14} y={A1y + 4} className="fill-amber-700 font-mono text-[10px] font-semibold">A₁</text>
              <text x={B1x - 14} y={B1y - 4} className="fill-amber-700 font-mono text-[10px] font-semibold">B₁</text>
              <text x={(A1x + B1x) / 2 - 12} y={(A1y + B1y) / 2 - 6} className="fill-amber-700 font-mono text-[9px] font-semibold">
                TL
              </text>
              {sol.ht && (() => {
                const tvAng = Math.atan2(ay - hty, ax - htx);
                const tlAng = Math.atan2(A1y - hty, A1x - htx);
                const midAng = (tvAng + tlAng) / 2;
                const rT = 24;
                return (
                  <g>
                    <path
                      d={`M ${htx + rT * Math.cos(tvAng)} ${hty + rT * Math.sin(tvAng)} A ${rT} ${rT} 0 0 1 ${htx + rT * Math.cos(tlAng)} ${hty + rT * Math.sin(tlAng)}`}
                      fill="none"
                      stroke="#D97706"
                      strokeWidth={1.05}
                    />
                    <text
                      x={htx + (rT + 9) * Math.cos(midAng) - 4}
                      y={hty + (rT + 9) * Math.sin(midAng) + 4}
                      className="fill-amber-700 font-mono text-[9px] font-semibold"
                    >
                      θ
                    </text>
                  </g>
                );
              })()}
            </g>
          )}

          {/* Traces: VT & v, HT & h' */}
          {activeStep >= 2 && state.m1qa8.showTraces && isVis('traces') && (
            <g>
              {sol.vt && sol.vX !== null && (
                <g>
                  <line x1={vx} y1={xyY} x2={vtx} y2={vty} stroke="#7C3AED" strokeWidth={1.3} strokeDasharray="4 2" />
                  <circle cx={vx} cy={xyY} r={2.6} fill="#7C3AED" />
                  <text x={vx} y={xyY + 13} textAnchor="middle" className="fill-violet-700 font-mono text-[10px] font-semibold">v</text>
                  <circle cx={vtx} cy={vty} r={3.5} fill="#7C3AED" />
                  <text x={vtx + 6} y={vty - 7} className="fill-violet-700 font-mono text-[10px] font-semibold">VT</text>
                </g>
              )}
              {activeStep >= 4 && sol.ht && sol.hPrimeX !== null && (
                <g>
                  <line x1={hpx} y1={xyY} x2={htx} y2={hty} stroke="#DC2626" strokeWidth={1.3} strokeDasharray="4 2" />
                  <circle cx={hpx} cy={xyY} r={2.6} fill="#DC2626" />
                  <text x={hpx} y={xyY + 13} textAnchor="middle" className="fill-red-600 font-mono text-[10px] font-semibold">h&apos;</text>
                  <circle cx={htx} cy={hty} r={3.5} fill="#DC2626" />
                  <text x={htx + 6} y={hty - 6} className="fill-red-600 font-mono text-[10px] font-semibold">
                    HT ({round1(sol.hPrimeHTDist ?? 0)})
                  </text>
                </g>
              )}
            </g>
          )}

          {/* Sheet Scale Note */}
          <text x={0} y={Math.max(212, dimY + 26)} textAnchor="middle" className="fill-slate-500 font-mono text-[10px]">
            ALL DIMENSIONS ARE IN mm · SCALE = 1:1
          </text>
        </g>
      );
    }

    // =========================================================================
    // QUESTION 9: TRAPEZOIDAL METHOD (A ON HP, FVL=75, α=50°, VT=25, φ=35°)
    // =========================================================================
    if (state.activeSimId === 'm1_qa9_trapezoid_onhp') {
      const sol = solveModule1QA9(state.m1qa9);
      const scale = 2.4;
      const xyY = 58;
      const sx = (x: number) => x * scale;
      const sy = (y: number) => xyY - y * scale;

      const ax = sx(sol.aPrime.x);
      const ayP = sy(sol.aPrime.y); // equals xyY
      const ay = sy(sol.a.y); // HT = A1
      const bxP = sx(sol.bPrime.x);
      const byP = sy(sol.bPrime.y);
      const bx = sx(sol.b.x);
      const by = sy(sol.b.y);

      const B1x = sx(sol.B1.x);
      const B1y = sy(sol.B1.y);
      const A2x = sx(sol.A2.x);
      const A2y = sy(sol.A2.y);
      const B2x = sx(sol.B2.x);
      const B2y = sy(sol.B2.y);

      const renderRightAngle = (
        px: number,
        py: number,
        ux: number,
        uy: number,
        vx: number,
        vy: number,
        size = 6.5
      ) => {
        const p1x = px + ux * size;
        const p1y = py + uy * size;
        const p2x = p1x + vx * size;
        const p2y = p1y + vy * size;
        const p3x = px + vx * size;
        const p3y = py + vy * size;
        return (
          <path
            d={`M ${p1x} ${p1y} L ${p2x} ${p2y} L ${p3x} ${p3y}`}
            fill="none"
            stroke="#64748B"
            strokeWidth={0.9}
          />
        );
      };

      const fvLen2D = Math.hypot(bxP - ax, byP - ayP) || 1;
      const fvUx = (bxP - ax) / fvLen2D;
      const fvUy = (byP - ayP) / fvLen2D;
      const a2Len = Math.hypot(A2x - ax, A2y - ayP) || 1;
      const a2Vx = (A2x - ax) / a2Len;
      const a2Vy = (A2y - ayP) / a2Len;
      const b2Len = Math.hypot(B2x - bxP, B2y - byP) || 1;
      const b2Vx = (B2x - bxP) / b2Len;
      const b2Vy = (B2y - byP) / b2Len;

      const tvLen2D = Math.hypot(bx - ax, by - ay) || 1;
      const tvUx = (bx - ax) / tvLen2D;
      const tvUy = (by - ay) / tvLen2D;
      const b1Len = Math.hypot(B1x - bx, B1y - by) || 1;
      const b1Vx = (B1x - bx) / b1Len;
      const b1Vy = (B1y - by) / b1Len;

      const alRad = (sol.alpha * Math.PI) / 180;
      const beRad = (sol.beta * Math.PI) / 180;
      const rAng = 26;

      const vtx = sol.vt ? sx(sol.vt.x) : (ax + bxP) / 2;
      const vty = sol.vt ? sy(sol.vt.y) : xyY - state.m1qa9.vtAboveHP * scale;
      const vx = sol.vX !== null ? sx(sol.vX) : vtx;
      const xDimLeft = Math.min(ax, A2x) - 24;

      const showAnyEndpoint =
        isVis('projectors') || isVis('tl') || isVis('fvl') || isVis('tvl') || isVis('traces');

      return (
        <g>
          {/* XY Reference Line (always visible) */}
          <line x1={-310} y1={xyY} x2={310} y2={xyY} stroke="#0F172A" strokeWidth={1.6} />
          <text x={-324} y={xyY + 4} className="fill-slate-900 font-mono text-[11px] font-semibold">X</text>
          <text x={315} y={xyY + 4} className="fill-slate-900 font-mono text-[11px] font-semibold">Y</text>
          <text x={-305} y={xyY - 10} className="fill-sky-700 font-mono text-[10px]">VP</text>
          <text x={-305} y={xyY + 18} className="fill-emerald-700 font-mono text-[10px]">HP</text>

          {/* VT locus line (always visible) */}
          <line x1={xDimLeft - 8} y1={vty} x2={220} y2={vty} stroke="#C4B5FD" strokeWidth={1} strokeDasharray="6 3" />
          <text x={182} y={vty - 4} className="fill-violet-600 font-mono text-[8.5px]">locus of VT</text>

          {/* Vertical dimension for VT = 25 mm above HP */}
          <g>
            <line
              x1={xDimLeft}
              y1={xyY}
              x2={xDimLeft}
              y2={vty}
              stroke="#7C3AED"
              strokeWidth={0.95}
              markerStart="url(#egDimArrowStart)"
              markerEnd="url(#egDimArrowEnd)"
            />
            <text x={xDimLeft - 5} y={(xyY + vty) / 2 + 3} textAnchor="end" className="fill-violet-700 font-mono text-[9px] tabular-nums">
              {round1(sol.vVTDist ?? 0)}
            </text>
          </g>

          {/* Step 1: Projectors a0 (= a' = h') and b0 */}
          {isVis('projectors') && (
            <g>
              <line x1={ax} y1={xyY} x2={ax} y2={ay + 24} stroke="#94A3B8" strokeWidth={1} strokeDasharray="3 3" />
              <line x1={bxP} y1={byP} x2={bxP} y2={xyY} stroke="#94A3B8" strokeWidth={1} strokeDasharray="3 3" />
              <circle cx={bxP} cy={xyY} r={2.4} fill="#0F172A" />
              <text x={bxP + 6} y={xyY + 13} className="fill-slate-700 font-mono text-[10px] font-semibold">b₀</text>
            </g>
          )}
          {showAnyEndpoint && (
            <g>
              <circle cx={ax} cy={ayP} r={3.3} fill="#0284C7" />
              <text x={ax - 12} y={ayP - 5} className="fill-sky-700 font-mono text-[10px] font-semibold">a&apos;</text>
              <text x={ax - 14} y={ayP + 13} className="fill-red-600 font-mono text-[9.5px] font-semibold">h&apos;</text>
              <circle cx={bxP} cy={byP} r={3.2} fill="#0284C7" />
              <text x={bxP + 6} y={byP - 4} className="fill-sky-700 font-mono text-[10px] font-semibold">b&apos;</text>
              <circle cx={ax} cy={ay} r={3.3} fill="#059669" />
              <text x={ax - 13} y={ay + 3} className="fill-emerald-700 font-mono text-[10px] font-semibold">a</text>
              <circle cx={bx} cy={by} r={3.2} fill="#059669" />
              <text x={bx + 6} y={by + 3} className="fill-emerald-700 font-mono text-[10px] font-semibold">b</text>
            </g>
          )}

          {/* Step 1: Front View (a'b') with α = 50° */}
          {isVis('fvl') && (
            <g>
              <line x1={ax} y1={ayP} x2={bxP} y2={byP} stroke="#0284C7" strokeWidth={2.5} />
              <text x={(ax + vtx) / 2 - 22} y={(ayP + vty) / 2 - 4} className="fill-sky-700 font-mono text-[9.5px] font-semibold">
                FVL
              </text>
              <path
                d={`M ${ax + rAng} ${xyY} A ${rAng} ${rAng} 0 0 0 ${ax + rAng * Math.cos(alRad)} ${xyY - rAng * Math.sin(alRad)}`}
                fill="none"
                stroke="#0284C7"
                strokeWidth={1.1}
              />
              <text
                x={ax + (rAng + 7) * Math.cos(alRad / 2)}
                y={xyY - (rAng + 6) * Math.sin(alRad / 2) + 3}
                className="fill-sky-700 font-mono text-[9px] font-semibold"
              >
                α={round1(sol.alpha)}°
              </text>
            </g>
          )}

          {/* Step 3: Bowtie FV Trapezoid (A2B2 through VT at φ = 35°) */}
          {activeStep >= 3 && state.m1qa9.showTrapAux && isVis('tl') && (
            <g>
              <line x1={ax} y1={ayP} x2={A2x} y2={A2y} stroke="#94A3B8" strokeWidth={1.05} />
              <line x1={bxP} y1={byP} x2={B2x} y2={B2y} stroke="#94A3B8" strokeWidth={1.05} />
              {renderRightAngle(ax, ayP, fvUx, fvUy, a2Vx, a2Vy)}
              {renderRightAngle(bxP, byP, -fvUx, -fvUy, b2Vx, b2Vy)}
              <line x1={A2x} y1={A2y} x2={B2x} y2={B2y} stroke="#D97706" strokeWidth={2.1} />
              <circle cx={A2x} cy={A2y} r={2.8} fill="#D97706" />
              <circle cx={B2x} cy={B2y} r={2.8} fill="#D97706" />
              <text x={A2x - 16} y={A2y - 3} className="fill-amber-700 font-mono text-[10px] font-semibold">A₂</text>
              <text x={B2x + 6} y={B2y + 4} className="fill-amber-700 font-mono text-[10px] font-semibold">B₂</text>
              <text x={(vtx + B2x) / 2 - 4} y={(vty + B2y) / 2 + 12} className="fill-amber-700 font-mono text-[9px] font-semibold">
                TL
              </text>
              {(() => {
                const fvAng = Math.atan2(byP - vty, bxP - vtx);
                const tlAng = Math.atan2(B2y - vty, B2x - vtx);
                const midAng = (fvAng + tlAng) / 2;
                const rP = 28;
                return (
                  <g>
                    <path
                      d={`M ${vtx + rP * Math.cos(fvAng)} ${vty + rP * Math.sin(fvAng)} A ${rP} ${rP} 0 0 1 ${vtx + rP * Math.cos(tlAng)} ${vty + rP * Math.sin(tlAng)}`}
                      fill="none"
                      stroke="#7C3AED"
                      strokeWidth={1.1}
                    />
                    <text
                      x={vtx + (rP + 8) * Math.cos(midAng)}
                      y={vty + (rP + 8) * Math.sin(midAng) + 3}
                      className="fill-violet-700 font-mono text-[9px] font-semibold"
                    >
                      φ={round1(sol.phi)}°
                    </text>
                  </g>
                );
              })()}
            </g>
          )}

          {/* Step 4: Top View (ab crossing XY at v) with β */}
          {activeStep >= 4 && isVis('tvl') && (
            <g>
              <line x1={ax} y1={ay} x2={bx} y2={by} stroke="#059669" strokeWidth={2.5} />
              <text x={(vx + bx) / 2 - 22} y={(xyY + by) / 2 - 4} className="fill-emerald-700 font-mono text-[9.5px] font-semibold">
                TVL
              </text>
              <path
                d={`M ${vx + rAng} ${xyY} A ${rAng} ${rAng} 0 0 0 ${vx + rAng * Math.cos(beRad)} ${xyY - rAng * Math.sin(beRad)}`}
                fill="none"
                stroke="#059669"
                strokeWidth={1.1}
              />
              <text
                x={vx + (rAng + 8) * Math.cos(beRad / 2)}
                y={xyY - (rAng + 6) * Math.sin(beRad / 2) + 3}
                className="fill-emerald-700 font-mono text-[9px] font-semibold"
              >
                β
              </text>
            </g>
          )}

          {/* Step 5: TV Right-Triangle Trapezoid (A1 = a = HT, bB1 down-right -> TL & θ) */}
          {activeStep >= 5 && state.m1qa9.showTrapAux && isVis('tl') && (
            <g>
              <polygon
                points={`${ax},${ay} ${B1x},${B1y} ${bx},${by}`}
                fill="rgba(217, 119, 6, 0.06)"
                stroke="none"
              />
              <line x1={bx} y1={by} x2={B1x} y2={B1y} stroke="#94A3B8" strokeWidth={1.05} />
              {renderRightAngle(bx, by, -tvUx, -tvUy, b1Vx, b1Vy)}
              <line x1={ax} y1={ay} x2={B1x} y2={B1y} stroke="#D97706" strokeWidth={2.1} />
              <circle cx={B1x} cy={B1y} r={2.8} fill="#D97706" />
              <text x={ax - 15} y={ay + 15} className="fill-amber-700 font-mono text-[10px] font-semibold">A₁</text>
              <text x={B1x + 6} y={B1y + 4} className="fill-amber-700 font-mono text-[10px] font-semibold">B₁</text>
              <text x={(ax + B1x) / 2} y={(ay + B1y) / 2 - 6} textAnchor="middle" className="fill-amber-700 font-mono text-[9px] font-semibold">
                TL
              </text>
              {(() => {
                const tvAng = Math.atan2(by - ay, bx - ax);
                const tlAng = Math.atan2(B1y - ay, B1x - ax);
                const midAng = (tvAng + tlAng) / 2;
                const rT = 30;
                return (
                  <g>
                    <path
                      d={`M ${ax + rT * Math.cos(tvAng)} ${ay + rT * Math.sin(tvAng)} A ${rT} ${rT} 0 0 1 ${ax + rT * Math.cos(tlAng)} ${ay + rT * Math.sin(tlAng)}`}
                      fill="none"
                      stroke="#D97706"
                      strokeWidth={1.1}
                    />
                    <text
                      x={ax + (rT + 8) * Math.cos(midAng)}
                      y={ay + (rT + 8) * Math.sin(midAng) + 3}
                      className="fill-amber-700 font-mono text-[9px] font-semibold"
                    >
                      θ
                    </text>
                  </g>
                );
              })()}
            </g>
          )}

          {/* Traces: VT & v, HT (= a) */}
          {activeStep >= 2 && state.m1qa9.showTraces && isVis('traces') && (
            <g>
              <line x1={vx} y1={xyY} x2={vtx} y2={vty} stroke="#7C3AED" strokeWidth={1.3} strokeDasharray="4 2" />
              <circle cx={vx} cy={xyY} r={2.6} fill="#7C3AED" />
              <text x={vx + 2} y={xyY + 13} textAnchor="middle" className="fill-violet-700 font-mono text-[10px] font-semibold">v</text>
              <circle cx={vtx} cy={vty} r={3.5} fill="#7C3AED" />
              <text x={vtx - 7} y={vty - 7} textAnchor="end" className="fill-violet-700 font-mono text-[10px] font-semibold">VT</text>
              {activeStep >= 5 && (
                <g>
                  <circle cx={ax} cy={ay} r={3.6} fill="#DC2626" />
                  <text x={ax + 8} y={ay + 15} className="fill-red-600 font-mono text-[10px] font-semibold">
                    HT ({round1(sol.hPrimeHTDist ?? 0)})
                  </text>
                </g>
              )}
            </g>
          )}

          {/* Sheet Scale Note */}
          <text x={0} y={196} textAnchor="middle" className="fill-slate-500 font-mono text-[10px]">
            ALL DIMENSIONS ARE IN mm · SCALE = 1:1
          </text>
        </g>
      );
    }

    // =========================================================================
    // MODULE 2 CONCEPT 1: RULES FOR STARTING THE DRAWING (AXIS ⊥ HP vs VP)
    // =========================================================================
    if (state.activeSimId === 'm2_c1_axis_rules') {
      const sol = solveModule2AxisRules(state.m2c1);
      const isHP = sol.axisPerpTo === 'HP';
      const scale = 1.95;
      const xyY = 0;

      const fvEdges = projEdges2D(sol.vertices, sol.edges, 'fv');
      const tvEdges = projEdges2D(sol.vertices, sol.edges, 'tv');

      const minX = Math.min(...sol.vertices.map((v) => v.x));
      const maxX = Math.max(...sol.vertices.map((v) => v.x));
      const minY = Math.min(...sol.vertices.map((v) => v.y));
      const maxY = Math.max(...sol.vertices.map((v) => v.y));
      const minZ = Math.min(...sol.vertices.map((v) => v.z));
      const maxZ = Math.max(...sol.vertices.map((v) => v.z));

      const fvTop = xyY - maxY * scale;
      const fvBot = xyY - minY * scale;
      const tvTop = xyY + minZ * scale;
      const tvBot = xyY + maxZ * scale;
      const leftX = minX * scale;
      const rightX = maxX * scale;

      const uniqueXs: number[] = [];
      sol.vertices.forEach((v) => {
        if (!uniqueXs.some((u) => Math.abs(u - v.x) < 0.2)) uniqueXs.push(v.x);
      });

      const axFv1 = { x: sol.axisStart.x * scale, y: xyY - sol.axisStart.y * scale };
      const axFv2 = { x: sol.axisEnd.x * scale, y: xyY - sol.axisEnd.y * scale };
      const axTv1 = { x: sol.axisStart.x * scale, y: xyY + sol.axisStart.z * scale };
      const axTv2 = { x: sol.axisEnd.x * scale, y: xyY + sol.axisEnd.z * scale };

      return (
        <g>
          {/* XY Reference Line (always visible) */}
          <line x1={-310} y1={xyY} x2={310} y2={xyY} stroke="#0F172A" strokeWidth={1.6} />
          <text x={-324} y={xyY + 4} className="fill-slate-900 font-mono text-[11px] font-semibold">X</text>
          <text x={315} y={xyY + 4} className="fill-slate-900 font-mono text-[11px] font-semibold">Y</text>
          <text x={-305} y={xyY - 12} className="fill-sky-700 font-mono text-[10px]">VP</text>
          <text x={-305} y={xyY + 20} className="fill-emerald-700 font-mono text-[10px]">HP</text>

          {/* Highlight frame behind STEP 1 (the True Shape view to START with) */}
          {isHP && isVis('tv') && (
            <rect
              x={leftX - 16}
              y={tvTop - 12}
              width={rightX - leftX + 32}
              height={tvBot - tvTop + 24}
              rx={8}
              fill="rgba(5, 150, 105, 0.06)"
              stroke="#059669"
              strokeWidth={1.2}
              strokeDasharray="5 3"
            />
          )}
          {!isHP && isVis('fv') && (
            <rect
              x={leftX - 16}
              y={fvTop - 12}
              width={rightX - leftX + 32}
              height={fvBot - fvTop + 24}
              rx={8}
              fill="rgba(2, 132, 199, 0.06)"
              stroke="#0284C7"
              strokeWidth={1.2}
              strokeDasharray="5 3"
            />
          )}

          {/* Vertical Projectors */}
          {isVis('projectors') &&
            uniqueXs.map((vx, i) => (
              <line
                key={i}
                x1={vx * scale}
                y1={fvTop}
                x2={vx * scale}
                y2={tvBot}
                stroke="#94A3B8"
                strokeWidth={0.95}
                strokeDasharray="3 3"
              />
            ))}

          {/* Front View (above XY) */}
          {isVis('fv') &&
            fvEdges.map((e, i) => (
              <line
                key={`fv-${i}`}
                x1={e.x1 * scale}
                y1={xyY - e.y1 * scale}
                x2={e.x2 * scale}
                y2={xyY - e.y2 * scale}
                stroke="#0284C7"
                strokeWidth={!isHP ? 2.2 : 1.7}
              />
            ))}

          {/* Top View (below XY) */}
          {isVis('tv') &&
            tvEdges.map((e, i) => (
              <line
                key={`tv-${i}`}
                x1={e.x1 * scale}
                y1={xyY + e.y1 * scale}
                x2={e.x2 * scale}
                y2={xyY + e.y2 * scale}
                stroke="#059669"
                strokeWidth={isHP ? 2.2 : 1.7}
              />
            ))}

          {/* Axis Line & Perpendicularity Symbol */}
          {isVis('axis') && (
            <g>
              {isHP ? (
                <>
                  <line
                    x1={axFv1.x}
                    y1={axFv1.y}
                    x2={axFv2.x}
                    y2={axFv2.y}
                    stroke="#D97706"
                    strokeWidth={1.5}
                    strokeDasharray="8 3 2 3"
                  />
                  <circle cx={axTv1.x} cy={axTv1.y} r={3.2} fill="#D97706" />
                  <path
                    d={`M ${axFv1.x} ${xyY - 7} L ${axFv1.x + 7} ${xyY - 7} L ${axFv1.x + 7} ${xyY}`}
                    fill="none"
                    stroke="#D97706"
                    strokeWidth={1}
                  />
                </>
              ) : (
                <>
                  <line
                    x1={axTv1.x}
                    y1={axTv1.y}
                    x2={axTv2.x}
                    y2={axTv2.y}
                    stroke="#D97706"
                    strokeWidth={1.5}
                    strokeDasharray="8 3 2 3"
                  />
                  <circle cx={axFv1.x} cy={axFv1.y} r={3.2} fill="#D97706" />
                  <path
                    d={`M ${axTv1.x} ${xyY + 7} L ${axTv1.x + 7} ${xyY + 7} L ${axTv1.x + 7} ${xyY}`}
                    fill="none"
                    stroke="#D97706"
                    strokeWidth={1}
                  />
                </>
              )}
            </g>
          )}

          {/* Axis Height Dimension */}
          <g>
            <line
              x1={rightX + 26}
              y1={isHP ? fvBot : tvTop}
              x2={rightX + 26}
              y2={isHP ? fvTop : tvBot}
              stroke="#475569"
              strokeWidth={0.95}
              markerStart="url(#egDimArrowStart)"
              markerEnd="url(#egDimArrowEnd)"
            />
            <text
              x={rightX + 32}
              y={(isHP ? fvBot + fvTop : tvTop + tvBot) / 2 + 3}
              className="fill-slate-700 font-mono text-[9.5px] tabular-nums"
            >
              Axis={round1(state.m2c1.axisHeight)}
            </text>
          </g>

          {/* Direction Arrow from Step 1 to Step 2 */}
          {isHP ? (
            <g>
              <line
                x1={leftX - 42}
                y1={(tvTop + tvBot) / 2}
                x2={leftX - 42}
                y2={(fvTop + fvBot) / 2}
                stroke="#059669"
                strokeWidth={1.4}
                markerEnd="url(#egDimArrowEnd)"
              />
              <text
                x={leftX - 50}
                y={xyY + 3}
                textAnchor="end"
                className="fill-emerald-700 font-mono text-[9px] font-semibold"
              >
                Project ↑
              </text>
            </g>
          ) : (
            <g>
              <line
                x1={leftX - 42}
                y1={(fvTop + fvBot) / 2}
                x2={leftX - 42}
                y2={(tvTop + tvBot) / 2}
                stroke="#0284C7"
                strokeWidth={1.4}
                markerEnd="url(#egDimArrowEnd)"
              />
              <text
                x={leftX - 50}
                y={xyY + 3}
                textAnchor="end"
                className="fill-sky-700 font-mono text-[9px] font-semibold"
              >
                Project ↓
              </text>
            </g>
          )}

          {/* Step 1 & Step 2 Callout Labels on Right */}
          <text
            x={rightX + 78}
            y={(fvTop + fvBot) / 2}
            className="fill-sky-700 font-mono text-[10px] font-semibold"
          >
            {isHP ? 'STEP 2: Front View' : 'STEP 1: START HERE (FV)'}
          </text>
          <text
            x={rightX + 78}
            y={(fvTop + fvBot) / 2 + 13}
            className="fill-slate-500 font-mono text-[9px]"
          >
            {isHP ? 'Shows axis height ⊥ XY' : 'True shape of base (⊥ VP)'}
          </text>

          <text
            x={rightX + 78}
            y={(tvTop + tvBot) / 2}
            className="fill-emerald-700 font-mono text-[10px] font-semibold"
          >
            {isHP ? 'STEP 1: START HERE (TV)' : 'STEP 2: Top View'}
          </text>
          <text
            x={rightX + 78}
            y={(tvTop + tvBot) / 2 + 13}
            className="fill-slate-500 font-mono text-[9px]"
          >
            {isHP ? 'True shape of base (⊥ HP)' : 'Shows axis height ⊥ XY'}
          </text>

          {/* Bottom Rule Banner */}
          <g transform="translate(0, 192)">
            <rect x={-300} y={-16} width={600} height={32} rx={6} fill="#F8FAFC" stroke="#CBD5E1" strokeWidth={0.9} />
            <text x={0} y={-2} textAnchor="middle" className="fill-slate-900 font-mono text-[9.5px] font-semibold">
              {isHP
                ? 'RULE: Axis ⊥ HP → START WITH TOP VIEW (on HP), then project UP to Front View'
                : 'RULE: Axis ⊥ VP → START WITH FRONT VIEW (on VP), then project DOWN to Top View'}
            </text>
            <text x={0} y={11} textAnchor="middle" className="fill-slate-500 font-mono text-[8.5px]">
              Always begin with the view of the reference plane to which the solid&apos;s axis is perpendicular
            </text>
          </g>
        </g>
      );
    }

    // =========================================================================
    // MODULE 2 QUESTION 1: SQUARE PYRAMID (3-STAGE PROJECTION)
    // =========================================================================
    if (state.activeSimId === 'm2_qa1_sq_pyramid') {
      const sol = solveModule2QA1(state.m2qa1);
      const scale = 1.48;
      const xyY = -4;
      const s1X = -175;
      const s2X = -22;
      const s3X = 188;

      const stagesMeta = [
        { idx: 1, xOff: s1X, data: sol.stage1, title: 'Stage 1: Axis ⊥ HP' },
        { idx: 2, xOff: s2X, data: sol.stage2, title: `Stage 2: θ=${round1(state.m2qa1.thetaAxis)}° HP` },
        { idx: 3, xOff: s3X, data: sol.stage3, title: `Stage 3: φ=${round1(state.m2qa1.phiEdge)}° VP` },
      ];

      const maxStage = Math.min(state.m2qa1.stage, Math.max(1, activeStep));
      const fvPt = (xOff: number, v: Vec3) => ({ x: xOff + v.x * scale, y: xyY - v.y * scale });
      const tvPt = (xOff: number, v: Vec3) => ({ x: xOff + v.x * scale, y: xyY + v.z * scale });

      return (
        <g>
          {/* XY Reference Line (always visible) */}
          <line x1={-315} y1={xyY} x2={315} y2={xyY} stroke="#0F172A" strokeWidth={1.6} />
          <text x={-328} y={xyY + 4} className="fill-slate-900 font-mono text-[11px] font-semibold">X</text>
          <text x={320} y={xyY + 4} className="fill-slate-900 font-mono text-[11px] font-semibold">Y</text>
          <text x={-310} y={xyY - 12} className="fill-sky-700 font-mono text-[9.5px]">VP</text>
          <text x={-310} y={xyY + 18} className="fill-emerald-700 font-mono text-[9.5px]">HP</text>

          {/* Horizontal depth loci Stage 1 TV -> Stage 2 TV */}
          {maxStage >= 2 && isVis('projectors') &&
            [0, 1, 4].map((vi) => {
              const p1 = tvPt(s1X, sol.stage1.vertices[vi]);
              const p2 = tvPt(s2X, sol.stage2.vertices[vi]);
              return (
                <line
                  key={`dlocus-${vi}`}
                  x1={p1.x}
                  y1={p1.y}
                  x2={p2.x}
                  y2={p2.y}
                  stroke="#CBD5E1"
                  strokeWidth={0.85}
                  strokeDasharray="4 3"
                />
              );
            })}

          {/* Horizontal height loci Stage 2 FV -> Stage 3 FV */}
          {maxStage >= 3 && isVis('projectors') &&
            [2, 3, 4].map((vi) => {
              const p2 = fvPt(s2X, sol.stage2.vertices[vi]);
              const p3 = fvPt(s3X, sol.stage3.vertices[vi]);
              return (
                <line
                  key={`hlocus-${vi}`}
                  x1={p2.x}
                  y1={p2.y}
                  x2={p3.x}
                  y2={p3.y}
                  stroke="#CBD5E1"
                  strokeWidth={0.85}
                  strokeDasharray="4 3"
                />
              );
            })}

          {stagesMeta.map((st) => {
            if (st.idx > maxStage) return null;
            const fvVerts = st.data.vertices.map((v) => fvPt(st.xOff, v));
            const tvVerts = st.data.vertices.map((v) => tvPt(st.xOff, v));
            const cFv = fvPt(st.xOff, st.data.baseCenter);
            const cTv = tvPt(st.xOff, st.data.baseCenter);

            return (
              <g key={st.idx}>
                {/* Stage caption */}
                <text
                  x={st.xOff + (st.idx === 1 ? -34 : 0)}
                  y={-152}
                  textAnchor="middle"
                  className="fill-slate-800 font-mono text-[9.5px] font-semibold"
                >
                  {st.title}
                </text>

                {/* Vertical projectors connecting FV and TV */}
                {isVis('projectors') &&
                  st.data.vertices.map((v, vi) => {
                    const f = fvPt(st.xOff, v);
                    const t = tvPt(st.xOff, v);
                    return (
                      <line
                        key={`proj-${vi}`}
                        x1={f.x}
                        y1={f.y}
                        x2={t.x}
                        y2={t.y}
                        stroke="#CBD5E1"
                        strokeWidth={0.8}
                        strokeDasharray="3 3"
                      />
                    );
                  })}

                {/* Front View edges */}
                {isVis('fv') &&
                  sol.edges.map(([u, v], ei) => {
                    const vis = st.data.fvVisible[ei];
                    if (!vis && (!state.m2qa1.showHidden || !isVis('hidden'))) return null;
                    return (
                      <line
                        key={`fv-${ei}`}
                        x1={fvVerts[u].x}
                        y1={fvVerts[u].y}
                        x2={fvVerts[v].x}
                        y2={fvVerts[v].y}
                        stroke="#0284C7"
                        strokeWidth={vis ? 1.85 : 1.15}
                        strokeDasharray={vis ? undefined : '4 2.5'}
                      />
                    );
                  })}

                {/* Top View edges */}
                {isVis('tv') &&
                  sol.edges.map(([u, v], ei) => {
                    const vis = st.data.tvVisible[ei];
                    if (!vis && (!state.m2qa1.showHidden || !isVis('hidden'))) return null;
                    return (
                      <line
                        key={`tv-${ei}`}
                        x1={tvVerts[u].x}
                        y1={tvVerts[u].y}
                        x2={tvVerts[v].x}
                        y2={tvVerts[v].y}
                        stroke="#059669"
                        strokeWidth={vis ? 1.85 : 1.15}
                        strokeDasharray={vis ? undefined : '4 2.5'}
                      />
                    );
                  })}

                {/* Axis centerline (oo1) */}
                {isVis('axis') && (
                  <g>
                    {isVis('fv') && (
                      <line
                        x1={cFv.x}
                        y1={cFv.y}
                        x2={fvVerts[4].x}
                        y2={fvVerts[4].y}
                        stroke="#D97706"
                        strokeWidth={1.1}
                        strokeDasharray="7 2.5 2 2.5"
                      />
                    )}
                    {isVis('tv') && (
                      <line
                        x1={cTv.x}
                        y1={cTv.y}
                        x2={tvVerts[4].x}
                        y2={tvVerts[4].y}
                        stroke="#D97706"
                        strokeWidth={1.1}
                        strokeDasharray="7 2.5 2 2.5"
                      />
                    )}
                    <circle cx={cFv.x} cy={cFv.y} r={2} fill="#D97706" />
                    <circle cx={cTv.x} cy={cTv.y} r={2} fill="#D97706" />
                  </g>
                )}

                {/* Stage 1 dimensions & labels */}
                {st.idx === 1 && (
                  <g>
                    <line
                      x1={fvVerts[3].x - 16}
                      y1={xyY}
                      x2={fvVerts[3].x - 16}
                      y2={fvVerts[4].y}
                      stroke="#475569"
                      strokeWidth={0.85}
                      markerStart="url(#egDimArrowStart)"
                      markerEnd="url(#egDimArrowEnd)"
                    />
                    <text x={fvVerts[3].x - 20} y={(xyY + fvVerts[4].y) / 2 + 3} textAnchor="end" className="fill-slate-700 font-mono text-[8.5px]">
                      {round1(state.m2qa1.axisHeight)}
                    </text>
                    <line
                      x1={tvVerts[3].x - 16}
                      y1={tvVerts[3].y}
                      x2={tvVerts[2].x - 16}
                      y2={tvVerts[2].y}
                      stroke="#475569"
                      strokeWidth={0.85}
                      markerStart="url(#egDimArrowStart)"
                      markerEnd="url(#egDimArrowEnd)"
                    />
                    <text x={tvVerts[3].x - 20} y={(tvVerts[3].y + tvVerts[2].y) / 2 + 3} textAnchor="end" className="fill-slate-700 font-mono text-[8.5px]">
                      {round1(state.m2qa1.baseEdge)}
                    </text>
                    {isVis('fv') && (
                      <>
                        <text x={fvVerts[4].x} y={fvVerts[4].y - 6} textAnchor="middle" className="fill-sky-700 font-mono text-[8.5px] font-semibold">o&apos;</text>
                        <text x={fvVerts[0].x + 3} y={xyY - 5} className="fill-sky-700 font-mono text-[7.5px]">a&apos;(b&apos;)</text>
                        <text x={fvVerts[3].x - 2} y={xyY - 5} textAnchor="end" className="fill-sky-700 font-mono text-[7.5px]">d&apos;(c&apos;)</text>
                      </>
                    )}
                    {isVis('tv') && (
                      <>
                        <text x={tvVerts[0].x + 4} y={tvVerts[0].y + 2} className="fill-emerald-700 font-mono text-[8px]">a</text>
                        <text x={tvVerts[1].x + 4} y={tvVerts[1].y + 4} className="fill-emerald-700 font-mono text-[8px]">b</text>
                        <text x={tvVerts[2].x - 8} y={tvVerts[2].y + 4} className="fill-emerald-700 font-mono text-[8px]">c</text>
                        <text x={tvVerts[3].x - 8} y={tvVerts[3].y + 2} className="fill-emerald-700 font-mono text-[8px]">d</text>
                        <text x={tvVerts[4].x + 3} y={tvVerts[4].y - 4} className="fill-amber-700 font-mono text-[8px]">o</text>
                      </>
                    )}
                  </g>
                )}

                {/* Stage 2 angle arc (θ_base) & labels */}
                {st.idx === 2 && (
                  <g>
                    {isVis('fv') && (() => {
                      const tbRad = (sol.thetaBase * Math.PI) / 180;
                      const rA = 20;
                      return (
                        <g>
                          <path
                            d={`M ${fvVerts[0].x - rA} ${xyY} A ${rA} ${rA} 0 0 1 ${fvVerts[0].x - rA * Math.cos(tbRad)} ${xyY - rA * Math.sin(tbRad)}`}
                            fill="none"
                            stroke="#0284C7"
                            strokeWidth={1}
                          />
                          <text
                            x={fvVerts[0].x - (rA + 10) * Math.cos(tbRad / 2) - 4}
                            y={xyY - (rA + 5) * Math.sin(tbRad / 2) + 2}
                            className="fill-sky-700 font-mono text-[8px] font-semibold"
                          >
                            {round1(sol.thetaBase)}°
                          </text>
                          <text x={fvVerts[4].x + 4} y={fvVerts[4].y - 4} className="fill-sky-700 font-mono text-[8.5px] font-semibold">o&apos;</text>
                          <text x={fvVerts[0].x + 3} y={xyY - 5} className="fill-sky-700 font-mono text-[7.5px]">a&apos;(b&apos;)</text>
                          <text x={fvVerts[3].x - 4} y={fvVerts[3].y - 5} textAnchor="end" className="fill-sky-700 font-mono text-[7.5px]">d&apos;(c&apos;)</text>
                        </g>
                      );
                    })()}
                    {isVis('tv') && (
                      <>
                        <text x={tvVerts[4].x + 5} y={tvVerts[4].y + 3} className="fill-amber-700 font-mono text-[8.5px] font-semibold">o</text>
                        <text x={tvVerts[0].x - 3} y={tvVerts[0].y - 4} textAnchor="middle" className="fill-emerald-700 font-mono text-[8px]">a</text>
                        <text x={tvVerts[1].x - 3} y={tvVerts[1].y + 10} textAnchor="middle" className="fill-emerald-700 font-mono text-[8px]">b</text>
                        <text x={tvVerts[2].x - 8} y={tvVerts[2].y + 6} className="fill-emerald-700 font-mono text-[8px]">c</text>
                        <text x={tvVerts[3].x - 8} y={tvVerts[3].y - 2} className="fill-emerald-700 font-mono text-[8px]">d</text>
                      </>
                    )}
                  </g>
                )}

                {/* Stage 3 angle arc (φ = 60° on edge ab) & labels */}
                {st.idx === 3 && (
                  <g>
                    {isVis('tv') && (() => {
                      const phiRad = (state.m2qa1.phiEdge * Math.PI) / 180;
                      const rP = 20;
                      // Extend edge ba to meet XY for crisp angle reference
                      const baX = tvVerts[0].x - tvVerts[1].x;
                      const baY = tvVerts[0].y - tvVerts[1].y;
                      const tXY = Math.abs(baY) > 1e-3 ? (xyY - tvVerts[0].y) / baY : 0;
                      const pXYx = tvVerts[0].x + tXY * baX;
                      return (
                        <g>
                          <line x1={tvVerts[0].x} y1={tvVerts[0].y} x2={pXYx} y2={xyY} stroke="#059669" strokeWidth={0.9} strokeDasharray="3 2" />
                          <path
                            d={`M ${pXYx - rP} ${xyY} A ${rP} ${rP} 0 0 0 ${pXYx - rP * Math.cos(phiRad)} ${xyY + rP * Math.sin(phiRad)}`}
                            fill="none"
                            stroke="#059669"
                            strokeWidth={1}
                          />
                          <text
                            x={pXYx - (rP + 13) * Math.cos(phiRad / 2)}
                            y={xyY + (rP + 8) * Math.sin(phiRad / 2) + 2}
                            textAnchor="middle"
                            className="fill-emerald-700 font-mono text-[8px] font-semibold"
                          >
                            {round1(state.m2qa1.phiEdge)}°
                          </text>
                          {sol.labels.map((lb, idx) => (
                            <text
                              key={`s3tv-${lb}`}
                              x={tvVerts[idx].x + (idx === 4 ? 5 : idx === 2 || idx === 3 ? -9 : 5)}
                              y={tvVerts[idx].y + (idx === 1 ? 10 : idx === 0 ? -4 : 3)}
                              className={idx === 4 ? 'fill-amber-700 font-mono text-[8.5px] font-semibold' : 'fill-emerald-700 font-mono text-[8px]'}
                            >
                              {lb}
                            </text>
                          ))}
                        </g>
                      );
                    })()}
                    {isVis('fv') &&
                      sol.labels.map((lb, idx) => (
                        <text
                          key={`s3fv-${lb}`}
                          x={fvVerts[idx].x + (idx === 4 ? 5 : idx === 2 ? -10 : 4)}
                          y={fvVerts[idx].y + (idx === 0 || idx === 1 ? 10 : -4)}
                          className={idx === 4 ? 'fill-amber-700 font-mono text-[8.5px] font-semibold' : 'fill-sky-700 font-mono text-[8px]'}
                        >
                          {lb}&apos;
                        </text>
                      ))}
                  </g>
                )}
              </g>
            );
          })}

          <text x={0} y={196} textAnchor="middle" className="fill-slate-500 font-mono text-[9.5px]">
            ALL DIMENSIONS ARE IN mm · θ(axis) = {round1(state.m2qa1.thetaAxis)}° · θ(base) = {round1(sol.thetaBase)}° · φ(ab) = {round1(state.m2qa1.phiEdge)}°
          </text>
        </g>
      );
    }

    // =========================================================================
    // MODULE 2 QUESTION 2: PENTAGONAL PYRAMID (CORNER a, SLANT oa θ=45°, φ=30° → β=45°)
    // =========================================================================
    if (state.activeSimId === 'm2_qa2_pent_pyramid') {
      const sol = solveModule2QA2(state.m2qa2);
      const scale = 1.95;
      const xyY = -8;
      const s1X = -175;
      const s2X = -45;
      const s3X = 185;

      const stagesMeta = [
        { idx: 1, xOff: s1X, data: sol.stage1, title: 'Stage 1: Axis ⊥ HP' },
        { idx: 2, xOff: s2X, data: sol.stage2, title: `Stage 2: θ(oa)=${round1(state.m2qa2.thetaSlant)}°` },
        { idx: 3, xOff: s3X, data: sol.stage3, title: `Stage 3: φ=${round1(state.m2qa2.phiSlant)}° → β=${round1(sol.betaSlant)}°` },
      ];

      const maxStage = Math.min(state.m2qa2.stage, Math.max(1, activeStep));
      const fvPt = (xOff: number, v: Vec3) => ({ x: xOff + v.x * scale, y: xyY - v.y * scale });
      const tvPt = (xOff: number, v: Vec3) => ({ x: xOff + v.x * scale, y: xyY + v.z * scale });

      return (
        <g>
          {/* XY Reference Line (always visible) */}
          <line x1={-315} y1={xyY} x2={315} y2={xyY} stroke="#0F172A" strokeWidth={1.6} />
          <text x={-328} y={xyY + 4} className="fill-slate-900 font-mono text-[11px] font-semibold">X</text>
          <text x={320} y={xyY + 4} className="fill-slate-900 font-mono text-[11px] font-semibold">Y</text>
          <text x={-310} y={xyY - 12} className="fill-sky-700 font-mono text-[9.5px]">VP</text>
          <text x={-310} y={xyY + 18} className="fill-emerald-700 font-mono text-[9.5px]">HP</text>

          {/* Horizontal depth loci Stage 1 TV -> Stage 2 TV */}
          {maxStage >= 2 && isVis('projectors') &&
            [0, 1, 2, 3, 4, 5].map((vi) => {
              const p1 = tvPt(s1X, sol.stage1.vertices[vi]);
              const p2 = tvPt(s2X, sol.stage2.vertices[vi]);
              return (
                <line
                  key={`q2-dlocus-${vi}`}
                  x1={p1.x}
                  y1={p1.y}
                  x2={p2.x}
                  y2={p2.y}
                  stroke="#CBD5E1"
                  strokeWidth={0.8}
                  strokeDasharray="4 3"
                />
              );
            })}

          {/* Horizontal height loci Stage 2 FV -> Stage 3 FV */}
          {maxStage >= 3 && isVis('projectors') &&
            [1, 2, 3, 4, 5].map((vi) => {
              const p2 = fvPt(s2X, sol.stage2.vertices[vi]);
              const p3 = fvPt(s3X, sol.stage3.vertices[vi]);
              return (
                <line
                  key={`q2-hlocus-${vi}`}
                  x1={p2.x}
                  y1={p2.y}
                  x2={p3.x}
                  y2={p3.y}
                  stroke="#CBD5E1"
                  strokeWidth={0.8}
                  strokeDasharray="4 3"
                />
              );
            })}

          {stagesMeta.map((st) => {
            if (st.idx > maxStage) return null;
            const fvVerts = st.data.vertices.map((v) => fvPt(st.xOff, v));
            const tvVerts = st.data.vertices.map((v) => tvPt(st.xOff, v));
            const cFv = fvPt(st.xOff, st.data.baseCenter);
            const cTv = tvPt(st.xOff, st.data.baseCenter);

            return (
              <g key={st.idx}>
                {/* Stage caption */}
                <text
                  x={st.idx === 1 ? st.xOff - 30 : st.idx === 2 ? st.xOff + 22 : st.xOff}
                  y={-162}
                  textAnchor="middle"
                  className="fill-slate-800 font-mono text-[9.5px] font-semibold"
                >
                  {st.title}
                </text>

                {/* Vertical projectors connecting FV and TV */}
                {isVis('projectors') &&
                  st.data.vertices.map((v, vi) => {
                    const f = fvPt(st.xOff, v);
                    const t = tvPt(st.xOff, v);
                    return (
                      <line
                        key={`q2-proj-${vi}`}
                        x1={f.x}
                        y1={f.y}
                        x2={t.x}
                        y2={t.y}
                        stroke="#CBD5E1"
                        strokeWidth={0.75}
                        strokeDasharray="3 3"
                      />
                    );
                  })}

                {/* Front View edges */}
                {isVis('fv') &&
                  sol.edges.map(([u, v], ei) => {
                    const vis = st.data.fvVisible[ei];
                    if (!vis && (!state.m2qa2.showHidden || !isVis('hidden'))) return null;
                    const isSlantOA = (u === 0 && v === 5) || (u === 5 && v === 0);
                    return (
                      <line
                        key={`q2-fv-${ei}`}
                        x1={fvVerts[u].x}
                        y1={fvVerts[u].y}
                        x2={fvVerts[v].x}
                        y2={fvVerts[v].y}
                        stroke={isSlantOA && vis ? '#0369A1' : '#0284C7'}
                        strokeWidth={vis ? (isSlantOA ? 2.15 : 1.7) : 1.1}
                        strokeDasharray={vis ? undefined : '4 2.5'}
                      />
                    );
                  })}

                {/* Top View edges */}
                {isVis('tv') &&
                  sol.edges.map(([u, v], ei) => {
                    const vis = st.data.tvVisible[ei];
                    if (!vis && (!state.m2qa2.showHidden || !isVis('hidden'))) return null;
                    const isSlantOA = (u === 0 && v === 5) || (u === 5 && v === 0);
                    return (
                      <line
                        key={`q2-tv-${ei}`}
                        x1={tvVerts[u].x}
                        y1={tvVerts[u].y}
                        x2={tvVerts[v].x}
                        y2={tvVerts[v].y}
                        stroke={isSlantOA && vis ? '#047857' : '#059669'}
                        strokeWidth={vis ? (isSlantOA ? 2.15 : 1.7) : 1.1}
                        strokeDasharray={vis ? undefined : '4 2.5'}
                      />
                    );
                  })}

                {/* Axis centerline (oo1) */}
                {isVis('axis') && (
                  <g>
                    {isVis('fv') && (
                      <line
                        x1={cFv.x}
                        y1={cFv.y}
                        x2={fvVerts[5].x}
                        y2={fvVerts[5].y}
                        stroke="#D97706"
                        strokeWidth={1.1}
                        strokeDasharray="7 2.5 2 2.5"
                      />
                    )}
                    {isVis('tv') && (
                      <line
                        x1={cTv.x}
                        y1={cTv.y}
                        x2={tvVerts[5].x}
                        y2={tvVerts[5].y}
                        stroke="#D97706"
                        strokeWidth={1.1}
                        strokeDasharray="7 2.5 2 2.5"
                      />
                    )}
                    <circle cx={cFv.x} cy={cFv.y} r={2} fill="#D97706" />
                    <circle cx={cTv.x} cy={cTv.y} r={2} fill="#D97706" />
                  </g>
                )}

                {/* Stage 1 dimensions & labels */}
                {st.idx === 1 && (
                  <g>
                    <line
                      x1={fvVerts[2].x - 16}
                      y1={xyY}
                      x2={fvVerts[2].x - 16}
                      y2={fvVerts[5].y}
                      stroke="#475569"
                      strokeWidth={0.85}
                      markerStart="url(#egDimArrowStart)"
                      markerEnd="url(#egDimArrowEnd)"
                    />
                    <text x={fvVerts[2].x - 20} y={(xyY + fvVerts[5].y) / 2 + 3} textAnchor="end" className="fill-slate-700 font-mono text-[8.5px]">
                      {round1(state.m2qa2.axisHeight)}
                    </text>
                    <line
                      x1={tvVerts[3].x - 16}
                      y1={tvVerts[3].y}
                      x2={tvVerts[2].x - 16}
                      y2={tvVerts[2].y}
                      stroke="#475569"
                      strokeWidth={0.85}
                      markerStart="url(#egDimArrowStart)"
                      markerEnd="url(#egDimArrowEnd)"
                    />
                    <text x={tvVerts[3].x - 20} y={(tvVerts[3].y + tvVerts[2].y) / 2 + 3} textAnchor="end" className="fill-slate-700 font-mono text-[8.5px]">
                      {round1(state.m2qa2.baseEdge)}
                    </text>
                    {isVis('fv') && (
                      <>
                        <text x={fvVerts[5].x} y={fvVerts[5].y - 6} textAnchor="middle" className="fill-sky-700 font-mono text-[8.5px] font-semibold">o&apos;</text>
                        <text x={fvVerts[0].x + 3} y={xyY - 5} className="fill-sky-700 font-mono text-[7.5px]">a&apos;</text>
                        <text x={fvVerts[1].x + 2} y={xyY + 11} textAnchor="middle" className="fill-sky-700 font-mono text-[7px]">b&apos;(e&apos;)</text>
                        <text x={fvVerts[2].x - 3} y={xyY + 11} textAnchor="end" className="fill-sky-700 font-mono text-[7px]">c&apos;(d&apos;)</text>
                      </>
                    )}
                    {isVis('tv') && (
                      <>
                        <text x={tvVerts[0].x + 5} y={tvVerts[0].y + 3} className="fill-emerald-700 font-mono text-[8px]">a</text>
                        <text x={tvVerts[1].x} y={tvVerts[1].y + 10} textAnchor="middle" className="fill-emerald-700 font-mono text-[8px]">b</text>
                        <text x={tvVerts[2].x - 8} y={tvVerts[2].y + 5} className="fill-emerald-700 font-mono text-[8px]">c</text>
                        <text x={tvVerts[3].x - 8} y={tvVerts[3].y - 1} className="fill-emerald-700 font-mono text-[8px]">d</text>
                        <text x={tvVerts[4].x} y={tvVerts[4].y - 5} textAnchor="middle" className="fill-emerald-700 font-mono text-[8px]">e</text>
                        <text x={tvVerts[5].x + 3} y={tvVerts[5].y - 4} className="fill-amber-700 font-mono text-[8px]">o</text>
                      </>
                    )}
                  </g>
                )}

                {/* Stage 2 angle arc (θ_slant) & labels */}
                {st.idx === 2 && (
                  <g>
                    {isVis('fv') && (() => {
                      const thRad = (state.m2qa2.thetaSlant * Math.PI) / 180;
                      const rA = 24;
                      return (
                        <g>
                          <path
                            d={`M ${fvVerts[0].x + rA} ${xyY} A ${rA} ${rA} 0 0 0 ${fvVerts[0].x + rA * Math.cos(thRad)} ${xyY - rA * Math.sin(thRad)}`}
                            fill="none"
                            stroke="#0284C7"
                            strokeWidth={1.05}
                          />
                          <text
                            x={fvVerts[0].x + (rA + 10) * Math.cos(thRad / 2)}
                            y={xyY - (rA + 4) * Math.sin(thRad / 2) + 2}
                            className="fill-sky-700 font-mono text-[8px] font-semibold"
                          >
                            {round1(state.m2qa2.thetaSlant)}°
                          </text>
                          <text x={fvVerts[5].x + 4} y={fvVerts[5].y - 4} className="fill-sky-700 font-mono text-[8.5px] font-semibold">o&apos;</text>
                          <text x={fvVerts[0].x - 2} y={xyY + 11} textAnchor="middle" className="fill-sky-700 font-mono text-[7.5px]">a&apos;</text>
                          <text x={fvVerts[1].x + 4} y={fvVerts[1].y + 10} className="fill-sky-700 font-mono text-[7px]">b&apos;(e&apos;)</text>
                          <text x={fvVerts[2].x - 4} y={fvVerts[2].y - 5} textAnchor="end" className="fill-sky-700 font-mono text-[7px]">c&apos;(d&apos;)</text>
                        </g>
                      );
                    })()}
                    {isVis('tv') && (
                      <>
                        <text x={tvVerts[5].x + 5} y={tvVerts[5].y + 3} className="fill-amber-700 font-mono text-[8.5px] font-semibold">o</text>
                        <text x={tvVerts[0].x + 2} y={tvVerts[0].y - 5} textAnchor="middle" className="fill-emerald-700 font-mono text-[8px]">a</text>
                        <text x={tvVerts[1].x + 2} y={tvVerts[1].y + 10} textAnchor="middle" className="fill-emerald-700 font-mono text-[8px]">b</text>
                        <text x={tvVerts[2].x - 8} y={tvVerts[2].y + 6} className="fill-emerald-700 font-mono text-[8px]">c</text>
                        <text x={tvVerts[3].x - 8} y={tvVerts[3].y - 2} className="fill-emerald-700 font-mono text-[8px]">d</text>
                        <text x={tvVerts[4].x + 2} y={tvVerts[4].y - 5} textAnchor="middle" className="fill-emerald-700 font-mono text-[8px]">e</text>
                      </>
                    )}
                  </g>
                )}

                {/* Stage 3: Apparent angle β construction (φ -> β) & labels */}
                {st.idx === 3 && (
                  <g>
                    {isVis('tv') && state.m2qa2.showBetaConstruction && isVis('betaArc') && (() => {
                      const oPt = tvVerts[5];
                      const aPt = tvVerts[0];
                      const phiRad = (state.m2qa2.phiSlant * Math.PI) / 180;
                      const betaRad = (sol.betaSlant * Math.PI) / 180;
                      const tlPx = sol.slantTL * scale;
                      const tvlPx = sol.slantTVL * scale;
                      const a2X = oPt.x - tlPx * Math.cos(phiRad);
                      const a2Y = oPt.y + tlPx * Math.sin(phiRad);
                      const arcStartX = oPt.x - tvlPx;
                      const arcStartY = oPt.y;
                      const rPhi = 34;
                      const rBeta = 20;
                      return (
                        <g>
                          {/* Reference horizontal through o */}
                          <line x1={oPt.x - tlPx - 10} y1={oPt.y} x2={oPt.x + 14} y2={oPt.y} stroke="#94A3B8" strokeWidth={0.8} strokeDasharray="3 3" />
                          {/* True length ray at φ to locate locus of a */}
                          <line x1={oPt.x} y1={oPt.y} x2={a2X} y2={a2Y} stroke="#7C3AED" strokeWidth={1.05} strokeDasharray="4 2.5" />
                          <circle cx={a2X} cy={a2Y} r={2.2} fill="#7C3AED" />
                          <text x={a2X - 5} y={a2Y + 3} textAnchor="end" className="fill-violet-700 font-mono text-[8px] font-semibold">a₂</text>
                          {/* Horizontal locus line through a2 and a */}
                          <line x1={a2X - 10} y1={a2Y} x2={aPt.x + 16} y2={a2Y} stroke="#7C3AED" strokeWidth={0.8} strokeDasharray="3 2.5" />
                          <text x={a2X + 18} y={a2Y + 10} className="fill-violet-600 font-mono text-[7px]">locus of a</text>
                          {/* Arc of radius TVL(oa) cutting locus at a */}
                          <path
                            d={`M ${arcStartX} ${arcStartY} A ${tvlPx} ${tvlPx} 0 0 0 ${aPt.x} ${aPt.y}`}
                            fill="none"
                            stroke="#D97706"
                            strokeWidth={0.95}
                            strokeDasharray="4 2.5"
                          />
                          {/* Angle arc for true φ */}
                          <path
                            d={`M ${oPt.x - rPhi} ${oPt.y} A ${rPhi} ${rPhi} 0 0 0 ${oPt.x - rPhi * Math.cos(phiRad)} ${oPt.y + rPhi * Math.sin(phiRad)}`}
                            fill="none"
                            stroke="#7C3AED"
                            strokeWidth={0.95}
                          />
                          <text
                            x={oPt.x - (rPhi + 15) * Math.cos(phiRad / 2)}
                            y={oPt.y + (rPhi + 8) * Math.sin(phiRad / 2) + 2}
                            textAnchor="middle"
                            className="fill-violet-700 font-mono text-[7.5px] font-semibold"
                          >
                            φ={round1(state.m2qa2.phiSlant)}°
                          </text>
                          {/* Angle arc for apparent β */}
                          <path
                            d={`M ${oPt.x - rBeta} ${oPt.y} A ${rBeta} ${rBeta} 0 0 0 ${oPt.x - rBeta * Math.cos(betaRad)} ${oPt.y + rBeta * Math.sin(betaRad)}`}
                            fill="none"
                            stroke="#059669"
                            strokeWidth={1.05}
                          />
                          <text
                            x={oPt.x - (rBeta + 10) * Math.cos(betaRad * 0.72)}
                            y={oPt.y + (rBeta + 11) * Math.sin(betaRad * 0.72) + 4}
                            textAnchor="middle"
                            className="fill-emerald-700 font-mono text-[7.5px] font-semibold"
                          >
                            β={round1(sol.betaSlant)}°
                          </text>
                        </g>
                      );
                    })()}
                    {isVis('tv') &&
                      sol.labels.map((lb, idx) => (
                        <text
                          key={`q2-s3tv-${lb}`}
                          x={tvVerts[idx].x + (idx === 5 ? 6 : idx === 2 || idx === 3 ? -9 : idx === 0 ? 6 : 5)}
                          y={tvVerts[idx].y + (idx === 2 || idx === 3 ? 9 : idx === 0 ? 6 : 3)}
                          className={idx === 5 ? 'fill-amber-700 font-mono text-[8.5px] font-semibold' : 'fill-emerald-700 font-mono text-[8px]'}
                        >
                          {lb}
                        </text>
                      ))}
                    {isVis('fv') &&
                      sol.labels.map((lb, idx) => (
                        <text
                          key={`q2-s3fv-${lb}`}
                          x={fvVerts[idx].x + (idx === 5 ? 5 : idx === 2 || idx === 3 ? -10 : 4)}
                          y={fvVerts[idx].y + (idx === 0 ? 10 : idx === 5 ? -4 : -3)}
                          className={idx === 5 ? 'fill-amber-700 font-mono text-[8.5px] font-semibold' : 'fill-sky-700 font-mono text-[8px]'}
                        >
                          {lb}&apos;
                        </text>
                      ))}
                  </g>
                )}
              </g>
            );
          })}

          <text x={0} y={196} textAnchor="middle" className="fill-slate-500 font-mono text-[9.5px]">
            TL(oa) = {round1(sol.slantTL)} mm · TVL(oa) = {round1(sol.slantTVL)} mm · θ = {round1(state.m2qa2.thetaSlant)}° · φ = {round1(state.m2qa2.phiSlant)}° · β = {round1(sol.betaSlant)}°
          </text>
        </g>
      );
    }

    // =========================================================================
    // MODULE 2 QUESTION 3: CONE (Ø50mm, 65mm, GENERATOR oa ON HP, φ=50° TO VP)
    // =========================================================================
    if (state.activeSimId === 'm2_qa3_cone') {
      const sol = solveModule2QA3(state.m2qa3);
      const scale = 1.48;
      const xyY = -12;
      const s1X = -215;
      const s2X = -65;
      const s3X = 185;

      const stagesMeta = [
        { idx: 1, xOff: s1X, data: sol.stage1, title: 'Stage 1: Axis ⊥ HP' },
        { idx: 2, xOff: s2X, data: sol.stage2, title: 'Stage 2: Generator oa on HP' },
        { idx: 3, xOff: s3X, data: sol.stage3, title: `Stage 3: φ=${round1(state.m2qa3.phiGenerator)}° VP (o near VP)` },
      ];

      const maxStage = Math.min(state.m2qa3.stage, Math.max(1, activeStep));
      const fvPt = (xOff: number, v: Vec3) => ({ x: xOff + v.x * scale, y: xyY - v.y * scale });
      const tvPt = (xOff: number, v: Vec3) => ({ x: xOff + v.x * scale, y: xyY + v.z * scale });

      return (
        <g>
          {/* XY Reference Line (always visible) */}
          <line x1={-315} y1={xyY} x2={315} y2={xyY} stroke="#0F172A" strokeWidth={1.6} />
          <text x={-328} y={xyY + 4} className="fill-slate-900 font-mono text-[11px] font-semibold">X</text>
          <text x={320} y={xyY + 4} className="fill-slate-900 font-mono text-[11px] font-semibold">Y</text>
          <text x={-310} y={xyY - 12} className="fill-sky-700 font-mono text-[9.5px]">VP</text>
          <text x={-310} y={xyY + 18} className="fill-emerald-700 font-mono text-[9.5px]">HP</text>

          {/* Horizontal depth loci Stage 1 TV -> Stage 2 TV */}
          {maxStage >= 2 && isVis('projectors') &&
            [0, 2, 4, 6].map((vi) => {
              const p1 = tvPt(s1X, sol.stage1.basePoints[vi]);
              const p2 = tvPt(s2X, sol.stage2.basePoints[vi]);
              return (
                <line
                  key={`q3-dlocus-${vi}`}
                  x1={p1.x}
                  y1={p1.y}
                  x2={p2.x}
                  y2={p2.y}
                  stroke="#CBD5E1"
                  strokeWidth={0.75}
                  strokeDasharray="4 3"
                />
              );
            })}

          {/* Horizontal height loci Stage 2 FV -> Stage 3 FV */}
          {maxStage >= 3 && isVis('projectors') &&
            [1, 2, 3, 4].map((vi) => {
              const p2 = fvPt(s2X, sol.stage2.basePoints[vi]);
              const p3 = fvPt(s3X, sol.stage3.basePoints[vi]);
              return (
                <line
                  key={`q3-hlocus-${vi}`}
                  x1={p2.x}
                  y1={p2.y}
                  x2={p3.x}
                  y2={p3.y}
                  stroke="#CBD5E1"
                  strokeWidth={0.75}
                  strokeDasharray="4 3"
                />
              );
            })}

          {stagesMeta.map((st) => {
            if (st.idx > maxStage) return null;
            const d = st.data;
            const nR = d.ringPoints.length;
            const fvRing = d.ringPoints.map((v) => fvPt(st.xOff, v));
            const tvRing = d.ringPoints.map((v) => tvPt(st.xOff, v));
            const fvBase = d.basePoints.map((v) => fvPt(st.xOff, v));
            const tvBase = d.basePoints.map((v) => tvPt(st.xOff, v));
            const oFv = fvPt(st.xOff, d.apex);
            const oTv = tvPt(st.xOff, d.apex);
            const cFv = fvPt(st.xOff, d.baseCenter);
            const cTv = tvPt(st.xOff, d.baseCenter);

            return (
              <g key={st.idx}>
                {/* Stage caption */}
                <text
                  x={st.idx === 1 ? st.xOff - 37 : st.idx === 2 ? st.xOff + 42 : st.xOff}
                  y={-152}
                  textAnchor="middle"
                  className="fill-slate-800 font-mono text-[9.5px] font-semibold"
                >
                  {st.title}
                </text>

                {/* Vertical projectors connecting FV and TV */}
                {isVis('projectors') && (
                  <g>
                    <line x1={oFv.x} y1={oFv.y} x2={oTv.x} y2={oTv.y} stroke="#CBD5E1" strokeWidth={0.75} strokeDasharray="3 3" />
                    <line x1={cFv.x} y1={cFv.y} x2={cTv.x} y2={cTv.y} stroke="#CBD5E1" strokeWidth={0.7} strokeDasharray="3 3" />
                    {[0, 2, 4, 6].map((bi) => (
                      <line
                        key={`q3-proj-${bi}`}
                        x1={fvBase[bi].x}
                        y1={fvBase[bi].y}
                        x2={tvBase[bi].x}
                        y2={tvBase[bi].y}
                        stroke="#CBD5E1"
                        strokeWidth={0.7}
                        strokeDasharray="3 3"
                      />
                    ))}
                  </g>
                )}

                {/* FRONT VIEW */}
                {isVis('fv') && (
                  <g>
                    {/* Smooth base curve / edge line */}
                    {Array.from({ length: nR }, (_, i) => {
                      const vis = d.ringFvVisible[i];
                      if (!vis && (!state.m2qa3.showHidden || !isVis('hidden'))) return null;
                      const p1 = fvRing[i];
                      const p2 = fvRing[(i + 1) % nR];
                      return (
                        <line
                          key={`q3-fvr-${i}`}
                          x1={p1.x}
                          y1={p1.y}
                          x2={p2.x}
                          y2={p2.y}
                          stroke="#0284C7"
                          strokeWidth={vis ? 1.75 : 1.05}
                          strokeDasharray={vis ? undefined : '4 2.5'}
                        />
                      );
                    })}
                    {/* 8 generators (if toggled) */}
                    {state.m2qa3.showGenerators && isVis('generators') &&
                      fvBase.map((bp, bi) => {
                        const vis = d.genFvVisible[bi] || bi === 0 || bi === 4;
                        return (
                          <line
                            key={`q3-fvg-${bi}`}
                            x1={oFv.x}
                            y1={oFv.y}
                            x2={bp.x}
                            y2={bp.y}
                            stroke={bi === 0 ? '#0369A1' : '#0284C7'}
                            strokeWidth={bi === 0 ? 1.5 : 0.7}
                            strokeOpacity={bi === 0 ? 0.95 : vis ? 0.45 : 0.3}
                            strokeDasharray={bi === 0 || vis ? undefined : '3 2.5'}
                          />
                        );
                      })}
                    {/* Outer tangent contour generators (always solid) */}
                    {d.fvTangents &&
                      d.fvTangents.map((ti) => (
                        <line
                          key={`q3-fvt-${ti}`}
                          x1={oFv.x}
                          y1={oFv.y}
                          x2={fvRing[ti].x}
                          y2={fvRing[ti].y}
                          stroke="#0284C7"
                          strokeWidth={1.85}
                        />
                      ))}
                  </g>
                )}

                {/* TOP VIEW */}
                {isVis('tv') && (
                  <g>
                    {/* Smooth base circle / ellipse */}
                    {Array.from({ length: nR }, (_, i) => {
                      const vis = d.ringTvVisible[i];
                      if (!vis && (!state.m2qa3.showHidden || !isVis('hidden'))) return null;
                      const p1 = tvRing[i];
                      const p2 = tvRing[(i + 1) % nR];
                      return (
                        <line
                          key={`q3-tvr-${i}`}
                          x1={p1.x}
                          y1={p1.y}
                          x2={p2.x}
                          y2={p2.y}
                          stroke="#059669"
                          strokeWidth={vis ? 1.75 : 1.05}
                          strokeDasharray={vis ? undefined : '4 2.5'}
                        />
                      );
                    })}
                    {/* 8 generators (if toggled) */}
                    {state.m2qa3.showGenerators && isVis('generators') &&
                      tvBase.map((bp, bi) => {
                        const vis = d.genTvVisible[bi];
                        if (!vis && (!state.m2qa3.showHidden || !isVis('hidden'))) return null;
                        const isResting = bi === 0;
                        return (
                          <line
                            key={`q3-tvg-${bi}`}
                            x1={oTv.x}
                            y1={oTv.y}
                            x2={bp.x}
                            y2={bp.y}
                            stroke={isResting ? '#047857' : '#059669'}
                            strokeWidth={isResting ? 1.35 : 0.7}
                            strokeOpacity={isResting ? 0.9 : vis ? 0.45 : 0.45}
                            strokeDasharray={vis ? undefined : '4 2.5'}
                          />
                        );
                      })}
                    {/* Outer tangent contour generators (always solid) */}
                    {d.tvTangents &&
                      d.tvTangents.map((ti) => (
                        <line
                          key={`q3-tvt-${ti}`}
                          x1={oTv.x}
                          y1={oTv.y}
                          x2={tvRing[ti].x}
                          y2={tvRing[ti].y}
                          stroke="#059669"
                          strokeWidth={1.85}
                        />
                      ))}
                  </g>
                )}

                {/* Axis centerline (oo1) */}
                {isVis('axis') && (
                  <g>
                    {isVis('fv') && (
                      <line
                        x1={cFv.x}
                        y1={cFv.y}
                        x2={oFv.x}
                        y2={oFv.y}
                        stroke="#D97706"
                        strokeWidth={1.1}
                        strokeDasharray="7 2.5 2 2.5"
                      />
                    )}
                    {isVis('tv') && (
                      <line
                        x1={cTv.x}
                        y1={cTv.y}
                        x2={oTv.x}
                        y2={oTv.y}
                        stroke="#D97706"
                        strokeWidth={1.1}
                        strokeDasharray="7 2.5 2 2.5"
                      />
                    )}
                    <circle cx={cFv.x} cy={cFv.y} r={2} fill="#D97706" />
                    <circle cx={cTv.x} cy={cTv.y} r={2} fill="#D97706" />
                  </g>
                )}

                {/* Stage 1 dimensions & labels */}
                {st.idx === 1 && (
                  <g>
                    <line
                      x1={fvBase[4].x - 14}
                      y1={xyY}
                      x2={fvBase[4].x - 14}
                      y2={oFv.y}
                      stroke="#475569"
                      strokeWidth={0.85}
                      markerStart="url(#egDimArrowStart)"
                      markerEnd="url(#egDimArrowEnd)"
                    />
                    <text x={fvBase[4].x - 18} y={(xyY + oFv.y) / 2 + 3} textAnchor="end" className="fill-slate-700 font-mono text-[8.5px]">
                      {round1(state.m2qa3.axisHeight)}
                    </text>
                    <line
                      x1={tvBase[4].x}
                      y1={tvBase[6].y + 16}
                      x2={tvBase[0].x}
                      y2={tvBase[6].y + 16}
                      stroke="#475569"
                      strokeWidth={0.85}
                      markerStart="url(#egDimArrowStart)"
                      markerEnd="url(#egDimArrowEnd)"
                    />
                    <text x={(tvBase[4].x + tvBase[0].x) / 2} y={tvBase[6].y + 27} textAnchor="middle" className="fill-slate-700 font-mono text-[8.5px]">
                      Ø{round1(state.m2qa3.diameter)}
                    </text>
                    {isVis('fv') && (
                      <>
                        <text x={oFv.x} y={oFv.y - 6} textAnchor="middle" className="fill-sky-700 font-mono text-[8.5px] font-semibold">o&apos;</text>
                        <text x={fvBase[0].x + 3} y={xyY + 10} className="fill-sky-700 font-mono text-[7.5px]">a&apos;</text>
                        <text x={fvBase[4].x - 3} y={xyY + 10} textAnchor="end" className="fill-sky-700 font-mono text-[7.5px]">e&apos;</text>
                        <text x={fvBase[2].x} y={xyY + 10} textAnchor="middle" className="fill-sky-700 font-mono text-[7px]">c&apos;(g&apos;)</text>
                      </>
                    )}
                    {isVis('tv') && (
                      <>
                        <text x={tvBase[0].x + 5} y={tvBase[0].y + 3} className="fill-emerald-700 font-mono text-[7.5px]">a</text>
                        <text x={tvBase[1].x + 5} y={tvBase[1].y} className="fill-emerald-700 font-mono text-[7px]">b</text>
                        <text x={tvBase[2].x} y={tvBase[2].y - 5} textAnchor="middle" className="fill-emerald-700 font-mono text-[7.5px]">c</text>
                        <text x={tvBase[3].x - 7} y={tvBase[3].y} className="fill-emerald-700 font-mono text-[7px]">d</text>
                        <text x={tvBase[4].x - 9} y={tvBase[4].y + 3} className="fill-emerald-700 font-mono text-[7.5px]">e</text>
                        <text x={tvBase[5].x - 7} y={tvBase[5].y + 7} className="fill-emerald-700 font-mono text-[7px]">f</text>
                        <text x={tvBase[6].x} y={tvBase[6].y + 9} textAnchor="middle" className="fill-emerald-700 font-mono text-[7.5px]">g</text>
                        <text x={tvBase[7].x + 5} y={tvBase[7].y + 7} className="fill-emerald-700 font-mono text-[7px]">h</text>
                        <text x={oTv.x + 4} y={oTv.y - 3} className="fill-amber-700 font-mono text-[7px]">o(o₁)</text>
                      </>
                    )}
                  </g>
                )}

                {/* Stage 2 labels */}
                {st.idx === 2 && (
                  <g>
                    {isVis('fv') && (
                      <>
                        <text x={oFv.x + 4} y={xyY - 5} className="fill-sky-700 font-mono text-[8.5px] font-semibold">o&apos;</text>
                        <text x={fvBase[0].x - 4} y={xyY + 11} textAnchor="middle" className="fill-sky-700 font-mono text-[7.5px]">a&apos;</text>
                        <text x={fvBase[4].x - 4} y={fvBase[4].y - 5} textAnchor="end" className="fill-sky-700 font-mono text-[7.5px]">e&apos;</text>
                        <text x={cFv.x - 6} y={cFv.y + 3} textAnchor="end" className="fill-amber-700 font-mono text-[7px]">o₁&apos;</text>
                      </>
                    )}
                    {isVis('tv') && (
                      <>
                        <text x={oTv.x + 5} y={oTv.y + 3} className="fill-amber-700 font-mono text-[8.5px] font-semibold">o</text>
                        <text x={tvBase[0].x + 5} y={tvBase[0].y + 3} className="fill-emerald-700 font-mono text-[7.5px]">a</text>
                        <text x={tvBase[2].x} y={tvBase[2].y - 5} textAnchor="middle" className="fill-emerald-700 font-mono text-[7.5px]">c</text>
                        <text x={tvBase[4].x - 9} y={tvBase[4].y + 3} className="fill-emerald-700 font-mono text-[7.5px]">e</text>
                        <text x={tvBase[6].x} y={tvBase[6].y + 10} textAnchor="middle" className="fill-emerald-700 font-mono text-[7.5px]">g</text>
                      </>
                    )}
                  </g>
                )}

                {/* Stage 3: True φ = 50° angle arc on resting generator oa & labels */}
                {st.idx === 3 && (
                  <g>
                    {isVis('tv') && (() => {
                      const phiRad = (state.m2qa3.phiGenerator * Math.PI) / 180;
                      const rP = 20;
                      const dx = oTv.x - tvBase[0].x;
                      const dy = oTv.y - tvBase[0].y;
                      const tXY = Math.abs(dy) > 1e-3 ? (xyY - oTv.y) / dy : 0;
                      const pXYx = oTv.x + tXY * dx;
                      return (
                        <g>
                          <line x1={oTv.x} y1={oTv.y} x2={pXYx} y2={xyY} stroke="#059669" strokeWidth={0.95} strokeDasharray="3 2" />
                          <path
                            d={`M ${pXYx - rP} ${xyY} A ${rP} ${rP} 0 0 0 ${pXYx - rP * Math.cos(phiRad)} ${xyY + rP * Math.sin(phiRad)}`}
                            fill="none"
                            stroke="#059669"
                            strokeWidth={1.05}
                          />
                          <text
                            x={pXYx - (rP + 13) * Math.cos(phiRad / 2)}
                            y={xyY + (rP + 9) * Math.sin(phiRad / 2) + 2}
                            textAnchor="middle"
                            className="fill-emerald-700 font-mono text-[8px] font-semibold"
                          >
                            {round1(state.m2qa3.phiGenerator)}°
                          </text>
                          <text x={oTv.x + 5} y={oTv.y + 3} className="fill-amber-700 font-mono text-[8.5px] font-semibold">o</text>
                          <text x={tvBase[0].x - 7} y={tvBase[0].y + 8} className="fill-emerald-700 font-mono text-[7.5px]">a</text>
                          <text x={tvBase[2].x - 8} y={tvBase[2].y - 3} className="fill-emerald-700 font-mono text-[7.5px]">c</text>
                          <text x={tvBase[4].x - 9} y={tvBase[4].y + 2} className="fill-emerald-700 font-mono text-[7.5px]">e</text>
                          <text x={tvBase[6].x + 5} y={tvBase[6].y + 6} className="fill-emerald-700 font-mono text-[7.5px]">g</text>
                        </g>
                      );
                    })()}
                    {isVis('fv') && (
                      <>
                        <text x={oFv.x + 4} y={xyY - 5} className="fill-sky-700 font-mono text-[8.5px] font-semibold">o&apos;</text>
                        <text x={fvBase[0].x + 3} y={xyY + 11} textAnchor="middle" className="fill-sky-700 font-mono text-[7.5px]">a&apos;</text>
                        <text x={fvBase[2].x} y={fvBase[2].y - 5} textAnchor="middle" className="fill-sky-700 font-mono text-[7.5px]">c&apos;</text>
                        <text x={fvBase[4].x - 9} y={fvBase[4].y + 2} className="fill-sky-700 font-mono text-[7.5px]">e&apos;</text>
                        <text x={fvBase[6].x + 4} y={fvBase[6].y + 10} textAnchor="middle" className="fill-sky-700 font-mono text-[7.5px]">g&apos;</text>
                      </>
                    )}
                  </g>
                )}
              </g>
            );
          })}

          <text x={0} y={196} textAnchor="middle" className="fill-slate-500 font-mono text-[9.5px]">
            Ø{round1(state.m2qa3.diameter)} mm · Axis = {round1(state.m2qa3.axisHeight)} mm · L = {round1(sol.generatorLength)} mm · α(axis) = {round1(sol.halfConeAngle)}° · φ(oa) = {round1(state.m2qa3.phiGenerator)}° (True)
          </text>
        </g>
      );
    }

    // =========================================================================
    // MODULE 2 QUESTION 4: PENTAGONAL PYRAMID (30mm, 65mm, AXIS θ=30°, TV β=35°)
    // =========================================================================
    if (state.activeSimId === 'm2_qa4_pent_axis') {
      const sol = solveModule2QA4(state.m2qa4);
      const scale = 1.42;
      const xyY = -12;
      const s1X = -205;
      const s2X = -70;
      const s3X = 185;

      const stagesMeta = [
        { idx: 1, xOff: s1X, data: sol.stage1, title: 'Stage 1: Axis ⊥ HP' },
        { idx: 2, xOff: s2X, data: sol.stage2, title: `Stage 2: Axis θ=${round1(state.m2qa4.thetaAxis)}° HP` },
        { idx: 3, xOff: s3X, data: sol.stage3, title: `Stage 3: Axis TV β=${round1(state.m2qa4.betaAxis)}° XY` },
      ];

      const maxStage = Math.min(state.m2qa4.stage, Math.max(1, activeStep));
      const fvPt = (xOff: number, v: Vec3) => ({ x: xOff + v.x * scale, y: xyY - v.y * scale });
      const tvPt = (xOff: number, v: Vec3) => ({ x: xOff + v.x * scale, y: xyY + v.z * scale });

      return (
        <g>
          {/* XY Reference Line (always visible) */}
          <line x1={-315} y1={xyY} x2={315} y2={xyY} stroke="#0F172A" strokeWidth={1.6} />
          <text x={-328} y={xyY + 4} className="fill-slate-900 font-mono text-[11px] font-semibold">X</text>
          <text x={320} y={xyY + 4} className="fill-slate-900 font-mono text-[11px] font-semibold">Y</text>
          <text x={-310} y={xyY - 12} className="fill-sky-700 font-mono text-[9.5px]">VP</text>
          <text x={-310} y={xyY + 18} className="fill-emerald-700 font-mono text-[9.5px]">HP</text>

          {/* Horizontal depth loci Stage 1 TV -> Stage 2 TV */}
          {maxStage >= 2 && isVis('projectors') &&
            [0, 1, 2, 3, 4, 5].map((vi) => {
              const p1 = tvPt(s1X, sol.stage1.vertices[vi]);
              const p2 = tvPt(s2X, sol.stage2.vertices[vi]);
              return (
                <line
                  key={`q4-dlocus-${vi}`}
                  x1={p1.x}
                  y1={p1.y}
                  x2={p2.x}
                  y2={p2.y}
                  stroke="#CBD5E1"
                  strokeWidth={0.75}
                  strokeDasharray="4 3"
                />
              );
            })}

          {/* Horizontal height loci Stage 2 FV -> Stage 3 FV */}
          {maxStage >= 3 && isVis('projectors') &&
            [1, 2, 3, 4, 5].map((vi) => {
              const p2 = fvPt(s2X, sol.stage2.vertices[vi]);
              const p3 = fvPt(s3X, sol.stage3.vertices[vi]);
              return (
                <line
                  key={`q4-hlocus-${vi}`}
                  x1={p2.x}
                  y1={p2.y}
                  x2={p3.x}
                  y2={p3.y}
                  stroke="#CBD5E1"
                  strokeWidth={0.75}
                  strokeDasharray="4 3"
                />
              );
            })}

          {stagesMeta.map((st) => {
            if (st.idx > maxStage) return null;
            const fvVerts = st.data.vertices.map((v) => fvPt(st.xOff, v));
            const tvVerts = st.data.vertices.map((v) => tvPt(st.xOff, v));
            const cFv = fvPt(st.xOff, st.data.baseCenter);
            const cTv = tvPt(st.xOff, st.data.baseCenter);

            return (
              <g key={st.idx}>
                {/* Stage caption */}
                <text
                  x={st.idx === 1 ? st.xOff - 32 : st.idx === 2 ? st.xOff + 16 : st.xOff}
                  y={-152}
                  textAnchor="middle"
                  className="fill-slate-800 font-mono text-[9.5px] font-semibold"
                >
                  {st.title}
                </text>

                {/* Vertical projectors connecting FV and TV */}
                {isVis('projectors') &&
                  st.data.vertices.map((v, vi) => {
                    const f = fvPt(st.xOff, v);
                    const t = tvPt(st.xOff, v);
                    return (
                      <line
                        key={`q4-proj-${vi}`}
                        x1={f.x}
                        y1={f.y}
                        x2={t.x}
                        y2={t.y}
                        stroke="#CBD5E1"
                        strokeWidth={0.7}
                        strokeDasharray="3 3"
                      />
                    );
                  })}

                {/* Front View edges */}
                {isVis('fv') &&
                  sol.edges.map(([u, v], ei) => {
                    const vis = st.data.fvVisible[ei];
                    if (!vis && (!state.m2qa4.showHidden || !isVis('hidden'))) return null;
                    return (
                      <line
                        key={`q4-fv-${ei}`}
                        x1={fvVerts[u].x}
                        y1={fvVerts[u].y}
                        x2={fvVerts[v].x}
                        y2={fvVerts[v].y}
                        stroke="#0284C7"
                        strokeWidth={vis ? 1.8 : 1.1}
                        strokeDasharray={vis ? undefined : '4 2.5'}
                      />
                    );
                  })}

                {/* Top View edges */}
                {isVis('tv') &&
                  sol.edges.map(([u, v], ei) => {
                    const vis = st.data.tvVisible[ei];
                    if (!vis && (!state.m2qa4.showHidden || !isVis('hidden'))) return null;
                    return (
                      <line
                        key={`q4-tv-${ei}`}
                        x1={tvVerts[u].x}
                        y1={tvVerts[u].y}
                        x2={tvVerts[v].x}
                        y2={tvVerts[v].y}
                        stroke="#059669"
                        strokeWidth={vis ? 1.8 : 1.1}
                        strokeDasharray={vis ? undefined : '4 2.5'}
                      />
                    );
                  })}

                {/* Axis centerline (o1o2) */}
                {isVis('axis') && (
                  <g>
                    {isVis('fv') && (
                      <line
                        x1={cFv.x}
                        y1={cFv.y}
                        x2={fvVerts[5].x}
                        y2={fvVerts[5].y}
                        stroke="#D97706"
                        strokeWidth={1.1}
                        strokeDasharray="7 2.5 2 2.5"
                      />
                    )}
                    {isVis('tv') && (
                      <line
                        x1={cTv.x}
                        y1={cTv.y}
                        x2={tvVerts[5].x}
                        y2={tvVerts[5].y}
                        stroke="#D97706"
                        strokeWidth={1.1}
                        strokeDasharray="7 2.5 2 2.5"
                      />
                    )}
                    <circle cx={cFv.x} cy={cFv.y} r={2} fill="#D97706" />
                    <circle cx={cTv.x} cy={cTv.y} r={2} fill="#D97706" />
                  </g>
                )}

                {/* Stage 1 dimensions & labels */}
                {st.idx === 1 && (
                  <g>
                    <line
                      x1={fvVerts[2].x - 16}
                      y1={xyY}
                      x2={fvVerts[2].x - 16}
                      y2={fvVerts[5].y}
                      stroke="#475569"
                      strokeWidth={0.85}
                      markerStart="url(#egDimArrowStart)"
                      markerEnd="url(#egDimArrowEnd)"
                    />
                    <text x={fvVerts[2].x - 20} y={(xyY + fvVerts[5].y) / 2 + 3} textAnchor="end" className="fill-slate-700 font-mono text-[8.5px]">
                      {round1(state.m2qa4.axisHeight)}
                    </text>
                    <line
                      x1={tvVerts[3].x - 16}
                      y1={tvVerts[3].y}
                      x2={tvVerts[2].x - 16}
                      y2={tvVerts[2].y}
                      stroke="#475569"
                      strokeWidth={0.85}
                      markerStart="url(#egDimArrowStart)"
                      markerEnd="url(#egDimArrowEnd)"
                    />
                    <text x={tvVerts[3].x - 20} y={(tvVerts[3].y + tvVerts[2].y) / 2 + 3} textAnchor="end" className="fill-slate-700 font-mono text-[8.5px]">
                      {round1(state.m2qa4.baseEdge)}
                    </text>
                    {isVis('fv') && (
                      <>
                        <text x={fvVerts[5].x} y={fvVerts[5].y - 6} textAnchor="middle" className="fill-sky-700 font-mono text-[8.5px] font-semibold">o₁&apos;</text>
                        <text x={fvVerts[0].x + 3} y={xyY + 10} className="fill-sky-700 font-mono text-[7.5px]">a&apos;</text>
                        <text x={fvVerts[1].x + 2} y={xyY + 10} textAnchor="middle" className="fill-sky-700 font-mono text-[7px]">b&apos;(e&apos;)</text>
                        <text x={fvVerts[2].x - 3} y={xyY + 10} textAnchor="end" className="fill-sky-700 font-mono text-[7px]">c&apos;(d&apos;)</text>
                      </>
                    )}
                    {isVis('tv') && (
                      <>
                        <text x={tvVerts[0].x + 5} y={tvVerts[0].y + 3} className="fill-emerald-700 font-mono text-[8px]">a</text>
                        <text x={tvVerts[1].x} y={tvVerts[1].y + 10} textAnchor="middle" className="fill-emerald-700 font-mono text-[8px]">b</text>
                        <text x={tvVerts[2].x - 8} y={tvVerts[2].y + 5} className="fill-emerald-700 font-mono text-[8px]">c</text>
                        <text x={tvVerts[3].x - 8} y={tvVerts[3].y - 1} className="fill-emerald-700 font-mono text-[8px]">d</text>
                        <text x={tvVerts[4].x} y={tvVerts[4].y - 5} textAnchor="middle" className="fill-emerald-700 font-mono text-[8px]">e</text>
                        <text x={tvVerts[5].x + 3} y={tvVerts[5].y - 4} className="fill-amber-700 font-mono text-[7px]">o₁(o₂)</text>
                      </>
                    )}
                  </g>
                )}

                {/* Stage 2 angle arc (θ_axis = 30° on extended axis) & labels */}
                {st.idx === 2 && (
                  <g>
                    {isVis('fv') && (() => {
                      const thRad = (state.m2qa4.thetaAxis * Math.PI) / 180;
                      const rA = 24;
                      const dx = cFv.x - fvVerts[5].x;
                      const dy = cFv.y - fvVerts[5].y;
                      const tXY = Math.abs(dy) > 1e-3 ? (xyY - cFv.y) / dy : 0;
                      const pXYx = cFv.x + tXY * dx;
                      return (
                        <g>
                          <line x1={cFv.x} y1={cFv.y} x2={pXYx} y2={xyY} stroke="#D97706" strokeWidth={0.9} strokeDasharray="3 2" />
                          <path
                            d={`M ${pXYx + rA} ${xyY} A ${rA} ${rA} 0 0 0 ${pXYx + rA * Math.cos(thRad)} ${xyY - rA * Math.sin(thRad)}`}
                            fill="none"
                            stroke="#D97706"
                            strokeWidth={1.05}
                          />
                          <text
                            x={pXYx + (rA + 12) * Math.cos(thRad / 2)}
                            y={xyY - (rA + 4) * Math.sin(thRad / 2) + 2}
                            className="fill-amber-700 font-mono text-[8px] font-semibold"
                          >
                            {round1(state.m2qa4.thetaAxis)}°
                          </text>
                          <text x={fvVerts[5].x + 4} y={fvVerts[5].y - 4} className="fill-sky-700 font-mono text-[8.5px] font-semibold">o₁&apos;</text>
                          <text x={fvVerts[0].x + 2} y={xyY + 11} textAnchor="middle" className="fill-sky-700 font-mono text-[7.5px]">a&apos;</text>
                          <text x={fvVerts[1].x + 4} y={fvVerts[1].y + 9} className="fill-sky-700 font-mono text-[7px]">b&apos;(e&apos;)</text>
                          <text x={fvVerts[2].x - 4} y={fvVerts[2].y - 5} textAnchor="end" className="fill-sky-700 font-mono text-[7px]">c&apos;(d&apos;)</text>
                          <text x={cFv.x - 5} y={cFv.y + 3} textAnchor="end" className="fill-amber-700 font-mono text-[7px]">o₂&apos;</text>
                        </g>
                      );
                    })()}
                    {isVis('tv') && (
                      <>
                        <text x={tvVerts[5].x + 5} y={tvVerts[5].y + 3} className="fill-amber-700 font-mono text-[8.5px] font-semibold">o₁</text>
                        <text x={cTv.x - 3} y={cTv.y - 5} textAnchor="middle" className="fill-amber-700 font-mono text-[7px]">o₂</text>
                        <text x={tvVerts[0].x + 2} y={tvVerts[0].y - 5} textAnchor="middle" className="fill-emerald-700 font-mono text-[8px]">a</text>
                        <text x={tvVerts[1].x + 2} y={tvVerts[1].y + 10} textAnchor="middle" className="fill-emerald-700 font-mono text-[8px]">b</text>
                        <text x={tvVerts[2].x - 8} y={tvVerts[2].y + 6} className="fill-emerald-700 font-mono text-[8px]">c</text>
                        <text x={tvVerts[3].x - 8} y={tvVerts[3].y - 2} className="fill-emerald-700 font-mono text-[8px]">d</text>
                        <text x={tvVerts[4].x + 2} y={tvVerts[4].y - 5} textAnchor="middle" className="fill-emerald-700 font-mono text-[8px]">e</text>
                      </>
                    )}
                  </g>
                )}

                {/* Stage 3 angle arc (β = 35° on extended axis TV) & labels */}
                {st.idx === 3 && (
                  <g>
                    {isVis('tv') && (() => {
                      const betaRad = (state.m2qa4.betaAxis * Math.PI) / 180;
                      const rP = 22;
                      const dx = tvVerts[5].x - cTv.x;
                      const dy = tvVerts[5].y - cTv.y;
                      const tXY = Math.abs(dy) > 1e-3 ? (xyY - tvVerts[5].y) / dy : 0;
                      const pXYx = tvVerts[5].x + tXY * dx;
                      return (
                        <g>
                          <line x1={tvVerts[5].x} y1={tvVerts[5].y} x2={pXYx} y2={xyY} stroke="#D97706" strokeWidth={0.95} strokeDasharray="3 2" />
                          <path
                            d={`M ${pXYx - rP} ${xyY} A ${rP} ${rP} 0 0 0 ${pXYx - rP * Math.cos(betaRad)} ${xyY + rP * Math.sin(betaRad)}`}
                            fill="none"
                            stroke="#D97706"
                            strokeWidth={1.05}
                          />
                          <text
                            x={pXYx - (rP + 13) * Math.cos(betaRad / 2)}
                            y={xyY + (rP + 8) * Math.sin(betaRad / 2) + 2}
                            textAnchor="middle"
                            className="fill-amber-700 font-mono text-[8px] font-semibold"
                          >
                            {round1(state.m2qa4.betaAxis)}°
                          </text>
                          {sol.labels.map((lb, idx) => (
                            <text
                              key={`q4-s3tv-${lb}`}
                              x={tvVerts[idx].x + (idx === 5 ? 6 : idx === 2 || idx === 3 ? -9 : idx === 0 ? 5 : 4)}
                              y={tvVerts[idx].y + (idx === 2 || idx === 3 ? 8 : idx === 0 ? 7 : 3)}
                              className={idx === 5 ? 'fill-amber-700 font-mono text-[8.5px] font-semibold' : 'fill-emerald-700 font-mono text-[8px]'}
                            >
                              {lb}
                            </text>
                          ))}
                          <text x={cTv.x - 10} y={cTv.y + 8} className="fill-amber-700 font-mono text-[7px]">o₂</text>
                        </g>
                      );
                    })()}
                    {isVis('fv') && (
                      <>
                        {sol.labels.map((lb, idx) => (
                          <text
                            key={`q4-s3fv-${lb}`}
                            x={fvVerts[idx].x + (idx === 5 ? 5 : idx === 2 || idx === 3 ? -10 : 4)}
                            y={fvVerts[idx].y + (idx === 0 ? 10 : idx === 5 ? -4 : -3)}
                            className={idx === 5 ? 'fill-amber-700 font-mono text-[8.5px] font-semibold' : 'fill-sky-700 font-mono text-[8px]'}
                          >
                            {lb}&apos;
                          </text>
                        ))}
                        <text x={cFv.x - 10} y={cFv.y + 4} className="fill-amber-700 font-mono text-[7px]">o₂&apos;</text>
                      </>
                    )}
                  </g>
                )}
              </g>
            );
          })}

          <text x={0} y={196} textAnchor="middle" className="fill-slate-500 font-mono text-[9.5px]">
            Base = {round1(state.m2qa4.baseEdge)} mm · Axis = {round1(state.m2qa4.axisHeight)} mm · θ(axis) = {round1(state.m2qa4.thetaAxis)}° · TVL = {round1(sol.axisTVL)} mm · β(TV) = {round1(state.m2qa4.betaAxis)}° (Direct)
          </text>
        </g>
      );
    }

    // =========================================================================
    // MODULE 2 QUESTION 5: PENTAGONAL PRISM (30mm, 70mm, FACE 45° HP, EDGE 30° VP)
    // =========================================================================
    if (state.activeSimId === 'm2_qa5_pent_prism') {
      const sol = solveModule2QA5(state.m2qa5);
      const scale = 1.24;
      const xyY = -20;
      const s1X = -210;
      const s2X = -75;
      const s3X = 185;

      const stagesMeta = [
        { idx: 1, xOff: s1X, data: sol.stage1, title: 'Stage 1: Axis ⊥ HP' },
        { idx: 2, xOff: s2X, data: sol.stage2, title: `Stage 2: Face θ=${round1(state.m2qa5.thetaFace)}° HP` },
        { idx: 3, xOff: s3X, data: sol.stage3, title: `Stage 3: Edge 1–2 φ=${round1(state.m2qa5.phiEdge)}° VP` },
      ];

      const maxStage = Math.min(state.m2qa5.stage, Math.max(1, activeStep));
      const fvPt = (xOff: number, v: Vec3) => ({ x: xOff + v.x * scale, y: xyY - v.y * scale });
      const tvPt = (xOff: number, v: Vec3) => ({ x: xOff + v.x * scale, y: xyY + v.z * scale });

      return (
        <g>
          {/* XY Reference Line (always visible) */}
          <line x1={-315} y1={xyY} x2={315} y2={xyY} stroke="#0F172A" strokeWidth={1.6} />
          <text x={-328} y={xyY + 4} className="fill-slate-900 font-mono text-[11px] font-semibold">X</text>
          <text x={320} y={xyY + 4} className="fill-slate-900 font-mono text-[11px] font-semibold">Y</text>
          <text x={-310} y={xyY - 12} className="fill-sky-700 font-mono text-[9.5px]">VP</text>
          <text x={-310} y={xyY + 18} className="fill-emerald-700 font-mono text-[9.5px]">HP</text>

          {/* Horizontal depth loci Stage 1 TV -> Stage 2 TV */}
          {maxStage >= 2 && isVis('projectors') &&
            [0, 1, 2, 3, 4].map((vi) => {
              const p1 = tvPt(s1X, sol.stage1.vertices[vi]);
              const p2 = tvPt(s2X, sol.stage2.vertices[vi + 5]);
              return (
                <line
                  key={`q5-dlocus-${vi}`}
                  x1={p1.x}
                  y1={p1.y}
                  x2={p2.x}
                  y2={p2.y}
                  stroke="#CBD5E1"
                  strokeWidth={0.75}
                  strokeDasharray="4 3"
                />
              );
            })}

          {/* Horizontal height loci Stage 2 FV -> Stage 3 FV */}
          {maxStage >= 3 && isVis('projectors') &&
            [2, 3, 5, 7, 8].map((vi) => {
              const p2 = fvPt(s2X, sol.stage2.vertices[vi]);
              const p3 = fvPt(s3X, sol.stage3.vertices[vi]);
              return (
                <line
                  key={`q5-hlocus-${vi}`}
                  x1={p2.x}
                  y1={p2.y}
                  x2={p3.x}
                  y2={p3.y}
                  stroke="#CBD5E1"
                  strokeWidth={0.75}
                  strokeDasharray="4 3"
                />
              );
            })}

          {stagesMeta.map((st) => {
            if (st.idx > maxStage) return null;
            const fvVerts = st.data.vertices.map((v) => fvPt(st.xOff, v));
            const tvVerts = st.data.vertices.map((v) => tvPt(st.xOff, v));
            const botFv = fvPt(st.xOff, st.data.bottomCenter);
            const topFv = fvPt(st.xOff, st.data.topCenter);
            const botTv = tvPt(st.xOff, st.data.bottomCenter);
            const topTv = tvPt(st.xOff, st.data.topCenter);

            return (
              <g key={st.idx}>
                {/* Stage caption */}
                <text
                  x={st.idx === 1 ? st.xOff - 28 : st.idx === 2 ? st.xOff + 10 : st.xOff}
                  y={-156}
                  textAnchor="middle"
                  className="fill-slate-800 font-mono text-[9.5px] font-semibold"
                >
                  {st.title}
                </text>

                {/* Vertical projectors connecting FV and TV */}
                {isVis('projectors') &&
                  st.data.vertices.map((v, vi) => {
                    const f = fvPt(st.xOff, v);
                    const t = tvPt(st.xOff, v);
                    return (
                      <line
                        key={`q5-proj-${vi}`}
                        x1={f.x}
                        y1={f.y}
                        x2={t.x}
                        y2={t.y}
                        stroke="#CBD5E1"
                        strokeWidth={0.65}
                        strokeDasharray="3 3"
                      />
                    );
                  })}

                {/* Front View edges */}
                {isVis('fv') &&
                  sol.edges.map(([u, v], ei) => {
                    const vis = st.data.fvVisible[ei];
                    if (!vis && (!state.m2qa5.showHidden || !isVis('hidden'))) return null;
                    return (
                      <line
                        key={`q5-fv-${ei}`}
                        x1={fvVerts[u].x}
                        y1={fvVerts[u].y}
                        x2={fvVerts[v].x}
                        y2={fvVerts[v].y}
                        stroke="#0284C7"
                        strokeWidth={vis ? 1.75 : 1.05}
                        strokeDasharray={vis ? undefined : '4 2.5'}
                      />
                    );
                  })}

                {/* Top View edges */}
                {isVis('tv') &&
                  sol.edges.map(([u, v], ei) => {
                    const vis = st.data.tvVisible[ei];
                    if (!vis && (!state.m2qa5.showHidden || !isVis('hidden'))) return null;
                    const isRestEdge = u === 0 && v === 1;
                    return (
                      <line
                        key={`q5-tv-${ei}`}
                        x1={tvVerts[u].x}
                        y1={tvVerts[u].y}
                        x2={tvVerts[v].x}
                        y2={tvVerts[v].y}
                        stroke={isRestEdge ? '#047857' : '#059669'}
                        strokeWidth={vis ? (isRestEdge ? 2.15 : 1.75) : (isRestEdge ? 1.35 : 1.05)}
                        strokeDasharray={vis ? undefined : '4 2.5'}
                      />
                    );
                  })}

                {/* Axis centerline (o1o2) */}
                {isVis('axis') && (
                  <g>
                    {isVis('fv') && (
                      <line
                        x1={botFv.x}
                        y1={botFv.y}
                        x2={topFv.x}
                        y2={topFv.y}
                        stroke="#D97706"
                        strokeWidth={1.1}
                        strokeDasharray="7 2.5 2 2.5"
                      />
                    )}
                    {isVis('tv') && (
                      <line
                        x1={botTv.x}
                        y1={botTv.y}
                        x2={topTv.x}
                        y2={topTv.y}
                        stroke="#D97706"
                        strokeWidth={1.1}
                        strokeDasharray="7 2.5 2 2.5"
                      />
                    )}
                    <circle cx={botFv.x} cy={botFv.y} r={1.9} fill="#D97706" />
                    <circle cx={topFv.x} cy={topFv.y} r={1.9} fill="#D97706" />
                  </g>
                )}

                {/* Stage 1 dimensions & labels */}
                {st.idx === 1 && (
                  <g>
                    <line
                      x1={fvVerts[3].x - 14}
                      y1={xyY}
                      x2={fvVerts[3].x - 14}
                      y2={fvVerts[8].y}
                      stroke="#475569"
                      strokeWidth={0.85}
                      markerStart="url(#egDimArrowStart)"
                      markerEnd="url(#egDimArrowEnd)"
                    />
                    <text x={fvVerts[3].x - 18} y={(xyY + fvVerts[8].y) / 2 + 3} textAnchor="end" className="fill-slate-700 font-mono text-[8.5px]">
                      {round1(state.m2qa5.axisHeight)}
                    </text>
                    <line
                      x1={tvVerts[0].x + 14}
                      y1={tvVerts[1].y}
                      x2={tvVerts[0].x + 14}
                      y2={tvVerts[0].y}
                      stroke="#475569"
                      strokeWidth={0.85}
                      markerStart="url(#egDimArrowStart)"
                      markerEnd="url(#egDimArrowEnd)"
                    />
                    <text x={tvVerts[0].x + 18} y={(tvVerts[1].y + tvVerts[0].y) / 2 + 3} className="fill-slate-700 font-mono text-[8px]">
                      {round1(state.m2qa5.baseEdge)}
                    </text>
                    {isVis('fv') && (
                      <>
                        <text x={fvVerts[5].x + 2} y={fvVerts[5].y - 5} textAnchor="middle" className="fill-sky-700 font-mono text-[7px]">a&apos;(b&apos;)</text>
                        <text x={fvVerts[8].x} y={fvVerts[8].y - 5} textAnchor="middle" className="fill-sky-700 font-mono text-[7px]">d&apos;</text>
                        <text x={fvVerts[0].x + 2} y={xyY + 10} textAnchor="middle" className="fill-sky-700 font-mono text-[7px]">1&apos;(2&apos;)</text>
                        <text x={fvVerts[3].x} y={xyY + 10} textAnchor="middle" className="fill-sky-700 font-mono text-[7px]">4&apos;</text>
                      </>
                    )}
                    {isVis('tv') && (
                      <>
                        <text x={tvVerts[0].x + 4} y={tvVerts[0].y + 8} className="fill-emerald-700 font-mono text-[6.8px]">a(1)</text>
                        <text x={tvVerts[1].x + 4} y={tvVerts[1].y - 3} className="fill-emerald-700 font-mono text-[6.8px]">b(2)</text>
                        <text x={tvVerts[2].x - 4} y={tvVerts[2].y - 5} textAnchor="middle" className="fill-emerald-700 font-mono text-[6.8px]">c(3)</text>
                        <text x={tvVerts[3].x - 4} y={tvVerts[3].y + 3} textAnchor="end" className="fill-emerald-700 font-mono text-[6.8px]">d(4)</text>
                        <text x={tvVerts[4].x - 4} y={tvVerts[4].y + 9} textAnchor="middle" className="fill-emerald-700 font-mono text-[6.8px]">e(5)</text>
                      </>
                    )}
                  </g>
                )}

                {/* Stage 2 angle arc (θ_face = 45°) & labels */}
                {st.idx === 2 && (
                  <g>
                    {isVis('fv') && (() => {
                      const thRad = (state.m2qa5.thetaFace * Math.PI) / 180;
                      const rA = 22;
                      return (
                        <g>
                          <path
                            d={`M ${fvVerts[0].x + rA} ${xyY} A ${rA} ${rA} 0 0 0 ${fvVerts[0].x + rA * Math.cos(thRad)} ${xyY - rA * Math.sin(thRad)}`}
                            fill="none"
                            stroke="#0284C7"
                            strokeWidth={1.05}
                          />
                          <text
                            x={fvVerts[0].x + (rA + 10) * Math.cos(thRad / 2)}
                            y={xyY - (rA + 3) * Math.sin(thRad / 2) + 2}
                            className="fill-sky-700 font-mono text-[8px] font-semibold"
                          >
                            {round1(state.m2qa5.thetaFace)}°
                          </text>
                          <text x={fvVerts[0].x} y={xyY + 11} textAnchor="middle" className="fill-sky-700 font-mono text-[7px]">1&apos;(2&apos;)</text>
                          <text x={fvVerts[5].x + 4} y={fvVerts[5].y + 3} className="fill-sky-700 font-mono text-[7px]">a&apos;(b&apos;)</text>
                          <text x={fvVerts[8].x} y={fvVerts[8].y - 5} textAnchor="middle" className="fill-sky-700 font-mono text-[7px]">d&apos;</text>
                          <text x={fvVerts[3].x - 4} y={fvVerts[3].y + 3} textAnchor="end" className="fill-sky-700 font-mono text-[7px]">4&apos;</text>
                        </g>
                      );
                    })()}
                    {isVis('tv') && (
                      <>
                        <text x={tvVerts[5].x + 4} y={tvVerts[5].y + 8} className="fill-emerald-700 font-mono text-[7px]">a</text>
                        <text x={tvVerts[6].x + 4} y={tvVerts[6].y - 2} className="fill-emerald-700 font-mono text-[7px]">b</text>
                        <text x={tvVerts[7].x} y={tvVerts[7].y - 5} textAnchor="middle" className="fill-emerald-700 font-mono text-[7px]">c</text>
                        <text x={tvVerts[8].x - 6} y={tvVerts[8].y + 3} className="fill-emerald-700 font-mono text-[7px]">d</text>
                        <text x={tvVerts[9].x} y={tvVerts[9].y + 9} textAnchor="middle" className="fill-emerald-700 font-mono text-[7px]">e</text>
                        <text x={tvVerts[3].x - 7} y={tvVerts[3].y + 3} className="fill-emerald-700 font-mono text-[7px]">4</text>
                        <text x={tvVerts[0].x + 2} y={tvVerts[0].y + 9} textAnchor="middle" className="fill-amber-700 font-mono text-[7px]">1</text>
                        <text x={tvVerts[1].x + 2} y={tvVerts[1].y - 4} textAnchor="middle" className="fill-amber-700 font-mono text-[7px]">2</text>
                      </>
                    )}
                  </g>
                )}

                {/* Stage 3 angle arc (φ = 30° on resting edge 1–2) & labels */}
                {st.idx === 3 && (
                  <g>
                    {isVis('tv') && (() => {
                      const phiRad = (state.m2qa5.phiEdge * Math.PI) / 180;
                      const rP = 20;
                      const dx = tvVerts[1].x - tvVerts[0].x;
                      const dy = tvVerts[1].y - tvVerts[0].y;
                      const tXY = Math.abs(dy) > 1e-3 ? (xyY - tvVerts[1].y) / dy : 0;
                      const pXYx = tvVerts[1].x + tXY * dx;
                      return (
                        <g>
                          <line x1={tvVerts[1].x} y1={tvVerts[1].y} x2={pXYx} y2={xyY} stroke="#059669" strokeWidth={0.95} strokeDasharray="3 2" />
                          <path
                            d={`M ${pXYx + rP} ${xyY} A ${rP} ${rP} 0 0 1 ${pXYx + rP * Math.cos(phiRad)} ${xyY + rP * Math.sin(phiRad)}`}
                            fill="none"
                            stroke="#059669"
                            strokeWidth={1.05}
                          />
                          <text
                            x={pXYx + (rP + 12) * Math.cos(phiRad / 2)}
                            y={xyY + (rP + 7) * Math.sin(phiRad / 2) + 2}
                            textAnchor="middle"
                            className="fill-emerald-700 font-mono text-[8px] font-semibold"
                          >
                            {round1(state.m2qa5.phiEdge)}°
                          </text>
                          {sol.bottomLabels.map((lb, idx) => (
                            <text
                              key={`q5-s3tvb-${lb}`}
                              x={tvVerts[idx].x + (idx === 3 ? -8 : idx === 0 ? 4 : -6)}
                              y={tvVerts[idx].y + (idx === 0 || idx === 4 ? 9 : idx === 2 ? -3 : 4)}
                              className={idx === 0 || idx === 1 ? 'fill-amber-700 font-mono text-[7.5px] font-semibold' : 'fill-emerald-700 font-mono text-[7px]'}
                            >
                              {lb}
                            </text>
                          ))}
                          {sol.topLabels.map((lb, idx) => (
                            <text
                              key={`q5-s3tvt-${lb}`}
                              x={tvVerts[idx + 5].x + (idx === 1 || idx === 2 ? -3 : 5)}
                              y={tvVerts[idx + 5].y + (idx === 1 || idx === 2 ? -4 : 6)}
                              className="fill-emerald-700 font-mono text-[7px]"
                            >
                              {lb}
                            </text>
                          ))}
                        </g>
                      );
                    })()}
                    {isVis('fv') && (
                      <>
                        {sol.bottomLabels.map((lb, idx) => (
                          <text
                            key={`q5-s3fvb-${lb}`}
                            x={fvVerts[idx].x + (idx === 3 ? -8 : idx === 0 ? 3 : -4)}
                            y={fvVerts[idx].y + (idx === 0 || idx === 1 ? 10 : -4)}
                            className={idx === 0 || idx === 1 ? 'fill-amber-700 font-mono text-[7.5px] font-semibold' : 'fill-sky-700 font-mono text-[7px]'}
                          >
                            {lb}&apos;
                          </text>
                        ))}
                        {sol.topLabels.map((lb, idx) => (
                          <text
                            key={`q5-s3fvt-${lb}`}
                            x={fvVerts[idx + 5].x + 4}
                            y={fvVerts[idx + 5].y + (idx === 3 ? -4 : 3)}
                            className="fill-sky-700 font-mono text-[7px]"
                          >
                            {lb}&apos;
                          </text>
                        ))}
                      </>
                    )}
                  </g>
                )}
              </g>
            );
          })}

          <text x={0} y={196} textAnchor="middle" className="fill-slate-500 font-mono text-[9.5px]">
            Base = {round1(state.m2qa5.baseEdge)} mm · H = {round1(state.m2qa5.axisHeight)} mm · Face θ = {round1(state.m2qa5.thetaFace)}° HP · Edge 1–2 φ = {round1(state.m2qa5.phiEdge)}° VP · TVL(axis) = {round1(sol.axisTVL)} mm
          </text>
        </g>
      );
    }

    // =========================================================================
    // MODULE 2 QUESTION 6: HEXAGONAL PRISM (20mm, 40mm, AXIS 30° HP & 45° VP → β=54.7°)
    // =========================================================================
    if (state.activeSimId === 'm2_qa6_hex_prism') {
      const sol = solveModule2QA6(state.m2qa6);
      const scale = 1.65;
      const xyY = -12;
      const s1X = -205;
      const s2X = -65;
      const s3X = 185;

      const stagesMeta = [
        { idx: 1, xOff: s1X, data: sol.stage1, title: 'Stage 1: Axis ⊥ HP' },
        { idx: 2, xOff: s2X, data: sol.stage2, title: `Stage 2: Axis θ=${round1(state.m2qa6.thetaAxis)}° HP` },
        { idx: 3, xOff: s3X, data: sol.stage3, title: `Stage 3: φ=${round1(state.m2qa6.phiAxis)}° → β=${round1(sol.betaAxis)}°` },
      ];

      const maxStage = Math.min(state.m2qa6.stage, Math.max(1, activeStep));
      const fvPt = (xOff: number, v: Vec3) => ({ x: xOff + v.x * scale, y: xyY - v.y * scale });
      const tvPt = (xOff: number, v: Vec3) => ({ x: xOff + v.x * scale, y: xyY + v.z * scale });

      return (
        <g>
          {/* XY Reference Line (always visible) */}
          <line x1={-315} y1={xyY} x2={315} y2={xyY} stroke="#0F172A" strokeWidth={1.6} />
          <text x={-328} y={xyY + 4} className="fill-slate-900 font-mono text-[11px] font-semibold">X</text>
          <text x={320} y={xyY + 4} className="fill-slate-900 font-mono text-[11px] font-semibold">Y</text>
          <text x={-310} y={xyY - 12} className="fill-sky-700 font-mono text-[9.5px]">VP</text>
          <text x={-310} y={xyY + 18} className="fill-emerald-700 font-mono text-[9.5px]">HP</text>

          {/* Horizontal depth loci Stage 1 TV -> Stage 2 TV */}
          {maxStage >= 2 && isVis('projectors') &&
            [0, 1, 2, 5].map((vi) => {
              const p1 = tvPt(s1X, sol.stage1.vertices[vi]);
              const p2 = tvPt(s2X, sol.stage2.vertices[vi + 6]);
              return (
                <line
                  key={`q6-dlocus-${vi}`}
                  x1={p1.x}
                  y1={p1.y}
                  x2={p2.x}
                  y2={p2.y}
                  stroke="#CBD5E1"
                  strokeWidth={0.75}
                  strokeDasharray="4 3"
                />
              );
            })}

          {/* Horizontal height loci Stage 2 FV -> Stage 3 FV */}
          {maxStage >= 3 && isVis('projectors') &&
            [2, 3, 6, 8, 9].map((vi) => {
              const p2 = fvPt(s2X, sol.stage2.vertices[vi]);
              const p3 = fvPt(s3X, sol.stage3.vertices[vi]);
              return (
                <line
                  key={`q6-hlocus-${vi}`}
                  x1={p2.x}
                  y1={p2.y}
                  x2={p3.x}
                  y2={p3.y}
                  stroke="#CBD5E1"
                  strokeWidth={0.75}
                  strokeDasharray="4 3"
                />
              );
            })}

          {stagesMeta.map((st) => {
            if (st.idx > maxStage) return null;
            const fvVerts = st.data.vertices.map((v) => fvPt(st.xOff, v));
            const tvVerts = st.data.vertices.map((v) => tvPt(st.xOff, v));
            const botFv = fvPt(st.xOff, st.data.bottomCenter);
            const topFv = fvPt(st.xOff, st.data.topCenter);
            const botTv = tvPt(st.xOff, st.data.bottomCenter);
            const topTv = tvPt(st.xOff, st.data.topCenter);

            return (
              <g key={st.idx}>
                {/* Stage caption */}
                <text
                  x={st.idx === 1 ? st.xOff - 28 : st.idx === 2 ? st.xOff + 14 : st.xOff}
                  y={-152}
                  textAnchor="middle"
                  className="fill-slate-800 font-mono text-[9.5px] font-semibold"
                >
                  {st.title}
                </text>

                {/* Vertical projectors connecting FV and TV */}
                {isVis('projectors') &&
                  st.data.vertices.map((v, vi) => {
                    const f = fvPt(st.xOff, v);
                    const t = tvPt(st.xOff, v);
                    return (
                      <line
                        key={`q6-proj-${vi}`}
                        x1={f.x}
                        y1={f.y}
                        x2={t.x}
                        y2={t.y}
                        stroke="#CBD5E1"
                        strokeWidth={0.65}
                        strokeDasharray="3 3"
                      />
                    );
                  })}

                {/* Front View edges */}
                {isVis('fv') &&
                  sol.edges.map(([u, v], ei) => {
                    const vis = st.data.fvVisible[ei];
                    if (!vis && (!state.m2qa6.showHidden || !isVis('hidden'))) return null;
                    return (
                      <line
                        key={`q6-fv-${ei}`}
                        x1={fvVerts[u].x}
                        y1={fvVerts[u].y}
                        x2={fvVerts[v].x}
                        y2={fvVerts[v].y}
                        stroke="#0284C7"
                        strokeWidth={vis ? 1.75 : 1.05}
                        strokeDasharray={vis ? undefined : '4 2.5'}
                      />
                    );
                  })}

                {/* Top View edges */}
                {isVis('tv') &&
                  sol.edges.map(([u, v], ei) => {
                    const vis = st.data.tvVisible[ei];
                    if (!vis && (!state.m2qa6.showHidden || !isVis('hidden'))) return null;
                    const isRestEdge = u === 0 && v === 1;
                    return (
                      <line
                        key={`q6-tv-${ei}`}
                        x1={tvVerts[u].x}
                        y1={tvVerts[u].y}
                        x2={tvVerts[v].x}
                        y2={tvVerts[v].y}
                        stroke={isRestEdge ? '#047857' : '#059669'}
                        strokeWidth={vis ? (isRestEdge ? 2.15 : 1.75) : (isRestEdge ? 1.35 : 1.05)}
                        strokeDasharray={vis ? undefined : '4 2.5'}
                      />
                    );
                  })}

                {/* Axis centerline (o1o2) */}
                {isVis('axis') && (
                  <g>
                    {isVis('fv') && (
                      <line
                        x1={botFv.x}
                        y1={botFv.y}
                        x2={topFv.x}
                        y2={topFv.y}
                        stroke="#D97706"
                        strokeWidth={1.15}
                        strokeDasharray="7 2.5 2 2.5"
                      />
                    )}
                    {isVis('tv') && (
                      <line
                        x1={botTv.x}
                        y1={botTv.y}
                        x2={topTv.x}
                        y2={topTv.y}
                        stroke="#D97706"
                        strokeWidth={1.15}
                        strokeDasharray="7 2.5 2 2.5"
                      />
                    )}
                    <circle cx={botFv.x} cy={botFv.y} r={1.9} fill="#D97706" />
                    <circle cx={topFv.x} cy={topFv.y} r={1.9} fill="#D97706" />
                  </g>
                )}

                {/* Stage 1 dimensions & labels */}
                {st.idx === 1 && (
                  <g>
                    <line
                      x1={fvVerts[4].x - 14}
                      y1={xyY}
                      x2={fvVerts[4].x - 14}
                      y2={fvVerts[10].y}
                      stroke="#475569"
                      strokeWidth={0.85}
                      markerStart="url(#egDimArrowStart)"
                      markerEnd="url(#egDimArrowEnd)"
                    />
                    <text x={fvVerts[4].x - 18} y={(xyY + fvVerts[10].y) / 2 + 3} textAnchor="end" className="fill-slate-700 font-mono text-[8.5px]">
                      {round1(state.m2qa6.axisHeight)}
                    </text>
                    <line
                      x1={tvVerts[0].x + 14}
                      y1={tvVerts[1].y}
                      x2={tvVerts[0].x + 14}
                      y2={tvVerts[0].y}
                      stroke="#475569"
                      strokeWidth={0.85}
                      markerStart="url(#egDimArrowStart)"
                      markerEnd="url(#egDimArrowEnd)"
                    />
                    <text x={tvVerts[0].x + 18} y={(tvVerts[1].y + tvVerts[0].y) / 2 + 3} className="fill-slate-700 font-mono text-[8px]">
                      {round1(state.m2qa6.baseEdge)}
                    </text>
                    {isVis('fv') && (
                      <>
                        <text x={fvVerts[6].x + 2} y={fvVerts[6].y - 5} textAnchor="middle" className="fill-sky-700 font-mono text-[7px]">a&apos;(b&apos;)</text>
                        <text x={fvVerts[10].x - 2} y={fvVerts[10].y - 5} textAnchor="middle" className="fill-sky-700 font-mono text-[7px]">e&apos;(d&apos;)</text>
                        <text x={fvVerts[0].x + 2} y={xyY + 10} textAnchor="middle" className="fill-sky-700 font-mono text-[7px]">1&apos;(2&apos;)</text>
                        <text x={fvVerts[4].x - 2} y={xyY + 10} textAnchor="middle" className="fill-sky-700 font-mono text-[7px]">5&apos;(4&apos;)</text>
                      </>
                    )}
                    {isVis('tv') && (
                      <>
                        <text x={tvVerts[0].x + 4} y={tvVerts[0].y + 8} className="fill-emerald-700 font-mono text-[6.8px]">a(1)</text>
                        <text x={tvVerts[1].x + 4} y={tvVerts[1].y - 3} className="fill-emerald-700 font-mono text-[6.8px]">b(2)</text>
                        <text x={tvVerts[2].x} y={tvVerts[2].y - 5} textAnchor="middle" className="fill-emerald-700 font-mono text-[6.8px]">c(3)</text>
                        <text x={tvVerts[3].x - 5} y={tvVerts[3].y - 3} textAnchor="end" className="fill-emerald-700 font-mono text-[6.8px]">d(4)</text>
                        <text x={tvVerts[4].x - 5} y={tvVerts[4].y + 8} textAnchor="end" className="fill-emerald-700 font-mono text-[6.8px]">e(5)</text>
                        <text x={tvVerts[5].x} y={tvVerts[5].y + 9} textAnchor="middle" className="fill-emerald-700 font-mono text-[6.8px]">f(6)</text>
                      </>
                    )}
                  </g>
                )}

                {/* Stage 2 angle arc (θ_axis = 30° on extended axis) & labels */}
                {st.idx === 2 && (
                  <g>
                    {isVis('fv') && (() => {
                      const thRad = (state.m2qa6.thetaAxis * Math.PI) / 180;
                      const rA = 20;
                      const dx = botFv.x - topFv.x;
                      const dy = botFv.y - topFv.y;
                      const tXY = Math.abs(dy) > 1e-3 ? (xyY - botFv.y) / dy : 0;
                      const pXYx = botFv.x + tXY * dx;
                      return (
                        <g>
                          <line x1={botFv.x} y1={botFv.y} x2={pXYx} y2={xyY} stroke="#D97706" strokeWidth={0.85} strokeDasharray="3 2" />
                          <path
                            d={`M ${pXYx + rA} ${xyY} A ${rA} ${rA} 0 0 0 ${pXYx + rA * Math.cos(thRad)} ${xyY - rA * Math.sin(thRad)}`}
                            fill="none"
                            stroke="#D97706"
                            strokeWidth={1.05}
                          />
                          <text
                            x={pXYx + (rA + 11) * Math.cos(thRad / 2)}
                            y={xyY - (rA + 4) * Math.sin(thRad / 2) + 2}
                            className="fill-amber-700 font-mono text-[7.5px] font-semibold"
                          >
                            {round1(state.m2qa6.thetaAxis)}°
                          </text>
                          <text x={fvVerts[0].x} y={xyY + 11} textAnchor="middle" className="fill-sky-700 font-mono text-[7px]">1&apos;(2&apos;)</text>
                          <text x={fvVerts[6].x + 4} y={fvVerts[6].y + 3} className="fill-sky-700 font-mono text-[7px]">a&apos;(b&apos;)</text>
                          <text x={fvVerts[10].x} y={fvVerts[10].y - 5} textAnchor="middle" className="fill-sky-700 font-mono text-[7px]">e&apos;(d&apos;)</text>
                          <text x={fvVerts[4].x - 4} y={fvVerts[4].y + 3} textAnchor="end" className="fill-sky-700 font-mono text-[7px]">5&apos;(4&apos;)</text>
                        </g>
                      );
                    })()}
                    {isVis('tv') && (
                      <>
                        <text x={topTv.x + 5} y={topTv.y + 3} className="fill-amber-700 font-mono text-[7px]">o₁</text>
                        <text x={botTv.x - 4} y={botTv.y - 4} textAnchor="end" className="fill-amber-700 font-mono text-[7px]">o₂</text>
                        <text x={tvVerts[6].x + 4} y={tvVerts[6].y + 8} className="fill-emerald-700 font-mono text-[7px]">a</text>
                        <text x={tvVerts[7].x + 4} y={tvVerts[7].y - 2} className="fill-emerald-700 font-mono text-[7px]">b</text>
                        <text x={tvVerts[9].x - 5} y={tvVerts[9].y - 2} textAnchor="end" className="fill-emerald-700 font-mono text-[7px]">d</text>
                        <text x={tvVerts[10].x - 5} y={tvVerts[10].y + 8} textAnchor="end" className="fill-emerald-700 font-mono text-[7px]">e</text>
                        <text x={tvVerts[0].x + 2} y={tvVerts[0].y + 9} textAnchor="middle" className="fill-amber-700 font-mono text-[7px]">1</text>
                        <text x={tvVerts[1].x + 2} y={tvVerts[1].y - 4} textAnchor="middle" className="fill-amber-700 font-mono text-[7px]">2</text>
                      </>
                    )}
                  </g>
                )}

                {/* Stage 3: Apparent angle β construction (φ -> β) & labels */}
                {st.idx === 3 && (
                  <g>
                    {isVis('tv') && state.m2qa6.showBetaConstruction && isVis('betaArc') && (() => {
                      const phiRad = (state.m2qa6.phiAxis * Math.PI) / 180;
                      const betaRad = (sol.betaAxis * Math.PI) / 180;
                      const tlPx = sol.axisTL * scale;
                      const tvlPx = sol.axisTVL * scale;
                      const o2RefX = topTv.x - tlPx * Math.cos(phiRad);
                      const o2RefY = topTv.y + tlPx * Math.sin(phiRad);
                      const arcStartX = topTv.x - tvlPx;
                      const arcStartY = topTv.y;
                      const rPhi = 32;
                      const rBeta = 19;
                      return (
                        <g>
                          {/* Reference horizontal through o1 */}
                          <line x1={topTv.x - tlPx - 8} y1={topTv.y} x2={topTv.x + 14} y2={topTv.y} stroke="#94A3B8" strokeWidth={0.8} strokeDasharray="3 3" />
                          {/* True length ray at φ to locate locus of o2 */}
                          <line x1={topTv.x} y1={topTv.y} x2={o2RefX} y2={o2RefY} stroke="#7C3AED" strokeWidth={1.05} strokeDasharray="4 2.5" />
                          <circle cx={o2RefX} cy={o2RefY} r={2.2} fill="#7C3AED" />
                          <text x={o2RefX - 4} y={o2RefY + 3} textAnchor="end" className="fill-violet-700 font-mono text-[7.5px] font-semibold">o₂&quot;</text>
                          {/* Horizontal locus line through o2" and o2 */}
                          <line x1={o2RefX - 8} y1={o2RefY} x2={botTv.x + 14} y2={o2RefY} stroke="#7C3AED" strokeWidth={0.8} strokeDasharray="3 2.5" />
                          <text x={o2RefX + 12} y={o2RefY + 10} className="fill-violet-600 font-mono text-[6.8px]">locus of o₂</text>
                          {/* Arc of radius TVL(o1o2) cutting locus at o2 */}
                          <path
                            d={`M ${arcStartX} ${arcStartY} A ${tvlPx} ${tvlPx} 0 0 0 ${botTv.x} ${botTv.y}`}
                            fill="none"
                            stroke="#D97706"
                            strokeWidth={0.95}
                            strokeDasharray="4 2.5"
                          />
                          {/* Angle arc for true φ */}
                          <path
                            d={`M ${topTv.x - rPhi} ${topTv.y} A ${rPhi} ${rPhi} 0 0 0 ${topTv.x - rPhi * Math.cos(phiRad)} ${topTv.y + rPhi * Math.sin(phiRad)}`}
                            fill="none"
                            stroke="#7C3AED"
                            strokeWidth={0.95}
                          />
                          <text
                            x={topTv.x - (rPhi + 15) * Math.cos(phiRad / 2)}
                            y={topTv.y + (rPhi + 8) * Math.sin(phiRad / 2) + 2}
                            textAnchor="middle"
                            className="fill-violet-700 font-mono text-[7.5px] font-semibold"
                          >
                            φ={round1(state.m2qa6.phiAxis)}°
                          </text>
                          {/* Angle arc for apparent β */}
                          <path
                            d={`M ${topTv.x - rBeta} ${topTv.y} A ${rBeta} ${rBeta} 0 0 0 ${topTv.x - rBeta * Math.cos(betaRad)} ${topTv.y + rBeta * Math.sin(betaRad)}`}
                            fill="none"
                            stroke="#059669"
                            strokeWidth={1.05}
                          />
                          <text
                            x={topTv.x - (rBeta + 10) * Math.cos(betaRad * 0.72)}
                            y={topTv.y + (rBeta + 11) * Math.sin(betaRad * 0.72) + 4}
                            textAnchor="middle"
                            className="fill-emerald-700 font-mono text-[7.5px] font-semibold"
                          >
                            β={round1(sol.betaAxis)}°
                          </text>
                        </g>
                      );
                    })()}
                    {isVis('tv') && (
                      <>
                        {sol.bottomLabels.map((lb, idx) => (
                          <text
                            key={`q6-s3tvb-${lb}`}
                            x={tvVerts[idx].x + (idx === 3 || idx === 4 ? -8 : 4)}
                            y={tvVerts[idx].y + (idx === 0 || idx === 5 ? 9 : idx === 2 ? -3 : 4)}
                            className={idx === 0 || idx === 1 ? 'fill-amber-700 font-mono text-[7px] font-semibold' : 'fill-emerald-700 font-mono text-[6.8px]'}
                          >
                            {lb}
                          </text>
                        ))}
                        {sol.topLabels.map((lb, idx) => (
                          <text
                            key={`q6-s3tvt-${lb}`}
                            x={tvVerts[idx + 6].x + (idx === 2 || idx === 3 ? -6 : 4)}
                            y={tvVerts[idx + 6].y + (idx === 1 || idx === 2 ? -4 : 6)}
                            className="fill-emerald-700 font-mono text-[6.8px]"
                          >
                            {lb}
                          </text>
                        ))}
                        <text x={topTv.x + 5} y={topTv.y + 3} className="fill-amber-700 font-mono text-[7px] font-semibold">o₁</text>
                        <text x={botTv.x + 4} y={botTv.y + 8} className="fill-amber-700 font-mono text-[7px] font-semibold">o₂</text>
                      </>
                    )}
                    {isVis('fv') && (
                      <>
                        {sol.bottomLabels.map((lb, idx) => (
                          <text
                            key={`q6-s3fvb-${lb}`}
                            x={fvVerts[idx].x + (idx === 3 || idx === 4 ? -8 : 3)}
                            y={fvVerts[idx].y + (idx === 0 || idx === 1 ? 10 : -3)}
                            className={idx === 0 || idx === 1 ? 'fill-amber-700 font-mono text-[7px] font-semibold' : 'fill-sky-700 font-mono text-[6.8px]'}
                          >
                            {lb}&apos;
                          </text>
                        ))}
                        {sol.topLabels.map((lb, idx) => (
                          <text
                            key={`q6-s3fvt-${lb}`}
                            x={fvVerts[idx + 6].x + 4}
                            y={fvVerts[idx + 6].y + (idx === 3 || idx === 4 ? -4 : 3)}
                            className="fill-sky-700 font-mono text-[6.8px]"
                          >
                            {lb}&apos;
                          </text>
                        ))}
                      </>
                    )}
                  </g>
                )}
              </g>
            );
          })}

          <text x={0} y={196} textAnchor="middle" className="fill-slate-500 font-mono text-[9.5px]">
            Base = {round1(state.m2qa6.baseEdge)} mm · TL(axis) = {round1(sol.axisTL)} mm · TVL = {round1(sol.axisTVL)} mm · θ = {round1(state.m2qa6.thetaAxis)}° · φ = {round1(state.m2qa6.phiAxis)}° · β = {round1(sol.betaAxis)}°
          </text>
        </g>
      );
    }

    // =========================================================================
    // MODULE 2 QUESTION 7: CYLINDER (Ø40mm, 60mm, AXIS 30° HP & 30° VP → β=35.3°)
    // =========================================================================
    if (state.activeSimId === 'm2_qa7_cylinder') {
      const sol = solveModule2QA7(state.m2qa7);
      const scale = 1.38;
      const xyY = -16;
      const s1X = -215;
      const s2X = -75;
      const s3X = 185;

      const stagesMeta = [
        { idx: 1, xOff: s1X, data: sol.stage1, title: 'Stage 1: Axis ⊥ HP' },
        { idx: 2, xOff: s2X, data: sol.stage2, title: `Stage 2: Axis θ=${round1(state.m2qa7.thetaAxis)}° HP` },
        { idx: 3, xOff: s3X, data: sol.stage3, title: `Stage 3: φ=${round1(state.m2qa7.phiAxis)}° → β=${round1(sol.betaAxis)}°` },
      ];

      const maxStage = Math.min(state.m2qa7.stage, Math.max(1, activeStep));
      const fvPt = (xOff: number, v: Vec3) => ({ x: xOff + v.x * scale, y: xyY - v.y * scale });
      const tvPt = (xOff: number, v: Vec3) => ({ x: xOff + v.x * scale, y: xyY + v.z * scale });

      return (
        <g>
          {/* XY Reference Line */}
          <line x1={-315} y1={xyY} x2={315} y2={xyY} stroke="#0F172A" strokeWidth={1.6} />
          <text x={-328} y={xyY + 4} className="fill-slate-900 font-mono text-[11px] font-semibold">X</text>
          <text x={320} y={xyY + 4} className="fill-slate-900 font-mono text-[11px] font-semibold">Y</text>
          <text x={-310} y={xyY - 12} className="fill-sky-700 font-mono text-[9.5px]">VP</text>
          <text x={-310} y={xyY + 18} className="fill-emerald-700 font-mono text-[9.5px]">HP</text>

          {/* Horizontal depth loci Stage 1 TV -> Stage 2 TV */}
          {maxStage >= 2 && isVis('projectors') &&
            [0, 2, 4, 6].map((gi) => {
              const p1 = tvPt(s1X, sol.stage1.botBasePoints[gi]);
              const p2 = tvPt(s2X, sol.stage2.topBasePoints[gi]);
              return (
                <line
                  key={`q7-dlocus-${gi}`}
                  x1={p1.x}
                  y1={p1.y}
                  x2={p2.x}
                  y2={p2.y}
                  stroke="#CBD5E1"
                  strokeWidth={0.75}
                  strokeDasharray="4 3"
                />
              );
            })}

          {/* Horizontal height loci Stage 2 FV -> Stage 3 FV */}
          {maxStage >= 3 && isVis('projectors') &&
            [0, 2, 4, 6].map((gi) => {
              const pb2 = fvPt(s2X, sol.stage2.botBasePoints[gi]);
              const pb3 = fvPt(s3X, sol.stage3.botBasePoints[gi]);
              const pt2 = fvPt(s2X, sol.stage2.topBasePoints[gi]);
              const pt3 = fvPt(s3X, sol.stage3.topBasePoints[gi]);
              return (
                <g key={`q7-hlocus-${gi}`}>
                  <line x1={pb2.x} y1={pb2.y} x2={pb3.x} y2={pb3.y} stroke="#CBD5E1" strokeWidth={0.7} strokeDasharray="4 3" />
                  <line x1={pt2.x} y1={pt2.y} x2={pt3.x} y2={pt3.y} stroke="#CBD5E1" strokeWidth={0.7} strokeDasharray="4 3" />
                </g>
              );
            })}

          {stagesMeta.map((st) => {
            if (st.idx > maxStage) return null;
            const nR = st.data.botRing.length;
            const fvBotR = st.data.botRing.map((v) => fvPt(st.xOff, v));
            const fvTopR = st.data.topRing.map((v) => fvPt(st.xOff, v));
            const tvBotR = st.data.botRing.map((v) => tvPt(st.xOff, v));
            const tvTopR = st.data.topRing.map((v) => tvPt(st.xOff, v));
            const fvBotB = st.data.botBasePoints.map((v) => fvPt(st.xOff, v));
            const fvTopB = st.data.topBasePoints.map((v) => fvPt(st.xOff, v));
            const tvBotB = st.data.botBasePoints.map((v) => tvPt(st.xOff, v));
            const tvTopB = st.data.topBasePoints.map((v) => tvPt(st.xOff, v));
            const botFv = fvPt(st.xOff, st.data.botCenter);
            const topFv = fvPt(st.xOff, st.data.topCenter);
            const botTv = tvPt(st.xOff, st.data.botCenter);
            const topTv = tvPt(st.xOff, st.data.topCenter);

            return (
              <g key={st.idx}>
                <text
                  x={st.idx === 1 ? st.xOff - 28 : st.idx === 2 ? st.xOff + 14 : st.xOff}
                  y={-152}
                  textAnchor="middle"
                  className="fill-slate-800 font-mono text-[9.5px] font-semibold"
                >
                  {st.title}
                </text>

                {/* Vertical projectors */}
                {isVis('projectors') &&
                  [0, 2, 4, 6].map((gi) => {
                    const fb = fvBotB[gi];
                    const tb = tvBotB[gi];
                    const ft = fvTopB[gi];
                    const tt = tvTopB[gi];
                    return (
                      <g key={`q7-proj-${gi}`}>
                        <line x1={fb.x} y1={fb.y} x2={tb.x} y2={tb.y} stroke="#CBD5E1" strokeWidth={0.65} strokeDasharray="3 3" />
                        <line x1={ft.x} y1={ft.y} x2={tt.x} y2={tt.y} stroke="#CBD5E1" strokeWidth={0.65} strokeDasharray="3 3" />
                      </g>
                    );
                  })}

                {/* Front View: smooth ellipses, tangents & optional generators */}
                {isVis('fv') && (
                  <g>
                    {Array.from({ length: nR }).map((_, i) => {
                      const nxt = (i + 1) % nR;
                      const bVis = st.data.botRingFvVis[i];
                      const tVis = st.data.topRingFvVis[i];
                      return (
                        <g key={`q7-fvr-${i}`}>
                          {(bVis || (state.m2qa7.showHidden && isVis('hidden'))) && (
                            <line
                              x1={fvBotR[i].x}
                              y1={fvBotR[i].y}
                              x2={fvBotR[nxt].x}
                              y2={fvBotR[nxt].y}
                              stroke="#0284C7"
                              strokeWidth={bVis ? 1.7 : 1.0}
                              strokeDasharray={bVis ? undefined : '3.5 2.5'}
                            />
                          )}
                          {(tVis || (state.m2qa7.showHidden && isVis('hidden'))) && (
                            <line
                              x1={fvTopR[i].x}
                              y1={fvTopR[i].y}
                              x2={fvTopR[nxt].x}
                              y2={fvTopR[nxt].y}
                              stroke="#0284C7"
                              strokeWidth={tVis ? 1.7 : 1.0}
                              strokeDasharray={tVis ? undefined : '3.5 2.5'}
                            />
                          )}
                        </g>
                      );
                    })}
                    {st.data.fvTangents &&
                      st.data.fvTangents.map((ti, k) => (
                        <line
                          key={`q7-fvtang-${k}`}
                          x1={fvBotR[ti].x}
                          y1={fvBotR[ti].y}
                          x2={fvTopR[ti].x}
                          y2={fvTopR[ti].y}
                          stroke="#0284C7"
                          strokeWidth={1.75}
                        />
                      ))}
                    {state.m2qa7.showGenerators && isVis('generators') &&
                      fvBotB.map((pt, gi) => (
                        <line
                          key={`q7-fvgen-${gi}`}
                          x1={pt.x}
                          y1={pt.y}
                          x2={fvTopB[gi].x}
                          y2={fvTopB[gi].y}
                          stroke="#0284C7"
                          strokeWidth={0.75}
                          strokeDasharray={st.data.genFvVis[gi] ? undefined : '3 2.5'}
                          opacity={0.7}
                        />
                      ))}
                  </g>
                )}

                {/* Top View: smooth ellipses, tangents & optional generators */}
                {isVis('tv') && (
                  <g>
                    {Array.from({ length: nR }).map((_, i) => {
                      const nxt = (i + 1) % nR;
                      const bVis = st.data.botRingTvVis[i];
                      const tVis = st.data.topRingTvVis[i];
                      return (
                        <g key={`q7-tvr-${i}`}>
                          {(bVis || (state.m2qa7.showHidden && isVis('hidden'))) && (
                            <line
                              x1={tvBotR[i].x}
                              y1={tvBotR[i].y}
                              x2={tvBotR[nxt].x}
                              y2={tvBotR[nxt].y}
                              stroke="#059669"
                              strokeWidth={bVis ? 1.7 : 1.0}
                              strokeDasharray={bVis ? undefined : '3.5 2.5'}
                            />
                          )}
                          {(tVis || (state.m2qa7.showHidden && isVis('hidden'))) && (
                            <line
                              x1={tvTopR[i].x}
                              y1={tvTopR[i].y}
                              x2={tvTopR[nxt].x}
                              y2={tvTopR[nxt].y}
                              stroke="#059669"
                              strokeWidth={tVis ? 1.7 : 1.0}
                              strokeDasharray={tVis ? undefined : '3.5 2.5'}
                            />
                          )}
                        </g>
                      );
                    })}
                    {st.data.tvTangents &&
                      st.data.tvTangents.map((ti, k) => (
                        <line
                          key={`q7-tvtang-${k}`}
                          x1={tvBotR[ti].x}
                          y1={tvBotR[ti].y}
                          x2={tvTopR[ti].x}
                          y2={tvTopR[ti].y}
                          stroke="#059669"
                          strokeWidth={1.75}
                        />
                      ))}
                    {state.m2qa7.showGenerators && isVis('generators') &&
                      tvBotB.map((pt, gi) => (
                        <line
                          key={`q7-tvgen-${gi}`}
                          x1={pt.x}
                          y1={pt.y}
                          x2={tvTopB[gi].x}
                          y2={tvTopB[gi].y}
                          stroke="#059669"
                          strokeWidth={0.75}
                          strokeDasharray={st.data.genTvVis[gi] ? undefined : '3 2.5'}
                          opacity={0.7}
                        />
                      ))}
                  </g>
                )}

                {/* Axis centerline o1-o2 */}
                {isVis('axis') && (
                  <g>
                    {isVis('fv') && (
                      <line
                        x1={botFv.x}
                        y1={botFv.y}
                        x2={topFv.x}
                        y2={topFv.y}
                        stroke="#D97706"
                        strokeWidth={1.15}
                        strokeDasharray="7 2.5 2 2.5"
                      />
                    )}
                    {isVis('tv') && (
                      <line
                        x1={botTv.x}
                        y1={botTv.y}
                        x2={topTv.x}
                        y2={topTv.y}
                        stroke="#D97706"
                        strokeWidth={1.15}
                        strokeDasharray="7 2.5 2 2.5"
                      />
                    )}
                    <circle cx={botFv.x} cy={botFv.y} r={1.8} fill="#D97706" />
                    <circle cx={topFv.x} cy={topFv.y} r={1.8} fill="#D97706" />
                  </g>
                )}

                {/* Stage 1 dimensions & labels */}
                {st.idx === 1 && (
                  <g>
                    <line
                      x1={fvBotB[4].x - 14}
                      y1={xyY}
                      x2={fvBotB[4].x - 14}
                      y2={fvTopB[4].y}
                      stroke="#475569"
                      strokeWidth={0.85}
                      markerStart="url(#egDimArrowStart)"
                      markerEnd="url(#egDimArrowEnd)"
                    />
                    <text x={fvBotB[4].x - 18} y={(xyY + fvTopB[4].y) / 2 + 3} textAnchor="end" className="fill-slate-700 font-mono text-[8.5px]">
                      {round1(state.m2qa7.axisHeight)}
                    </text>
                    <line
                      x1={tvBotB[4].x}
                      y1={tvBotB[6].y + 16}
                      x2={tvBotB[0].x}
                      y2={tvBotB[6].y + 16}
                      stroke="#475569"
                      strokeWidth={0.85}
                      markerStart="url(#egDimArrowStart)"
                      markerEnd="url(#egDimArrowEnd)"
                    />
                    <text x={(tvBotB[4].x + tvBotB[0].x) / 2} y={tvBotB[6].y + 27} textAnchor="middle" className="fill-slate-700 font-mono text-[8px]">
                      Ø{round1(state.m2qa7.diameter)}
                    </text>
                    {isVis('fv') && (
                      <>
                        <text x={fvTopB[0].x} y={fvTopB[0].y - 5} textAnchor="middle" className="fill-sky-700 font-mono text-[7px]">a&apos;</text>
                        <text x={fvTopB[4].x} y={fvTopB[4].y - 5} textAnchor="middle" className="fill-sky-700 font-mono text-[7px]">e&apos;</text>
                        <text x={fvBotB[0].x} y={xyY + 10} textAnchor="middle" className="fill-amber-700 font-mono text-[7px] font-semibold">1&apos;</text>
                        <text x={fvBotB[4].x} y={xyY + 10} textAnchor="middle" className="fill-sky-700 font-mono text-[7px]">5&apos;</text>
                      </>
                    )}
                    {isVis('tv') && (
                      <>
                        <text x={tvBotB[0].x + 4} y={tvBotB[0].y + 3} className="fill-emerald-700 font-mono text-[6.6px]">a(1)</text>
                        <text x={tvBotB[2].x} y={tvBotB[2].y - 4} textAnchor="middle" className="fill-emerald-700 font-mono text-[6.6px]">c(3)</text>
                        <text x={tvBotB[4].x - 4} y={tvBotB[4].y + 3} textAnchor="end" className="fill-emerald-700 font-mono text-[6.6px]">e(5)</text>
                        <text x={tvBotB[6].x} y={tvBotB[6].y + 9} textAnchor="middle" className="fill-emerald-700 font-mono text-[6.6px]">g(7)</text>
                        <text x={botTv.x + 2} y={botTv.y - 4} textAnchor="middle" className="fill-amber-700 font-mono text-[6.2px]">o₁(o₂)</text>
                      </>
                    )}
                  </g>
                )}

                {/* Stage 2 angle arc (θ_axis = 30° on extended axis) & labels */}
                {st.idx === 2 && (
                  <g>
                    {isVis('fv') && (() => {
                      const thRad = (state.m2qa7.thetaAxis * Math.PI) / 180;
                      const rA = 20;
                      const dx = botFv.x - topFv.x;
                      const dy = botFv.y - topFv.y;
                      const tXY = Math.abs(dy) > 1e-3 ? (xyY - botFv.y) / dy : 0;
                      const pXYx = botFv.x + tXY * dx;
                      return (
                        <g>
                          <line x1={botFv.x} y1={botFv.y} x2={pXYx} y2={xyY} stroke="#D97706" strokeWidth={0.85} strokeDasharray="3 2" />
                          <path
                            d={`M ${pXYx + rA} ${xyY} A ${rA} ${rA} 0 0 0 ${pXYx + rA * Math.cos(thRad)} ${xyY - rA * Math.sin(thRad)}`}
                            fill="none"
                            stroke="#D97706"
                            strokeWidth={1.05}
                          />
                          <text
                            x={pXYx + (rA + 11) * Math.cos(thRad / 2)}
                            y={xyY - (rA + 4) * Math.sin(thRad / 2) + 2}
                            className="fill-amber-700 font-mono text-[7.5px] font-semibold"
                          >
                            {round1(state.m2qa7.thetaAxis)}°
                          </text>
                          <text x={fvBotB[0].x} y={xyY + 11} textAnchor="middle" className="fill-amber-700 font-mono text-[7px] font-semibold">1&apos;</text>
                          <text x={fvBotB[4].x - 5} y={fvBotB[4].y + 2} textAnchor="end" className="fill-sky-700 font-mono text-[7px]">5&apos;</text>
                          <text x={fvTopB[0].x + 5} y={fvTopB[0].y + 3} className="fill-sky-700 font-mono text-[7px]">a&apos;</text>
                          <text x={fvTopB[4].x} y={fvTopB[4].y - 5} textAnchor="middle" className="fill-sky-700 font-mono text-[7px]">e&apos;</text>
                        </g>
                      );
                    })()}
                    {isVis('tv') && (
                      <>
                        <text x={topTv.x + 5} y={topTv.y + 3} className="fill-amber-700 font-mono text-[7px]">o₁</text>
                        <text x={botTv.x - 4} y={botTv.y - 4} textAnchor="end" className="fill-amber-700 font-mono text-[7px]">o₂</text>
                        <text x={tvTopB[0].x + 4} y={tvTopB[0].y + 3} className="fill-emerald-700 font-mono text-[6.8px]">a</text>
                        <text x={tvTopB[4].x - 4} y={tvTopB[4].y + 3} textAnchor="end" className="fill-emerald-700 font-mono text-[6.8px]">e</text>
                        <text x={tvBotB[0].x + 2} y={tvBotB[0].y + 9} textAnchor="middle" className="fill-amber-700 font-mono text-[6.8px]">1</text>
                        <text x={tvBotB[4].x - 4} y={tvBotB[4].y + 3} textAnchor="end" className="fill-emerald-700 font-mono text-[6.8px]">5</text>
                      </>
                    )}
                  </g>
                )}

                {/* Stage 3: Apparent angle β construction (φ -> β) & labels */}
                {st.idx === 3 && (
                  <g>
                    {isVis('tv') && state.m2qa7.showBetaConstruction && isVis('betaArc') && (() => {
                      const phiRad = (state.m2qa7.phiAxis * Math.PI) / 180;
                      const betaRad = (sol.betaAxis * Math.PI) / 180;
                      const tlPx = sol.axisTL * scale;
                      const tvlPx = sol.axisTVL * scale;
                      const o2RefX = topTv.x - tlPx * Math.cos(phiRad);
                      const o2RefY = topTv.y + tlPx * Math.sin(phiRad);
                      const arcStartX = topTv.x - tvlPx;
                      const arcStartY = topTv.y;
                      const rPhi = 34;
                      const rBeta = 20;
                      return (
                        <g>
                          <line x1={topTv.x - tlPx - 8} y1={topTv.y} x2={topTv.x + 14} y2={topTv.y} stroke="#94A3B8" strokeWidth={0.8} strokeDasharray="3 3" />
                          <line x1={topTv.x} y1={topTv.y} x2={o2RefX} y2={o2RefY} stroke="#7C3AED" strokeWidth={1.05} strokeDasharray="4 2.5" />
                          <circle cx={o2RefX} cy={o2RefY} r={2.2} fill="#7C3AED" />
                          <text x={o2RefX - 4} y={o2RefY + 3} textAnchor="end" className="fill-violet-700 font-mono text-[7.5px] font-semibold">o₂&quot;</text>
                          <line x1={o2RefX - 8} y1={o2RefY} x2={botTv.x + 14} y2={o2RefY} stroke="#7C3AED" strokeWidth={0.8} strokeDasharray="3 2.5" />
                          <text x={o2RefX + 12} y={o2RefY + 10} className="fill-violet-600 font-mono text-[6.8px]">locus of o₂</text>
                          <path
                            d={`M ${arcStartX} ${arcStartY} A ${tvlPx} ${tvlPx} 0 0 0 ${botTv.x} ${botTv.y}`}
                            fill="none"
                            stroke="#D97706"
                            strokeWidth={0.95}
                            strokeDasharray="4 2.5"
                          />
                          <path
                            d={`M ${topTv.x - rPhi} ${topTv.y} A ${rPhi} ${rPhi} 0 0 0 ${topTv.x - rPhi * Math.cos(phiRad)} ${topTv.y + rPhi * Math.sin(phiRad)}`}
                            fill="none"
                            stroke="#7C3AED"
                            strokeWidth={0.95}
                          />
                          <text
                            x={topTv.x - (rPhi + 15) * Math.cos(phiRad / 2)}
                            y={topTv.y + (rPhi + 8) * Math.sin(phiRad / 2) + 2}
                            textAnchor="middle"
                            className="fill-violet-700 font-mono text-[7.5px] font-semibold"
                          >
                            φ={round1(state.m2qa7.phiAxis)}°
                          </text>
                          <path
                            d={`M ${topTv.x - rBeta} ${topTv.y} A ${rBeta} ${rBeta} 0 0 0 ${topTv.x - rBeta * Math.cos(betaRad)} ${topTv.y + rBeta * Math.sin(betaRad)}`}
                            fill="none"
                            stroke="#059669"
                            strokeWidth={1.05}
                          />
                          <text
                            x={topTv.x - (rBeta + 10) * Math.cos(betaRad * 0.72)}
                            y={topTv.y + (rBeta + 11) * Math.sin(betaRad * 0.72) + 4}
                            textAnchor="middle"
                            className="fill-emerald-700 font-mono text-[7.5px] font-semibold"
                          >
                            β={round1(sol.betaAxis)}°
                          </text>
                        </g>
                      );
                    })()}
                    {isVis('tv') && (
                      <>
                        <text x={tvBotB[0].x + 3} y={tvBotB[0].y + 8} className="fill-amber-700 font-mono text-[7px] font-semibold">1</text>
                        <text x={tvBotB[2].x + 2} y={tvBotB[2].y - 3} className="fill-emerald-700 font-mono text-[6.8px]">3</text>
                        <text x={tvBotB[4].x - 6} y={tvBotB[4].y + 3} textAnchor="end" className="fill-emerald-700 font-mono text-[6.8px]">5</text>
                        <text x={tvBotB[6].x} y={tvBotB[6].y + 9} textAnchor="middle" className="fill-emerald-700 font-mono text-[6.8px]">7</text>
                        <text x={tvTopB[0].x + 4} y={tvTopB[0].y + 5} className="fill-emerald-700 font-mono text-[6.8px]">a</text>
                        <text x={tvTopB[2].x} y={tvTopB[2].y - 4} textAnchor="middle" className="fill-emerald-700 font-mono text-[6.8px]">c</text>
                        <text x={tvTopB[4].x - 5} y={tvTopB[4].y + 2} textAnchor="end" className="fill-emerald-700 font-mono text-[6.8px]">e</text>
                        <text x={tvTopB[6].x + 4} y={tvTopB[6].y + 7} className="fill-emerald-700 font-mono text-[6.8px]">g</text>
                        <text x={topTv.x + 5} y={topTv.y + 3} className="fill-amber-700 font-mono text-[7px] font-semibold">o₁</text>
                        <text x={botTv.x + 4} y={botTv.y + 8} className="fill-amber-700 font-mono text-[7px] font-semibold">o₂</text>
                      </>
                    )}
                    {isVis('fv') && (
                      <>
                        <text x={fvBotB[0].x + 2} y={fvBotB[0].y + 10} textAnchor="middle" className="fill-amber-700 font-mono text-[7px] font-semibold">1&apos;</text>
                        <text x={fvBotB[2].x + 4} y={fvBotB[2].y + 2} className="fill-sky-700 font-mono text-[6.8px]">3&apos;</text>
                        <text x={fvBotB[4].x - 5} y={fvBotB[4].y - 2} textAnchor="end" className="fill-sky-700 font-mono text-[6.8px]">5&apos;</text>
                        <text x={fvBotB[6].x - 4} y={fvBotB[6].y + 3} textAnchor="end" className="fill-sky-700 font-mono text-[6.8px]">7&apos;</text>
                        <text x={fvTopB[0].x + 4} y={fvTopB[0].y + 4} className="fill-sky-700 font-mono text-[6.8px]">a&apos;</text>
                        <text x={fvTopB[2].x + 4} y={fvTopB[2].y - 2} className="fill-sky-700 font-mono text-[6.8px]">c&apos;</text>
                        <text x={fvTopB[4].x} y={fvTopB[4].y - 5} textAnchor="middle" className="fill-sky-700 font-mono text-[6.8px]">e&apos;</text>
                        <text x={fvTopB[6].x - 4} y={fvTopB[6].y + 4} textAnchor="end" className="fill-sky-700 font-mono text-[6.8px]">g&apos;</text>
                      </>
                    )}
                  </g>
                )}
              </g>
            );
          })}

          <text x={0} y={196} textAnchor="middle" className="fill-slate-500 font-mono text-[9.5px]">
            Ø{round1(state.m2qa7.diameter)} mm · TL(axis) = {round1(sol.axisTL)} mm · TVL = {round1(sol.axisTVL)} mm · θ = {round1(state.m2qa7.thetaAxis)}° · φ = {round1(state.m2qa7.phiAxis)}° · β = {round1(sol.betaAxis)}°
          </text>
        </g>
      );
    }

    // =========================================================================
    // MODULE 2 QUESTION 8: RECTANGULAR PRISM RESTING ON VP (25×35mm, H=50mm)
    // =========================================================================
    if (state.activeSimId === 'm2_qa8_rect_prism_vp') {
      const sol = solveModule2QA8(state.m2qa8);
      const scale = 1.48;
      const xyY = 4;
      const s1X = -220;
      const s2X = -75;
      const s3X = 180;

      const stagesMeta = [
        { idx: 1, xOff: s1X, data: sol.stage1, title: 'Stage 1: Axis ⊥ VP (Start FV)' },
        { idx: 2, xOff: s2X, data: sol.stage2, title: `Stage 2: Axis φ=${round1(state.m2qa8.phiAxis)}° VP` },
        { idx: 3, xOff: s3X, data: sol.stage3, title: `Stage 3: Edge 1–4 θ=${round1(state.m2qa8.thetaEdge)}° HP` },
      ];

      const maxStage = Math.min(state.m2qa8.stage, Math.max(1, activeStep));
      const fvPt = (xOff: number, v: Vec3) => ({ x: xOff + v.x * scale, y: xyY - v.y * scale });
      const tvPt = (xOff: number, v: Vec3) => ({ x: xOff + v.x * scale, y: xyY + v.z * scale });

      return (
        <g>
          {/* XY Reference Line */}
          <line x1={-315} y1={xyY} x2={315} y2={xyY} stroke="#0F172A" strokeWidth={1.6} />
          <text x={-328} y={xyY + 4} className="fill-slate-900 font-mono text-[11px] font-semibold">X</text>
          <text x={320} y={xyY + 4} className="fill-slate-900 font-mono text-[11px] font-semibold">Y</text>
          <text x={-310} y={xyY - 12} className="fill-sky-700 font-mono text-[9.5px]">VP</text>
          <text x={-310} y={xyY + 18} className="fill-emerald-700 font-mono text-[9.5px]">HP</text>

          {/* Horizontal height loci Stage 1 FV -> Stage 2 FV */}
          {maxStage >= 2 && isVis('projectors') &&
            [0, 3].map((vi) => {
              const p1 = fvPt(s1X, sol.stage1.vertices[vi]);
              const p2 = fvPt(s2X, sol.stage2.vertices[vi + 4]);
              return (
                <line
                  key={`q8-hlocus12-${vi}`}
                  x1={p1.x}
                  y1={p1.y}
                  x2={p2.x}
                  y2={p2.y}
                  stroke="#CBD5E1"
                  strokeWidth={0.75}
                  strokeDasharray="4 3"
                />
              );
            })}

          {/* Horizontal depth loci Stage 2 TV -> Stage 3 TV */}
          {maxStage >= 3 && isVis('projectors') &&
            [1, 4, 5].map((vi) => {
              const p2 = tvPt(s2X, sol.stage2.vertices[vi]);
              const p3 = tvPt(s3X, sol.stage3.vertices[vi]);
              return (
                <line
                  key={`q8-dlocus23-${vi}`}
                  x1={p2.x}
                  y1={p2.y}
                  x2={p3.x}
                  y2={p3.y}
                  stroke="#CBD5E1"
                  strokeWidth={0.75}
                  strokeDasharray="4 3"
                />
              );
            })}

          {stagesMeta.map((st) => {
            if (st.idx > maxStage) return null;
            const fvVerts = st.data.vertices.map((v) => fvPt(st.xOff, v));
            const tvVerts = st.data.vertices.map((v) => tvPt(st.xOff, v));
            const botFv = fvPt(st.xOff, st.data.bottomCenter);
            const topFv = fvPt(st.xOff, st.data.topCenter);
            const botTv = tvPt(st.xOff, st.data.bottomCenter);
            const topTv = tvPt(st.xOff, st.data.topCenter);

            return (
              <g key={st.idx}>
                <text
                  x={st.idx === 1 ? st.xOff - 18 : st.idx === 2 ? st.xOff + 14 : st.xOff}
                  y={-152}
                  textAnchor="middle"
                  className="fill-slate-800 font-mono text-[9.5px] font-semibold"
                >
                  {st.title}
                </text>

                {/* Vertical projectors */}
                {isVis('projectors') &&
                  st.data.vertices.map((v, vi) => {
                    const f = fvPt(st.xOff, v);
                    const t = tvPt(st.xOff, v);
                    return (
                      <line
                        key={`q8-proj-${vi}`}
                        x1={f.x}
                        y1={f.y}
                        x2={t.x}
                        y2={t.y}
                        stroke="#CBD5E1"
                        strokeWidth={0.65}
                        strokeDasharray="3 3"
                      />
                    );
                  })}

                {/* Front View edges */}
                {isVis('fv') &&
                  sol.edges.map(([u, v], ei) => {
                    const vis = st.data.fvVisible[ei];
                    if (!vis && (!state.m2qa8.showHidden || !isVis('hidden'))) return null;
                    const isRestEdge = (u === 3 && v === 0) || (u === 0 && v === 3);
                    return (
                      <line
                        key={`q8-fv-${ei}`}
                        x1={fvVerts[u].x}
                        y1={fvVerts[u].y}
                        x2={fvVerts[v].x}
                        y2={fvVerts[v].y}
                        stroke={isRestEdge ? '#B45309' : '#0284C7'}
                        strokeWidth={vis ? (isRestEdge ? 2.1 : 1.75) : (isRestEdge ? 1.3 : 1.05)}
                        strokeDasharray={vis ? undefined : '4 2.5'}
                      />
                    );
                  })}

                {/* Top View edges */}
                {isVis('tv') &&
                  sol.edges.map(([u, v], ei) => {
                    const vis = st.data.tvVisible[ei];
                    if (!vis && (!state.m2qa8.showHidden || !isVis('hidden'))) return null;
                    const isRestEdge = (u === 3 && v === 0) || (u === 0 && v === 3);
                    return (
                      <line
                        key={`q8-tv-${ei}`}
                        x1={tvVerts[u].x}
                        y1={tvVerts[u].y}
                        x2={tvVerts[v].x}
                        y2={tvVerts[v].y}
                        stroke={isRestEdge ? '#B45309' : '#059669'}
                        strokeWidth={vis ? (isRestEdge ? 2.1 : 1.75) : (isRestEdge ? 1.3 : 1.05)}
                        strokeDasharray={vis ? undefined : '4 2.5'}
                      />
                    );
                  })}

                {/* Axis centerline o1-o2 */}
                {isVis('axis') && (
                  <g>
                    {isVis('fv') && (
                      <line
                        x1={botFv.x}
                        y1={botFv.y}
                        x2={topFv.x}
                        y2={topFv.y}
                        stroke="#D97706"
                        strokeWidth={1.15}
                        strokeDasharray="7 2.5 2 2.5"
                      />
                    )}
                    {isVis('tv') && (
                      <line
                        x1={botTv.x}
                        y1={botTv.y}
                        x2={topTv.x}
                        y2={topTv.y}
                        stroke="#D97706"
                        strokeWidth={1.15}
                        strokeDasharray="7 2.5 2 2.5"
                      />
                    )}
                    <circle cx={botFv.x} cy={botFv.y} r={1.8} fill="#D97706" />
                    <circle cx={topFv.x} cy={topFv.y} r={1.8} fill="#D97706" />
                    <circle cx={botTv.x} cy={botTv.y} r={1.8} fill="#D97706" />
                    <circle cx={topTv.x} cy={topTv.y} r={1.8} fill="#D97706" />
                  </g>
                )}

                {/* Stage 1 dimensions & labels */}
                {st.idx === 1 && (
                  <g>
                    <line
                      x1={fvVerts[1].x - 14}
                      y1={fvVerts[1].y}
                      x2={fvVerts[1].x - 14}
                      y2={fvVerts[2].y}
                      stroke="#475569"
                      strokeWidth={0.85}
                      markerStart="url(#egDimArrowStart)"
                      markerEnd="url(#egDimArrowEnd)"
                    />
                    <text x={fvVerts[1].x - 18} y={(fvVerts[1].y + fvVerts[2].y) / 2 + 3} textAnchor="end" className="fill-slate-700 font-mono text-[8.5px]">
                      {round1(state.m2qa8.baseLength)}
                    </text>
                    <line
                      x1={fvVerts[2].x}
                      y1={fvVerts[2].y - 12}
                      x2={fvVerts[3].x}
                      y2={fvVerts[3].y - 12}
                      stroke="#475569"
                      strokeWidth={0.85}
                      markerStart="url(#egDimArrowStart)"
                      markerEnd="url(#egDimArrowEnd)"
                    />
                    <text x={(fvVerts[2].x + fvVerts[3].x) / 2} y={fvVerts[2].y - 16} textAnchor="middle" className="fill-slate-700 font-mono text-[8.5px]">
                      {round1(state.m2qa8.baseWidth)}
                    </text>
                    <line
                      x1={tvVerts[1].x - 14}
                      y1={xyY}
                      x2={tvVerts[1].x - 14}
                      y2={tvVerts[5].y}
                      stroke="#475569"
                      strokeWidth={0.85}
                      markerStart="url(#egDimArrowStart)"
                      markerEnd="url(#egDimArrowEnd)"
                    />
                    <text x={tvVerts[1].x - 18} y={(xyY + tvVerts[5].y) / 2 + 3} textAnchor="end" className="fill-slate-700 font-mono text-[8.5px]">
                      {round1(state.m2qa8.axisHeight)}
                    </text>
                    {isVis('fv') && (
                      <>
                        <text x={fvVerts[0].x + 3} y={fvVerts[0].y - 3} className="fill-amber-700 font-mono text-[6.8px] font-semibold">a&apos;(1&apos;)</text>
                        <text x={fvVerts[3].x + 3} y={fvVerts[3].y - 3} className="fill-amber-700 font-mono text-[6.8px] font-semibold">d&apos;(4&apos;)</text>
                        <text x={fvVerts[1].x - 3} y={fvVerts[1].y - 3} textAnchor="end" className="fill-sky-700 font-mono text-[6.8px]">b&apos;(2&apos;)</text>
                        <text x={fvVerts[2].x - 3} y={fvVerts[2].y - 3} textAnchor="end" className="fill-sky-700 font-mono text-[6.8px]">c&apos;(3&apos;)</text>
                        <text x={botFv.x} y={botFv.y + 9} textAnchor="middle" className="fill-amber-700 font-mono text-[6.2px]">o₁&apos;(o₂&apos;)</text>
                      </>
                    )}
                    {isVis('tv') && (
                      <>
                        <text x={tvVerts[0].x + 3} y={xyY + 10} className="fill-amber-700 font-mono text-[6.6px] font-semibold">1(4)</text>
                        <text x={tvVerts[1].x - 3} y={xyY + 10} textAnchor="end" className="fill-emerald-700 font-mono text-[6.6px]">2(3)</text>
                        <text x={tvVerts[4].x + 3} y={tvVerts[4].y + 9} className="fill-emerald-700 font-mono text-[6.6px]">a(d)</text>
                        <text x={tvVerts[5].x - 3} y={tvVerts[5].y + 9} textAnchor="end" className="fill-emerald-700 font-mono text-[6.6px]">b(c)</text>
                      </>
                    )}
                  </g>
                )}

                {/* Stage 2 angle arc (φ = 35° to VP in TV) & labels */}
                {st.idx === 2 && (
                  <g>
                    {isVis('tv') && (() => {
                      const phRad = (state.m2qa8.phiAxis * Math.PI) / 180;
                      const rA = 20;
                      const dx = botTv.x - topTv.x;
                      const dy = botTv.y - topTv.y;
                      const tXY = Math.abs(dy) > 1e-3 ? (xyY - botTv.y) / dy : 0;
                      const pXYx = botTv.x + tXY * dx;
                      return (
                        <g>
                          <line x1={botTv.x} y1={botTv.y} x2={pXYx} y2={xyY} stroke="#D97706" strokeWidth={0.85} strokeDasharray="3 2" />
                          <path
                            d={`M ${pXYx + rA} ${xyY} A ${rA} ${rA} 0 0 1 ${pXYx + rA * Math.cos(phRad)} ${xyY + rA * Math.sin(phRad)}`}
                            fill="none"
                            stroke="#D97706"
                            strokeWidth={1.05}
                          />
                          <text
                            x={pXYx + (rA + 12) * Math.cos(phRad / 2)}
                            y={xyY + (rA + 6) * Math.sin(phRad / 2) + 2}
                            className="fill-amber-700 font-mono text-[7.5px] font-semibold"
                          >
                            {round1(state.m2qa8.phiAxis)}°
                          </text>
                          <text x={tvVerts[0].x} y={xyY - 5} textAnchor="middle" className="fill-amber-700 font-mono text-[6.8px] font-semibold">1(4)</text>
                          <text x={tvVerts[1].x - 4} y={tvVerts[1].y + 8} textAnchor="end" className="fill-emerald-700 font-mono text-[6.8px]">2(3)</text>
                          <text x={tvVerts[4].x + 4} y={tvVerts[4].y + 3} className="fill-emerald-700 font-mono text-[6.8px]">a(d)</text>
                          <text x={tvVerts[5].x + 2} y={tvVerts[5].y + 10} textAnchor="middle" className="fill-emerald-700 font-mono text-[6.8px]">b(c)</text>
                          <text x={topTv.x + 5} y={topTv.y - 3} className="fill-amber-700 font-mono text-[6.8px]">o₁</text>
                          <text x={botTv.x - 5} y={botTv.y + 8} textAnchor="end" className="fill-amber-700 font-mono text-[6.8px]">o₂</text>
                        </g>
                      );
                    })()}
                    {isVis('fv') && (
                      <>
                        <text x={fvVerts[0].x} y={xyY + 10} textAnchor="middle" className="fill-amber-700 font-mono text-[6.8px] font-semibold">1&apos;</text>
                        <text x={fvVerts[3].x} y={fvVerts[3].y - 5} textAnchor="middle" className="fill-amber-700 font-mono text-[6.8px] font-semibold">4&apos;</text>
                        <text x={fvVerts[1].x - 3} y={xyY + 10} textAnchor="end" className="fill-sky-700 font-mono text-[6.8px]">2&apos;</text>
                        <text x={fvVerts[2].x - 3} y={fvVerts[2].y - 5} textAnchor="end" className="fill-sky-700 font-mono text-[6.8px]">3&apos;</text>
                        <text x={fvVerts[4].x + 3} y={xyY + 10} className="fill-sky-700 font-mono text-[6.8px]">a&apos;</text>
                        <text x={fvVerts[7].x + 3} y={fvVerts[7].y - 5} className="fill-sky-700 font-mono text-[6.8px]">d&apos;</text>
                      </>
                    )}
                  </g>
                )}

                {/* Stage 3: True edge tilt θ = 45° to HP in FV & final labels */}
                {st.idx === 3 && (
                  <g>
                    {isVis('fv') && (() => {
                      const thRad = (state.m2qa8.thetaEdge * Math.PI) / 180;
                      const rA = 20;
                      const f1 = fvVerts[0];
                      const f4 = fvVerts[3];
                      const dx = f1.x - f4.x;
                      const dy = f1.y - f4.y;
                      const tXY = Math.abs(dy) > 1e-3 ? (xyY - f1.y) / dy : 0;
                      const pXYx = f1.x + tXY * dx;
                      return (
                        <g>
                          <line x1={f1.x} y1={f1.y} x2={pXYx} y2={xyY} stroke="#D97706" strokeWidth={0.85} strokeDasharray="3 2" />
                          <path
                            d={`M ${pXYx - rA} ${xyY} A ${rA} ${rA} 0 0 1 ${pXYx - rA * Math.cos(thRad)} ${xyY - rA * Math.sin(thRad)}`}
                            fill="none"
                            stroke="#D97706"
                            strokeWidth={1.05}
                          />
                          <text
                            x={pXYx - (rA + 13) * Math.cos(thRad / 2)}
                            y={xyY - (rA + 4) * Math.sin(thRad / 2) + 2}
                            textAnchor="end"
                            className="fill-amber-700 font-mono text-[7.5px] font-semibold"
                          >
                            θ={round1(state.m2qa8.thetaEdge)}°
                          </text>
                          {sol.bottomLabels.map((lb, idx) => (
                            <text
                              key={`q8-s3fvb-${lb}`}
                              x={fvVerts[idx].x + (idx === 2 || idx === 3 ? -5 : idx === 1 ? -4 : 4)}
                              y={fvVerts[idx].y + (idx === 1 ? 10 : idx === 0 ? 9 : -4)}
                              textAnchor={idx === 1 || idx === 2 || idx === 3 ? 'end' : 'start'}
                              className={idx === 0 || idx === 3 ? 'fill-amber-700 font-mono text-[7px] font-semibold' : 'fill-sky-700 font-mono text-[6.8px]'}
                            >
                              {lb}&apos;
                            </text>
                          ))}
                          {sol.topLabels.map((lb, idx) => (
                            <text
                              key={`q8-s3fvt-${lb}`}
                              x={fvVerts[idx + 4].x + (idx === 1 ? 2 : 4)}
                              y={fvVerts[idx + 4].y + (idx === 2 || idx === 3 ? -4 : 8)}
                              className="fill-sky-700 font-mono text-[6.8px] font-semibold"
                            >
                              {lb}&apos;
                            </text>
                          ))}
                          <text x={topFv.x + 4} y={topFv.y + 3} className="fill-amber-700 font-mono text-[6.8px]">o₁&apos;</text>
                          <text x={botFv.x - 4} y={botFv.y + 3} textAnchor="end" className="fill-amber-700 font-mono text-[6.8px]">o₂&apos;</text>
                        </g>
                      );
                    })()}
                    {isVis('tv') && (
                      <>
                        {sol.bottomLabels.map((lb, idx) => (
                          <text
                            key={`q8-s3tvb-${lb}`}
                            x={tvVerts[idx].x + (idx === 0 || idx === 3 ? 0 : -4)}
                            y={tvVerts[idx].y + (idx === 0 || idx === 3 ? -5 : 9)}
                            textAnchor={idx === 0 || idx === 3 ? 'middle' : 'end'}
                            className={idx === 0 || idx === 3 ? 'fill-amber-700 font-mono text-[7px] font-semibold' : 'fill-emerald-700 font-mono text-[6.8px]'}
                          >
                            {lb}
                          </text>
                        ))}
                        {sol.topLabels.map((lb, idx) => (
                          <text
                            key={`q8-s3tvt-${lb}`}
                            x={tvVerts[idx + 4].x + 4}
                            y={tvVerts[idx + 4].y + (idx === 1 || idx === 2 ? 9 : 2)}
                            className="fill-emerald-700 font-mono text-[6.8px] font-semibold"
                          >
                            {lb}
                          </text>
                        ))}
                        <text x={topTv.x + 5} y={topTv.y + 3} className="fill-amber-700 font-mono text-[6.8px]">o₁</text>
                        <text x={botTv.x - 4} y={botTv.y + 3} textAnchor="end" className="fill-amber-700 font-mono text-[6.8px]">o₂</text>
                      </>
                    )}
                  </g>
                )}
              </g>
            );
          })}

          <text x={0} y={196} textAnchor="middle" className="fill-slate-500 font-mono text-[9.5px]">
            Base = {round1(state.m2qa8.baseWidth)}×{round1(state.m2qa8.baseLength)} mm · H = {round1(state.m2qa8.axisHeight)} mm · φ = {round1(state.m2qa8.phiAxis)}° VP (FVL = {round1(sol.axisFVL)} mm) · Edge 1–4 θ = {round1(state.m2qa8.thetaEdge)}° HP
          </text>
        </g>
      );
    }

    // =========================================================================
    // MODULE 3 CONCEPT 1: 4 TYPES OF CUTTING PLANES (HSP, VSP, AIP, AVP)
    // =========================================================================
    if (state.activeSimId === 'm3_c1_cutting_planes') {
      const sol = solveModule3CuttingPlanes(state.m3c1);
      const scale = 1.65;
      const xyY = 6;
      const ox = -145;
      const fvPt = (v: Vec3) => ({ x: ox + v.x * scale, y: xyY - v.y * scale });
      const tvPt = (v: Vec3) => ({ x: ox + v.x * scale, y: xyY + v.z * scale });

      const secFVStr = sol.sectionPolygon3D.map((v) => fvPt(v)).map((p) => `${p.x},${p.y}`).join(' ');
      const secTVStr = sol.sectionPolygon3D.map((v) => tvPt(v)).map((p) => `${p.x},${p.y}`).join(' ');

      const p0 = sol.planePoint;
      const u = sol.planeU;
      const traceSpan = 44;
      const isFVTrace = sol.traceView === 'FV';
      const isInclined = sol.angleSymbol !== null;

      // Trace endpoints in SVG coords
      const tA = isFVTrace
        ? fvPt({ x: p0.x - u.x * traceSpan, y: p0.y - u.y * traceSpan, z: 0 })
        : tvPt({ x: p0.x - u.x * traceSpan, y: 0, z: p0.z - u.z * traceSpan });
      const tB = isFVTrace
        ? fvPt({ x: p0.x + u.x * traceSpan, y: p0.y + u.y * traceSpan, z: 0 })
        : tvPt({ x: p0.x + u.x * traceSpan, y: 0, z: p0.z + u.z * traceSpan });

      // True shape center (for right panel)
      const tsCenterX = 148;
      const tsCenterY = -12;
      const tsPolyStr = sol.trueShape2D
        .map((q) => `${tsCenterX + q.x * scale},${tsCenterY - q.y * scale}`)
        .join(' ');

      // Angle arc where inclined trace meets XY
      const tDirX = tB.x - tA.x;
      const tDirY = tB.y - tA.y;
      const tLen = Math.hypot(tDirX, tDirY) || 1;
      const nx = -tDirY / tLen;
      const ny = tDirX / tLen;
      const arrowDir = isFVTrace ? (ny > 0 ? 1 : -1) : (ny < 0 ? 1 : -1);

      const minFVx = Math.min(...sol.solidVertices.map((v) => fvPt(v).x));
      const maxFVx = Math.max(...sol.solidVertices.map((v) => fvPt(v).x));
      const minFVy = Math.min(...sol.solidVertices.map((v) => fvPt(v).y));
      const maxTVy = Math.max(...sol.solidVertices.map((v) => tvPt(v).y));

      return (
        <g>
          <defs>
            <pattern
              id="m3c1SectionHatch"
              patternUnits="userSpaceOnUse"
              width="7"
              height="7"
              patternTransform="rotate(45)"
            >
              <line x1="0" y1="0" x2="0" y2="7" stroke="#DC2626" strokeWidth="1.05" opacity="0.72" />
            </pattern>
          </defs>

          {/* Title Banner */}
          <text x={0} y={-158} textAnchor="middle" className="fill-slate-900 font-mono text-[11px] font-bold">
            {sol.planeTitle}
          </text>
          <text x={0} y={-143} textAnchor="middle" className="fill-rose-700 font-mono text-[9px] font-semibold">
            {sol.planeRule} · Trace: {sol.traceLabel} in {sol.traceView}
          </text>

          {/* XY Reference Line */}
          <line x1={-315} y1={xyY} x2={315} y2={xyY} stroke="#0F172A" strokeWidth={1.6} />
          <text x={-328} y={xyY + 4} className="fill-slate-900 font-mono text-[11px] font-semibold">X</text>
          <text x={320} y={xyY + 4} className="fill-slate-900 font-mono text-[11px] font-semibold">Y</text>
          <text x={-310} y={xyY - 12} className="fill-sky-700 font-mono text-[9.5px]">VP</text>
          <text x={-310} y={xyY + 18} className="fill-emerald-700 font-mono text-[9.5px]">HP</text>

          {/* Vertical projectors connecting FV and TV */}
          {isVis('projectors') &&
            (state.m3c1.solid === 'cylinder' ? [0, 6, 12, 18] : sol.solidVertices.map((_, i) => i)).map((vi) => {
              const f = fvPt(sol.solidVertices[vi]);
              const t = tvPt(sol.solidVertices[vi]);
              return (
                <line
                  key={`cp-proj-${vi}`}
                  x1={f.x}
                  y1={f.y}
                  x2={t.x}
                  y2={t.y}
                  stroke="#CBD5E1"
                  strokeWidth={0.7}
                  strokeDasharray="3 3"
                />
              );
            })}

          {/* Front View solid outline */}
          {isVis('fv') && (
            <g>
              {state.m3c1.solid === 'cylinder' ? (
                <rect
                  x={minFVx}
                  y={minFVy}
                  width={maxFVx - minFVx}
                  height={xyY - minFVy}
                  fill="none"
                  stroke="#0284C7"
                  strokeWidth={1.75}
                />
              ) : (
                sol.solidEdges.map(([uIdx, vIdx], ei) => {
                  const a = fvPt(sol.solidVertices[uIdx]);
                  const b = fvPt(sol.solidVertices[vIdx]);
                  return (
                    <line key={`cp-fv-${ei}`} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="#0284C7" strokeWidth={1.55} />
                  );
                })
              )}
              {!isFVTrace && sol.sectionPolygon3D.length >= 3 && (
                <polygon
                  points={secFVStr}
                  fill="url(#m3c1SectionHatch)"
                  stroke="#DC2626"
                  strokeWidth={1.6}
                />
              )}
              <text x={ox} y={minFVy - 10} textAnchor="middle" className="fill-sky-700 font-mono text-[8.5px] font-semibold">
                {!isFVTrace ? (isInclined ? 'Sectional FV (Apparent)' : 'Sectional FV (TRUE SHAPE)') : 'Front View'}
              </text>
            </g>
          )}

          {/* Top View solid outline */}
          {isVis('tv') && (
            <g>
              {state.m3c1.solid === 'cylinder' ? (
                <circle
                  cx={ox}
                  cy={xyY + 36 * scale}
                  r={18 * scale}
                  fill="none"
                  stroke="#059669"
                  strokeWidth={1.75}
                />
              ) : (
                sol.solidEdges.map(([uIdx, vIdx], ei) => {
                  const a = tvPt(sol.solidVertices[uIdx]);
                  const b = tvPt(sol.solidVertices[vIdx]);
                  return (
                    <line key={`cp-tv-${ei}`} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="#059669" strokeWidth={1.55} />
                  );
                })
              )}
              {isFVTrace && sol.sectionPolygon3D.length >= 3 && (
                <polygon
                  points={secTVStr}
                  fill="url(#m3c1SectionHatch)"
                  stroke="#DC2626"
                  strokeWidth={1.6}
                />
              )}
              <text x={ox} y={maxTVy + 15} textAnchor="middle" className="fill-emerald-700 font-mono text-[8.5px] font-semibold">
                {isFVTrace ? (isInclined ? 'Sectional TV (Apparent)' : 'Sectional TV (TRUE SHAPE)') : 'Top View'}
              </text>
            </g>
          )}

          {/* Cutting plane trace VT (FV) or HT (TV) */}
          {isVis('sectionPlane') && (
            <g>
              <line
                x1={tA.x}
                y1={tA.y}
                x2={tB.x}
                y2={tB.y}
                stroke="#DC2626"
                strokeWidth={1.9}
                strokeDasharray="10 3 2 3 2 3"
              />
              {/* Thick cutting-plane end bars */}
              <line x1={tA.x - (tDirX / tLen) * 2} y1={tA.y - (tDirY / tLen) * 2} x2={tA.x + (tDirX / tLen) * 10} y2={tA.y + (tDirY / tLen) * 10} stroke="#991B1B" strokeWidth={3.2} />
              <line x1={tB.x - (tDirX / tLen) * 10} y1={tB.y - (tDirY / tLen) * 10} x2={tB.x + (tDirX / tLen) * 2} y2={tB.y + (tDirY / tLen) * 2} stroke="#991B1B" strokeWidth={3.2} />
              {/* Viewing direction arrows */}
              <line
                x1={tA.x + (tDirX / tLen) * 4}
                y1={tA.y + (tDirY / tLen) * 4}
                x2={tA.x + (tDirX / tLen) * 4 + nx * arrowDir * 14}
                y2={tA.y + (tDirY / tLen) * 4 + ny * arrowDir * 14}
                stroke="#991B1B"
                strokeWidth={1.3}
                markerEnd="url(#egDimArrowEnd)"
              />
              <line
                x1={tB.x - (tDirX / tLen) * 4}
                y1={tB.y - (tDirY / tLen) * 4}
                x2={tB.x - (tDirX / tLen) * 4 + nx * arrowDir * 14}
                y2={tB.y - (tDirY / tLen) * 4 + ny * arrowDir * 14}
                stroke="#991B1B"
                strokeWidth={1.3}
                markerEnd="url(#egDimArrowEnd)"
              />
              <text x={tB.x + 8} y={tB.y + 4} className="fill-rose-700 font-mono text-[9.5px] font-bold">
                {sol.traceLabel}
              </text>

              {/* Angle arc for inclined AIP (θ) or AVP (φ) */}
              {isInclined && (() => {
                const angRad = (sol.effectiveAngle * Math.PI) / 180;
                const refX = (tA.x + tB.x) * 0.5;
                const refY = (tA.y + tB.y) * 0.5;
                const rA = 24;
                return (
                  <g>
                    <line x1={refX - 28} y1={refY} x2={refX + 36} y2={refY} stroke="#94A3B8" strokeWidth={0.85} strokeDasharray="3 3" />
                    <path
                      d={`M ${refX + rA} ${refY} A ${rA} ${rA} 0 0 0 ${refX + rA * Math.cos(angRad)} ${refY - rA * Math.sin(angRad)}`}
                      fill="none"
                      stroke="#DC2626"
                      strokeWidth={1.15}
                    />
                    <text
                      x={refX + (rA + 14) * Math.cos(angRad / 2)}
                      y={refY - (rA + 5) * Math.sin(angRad / 2) + 3}
                      className="fill-rose-700 font-mono text-[8.5px] font-bold"
                    >
                      {sol.angleSymbol}={round1(sol.effectiveAngle)}°
                    </text>
                  </g>
                );
              })()}
            </g>
          )}

          {/* True Shape panel (right side) */}
          {state.m3c1.showTrueShape && isVis('trueShape') && sol.trueShape2D.length >= 3 && (
            <g>
              <rect
                x={38}
                y={-115}
                width={220}
                height={195}
                rx={8}
                fill="#FFFFFF"
                fillOpacity={0.9}
                stroke="#E2E8F0"
                strokeWidth={1.2}
              />
              <text x={tsCenterX} y={-95} textAnchor="middle" className="fill-rose-700 font-mono text-[9.5px] font-bold">
                TRUE SHAPE OF SECTION
              </text>
              <text x={tsCenterX} y={-82} textAnchor="middle" className="fill-slate-500 font-mono text-[8px]">
                {sol.trueShapeLocation}
              </text>
              {isInclined && (
                <line
                  x1={66}
                  y1={tsCenterY + 58}
                  x2={230}
                  y2={tsCenterY + 58}
                  stroke="#0F172A"
                  strokeWidth={1.1}
                  strokeDasharray="6 3"
                />
              )}
              {isInclined && (
                <>
                  <text x={56} y={tsCenterY + 61} textAnchor="end" className="fill-slate-700 font-mono text-[8px] font-semibold">X₁</text>
                  <text x={236} y={tsCenterY + 61} className="fill-slate-700 font-mono text-[8px] font-semibold">Y₁</text>
                  <text x={tsCenterX} y={tsCenterY + 71} textAnchor="middle" className="fill-slate-500 font-mono text-[7.5px]">
                    Auxiliary axis X₁Y₁ ∥ {sol.traceLabel}
                  </text>
                </>
              )}
              <polygon
                points={tsPolyStr}
                fill="url(#m3c1SectionHatch)"
                stroke="#DC2626"
                strokeWidth={1.9}
              />
              <text x={tsCenterX} y={tsCenterY + (isInclined ? 48 : 56)} textAnchor="middle" className="fill-slate-700 font-mono text-[8px]">
                Span ≈ {round1(sol.trueShapeWidth)} × {round1(sol.trueShapeHeight)} mm
              </text>
            </g>
          )}

          {/* Bottom rule reference */}
          <text x={0} y={196} textAnchor="middle" className="fill-slate-500 font-mono text-[9.5px]">
            HSP: ⊥ VP (VT ∥ XY) · VSP: ⊥ HP (HT ∥ XY) · AIP: ⊥ VP, ∠θ HP · AVP: ⊥ HP, ∠φ VP
          </text>
        </g>
      );
    }

    // =========================================================================
    // =========================================================================
    // MODULE 3 QUESTION 1: SQUARE PRISM SECTION (40×90, 30° VP, CUT 60° HP)
    // =========================================================================
    if (state.activeSimId === 'm3_qa1_sq_prism_sec') {
      const sol = solveModule3QA1(state.m3qa1);
      const scale = 1.35;
      const xyY = 50;
      const ox = 135;
      const fvPt = (v: Vec3) => ({ x: ox + v.x * scale, y: xyY - v.y * scale });
      const tvPt = (v: Vec3) => ({ x: ox + v.x * scale, y: xyY + v.z * scale });

      // Cutting plane VT direction in SVG y-down coords
      const thRad = (state.m3qa1.cutAngle * Math.PI) / 180;
      const uX = Math.cos(thRad);
      const uY = -Math.sin(thRad); // rises up-right
      const nX = -Math.sin(thRad); // perpendicular UP-LEFT toward auxiliary X1Y1 plane
      const nY = -Math.cos(thRad);

      const pAxis = fvPt(sol.planePoint);
      const tHitXY = (xyY - pAxis.y) / uY;
      const pXY = { x: pAxis.x + tHitXY * uX, y: xyY };

      // VT endpoints spanning slightly past XY (below) and past top face
      const pTopExit = fvPt({
        x: (state.m3qa1.axisHeight - sol.cutHeight) / Math.tan(thRad),
        y: state.m3qa1.axisHeight,
        z: 0,
      });
      const vtStart = { x: pXY.x - uX * 22, y: pXY.y - uY * 22 };
      const vtEnd = { x: pTopExit.x + uX * 24, y: pTopExit.y + uY * 24 };

      // Auxiliary reference line X1Y1 parallel to VT, offset up-left by perpDist
      const perpDist = 52;
      const x1y1A = { x: vtStart.x + nX * perpDist, y: vtStart.y + nY * perpDist };
      const x1y1B = { x: vtEnd.x + nX * perpDist, y: vtEnd.y + nY * perpDist };

      // Project every cut point perpendicular to VT across X1Y1 by exact distance z from XY!
      const tsPts = sol.cutPoints.map((cp) => {
        const f = fvPt(cp.p);
        const t = tvPt(cp.p);
        const auxBase = { x: f.x + nX * perpDist, y: f.y + nY * perpDist };
        const dFromXY = cp.p.z * scale;
        const ts = { x: auxBase.x + nX * dFromXY, y: auxBase.y + nY * dFromXY };
        return { label: cp.label, f, t, auxBase, ts };
      });

      const secTVPoly = tsPts.map((q) => `${q.t.x},${q.t.y}`).join(' ');
      const tsPoly = tsPts.map((q) => `${q.ts.x},${q.ts.y}`).join(' ');
      const tsCentroid = {
        x: tsPts.reduce((a, q) => a + q.ts.x, 0) / Math.max(1, tsPts.length),
        y: tsPts.reduce((a, q) => a + q.ts.y, 0) / Math.max(1, tsPts.length),
      };
      const tvMinX = Math.min(...sol.vertices.slice(0, 4).map((v) => tvPt(v).x));
      const tvMaxX = Math.max(...sol.vertices.slice(0, 4).map((v) => tvPt(v).x));
      const tvMaxY = Math.max(...sol.vertices.slice(0, 4).map((v) => tvPt(v).y));
      const fvTopY = xyY - state.m3qa1.axisHeight * scale;

      const rAngle = 22;
      const rFace = 22;
      const phiRad = (state.m3qa1.faceAngle * Math.PI) / 180;
      const tvD = tvPt(sol.vertices[3]); // back-most corner d (closest to XY)
      const tvC = tvPt(sol.vertices[2]); // right-most corner c
      const tFaceXY = Math.abs(tvC.y - tvD.y) > 1e-2 ? (xyY - tvD.y) / (tvC.y - tvD.y) : 0;
      const pFaceXYx = tvD.x + tFaceXY * (tvC.x - tvD.x);

      return (
        <g>
          <defs>
            <pattern
              id="m3qa1Hatch"
              patternUnits="userSpaceOnUse"
              width="6.5"
              height="6.5"
              patternTransform="rotate(45)"
            >
              <line x1="0" y1="0" x2="0" y2="6.5" stroke="#DC2626" strokeWidth="1" opacity="0.72" />
            </pattern>
          </defs>

          {/* Title */}
          <text x={0} y={-186} textAnchor="middle" className="fill-slate-900 font-mono text-[10.5px] font-bold">
            Section of Square Prism · {round1(state.m3qa1.baseEdge)} mm Base × {round1(state.m3qa1.axisHeight)} mm Axis
          </text>
          <text x={0} y={-172} textAnchor="middle" className="fill-rose-700 font-mono text-[8.8px] font-semibold">
            Face {round1(state.m3qa1.faceAngle)}° to VP · AIP Cut θ = {round1(state.m3qa1.cutAngle)}° to HP ({round1(state.m3qa1.distBelowTop)} mm below top)
          </text>

          {/* XY Reference Line */}
          <line x1={-315} y1={xyY} x2={315} y2={xyY} stroke="#0F172A" strokeWidth={1.6} />
          <text x={-328} y={xyY + 4} className="fill-slate-900 font-mono text-[11px] font-semibold">X</text>
          <text x={320} y={xyY + 4} className="fill-slate-900 font-mono text-[11px] font-semibold">Y</text>
          <text x={-308} y={xyY - 12} className="fill-sky-700 font-mono text-[9px]">VP</text>
          <text x={-308} y={xyY + 18} className="fill-emerald-700 font-mono text-[9px]">HP</text>

          {/* Vertical projectors connecting FV and TV */}
          {isVis('projectors') &&
            [0, 1, 2, 3].map((vi) => {
              const fTop = fvPt(sol.vertices[vi + 4]);
              const t = tvPt(sol.vertices[vi]);
              return (
                <line
                  key={`q31-proj-${vi}`}
                  x1={fTop.x}
                  y1={fTop.y}
                  x2={t.x}
                  y2={t.y}
                  stroke="#CBD5E1"
                  strokeWidth={0.7}
                  strokeDasharray="3 3"
                />
              );
            })}

          {/* Projectors for cut points from VT down to TV */}
          {isVis('projectors') &&
            tsPts.map((q) => (
              <line
                key={`q31-cproj-${q.label}`}
                x1={q.f.x}
                y1={q.f.y}
                x2={q.t.x}
                y2={q.t.y}
                stroke="#FCA5A5"
                strokeWidth={0.75}
                strokeDasharray="3 2.5"
              />
            ))}

          {/* Front View */}
          {isVis('fv') && (
            <g>
              {sol.edges.map(([i, j], ei) => {
                const a = fvPt(sol.vertices[i]);
                const b = fvPt(sol.vertices[j]);
                const isBackEdge = (i === 3 && j === 7) || (i === 7 && j === 3);
                return (
                  <line
                    key={`q31-fv-${ei}`}
                    x1={a.x}
                    y1={a.y}
                    x2={b.x}
                    y2={b.y}
                    stroke="#0284C7"
                    strokeWidth={isBackEdge ? 1.1 : 1.65}
                    strokeDasharray={isBackEdge ? '4 2.5' : undefined}
                  />
                );
              })}
              {/* Height dimension (90 mm) */}
              <line
                x1={tvMaxX + 20}
                y1={xyY}
                x2={tvMaxX + 20}
                y2={fvTopY}
                stroke="#475569"
                strokeWidth={0.85}
                markerStart="url(#egDimArrowStart)"
                markerEnd="url(#egDimArrowEnd)"
              />
              <text x={tvMaxX + 24} y={(xyY + fvTopY) * 0.5 + 3} className="fill-slate-700 font-mono text-[8.5px]">
                {round1(state.m3qa1.axisHeight)}
              </text>
              {/* Distance below top (20 mm) */}
              <line
                x1={tvMaxX + 42}
                y1={fvTopY}
                x2={tvMaxX + 42}
                y2={pAxis.y}
                stroke="#DC2626"
                strokeWidth={0.8}
                markerStart="url(#egDimArrowStart)"
                markerEnd="url(#egDimArrowEnd)"
              />
              <text x={tvMaxX + 46} y={(fvTopY + pAxis.y) * 0.5 + 3} className="fill-rose-700 font-mono text-[8px]">
                {round1(state.m3qa1.distBelowTop)}
              </text>
              {/* Top & bottom corner labels */}
              {sol.topLabels.map((lb, idx) => {
                const pt = fvPt(sol.vertices[idx + 4]);
                return (
                  <text key={`q31-fvt-${lb}`} x={pt.x} y={fvTopY - 6} textAnchor="middle" className="fill-sky-700 font-mono text-[7.5px]">
                    {lb}&apos;
                  </text>
                );
              })}
              {sol.botLabels.map((lb, idx) => {
                const pt = fvPt(sol.vertices[idx]);
                return (
                  <text key={`q31-fvb-${lb}`} x={pt.x} y={xyY + 10} textAnchor="middle" className="fill-sky-700 font-mono text-[7.5px]">
                    {lb}&apos;
                  </text>
                );
              })}
              {/* Axis centerline */}
              {isVis('axis') && (
                <>
                  <line x1={ox} y1={xyY + 3} x2={ox} y2={fvTopY - 3} stroke="#D97706" strokeWidth={1.1} strokeDasharray="7 2.5 2 2.5" />
                  <circle cx={pAxis.x} cy={pAxis.y} r={2.3} fill="#DC2626" />
                </>
              )}
            </g>
          )}

          {/* Sectional Top View */}
          {isVis('tv') && (
            <g>
              {/* Base square outline */}
              {[0, 1, 2, 3].map((i) => {
                const nxt = (i + 1) % 4;
                const a = tvPt(sol.vertices[i]);
                const b = tvPt(sol.vertices[nxt]);
                return (
                  <line key={`q31-tvb-${i}`} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="#059669" strokeWidth={1.75} />
                );
              })}
              {/* Hatched cut polygon */}
              {tsPts.length >= 3 && (
                <polygon
                  points={secTVPoly}
                  fill="url(#m3qa1Hatch)"
                  stroke="#DC2626"
                  strokeWidth={1.75}
                />
              )}
              {/* Face angle 30° arc to XY */}
              {state.m3qa1.faceAngle > 1 && (
                <g>
                  <line x1={tvD.x} y1={tvD.y} x2={pFaceXYx} y2={xyY} stroke="#059669" strokeWidth={0.75} strokeDasharray="3 2" />
                  <path
                    d={`M ${pFaceXYx + rFace} ${xyY} A ${rFace} ${rFace} 0 0 1 ${pFaceXYx + rFace * Math.cos(phiRad)} ${xyY + rFace * Math.sin(phiRad)}`}
                    fill="none"
                    stroke="#059669"
                    strokeWidth={0.95}
                  />
                  <text
                    x={pFaceXYx + (rFace + 10) * Math.cos(phiRad * 0.5)}
                    y={xyY + (rFace + 5) * Math.sin(phiRad * 0.5) + 2}
                    className="fill-emerald-700 font-mono text-[7.5px] font-semibold"
                  >
                    {round1(state.m3qa1.faceAngle)}°
                  </text>
                </g>
              )}
              {/* Corner labels a(1)..d(4) */}
              {sol.topLabels.map((lb, idx) => {
                const pt = tvPt(sol.vertices[idx]);
                const dx = idx === 0 ? -6 : idx === 2 ? 6 : 0;
                const dy = idx === 1 ? 10 : idx === 3 ? -5 : 3;
                const anc = idx === 0 ? 'end' : idx === 2 ? 'start' : 'middle';
                return (
                  <text key={`q31-tvlbl-${lb}`} x={pt.x + dx} y={pt.y + dy} textAnchor={anc} className="fill-emerald-700 font-mono text-[7.2px]">
                    {lb}({sol.botLabels[idx]})
                  </text>
                );
              })}
              <text x={(tvMinX + tvMaxX) * 0.5} y={tvMaxY + 22} textAnchor="middle" className="fill-emerald-700 font-mono text-[8.8px] font-bold">
                SECTIONAL TOP VIEW
              </text>
              <text x={(tvMinX + tvMaxX) * 0.5} y={tvMaxY + 33} textAnchor="middle" className="fill-slate-500 font-mono text-[7.2px]">
                {sol.topChordLength > 0 ? `(Corner c uncut · chord ${round1(sol.topChordLength)} mm)` : '(Full cut surface hatched)'}
              </text>
            </g>
          )}

          {/* Cutting plane trace VT */}
          {isVis('sectionPlane') && (
            <g>
              <line
                x1={vtStart.x}
                y1={vtStart.y}
                x2={vtEnd.x}
                y2={vtEnd.y}
                stroke="#DC2626"
                strokeWidth={1.9}
                strokeDasharray="10 3 2 3 2 3"
              />
              <line x1={vtStart.x} y1={vtStart.y} x2={vtStart.x + uX * 9} y2={vtStart.y + uY * 9} stroke="#991B1B" strokeWidth={3.2} />
              <line x1={vtEnd.x} y1={vtEnd.y} x2={vtEnd.x - uX * 9} y2={vtEnd.y - uY * 9} stroke="#991B1B" strokeWidth={3.2} />
              {/* Angle arc θ = 60° at XY */}
              <path
                d={`M ${pXY.x + rAngle} ${xyY} A ${rAngle} ${rAngle} 0 0 0 ${pXY.x + rAngle * Math.cos(thRad)} ${xyY - rAngle * Math.sin(thRad)}`}
                fill="none"
                stroke="#DC2626"
                strokeWidth={1.15}
              />
              <text
                x={pXY.x + (rAngle + 14) * Math.cos(thRad * 0.5)}
                y={xyY - (rAngle + 5) * Math.sin(thRad * 0.5) + 3}
                className="fill-rose-700 font-mono text-[8.2px] font-bold"
              >
                {round1(state.m3qa1.cutAngle)}°
              </text>
              <text x={vtEnd.x + 5} y={vtEnd.y + 3} className="fill-rose-700 font-mono text-[9px] font-bold">
                VT
              </text>
              {/* Cut point markers & labels on VT */}
              {tsPts.map((q) => (
                <g key={`q31-vtpt-${q.label}`}>
                  <circle cx={q.f.x} cy={q.f.y} r={2.2} fill="#DC2626" />
                  <text x={q.f.x + 5} y={q.f.y + 8} className="fill-rose-700 font-mono text-[7px] font-semibold">
                    {q.label}&apos;
                  </text>
                </g>
              ))}
            </g>
          )}

          {/* Auxiliary True Shape projected ⊥ VT onto X1Y1 ∥ VT */}
          {state.m3qa1.showTrueShape && isVis('trueShape') && tsPts.length >= 3 && (
            <g>
              <line
                x1={x1y1A.x}
                y1={x1y1A.y}
                x2={x1y1B.x}
                y2={x1y1B.y}
                stroke="#0F172A"
                strokeWidth={1.2}
                strokeDasharray="6 3"
              />
              <text x={x1y1A.x - 10} y={x1y1A.y + 8} textAnchor="end" className="fill-slate-800 font-mono text-[8.5px] font-semibold">
                X₁
              </text>
              <text x={x1y1B.x + 4} y={x1y1B.y - 4} className="fill-slate-800 font-mono text-[8.5px] font-semibold">
                Y₁
              </text>
              {/* Perpendicular projectors from VT across X1Y1 to True Shape */}
              {isVis('projectors') &&
                tsPts.map((q) => (
                  <line
                    key={`q31-auxp-${q.label}`}
                    x1={q.f.x}
                    y1={q.f.y}
                    x2={q.ts.x}
                    y2={q.ts.y}
                    stroke="#94A3B8"
                    strokeWidth={0.75}
                    strokeDasharray="3 2.5"
                  />
                ))}
              <polygon
                points={tsPoly}
                fill="url(#m3qa1Hatch)"
                stroke="#DC2626"
                strokeWidth={1.9}
              />
              {tsPts.map((q) => (
                <g key={`q31-tspt-${q.label}`}>
                  <circle cx={q.ts.x} cy={q.ts.y} r={2.2} fill="#DC2626" />
                  <text
                    x={q.ts.x + nX * 8}
                    y={q.ts.y + nY * 8 + 3}
                    textAnchor="middle"
                    className="fill-rose-800 font-mono text-[7.5px] font-bold"
                  >
                    {q.label}
                  </text>
                </g>
              ))}
              <text x={tsCentroid.x - 95} y={tsCentroid.y + 6} textAnchor="end" className="fill-rose-700 font-mono text-[9.5px] font-bold">
                TRUE SHAPE
              </text>
              <text x={tsCentroid.x - 95} y={tsCentroid.y + 18} textAnchor="end" className="fill-slate-500 font-mono text-[7.5px]">
                ({sol.cutPoints.length}-sided · {round1(sol.trueLengthSpan)} × {round1(sol.trueWidthSpan)} mm)
              </text>
            </g>
          )}

          <text x={0} y={196} textAnchor="middle" className="fill-slate-500 font-mono text-[9.5px]">
            Base = {round1(state.m3qa1.baseEdge)} mm · H = {round1(state.m3qa1.axisHeight)} mm · Face = {round1(state.m3qa1.faceAngle)}° VP · Cut VT = {round1(state.m3qa1.cutAngle)}° HP (y = {round1(sol.cutHeight)} mm) · X₁Y₁ ∥ VT
          </text>
        </g>
      );
    }

    // =========================================================================
    // MODULE 3 CONCEPT 2: CONDITION OF BASE (PENTAGON 4 & HEXAGON 2 TYPES)
    // =========================================================================
    if (state.activeSimId === 'm3_c2_base_conditions') {
      const sol = solveModule3BaseConditions(state.m3c2);
      const scale = 1.65;
      const xyY = 40;
      const ox = 148;
      const fvPt = (v: Vec3) => ({ x: ox + v.x * scale, y: xyY - v.y * scale });
      const tvPt = (v: Vec3) => ({ x: ox + v.x * scale, y: xyY + v.z * scale });

      const cards: { id: BaseConditionType; short: string; sub: string; col: number; row: number }[] = [
        { id: 'pent_par_near', short: 'Pent · Type 1', sub: '∥ VP (Nearer VP)', col: 0, row: 0 },
        { id: 'pent_par_away', short: 'Pent · Type 2', sub: '∥ VP (Away VP)', col: 1, row: 0 },
        { id: 'pent_perp_left', short: 'Pent · Type 3', sub: '⊥ VP (Left Side)', col: 0, row: 1 },
        { id: 'pent_perp_right', short: 'Pent · Type 4', sub: '⊥ VP (Right Side)', col: 1, row: 1 },
        { id: 'hex_par', short: 'Hex · Type 1', sub: 'One Edge ∥ VP', col: 0, row: 2 },
        { id: 'hex_perp', short: 'Hex · Type 2', sub: 'One Edge ⊥ VP', col: 1, row: 2 },
      ];

      const tvPolyStr = sol.basePts.map((v) => `${tvPt(v).x},${tvPt(v).y}`).join(' ');
      const fvTopY = xyY - state.m3c2.axisHeight * scale;
      const minX = Math.min(...sol.basePts.map((v) => tvPt(v).x));
      const maxX = Math.max(...sol.basePts.map((v) => tvPt(v).x));
      const maxTVY = Math.max(...sol.basePts.map((v) => tvPt(v).y));

      return (
        <g>
          {/* Header */}
          <text x={0} y={-186} textAnchor="middle" className="fill-slate-900 font-mono text-[10.5px] font-bold">
            Condition of Base · {sol.title}
          </text>
          <text x={0} y={-172} textAnchor="middle" className="fill-rose-700 font-mono text-[8.6px] font-semibold">
            {sol.orientationTag} · Side = {round1(state.m3c2.baseEdge)} mm · Axis = {round1(state.m3c2.axisHeight)} mm
          </text>

          {/* Left side: 6-orientation visual reference strip */}
          <text x={-178} y={-148} textAnchor="middle" className="fill-slate-700 font-mono text-[8.5px] font-bold">
            ALL 6 BASE CONDITIONS (XY Reference Line at top of each)
          </text>
          {cards.map((c) => {
            const cx = -242 + c.col * 128;
            const cy = -88 + c.row * 102;
            const isActive = state.m3c2.condition === c.id;
            const mini = getBasePolygonXZ(c.id, 18, 0);
            const ms = 1.15;
            const ptsStr = mini.pts.map((v) => `${cx + v.x * ms},${cy + 4 + v.z * ms}`).join(' ');
            return (
              <g key={c.id}>
                <rect
                  x={cx - 56}
                  y={cy - 44}
                  width={112}
                  height={90}
                  rx={6}
                  fill={isActive ? '#EFF6FF' : '#F8FAFC'}
                  stroke={isActive ? '#0284C7' : '#CBD5E1'}
                  strokeWidth={isActive ? 1.8 : 0.9}
                />
                {/* Mini XY line */}
                <line x1={cx - 42} y1={cy - 24} x2={cx + 42} y2={cy - 24} stroke="#0F172A" strokeWidth={1.1} />
                <text x={cx + 44} y={cy - 21} className="fill-slate-500 font-mono text-[6px]">XY</text>
                <polygon
                  points={ptsStr}
                  fill={isActive ? '#D1FAE5' : '#FFFFFF'}
                  stroke="#059669"
                  strokeWidth={1.25}
                />
                {mini.highlightEdges.map(([i, j], hi) => (
                  <line
                    key={hi}
                    x1={cx + mini.pts[i].x * ms}
                    y1={cy + 4 + mini.pts[i].z * ms}
                    x2={cx + mini.pts[j].x * ms}
                    y2={cy + 4 + mini.pts[j].z * ms}
                    stroke="#DC2626"
                    strokeWidth={2.4}
                  />
                ))}
                <text x={cx} y={cy + 34} textAnchor="middle" className={`font-mono text-[7.4px] font-bold ${isActive ? 'fill-sky-800' : 'fill-slate-700'}`}>
                  {c.short}
                </text>
                <text x={cx} y={cy + 42} textAnchor="middle" className="fill-slate-500 font-mono text-[6.3px]">
                  {c.sub}
                </text>
              </g>
            );
          })}

          {/* Divider */}
          <line x1={-40} y1={-152} x2={-40} y2={176} stroke="#E2E8F0" strokeWidth={1} strokeDasharray="4 3" />

          {/* Right side: Large interactive Orthographic View */}
          <line x1={-15} y1={xyY} x2={315} y2={xyY} stroke="#0F172A" strokeWidth={1.6} />
          <text x={-26} y={xyY + 4} className="fill-slate-900 font-mono text-[10.5px] font-semibold">X</text>
          <text x={320} y={xyY + 4} className="fill-slate-900 font-mono text-[10.5px] font-semibold">Y</text>
          <text x={-10} y={xyY - 12} className="fill-sky-700 font-mono text-[8.5px]">VP</text>
          <text x={-10} y={xyY + 18} className="fill-emerald-700 font-mono text-[8.5px]">HP</text>

          {/* Projectors */}
          {isVis('projectors') &&
            sol.basePts.map((v, i) => {
              const fTop = fvPt(sol.topPts[i]);
              const t = tvPt(v);
              return (
                <line key={`bcp-${i}`} x1={fTop.x} y1={fTop.y} x2={t.x} y2={t.y} stroke="#CBD5E1" strokeWidth={0.75} strokeDasharray="3 3" />
              );
            })}

          {/* Front View */}
          {isVis('fv') && (
            <g>
              <rect
                x={minX}
                y={fvTopY}
                width={maxX - minX}
                height={xyY - fvTopY}
                fill="#EFF6FF"
                fillOpacity={0.35}
                stroke="#0284C7"
                strokeWidth={1.65}
              />
              {sol.basePts.map((v, i) => {
                const fx = fvPt(v).x;
                const isFrontMost = v.z >= sol.zCenter;
                return (
                  <g key={`bcfv-${i}`}>
                    <line
                      x1={fx}
                      y1={xyY}
                      x2={fx}
                      y2={fvTopY}
                      stroke="#0284C7"
                      strokeWidth={isFrontMost ? 1.5 : 1.0}
                      strokeDasharray={isFrontMost ? undefined : '4 2.5'}
                    />
                    <text x={fx} y={fvTopY - 5} textAnchor="middle" className="fill-sky-700 font-mono text-[7.5px]">
                      {sol.labels[i]}&apos;
                    </text>
                    <text x={fx} y={xyY + 10} textAnchor="middle" className="fill-sky-700 font-mono text-[7.5px]">
                      {i + 1}&apos;
                    </text>
                  </g>
                );
              })}
              {isVis('axis') && (
                <line x1={ox} y1={xyY + 4} x2={ox} y2={fvTopY - 4} stroke="#D97706" strokeWidth={1.1} strokeDasharray="7 2.5 2 2.5" />
              )}
              <text x={ox} y={fvTopY - 18} textAnchor="middle" className="fill-sky-700 font-mono text-[8.5px] font-bold">
                FRONT VIEW
              </text>
            </g>
          )}

          {/* Top View */}
          {isVis('tv') && (
            <g>
              <polygon points={tvPolyStr} fill="#D1FAE5" fillOpacity={0.45} stroke="#059669" strokeWidth={1.85} />
              {isVis('highlightEdge') &&
                sol.highlightEdges.map(([i, j], hi) => {
                  const a = tvPt(sol.basePts[i]);
                  const b = tvPt(sol.basePts[j]);
                  return (
                    <line key={`bchl-${hi}`} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="#DC2626" strokeWidth={3.1} strokeLinecap="round" />
                  );
                })}
              {sol.basePts.map((v, i) => {
                const pt = tvPt(v);
                const dx = v.x < -3 ? -7 : v.x > 3 ? 7 : 0;
                const dy = v.z < sol.zCenter - 3 ? -6 : 10;
                return (
                  <text
                    key={`bctv-${i}`}
                    x={pt.x + dx}
                    y={pt.y + dy}
                    textAnchor={dx < 0 ? 'end' : dx > 0 ? 'start' : 'middle'}
                    className="fill-emerald-800 font-mono text-[7.6px] font-semibold"
                  >
                    {sol.labels[i]}({i + 1})
                  </text>
                );
              })}
              {isVis('axis') && <circle cx={ox} cy={xyY + sol.zCenter * scale} r={2.4} fill="#D97706" />}
              <text x={ox} y={maxTVY + 24} textAnchor="middle" className="fill-emerald-700 font-mono text-[8.5px] font-bold">
                TOP VIEW (TRUE SHAPE OF BASE)
              </text>
            </g>
          )}

          <text x={0} y={196} textAnchor="middle" className="fill-slate-500 font-mono text-[9.2px]">
            Highlighted red edge shows the condition stated in the question ({sol.orientationTag}) · Width = {round1(sol.widthX)} mm · Depth = {round1(sol.depthZ)} mm
          </text>
        </g>
      );
    }

    // =========================================================================
    // MODULE 3 QUESTIONS 2–5: UNIFIED AIP SECTION 2D DRAFTING SHEET
    // =========================================================================
    if (
      state.activeSimId === 'm3_qa2_pent_prism_sec' ||
      state.activeSimId === 'm3_qa3_hex_pyramid_sec' ||
      state.activeSimId === 'm3_qa4_hex_pyramid_sec_par' ||
      state.activeSimId === 'm3_qa5_cylinder_sec'
    ) {
      const isQ2 = state.activeSimId === 'm3_qa2_pent_prism_sec';
      const isQ3 = state.activeSimId === 'm3_qa3_hex_pyramid_sec';
      const isQ4 = state.activeSimId === 'm3_qa4_hex_pyramid_sec_par';

      const sol = isQ2
        ? solveModule3QA2(state.m3qa2)
        : isQ3
        ? solveModule3QA3(state.m3qa3)
        : isQ4
        ? solveModule3QA4(state.m3qa4)
        : solveModule3QA5(state.m3qa5);

      const showTrueShape = isQ2
        ? state.m3qa2.showTrueShape
        : isQ3
        ? state.m3qa3.showTrueShape
        : isQ4
        ? state.m3qa4.showTrueShape
        : state.m3qa5.showTrueShape;

      const sheetTitle = isQ2
        ? `Section of Pentagonal Prism · ${round1(sol.baseEdge)} mm Base × ${round1(sol.axisHeight)} mm Axis`
        : isQ3
        ? `Section of Hexagonal Pyramid (2 Edges ⊥ VP) · ${round1(sol.baseEdge)} × ${round1(sol.axisHeight)} mm`
        : isQ4
        ? `Section of Hexagonal Pyramid (2 Edges ∥ VP) · ${round1(sol.baseEdge)} × ${round1(sol.axisHeight)} mm`
        : `Section of Cylinder · Ø${round1(sol.baseRadius * 2)} mm × ${round1(sol.axisHeight)} mm Axis`;

      const subtitle = isQ2
        ? `Face ∥ VP · AIP Cut θ = ${round1(sol.cutAngle)}° to HP at midpoint (y = ${round1(sol.cutHeight)} mm)`
        : isQ3
        ? `AIP Cut θ = ${round1(sol.cutAngle)}° to HP · ${round1(state.m3qa3.distFromVertex)} mm from vertex (y = ${round1(sol.cutHeight)} mm)`
        : isQ4
        ? `AIP Cut θ = ${round1(sol.cutAngle)}° to HP · ${round1(state.m3qa4.distFromBase)} mm from base (y = ${round1(sol.cutHeight)} mm)`
        : `AIP Cut θ = ${round1(sol.cutAngle)}° to HP · ${state.m3qa5.distBelowTop === 0 ? 'Through top end of axis' : `${round1(state.m3qa5.distBelowTop)} mm below top`} (y = ${round1(sol.cutHeight)} mm)`;

      const scale = isQ2 ? 1.32 : isQ3 ? 1.48 : isQ4 ? 1.28 : 1.26;
      const xyY = isQ4 ? 76 : 62;
      const ox = isQ4 ? 158 : 140;
      const fvPt = (v: Vec3) => ({ x: ox + v.x * scale, y: xyY - v.y * scale });
      const tvPt = (v: Vec3) => ({ x: ox + v.x * scale, y: xyY + v.z * scale });

      // Cutting plane VT direction in SVG y-down coords
      const thRad = (sol.cutAngle * Math.PI) / 180;
      const uX = Math.cos(thRad);
      const uY = -Math.sin(thRad);
      const nX = -Math.sin(thRad); // perpendicular UP-LEFT toward auxiliary X1Y1
      const nY = -Math.cos(thRad);

      const pAxis = fvPt(sol.planePoint);
      const tHitXY = (xyY - pAxis.y) / uY;
      const pXY = { x: pAxis.x + tHitXY * uX, y: xyY };

      // Dynamic VT span covering every cut point comfortably
      const cutUs = sol.cutPoints.map((cp) => {
        const f = fvPt(cp.p);
        return (f.x - pAxis.x) * uX + (f.y - pAxis.y) * uY;
      });
      const minCutU = Math.min(tHitXY * Math.sign(uX * uX), ...(cutUs.length ? cutUs : [0]));
      const maxCutU = Math.max(...(cutUs.length ? cutUs : [0]));
      const vtStart = {
        x: pAxis.x + uX * (Math.min(minCutU, -18) - 18),
        y: pAxis.y + uY * (Math.min(minCutU, -18) - 18),
      };
      const vtEnd = {
        x: pAxis.x + uX * (maxCutU + 28),
        y: pAxis.y + uY * (maxCutU + 28),
      };

      // Dynamically guarantee X1Y1 sits clear ABOVE-LEFT of every FV vertex!
      const maxFVProjN = Math.max(
        0,
        ...sol.vertices.map((v) => {
          const f = fvPt(v);
          return (f.x - pAxis.x) * nX + (f.y - pAxis.y) * nY;
        })
      );
      const perpDist = Math.max(48, maxFVProjN + 22);

      const x1y1A = { x: vtStart.x + nX * perpDist, y: vtStart.y + nY * perpDist };
      const x1y1B = { x: vtEnd.x + nX * perpDist, y: vtEnd.y + nY * perpDist };

      // Project every cut point perpendicular to VT across X1Y1 by exact distance z from XY
      const tsPts = sol.cutPoints.map((cp) => {
        const f = fvPt(cp.p);
        const t = tvPt(cp.p);
        const dFromXY = cp.p.z * scale;
        const ts = {
          x: f.x + nX * (perpDist + dFromXY),
          y: f.y + nY * (perpDist + dFromXY),
        };
        return { label: cp.label, f, t, ts };
      });

      const secTVPoly = tsPts.map((q) => `${q.t.x},${q.t.y}`).join(' ');
      const tsPoly = tsPts.map((q) => `${q.ts.x},${q.ts.y}`).join(' ');
      const tsMinX = tsPts.length ? Math.min(...tsPts.map((q) => q.ts.x)) : 0;
      const tsMidY = tsPts.length ? (Math.min(...tsPts.map((q) => q.ts.y)) + Math.max(...tsPts.map((q) => q.ts.y))) * 0.5 : -60;

      const baseTV = sol.vertices.slice(0, sol.baseCount).map((v) => tvPt(v));
      const tvMinX = Math.min(...baseTV.map((p) => p.x));
      const tvMaxX = Math.max(...baseTV.map((p) => p.x));
      const tvMaxY = Math.max(...baseTV.map((p) => p.y));
      const fvTopY = xyY - sol.axisHeight * scale;
      const rAngle = 20;
      const patternId = `m3aipHatch-${state.activeSimId}`;
      const labelSkip = sol.cutPoints.length > 10 ? 2 : 1;

      return (
        <g>
          <defs>
            <pattern
              id={patternId}
              patternUnits="userSpaceOnUse"
              width="6.5"
              height="6.5"
              patternTransform="rotate(45)"
            >
              <line x1="0" y1="0" x2="0" y2="6.5" stroke="#DC2626" strokeWidth="1" opacity="0.72" />
            </pattern>
          </defs>

          {/* Title */}
          <text x={0} y={-186} textAnchor="middle" className="fill-slate-900 font-mono text-[10.2px] font-bold">
            {sheetTitle}
          </text>
          <text x={0} y={-172} textAnchor="middle" className="fill-rose-700 font-mono text-[8.6px] font-semibold">
            {subtitle}
          </text>

          {/* XY Reference Line */}
          <line x1={-315} y1={xyY} x2={315} y2={xyY} stroke="#0F172A" strokeWidth={1.6} />
          <text x={-328} y={xyY + 4} className="fill-slate-900 font-mono text-[11px] font-semibold">X</text>
          <text x={320} y={xyY + 4} className="fill-slate-900 font-mono text-[11px] font-semibold">Y</text>
          <text x={-308} y={xyY - 12} className="fill-sky-700 font-mono text-[9px]">VP</text>
          <text x={-308} y={xyY + 18} className="fill-emerald-700 font-mono text-[9px]">HP</text>

          {/* Vertical projectors connecting FV and TV */}
          {isVis('projectors') &&
            sol.displayBaseIndices.map((bi) => {
              const t = tvPt(sol.vertices[bi]);
              const topY = sol.solidKind === 'pyramid' ? xyY : fvTopY;
              return (
                <line key={`aip-p-${bi}`} x1={t.x} y1={topY} x2={t.x} y2={t.y} stroke="#CBD5E1" strokeWidth={0.68} strokeDasharray="3 3" />
              );
            })}

          {/* Projectors for cut points from VT down to TV */}
          {isVis('projectors') &&
            tsPts.map((q, idx) =>
              idx % labelSkip === 0 ? (
                <line key={`aip-cp-${idx}`} x1={q.f.x} y1={q.f.y} x2={q.t.x} y2={q.t.y} stroke="#FCA5A5" strokeWidth={0.7} strokeDasharray="3 2.5" />
              ) : null
            )}

          {/* Front View */}
          {isVis('fv') && (
            <g>
              {sol.isCircular ? (
                <g>
                  <rect x={tvMinX} y={fvTopY} width={tvMaxX - tvMinX} height={xyY - fvTopY} fill="none" stroke="#0284C7" strokeWidth={1.7} />
                  {sol.displayBaseIndices.map((bi) => {
                    const fx = fvPt(sol.vertices[bi]).x;
                    return (
                      <line key={`aip-gen-${bi}`} x1={fx} y1={xyY} x2={fx} y2={fvTopY} stroke="#0284C7" strokeWidth={0.85} opacity={0.72} />
                    );
                  })}
                </g>
              ) : (
                sol.edges.map(([i, j], ei) => {
                  const a = fvPt(sol.vertices[i]);
                  const b = fvPt(sol.vertices[j]);
                  const isBack = sol.vertices[i].z < sol.zCenter - 2 && sol.vertices[j].z < sol.zCenter - 2;
                  return (
                    <line
                      key={`aip-fv-${ei}`}
                      x1={a.x}
                      y1={a.y}
                      x2={b.x}
                      y2={b.y}
                      stroke="#0284C7"
                      strokeWidth={isBack ? 1.05 : 1.65}
                      strokeDasharray={isBack ? '4 2.5' : undefined}
                    />
                  );
                })
              )}

              {/* Axis height dimension */}
              <line x1={tvMaxX + 22} y1={xyY} x2={tvMaxX + 22} y2={fvTopY} stroke="#475569" strokeWidth={0.85} markerStart="url(#egDimArrowStart)" markerEnd="url(#egDimArrowEnd)" />
              <text x={tvMaxX + 26} y={(xyY + fvTopY) * 0.5 + 3} className="fill-slate-700 font-mono text-[8.2px]">
                {round1(sol.axisHeight)}
              </text>

              {/* Cut point axis height */}
              {sol.cutHeight > 0 && sol.cutHeight < sol.axisHeight && (
                <>
                  <line x1={tvMaxX + 44} y1={xyY} x2={tvMaxX + 44} y2={pAxis.y} stroke="#DC2626" strokeWidth={0.8} markerStart="url(#egDimArrowStart)" markerEnd="url(#egDimArrowEnd)" />
                  <text x={tvMaxX + 48} y={(xyY + pAxis.y) * 0.5 + 3} className="fill-rose-700 font-mono text-[7.8px]">
                    {round1(sol.cutHeight)}
                  </text>
                </>
              )}

              {/* Apex label for pyramids */}
              {sol.solidKind === 'pyramid' && (
                <text x={ox} y={fvTopY - 6} textAnchor="middle" className="fill-sky-700 font-mono text-[8.5px] font-bold">
                  o&apos;
                </text>
              )}

              {/* Axis centerline */}
              {isVis('axis') && (
                <>
                  <line x1={ox} y1={xyY + 3} x2={ox} y2={fvTopY - 3} stroke="#D97706" strokeWidth={1.1} strokeDasharray="7 2.5 2 2.5" />
                  <circle cx={pAxis.x} cy={pAxis.y} r={2.3} fill="#DC2626" />
                </>
              )}
            </g>
          )}

          {/* Sectional Top View */}
          {isVis('tv') && (
            <g>
              {sol.isCircular ? (
                <circle
                  cx={ox}
                  cy={xyY + sol.zCenter * scale}
                  r={sol.baseRadius * scale}
                  fill="none"
                  stroke="#059669"
                  strokeWidth={1.8}
                />
              ) : (
                <polygon
                  points={baseTV.map((p) => `${p.x},${p.y}`).join(' ')}
                  fill="none"
                  stroke="#059669"
                  strokeWidth={1.8}
                />
              )}

              {/* Radial slant edges / cylinder generators in TV */}
              {sol.solidKind === 'pyramid' &&
                baseTV.map((p, i) => (
                  <line key={`aip-sl-${i}`} x1={p.x} y1={p.y} x2={ox} y2={xyY + sol.zCenter * scale} stroke="#059669" strokeWidth={1.0} opacity={0.85} />
                ))}
              {sol.isCircular &&
                sol.displayBaseIndices.slice(0, 6).map((bi) => {
                  const p = tvPt(sol.vertices[bi]);
                  const opp = tvPt(sol.vertices[(bi + sol.baseCount / 2) % sol.baseCount]);
                  return (
                    <line key={`aip-rad-${bi}`} x1={p.x} y1={p.y} x2={opp.x} y2={opp.y} stroke="#059669" strokeWidth={0.7} opacity={0.45} />
                  );
                })}

              {/* Hatched cut polygon */}
              {tsPts.length >= 3 && (
                <polygon points={secTVPoly} fill={`url(#${patternId})`} stroke="#DC2626" strokeWidth={1.75} />
              )}

              {/* Base corner / generator labels */}
              {sol.displayBaseIndices.map((bi) => {
                const v = sol.vertices[bi];
                const pt = tvPt(v);
                const ux = v.x / Math.max(1, Math.hypot(v.x, v.z - sol.zCenter));
                const uz = (v.z - sol.zCenter) / Math.max(1, Math.hypot(v.x, v.z - sol.zCenter));
                return (
                  <text
                    key={`aip-tvl-${bi}`}
                    x={pt.x + ux * 10}
                    y={pt.y + uz * 9 + 2.5}
                    textAnchor="middle"
                    className="fill-emerald-800 font-mono text-[7px]"
                  >
                    {sol.solidKind === 'pyramid' ? sol.topLabels[bi] : `${sol.topLabels[bi]}(${sol.botLabels[bi]})`}
                  </text>
                );
              })}

              <text x={ox} y={tvMaxY + 23} textAnchor="middle" className="fill-emerald-700 font-mono text-[8.8px] font-bold">
                SECTIONAL TOP VIEW
              </text>
              <text x={ox} y={tvMaxY + 34} textAnchor="middle" className="fill-slate-500 font-mono text-[7.2px]">
                {sol.cutsBaseFace
                  ? `(Base cut chord = ${round1(sol.baseChordLength)} mm · ${sol.sectionShapeName})`
                  : sol.cutsTopFace
                  ? `(Top face chord = ${round1(sol.topChordLength)} mm · uncut half blank)`
                  : `(${sol.sectionShapeName})`}
              </text>
            </g>
          )}

          {/* Cutting Plane Trace VT */}
          {isVis('sectionPlane') && (
            <g>
              <line x1={vtStart.x} y1={vtStart.y} x2={vtEnd.x} y2={vtEnd.y} stroke="#DC2626" strokeWidth={1.9} strokeDasharray="10 3 2 3 2 3" />
              <line x1={vtStart.x} y1={vtStart.y} x2={vtStart.x + uX * 9} y2={vtStart.y + uY * 9} stroke="#991B1B" strokeWidth={3.2} />
              <line x1={vtEnd.x} y1={vtEnd.y} x2={vtEnd.x - uX * 9} y2={vtEnd.y - uY * 9} stroke="#991B1B" strokeWidth={3.2} />
              {/* Angle arc θ at XY */}
              <path
                d={`M ${pXY.x + rAngle} ${xyY} A ${rAngle} ${rAngle} 0 0 0 ${pXY.x + rAngle * Math.cos(thRad)} ${xyY - rAngle * Math.sin(thRad)}`}
                fill="none"
                stroke="#DC2626"
                strokeWidth={1.15}
              />
              <text
                x={pXY.x + (rAngle + 13) * Math.cos(thRad * 0.5)}
                y={xyY - (rAngle + 4) * Math.sin(thRad * 0.5) + 3}
                className="fill-rose-700 font-mono text-[8px] font-bold"
              >
                {round1(sol.cutAngle)}°
              </text>
              <text x={vtEnd.x + 5} y={vtEnd.y + 3} className="fill-rose-700 font-mono text-[9px] font-bold">
                VT
              </text>
              {tsPts.map((q, idx) => (
                <g key={`aip-vtp-${idx}`}>
                  <circle cx={q.f.x} cy={q.f.y} r={sol.isCircular ? 1.7 : 2.15} fill="#DC2626" />
                  {!sol.isCircular && (
                    <text x={q.f.x + 5} y={q.f.y + 7} className="fill-rose-700 font-mono text-[6.8px] font-semibold">
                      {q.label}&apos;
                    </text>
                  )}
                </g>
              ))}
            </g>
          )}

          {/* Auxiliary True Shape projected ⊥ VT onto X1Y1 ∥ VT */}
          {showTrueShape && isVis('trueShape') && tsPts.length >= 3 && (
            <g>
              <line x1={x1y1A.x} y1={x1y1A.y} x2={x1y1B.x} y2={x1y1B.y} stroke="#0F172A" strokeWidth={1.2} strokeDasharray="6 3" />
              <text x={x1y1A.x - 8} y={x1y1A.y + 8} textAnchor="end" className="fill-slate-800 font-mono text-[8.2px] font-semibold">
                X₁
              </text>
              <text x={x1y1B.x + 4} y={x1y1B.y - 3} className="fill-slate-800 font-mono text-[8.2px] font-semibold">
                Y₁
              </text>
              {isVis('projectors') &&
                tsPts.map((q, idx) =>
                  idx % labelSkip === 0 ? (
                    <line key={`aip-ap-${idx}`} x1={q.f.x} y1={q.f.y} x2={q.ts.x} y2={q.ts.y} stroke="#94A3B8" strokeWidth={0.72} strokeDasharray="3 2.5" />
                  ) : null
                )}
              <polygon points={tsPoly} fill={`url(#${patternId})`} stroke="#DC2626" strokeWidth={1.9} />
              {!sol.isCircular &&
                tsPts.map((q, idx) => (
                  <g key={`aip-tsp-${idx}`}>
                    <circle cx={q.ts.x} cy={q.ts.y} r={2.1} fill="#DC2626" />
                    <text x={q.ts.x + nX * 8} y={q.ts.y + nY * 8 + 3} textAnchor="middle" className="fill-rose-800 font-mono text-[7.2px] font-bold">
                      {q.label}
                    </text>
                  </g>
                ))}
              <text x={tsMinX - 16} y={tsMidY} textAnchor="end" className="fill-rose-700 font-mono text-[9.2px] font-bold">
                TRUE SHAPE
              </text>
              <text x={tsMinX - 16} y={tsMidY + 12} textAnchor="end" className="fill-slate-600 font-mono text-[7.4px]">
                {sol.sectionShapeName}
              </text>
              <text x={tsMinX - 16} y={tsMidY + 23} textAnchor="end" className="fill-slate-500 font-mono text-[7.1px]">
                ({round1(sol.trueLengthSpan)} × {round1(sol.trueWidthSpan)} mm)
              </text>
            </g>
          )}

          <text x={0} y={196} textAnchor="middle" className="fill-slate-500 font-mono text-[9px]">
            {sol.isCircular ? `Ø = ${round1(sol.baseRadius * 2)} mm` : `Base = ${round1(sol.baseEdge)} mm`} · H = {round1(sol.axisHeight)} mm · Cut VT = {round1(sol.cutAngle)}° HP (y = {round1(sol.cutHeight)} mm) · {sol.sectionShapeName} · X₁Y₁ ∥ VT
          </text>
        </g>
      );
    }

    // =========================================================================
    // MODULE 3 QUESTIONS 6–11: DEVELOPMENT OF SURFACES (PARALLEL & RADIAL)
    // =========================================================================
    if (
      state.activeSimId === 'm3_qa6_sq_prism_dev' ||
      state.activeSimId === 'm3_qa7_pent_prism_dev' ||
      state.activeSimId === 'm3_qa8_hex_prism_dev' ||
      state.activeSimId === 'm3_qa9_cyl_dev' ||
      state.activeSimId === 'm3_qa10_hex_pyr_dev' ||
      state.activeSimId === 'm3_qa11_cone_dev'
    ) {
      const isQ6 = state.activeSimId === 'm3_qa6_sq_prism_dev';
      const isQ7 = state.activeSimId === 'm3_qa7_pent_prism_dev';
      const isQ8 = state.activeSimId === 'm3_qa8_hex_prism_dev';
      const isQ9 = state.activeSimId === 'm3_qa9_cyl_dev';
      const isQ10 = state.activeSimId === 'm3_qa10_hex_pyr_dev';

      const sol = isQ6
        ? solveModule3QA6(state.m3qa6)
        : isQ7
        ? solveModule3QA7(state.m3qa7)
        : isQ8
        ? solveModule3QA8(state.m3qa8)
        : isQ9
        ? solveModule3QA9(state.m3qa9)
        : isQ10
        ? solveModule3QA10(state.m3qa10)
        : solveModule3QA11(state.m3qa11);

      const showTV = isQ6
        ? state.m3qa6.showSectionTV
        : isQ7
        ? state.m3qa7.showSectionTV
        : isQ8
        ? state.m3qa8.showSectionTV
        : isQ9
        ? state.m3qa9.showSectionTV
        : isQ10
        ? state.m3qa10.showSectionTV
        : state.m3qa11.showSectionTV;

      const isPointed = sol.solidKind === 'pyramid' || sol.solidKind === 'cone';
      const scale = 1.48;
      const xyY = -14;
      const ox = -205;
      const fvPt = (v: Vec3) => ({ x: ox + v.x * scale, y: xyY - v.y * scale });
      const tvPt = (v: Vec3) => ({ x: ox + v.x * scale, y: xyY + v.z * scale });

      // VT cutting plane direction in SVG y-down coords
      const thRad = (sol.cutAngle * Math.PI) / 180;
      const uX = Math.cos(thRad);
      const uY = -Math.sin(thRad);
      const pAxis = fvPt(sol.planePoint);
      const tHitXY = (xyY - pAxis.y) / uY;
      const pXY = { x: pAxis.x + tHitXY * uX, y: xyY };
      const cutUs = sol.cutPoints.map((cp) => {
        const f = fvPt(cp.p);
        return (f.x - pAxis.x) * uX + (f.y - pAxis.y) * uY;
      });
      const minCutU = Math.min(tHitXY, ...(cutUs.length ? cutUs : [0]));
      const maxCutU = Math.max(...(cutUs.length ? cutUs : [0]));
      const vtStart = {
        x: pAxis.x + uX * (Math.min(minCutU, -14) - 14),
        y: pAxis.y + uY * (Math.min(minCutU, -14) - 14),
      };
      const vtEnd = {
        x: pAxis.x + uX * (maxCutU + 22),
        y: pAxis.y + uY * (maxCutU + 22),
      };

      const baseTV = sol.vertices.slice(0, sol.baseCount).map((v) => tvPt(v));
      const tvMinX = Math.min(...baseTV.map((p) => p.x));
      const tvMaxX = Math.max(...baseTV.map((p) => p.x));
      const fvTopY = xyY - sol.axisHeight * scale;
      const tvMaxY = Math.max(...baseTV.map((p) => p.y));
      const secTVPoly = sol.cutPoints.map((cp) => {
        const q = tvPt(cp.p);
        return `${q.x},${q.y}`;
      }).join(' ');
      const patternId = `m3devHatch-${state.activeSimId}`;
      const rAngle = 16;

      // Parallel-line development transform (right side, aligned with FV base & top!)
      const devLeftX = -32;
      const devScaleX = Math.min(1.85, 322 / Math.max(1, sol.stretchOutWidth));
      const devPtPar = (p: { x: number; y: number }) => ({
        x: devLeftX + p.x * devScaleX,
        y: xyY - p.y * scale,
      });

      // Radial-line development transform (right side, apex O near top)
      const radMaxX = Math.max(1, ...sol.fullDevPanels2D.flatMap((p) => p.map((q) => Math.abs(q.x))));
      const radMaxY = Math.max(1, ...sol.fullDevPanels2D.flatMap((p) => p.map((q) => q.y)));
      const radScale = Math.min(2.35, 165 / radMaxX, 240 / radMaxY);
      const radOX = 148;
      const radOY = -126;
      const devPtRad = (p: { x: number; y: number }) => ({
        x: radOX + p.x * radScale,
        y: radOY + p.y * radScale,
      });

      return (
        <g>
          <defs>
            <pattern id={patternId} patternUnits="userSpaceOnUse" width="6" height="6" patternTransform="rotate(45)">
              <line x1="0" y1="0" x2="0" y2="6" stroke="#DC2626" strokeWidth="1" opacity="0.7" />
            </pattern>
          </defs>

          {/* Sheet Title */}
          <text x={0} y={-186} textAnchor="middle" className="fill-slate-900 font-mono text-[10.2px] font-bold">
            {sol.devTitle}
          </text>
          <text x={0} y={-172} textAnchor="middle" className="fill-rose-700 font-mono text-[8.4px] font-semibold">
            {sol.formulaNote}
          </text>

          {/* XY Reference Line (extended cleanly under parallel dev, or left half for radial dev) */}
          <line x1={-318} y1={xyY} x2={sol.devMethod === 'parallel' ? 318 : -68} y2={xyY} stroke="#0F172A" strokeWidth={1.55} />
          <text x={-328} y={xyY + 4} className="fill-slate-900 font-mono text-[10.5px] font-semibold">X</text>
          <text x={sol.devMethod === 'parallel' ? 322 : -64} y={xyY + 4} className="fill-slate-900 font-mono text-[10.5px] font-semibold">Y</text>
          <text x={-312} y={xyY - 12} className="fill-sky-700 font-mono text-[8.5px]">VP</text>
          <text x={-312} y={xyY + 17} className="fill-emerald-700 font-mono text-[8.5px]">HP</text>

          {/* Divider line between views & radial development */}
          {sol.devMethod === 'radial' && (
            <line x1={-48} y1={-152} x2={-48} y2={176} stroke="#E2E8F0" strokeWidth={1} strokeDasharray="4 3" />
          )}

          {/* Projectors connecting FV and TV */}
          {isVis('projectors') &&
            sol.displayBaseIndices.map((bi) => {
              const t = tvPt(sol.vertices[bi]);
              return (
                <line key={`dev-p-${bi}`} x1={t.x} y1={isPointed ? xyY : fvTopY} x2={t.x} y2={t.y} stroke="#CBD5E1" strokeWidth={0.65} strokeDasharray="3 3" />
              );
            })}

          {/* Horizontal transfer lines from VT cut points straight to parallel development! */}
          {isVis('projectors') &&
            isVis('development') &&
            sol.devMethod === 'parallel' &&
            sol.devStations.map((st, idx) =>
              st.cutHeightOrSlant !== null ? (
                <line
                  key={`dev-htr-${idx}`}
                  x1={tvMaxX}
                  y1={xyY - st.cutHeightOrSlant * scale}
                  x2={devPtPar(st.basePt).x}
                  y2={xyY - st.cutHeightOrSlant * scale}
                  stroke="#FCA5A5"
                  strokeWidth={0.7}
                  strokeDasharray="3 2.5"
                />
              ) : null
            )}

          {/* Front View */}
          {isVis('fv') && (
            <g>
              {sol.isCircular ? (
                isPointed ? (
                  <g>
                    <polygon
                      points={`${tvMinX},${xyY} ${tvMaxX},${xyY} ${ox},${fvTopY}`}
                      fill="none"
                      stroke="#0284C7"
                      strokeWidth={1.7}
                    />
                    {sol.displayBaseIndices.map((bi) => {
                      const fx = fvPt(sol.vertices[bi]).x;
                      return (
                        <line key={`dev-cgen-${bi}`} x1={fx} y1={xyY} x2={ox} y2={fvTopY} stroke="#0284C7" strokeWidth={0.85} opacity={0.75} />
                      );
                    })}
                    <text x={ox} y={fvTopY - 6} textAnchor="middle" className="fill-sky-700 font-mono text-[8.5px] font-bold">o&apos;</text>
                  </g>
                ) : (
                  <g>
                    <rect x={tvMinX} y={fvTopY} width={tvMaxX - tvMinX} height={xyY - fvTopY} fill="none" stroke="#0284C7" strokeWidth={1.7} />
                    {sol.displayBaseIndices.map((bi) => {
                      const fx = fvPt(sol.vertices[bi]).x;
                      return (
                        <line key={`dev-cylg-${bi}`} x1={fx} y1={xyY} x2={fx} y2={fvTopY} stroke="#0284C7" strokeWidth={0.8} opacity={0.68} />
                      );
                    })}
                  </g>
                )
              ) : (
                sol.edges.map(([i, j], ei) => {
                  const a = fvPt(sol.vertices[i]);
                  const b = fvPt(sol.vertices[j]);
                  const isBack = sol.vertices[i].z < sol.zCenter - 2 && sol.vertices[j].z < sol.zCenter - 2;
                  return (
                    <line
                      key={`dev-fv-${ei}`}
                      x1={a.x}
                      y1={a.y}
                      x2={b.x}
                      y2={b.y}
                      stroke="#0284C7"
                      strokeWidth={isBack ? 1.05 : 1.65}
                      strokeDasharray={isBack ? '4 2.5' : undefined}
                    />
                  );
                })
              )}
              {isPointed && !sol.isCircular && (
                <text x={ox} y={fvTopY - 6} textAnchor="middle" className="fill-sky-700 font-mono text-[8.5px] font-bold">o&apos;</text>
              )}

              {/* Height dimension */}
              <line x1={tvMinX - 18} y1={xyY} x2={tvMinX - 18} y2={fvTopY} stroke="#475569" strokeWidth={0.85} markerStart="url(#egDimArrowStart)" markerEnd="url(#egDimArrowEnd)" />
              <text x={tvMinX - 22} y={(xyY + fvTopY) * 0.5 + 3} textAnchor="end" className="fill-slate-700 font-mono text-[8px]">
                {round1(sol.axisHeight)}
              </text>

              {isVis('axis') && (
                <>
                  <line x1={ox} y1={xyY + 3} x2={ox} y2={fvTopY - 3} stroke="#D97706" strokeWidth={1.1} strokeDasharray="7 2.5 2 2.5" />
                  <circle cx={pAxis.x} cy={pAxis.y} r={2.3} fill="#DC2626" />
                </>
              )}
              <text x={ox} y={fvTopY - 18} textAnchor="middle" className="fill-sky-700 font-mono text-[8.2px] font-bold">
                FRONT VIEW
              </text>
            </g>
          )}

          {/* Sectional Top View */}
          {showTV && isVis('tv') && (
            <g>
              {sol.isCircular ? (
                <circle cx={ox} cy={xyY + sol.zCenter * scale} r={sol.baseRadius * scale} fill="none" stroke="#059669" strokeWidth={1.75} />
              ) : (
                <polygon points={baseTV.map((p) => `${p.x},${p.y}`).join(' ')} fill="none" stroke="#059669" strokeWidth={1.75} />
              )}
              {isPointed &&
                sol.displayBaseIndices.map((bi) => {
                  const p = tvPt(sol.vertices[bi]);
                  return <line key={`dev-sl-${bi}`} x1={p.x} y1={p.y} x2={ox} y2={xyY + sol.zCenter * scale} stroke="#059669" strokeWidth={0.85} opacity={0.75} />;
                })}
              {sol.cutPoints.length >= 3 && (
                <polygon points={secTVPoly} fill={`url(#${patternId})`} stroke="#DC2626" strokeWidth={1.6} />
              )}
              {sol.displayBaseIndices.map((bi) => {
                const v = sol.vertices[bi];
                const pt = tvPt(v);
                const len = Math.max(1, Math.hypot(v.x, v.z - sol.zCenter));
                return (
                  <text
                    key={`dev-tvl-${bi}`}
                    x={pt.x + (v.x / len) * 10}
                    y={pt.y + ((v.z - sol.zCenter) / len) * 9 + 2.5}
                    textAnchor="middle"
                    className="fill-emerald-800 font-mono text-[6.8px]"
                  >
                    {sol.botLabels[bi] || sol.topLabels[bi]}
                  </text>
                );
              })}
              <text x={ox} y={tvMaxY + 20} textAnchor="middle" className="fill-emerald-700 font-mono text-[8.2px] font-bold">
                SECTIONAL TOP VIEW
              </text>
            </g>
          )}

          {/* Cutting Plane Trace VT */}
          {isVis('sectionPlane') && (
            <g>
              <line x1={vtStart.x} y1={vtStart.y} x2={vtEnd.x} y2={vtEnd.y} stroke="#DC2626" strokeWidth={1.85} strokeDasharray="10 3 2 3 2 3" />
              <line x1={vtStart.x} y1={vtStart.y} x2={vtStart.x + uX * 8} y2={vtStart.y + uY * 8} stroke="#991B1B" strokeWidth={3} />
              <line x1={vtEnd.x} y1={vtEnd.y} x2={vtEnd.x - uX * 8} y2={vtEnd.y - uY * 8} stroke="#991B1B" strokeWidth={3} />
              <path
                d={`M ${pXY.x + rAngle} ${xyY} A ${rAngle} ${rAngle} 0 0 0 ${pXY.x + rAngle * Math.cos(thRad)} ${xyY - rAngle * Math.sin(thRad)}`}
                fill="none"
                stroke="#DC2626"
                strokeWidth={1.05}
              />
              <text x={pXY.x + (rAngle + 10) * Math.cos(thRad * 0.5)} y={xyY - (rAngle + 3) * Math.sin(thRad * 0.5) + 2} className="fill-rose-700 font-mono text-[7.5px] font-bold">
                {round1(sol.cutAngle)}°
              </text>
              <text x={vtEnd.x + 4} y={vtEnd.y + 3} className="fill-rose-700 font-mono text-[8.5px] font-bold">
                VT
              </text>
            </g>
          )}

          {/* ============================================================== */}
          {/* PARALLEL-LINE DEVELOPMENT (QUESTIONS 6, 7, 8 & 9)               */}
          {/* ============================================================== */}
          {isVis('development') && sol.devMethod === 'parallel' && (
            <g>
              {/* Full reference stretch-out panels */}
              {sol.fullDevPanels2D.map((panel, i) => (
                <polygon
                  key={`dfp-${i}`}
                  points={panel.map((p) => { const q = devPtPar(p); return `${q.x},${q.y}`; }).join(' ')}
                  fill="none"
                  stroke="#CBD5E1"
                  strokeWidth={0.85}
                  strokeDasharray="3 2.5"
                />
              ))}
              {/* Retained truncated lateral surface panels */}
              {sol.retainedDevPanels2D.map((panel, i) => (
                <polygon
                  key={`drp-${i}`}
                  points={panel.map((p) => { const q = devPtPar(p); return `${q.x},${q.y}`; }).join(' ')}
                  fill="#DBEAFE"
                  fillOpacity={0.62}
                  stroke={sol.isCircular ? '#60A5FA' : '#0F172A'}
                  strokeWidth={sol.isCircular ? 0.55 : 1.15}
                />
              ))}
              {/* Outer seam & base thick lines + bold red cut curve */}
              <line
                x1={devPtPar({ x: 0, y: 0 }).x}
                y1={xyY}
                x2={devPtPar({ x: sol.stretchOutWidth, y: 0 }).x}
                y2={xyY}
                stroke="#0F172A"
                strokeWidth={2.0}
              />
              {sol.cutDevSegments2D.map(([a, b], i) => {
                const pa = devPtPar(a);
                const pb = devPtPar(b);
                return (
                  <line key={`dcs-${i}`} x1={pa.x} y1={pa.y} x2={pb.x} y2={pb.y} stroke="#DC2626" strokeWidth={2.1} strokeLinecap="round" />
                );
              })}
              {/* Station vertical fold/generator lines & labels */}
              {sol.devStations.map((st, idx) => {
                const bp = devPtPar(st.basePt);
                const isOuter = idx === 0 || idx === sol.devStations.length - 1;
                return (
                  <g key={`dst-${idx}`}>
                    <line
                      x1={bp.x}
                      y1={xyY}
                      x2={bp.x}
                      y2={st.cutHeightOrSlant !== null ? xyY - st.cutHeightOrSlant * scale : xyY - sol.axisHeight * scale}
                      stroke={isOuter ? '#0F172A' : '#475569'}
                      strokeWidth={isOuter ? 1.85 : sol.isCircular ? 0.65 : 1.0}
                      strokeDasharray={sol.isCircular && !isOuter ? '2 2' : undefined}
                    />
                    {st.cutHeightOrSlant !== null && (
                      <circle cx={bp.x} cy={xyY - st.cutHeightOrSlant * scale} r={sol.isCircular ? 1.6 : 2.1} fill="#DC2626" />
                    )}
                    <text x={bp.x} y={xyY + 12} textAnchor="middle" className="fill-slate-800 font-mono text-[7px] font-semibold">
                      {st.label}
                    </text>
                  </g>
                );
              })}
              {/* Stretch-out width dimension */}
              <line x1={devPtPar({ x: 0, y: 0 }).x} y1={xyY + 26} x2={devPtPar({ x: sol.stretchOutWidth, y: 0 }).x} y2={xyY + 26} stroke="#334155" strokeWidth={0.9} markerStart="url(#egDimArrowStart)" markerEnd="url(#egDimArrowEnd)" />
              <text x={(devPtPar({ x: 0, y: 0 }).x + devPtPar({ x: sol.stretchOutWidth, y: 0 }).x) * 0.5} y={xyY + 38} textAnchor="middle" className="fill-slate-800 font-mono text-[8.2px] font-bold">
                {sol.isCircular ? `πD = ${round1(sol.stretchOutWidth)} mm` : `${sol.numDivisions} × ${round1(sol.baseEdge)} = ${round1(sol.stretchOutWidth)} mm`}
              </text>
              <text x={(devPtPar({ x: 0, y: 0 }).x + devPtPar({ x: sol.stretchOutWidth, y: 0 }).x) * 0.5} y={fvTopY - 18} textAnchor="middle" className="fill-rose-700 font-mono text-[8.8px] font-bold">
                DEVELOPMENT OF LATERAL SURFACES
              </text>
            </g>
          )}

          {/* ============================================================== */}
          {/* RADIAL-LINE DEVELOPMENT (QUESTIONS 10 & 11)                     */}
          {/* ============================================================== */}
          {isVis('development') && sol.devMethod === 'radial' && (
            <g>
              {/* Full ghosted reference sector triangles */}
              {sol.fullDevPanels2D.map((panel, i) => (
                <polygon
                  key={`rdf-${i}`}
                  points={panel.map((p) => { const q = devPtRad(p); return `${q.x},${q.y}`; }).join(' ')}
                  fill="none"
                  stroke="#CBD5E1"
                  strokeWidth={0.85}
                  strokeDasharray="3 2.5"
                />
              ))}
              {/* Clipped exact retained panels */}
              {sol.retainedDevPanels2D.map((panel, i) => (
                <polygon
                  key={`rdr-${i}`}
                  points={panel.map((p) => { const q = devPtRad(p); return `${q.x},${q.y}`; }).join(' ')}
                  fill="#DBEAFE"
                  fillOpacity={0.68}
                  stroke={sol.isCircular ? '#60A5FA' : '#0F172A'}
                  strokeWidth={sol.isCircular ? 0.55 : 1.25}
                />
              ))}
              {/* Bold cut contour */}
              {sol.cutDevSegments2D.map(([a, b], i) => {
                const pa = devPtRad(a);
                const pb = devPtRad(b);
                return (
                  <line key={`rdc-${i}`} x1={pa.x} y1={pa.y} x2={pb.x} y2={pb.y} stroke="#DC2626" strokeWidth={2.2} strokeLinecap="round" />
                );
              })}
              {/* Generator / slant fold lines & labels */}
              {sol.devStations.map((st, idx) => {
                const bp = devPtRad(st.basePt);
                const isOuter = idx === 0 || idx === sol.devStations.length - 1;
                const ang = Math.atan2(st.basePt.y, st.basePt.x);
                const cutP = st.cutHeightOrSlant !== null ? devPtRad({ x: st.cutHeightOrSlant * Math.cos(ang), y: st.cutHeightOrSlant * Math.sin(ang) }) : null;
                return (
                  <g key={`rds-${idx}`}>
                    <line x1={radOX} y1={radOY} x2={bp.x} y2={bp.y} stroke={isOuter ? '#0F172A' : '#64748B'} strokeWidth={isOuter ? 1.5 : 0.75} strokeDasharray={isOuter ? undefined : '2.5 2'} />
                    {cutP && <circle cx={cutP.x} cy={cutP.y} r={2.2} fill="#DC2626" />}
                    <text
                      x={bp.x + Math.cos(ang) * 10}
                      y={bp.y + Math.sin(ang) * 10 + 3}
                      textAnchor="middle"
                      className="fill-slate-800 font-mono text-[7.2px] font-semibold"
                    >
                      {st.label}
                    </text>
                  </g>
                );
              })}
              {/* Apex O & Sector Angle Arc θ */}
              <circle cx={radOX} cy={radOY} r={2.6} fill="#0F172A" />
              <text x={radOX} y={radOY - 8} textAnchor="middle" className="fill-slate-900 font-mono text-[8.8px] font-bold">
                O (L = {round1(sol.slantLength)} mm)
              </text>
              {(() => {
                const halfR = ((sol.sectorAngleDeg * Math.PI) / 180) * 0.5;
                const arcR = 26;
                const a1 = Math.PI / 2 - halfR;
                const a2 = Math.PI / 2 + halfR;
                const x1 = radOX + arcR * Math.cos(a1);
                const y1 = radOY + arcR * Math.sin(a1);
                const x2 = radOX + arcR * Math.cos(a2);
                const y2 = radOY + arcR * Math.sin(a2);
                return (
                  <g>
                    <path d={`M ${x1} ${y1} A ${arcR} ${arcR} 0 0 1 ${x2} ${y2}`} fill="none" stroke="#D97706" strokeWidth={1.2} />
                    <text x={radOX} y={radOY + arcR + 12} textAnchor="middle" className="fill-amber-700 font-mono text-[7.6px] font-bold">
                      θ = {round1(sol.sectorAngleDeg)}° ({sol.numDivisions} × {round1(sol.partAngleDeg)}°)
                    </text>
                  </g>
                );
              })()}
              <text x={radOX} y={radOY + radMaxY * radScale + 28} textAnchor="middle" className="fill-rose-700 font-mono text-[8.8px] font-bold">
                RADIAL-LINE DEVELOPMENT
              </text>
            </g>
          )}

          {/* Bottom summary bar */}
          <text x={0} y={196} textAnchor="middle" className="fill-slate-500 font-mono text-[8.8px]">
            {sol.formulaNote} · Cut VT = {round1(sol.cutAngle)}° HP (y = {round1(sol.cutHeight)} mm)
          </text>
        </g>
      );
    }

    // =========================================================================
    // MODULE 4: ISOMETRIC PROJECTION & COMBINED SOLIDS (UNCOLORED SKETCH STYLE)
    // =========================================================================
    const renderIsoParts = (
      parts: IsoSolidPart[],
      originX: number,
      originY: number,
      drawScale: number,
      isoScale: number,
      opts?: {
        showAxes?: boolean;
        axisLenMm?: number;
        showCenterAxis?: boolean;
        totalHeightMm?: number;
        showHidden?: boolean;
        showRefSquares?: boolean;
        showBoundingBox?: boolean;
        bw?: number;
        bd?: number;
        gradPrefix?: string;
        showSphereCallout?: boolean;
      }
    ) => {
      const s = drawScale * isoScale;
      const showHidden = opts?.showHidden !== false;
      const showRefSquares = opts?.showRefSquares !== false;
      const p3 = (x: number, y: number, z: number) => {
        const pt = isoProject2D(x, y, z, s);
        return { x: originX + pt.x, y: originY + pt.y };
      };

      const renderEls: React.ReactNode[] = [];
      const refEls: React.ReactNode[] = [];
      const hiddenEls: React.ReactNode[] = [];
      const visibleEls: React.ReactNode[] = [];

      // Helper: draw thin reference enclosing square/rectangle on horizontal plane y
      const addIsoRefRect = (
        key: string,
        minX: number,
        maxX: number,
        minZ: number,
        maxZ: number,
        y: number,
        diags = true,
        mids = false
      ) => {
        const c = [
          p3(minX, y, minZ),
          p3(maxX, y, minZ),
          p3(maxX, y, maxZ),
          p3(minX, y, maxZ),
        ];
        refEls.push(
          <g key={key}>
            <polygon
              points={c.map((v) => `${v.x},${v.y}`).join(' ')}
              fill="none"
              stroke="#94A3B8"
              strokeWidth={0.8}
              strokeDasharray="3.5 2.5"
            />
            {diags && (
              <>
                <line x1={c[0].x} y1={c[0].y} x2={c[2].x} y2={c[2].y} stroke="#CBD5E1" strokeWidth={0.65} strokeDasharray="2.5 2.5" />
                <line x1={c[1].x} y1={c[1].y} x2={c[3].x} y2={c[3].y} stroke="#CBD5E1" strokeWidth={0.65} strokeDasharray="2.5 2.5" />
              </>
            )}
            {mids && (() => {
              const mx = (minX + maxX) / 2;
              const mz = (minZ + maxZ) / 2;
              const m0 = p3(mx, y, minZ);
              const m1 = p3(mx, y, maxZ);
              const m2 = p3(minX, y, mz);
              const m3 = p3(maxX, y, mz);
              return (
                <>
                  <line x1={m0.x} y1={m0.y} x2={m1.x} y2={m1.y} stroke="#CBD5E1" strokeWidth={0.65} strokeDasharray="4 2 1 2" />
                  <line x1={m2.x} y1={m2.y} x2={m3.x} y2={m3.y} stroke="#CBD5E1" strokeWidth={0.65} strokeDasharray="4 2 1 2" />
                </>
              );
            })()}
          </g>
        );
      };

      // 30° Isometric reference axes (neutral monochrome drafting style)
      if (opts?.showAxes) {
        const len = opts.axisLenMm ?? 55;
        const o = p3(0, 0, 0);
        const ax = p3(len, 0, 0);
        const az = p3(0, 0, len);
        const ay = p3(0, len, 0);
        renderEls.push(
          <g key="iso-axes">
            <line x1={o.x - 52} y1={o.y} x2={o.x + 52} y2={o.y} stroke="#CBD5E1" strokeWidth={0.85} strokeDasharray="4 3" />
            <line x1={o.x} y1={o.y} x2={ax.x} y2={ax.y} stroke="#64748B" strokeWidth={0.95} strokeDasharray="5 2.5" />
            <line x1={o.x} y1={o.y} x2={az.x} y2={az.y} stroke="#64748B" strokeWidth={0.95} strokeDasharray="5 2.5" />
            <line x1={o.x} y1={o.y} x2={ay.x} y2={ay.y} stroke="#64748B" strokeWidth={0.95} strokeDasharray="5 2.5" />
            <text x={ax.x + 4} y={ax.y + 4} className="fill-slate-600 font-mono text-[7.5px] font-semibold">30°</text>
            <text x={az.x - 18} y={az.y + 8} className="fill-slate-600 font-mono text-[7.5px] font-semibold">30°</text>
          </g>
        );
      }

      // Optional full enclosing isometric box (e.g. Q1 pentagon box method)
      if (opts?.showBoundingBox && opts.bw && opts.bd && opts.totalHeightMm) {
        const hw = opts.bw / 2;
        const hd = opts.bd / 2;
        const H = opts.totalHeightMm;
        addIsoRefRect('bbox-bot', -hw, hw, -hd, hd, 0, false, false);
        addIsoRefRect('bbox-top', -hw, hw, -hd, hd, H, false, false);
        const bc = [p3(-hw, 0, -hd), p3(hw, 0, -hd), p3(hw, 0, hd), p3(-hw, 0, hd)];
        const tc = [p3(-hw, H, -hd), p3(hw, H, -hd), p3(hw, H, hd), p3(-hw, H, hd)];
        refEls.push(
          <g key="bbox-verts">
            {[0, 1, 2, 3].map((i) => (
              <line key={i} x1={bc[i].x} y1={bc[i].y} x2={tc[i].x} y2={tc[i].y} stroke="#94A3B8" strokeWidth={0.8} strokeDasharray="3.5 2.5" />
            ))}
          </g>
        );
      }

      // Process each solid part — uncolored sketch with deduplicated visible/hidden edges
      parts.forEach((part, pIdx) => {
        const y0 = part.y0;
        const y1 = part.y0 + part.height;

        if (part.kind === 'box' || part.kind === 'prism' || part.kind === 'frustum_poly' || part.kind === 'pyramid') {
          const b2 = part.botPts ?? [];
          const t2 = part.kind === 'pyramid' ? [] : part.topPts ?? b2;
          const n = b2.length;
          if (n < 3) return;
          const midY = (y0 + y1) / 2;

          // Reference enclosing squares/rectangles for construction
          if (showRefSquares) {
            const bXs = b2.map((v) => v.x);
            const bZs = b2.map((v) => v.y);
            const bMinX = Math.min(...bXs);
            const bMaxX = Math.max(...bXs);
            const bMinZ = Math.min(...bZs);
            const bMaxZ = Math.max(...bZs);

            if (part.kind === 'box') {
              // Top face diagonals locate center point P (e.g., sphere resting on square plate)
              addIsoRefRect(`ref-box-top-${pIdx}`, bMinX, bMaxX, bMinZ, bMaxZ, y1, true, true);
            } else if (part.kind === 'pyramid') {
              // Base diagonals locate apex projection center
              addIsoRefRect(`ref-pyr-bot-${pIdx}`, bMinX, bMaxX, bMinZ, bMaxZ, y0, true, false);
            } else if (part.kind === 'frustum_poly') {
              addIsoRefRect(`ref-fru-bot-${pIdx}`, bMinX, bMaxX, bMinZ, bMaxZ, y0, true, true);
              const tXs = t2.map((v) => v.x);
              const tZs = t2.map((v) => v.y);
              addIsoRefRect(
                `ref-fru-top-${pIdx}`,
                Math.min(...tXs),
                Math.max(...tXs),
                Math.min(...tZs),
                Math.max(...tZs),
                y1,
                true,
                true
              );
            } else if (!opts?.showBoundingBox) {
              // Non-rectangular prism (hex slab in Q5, triangular prism in Q6)
              addIsoRefRect(`ref-pri-bot-${pIdx}`, bMinX, bMaxX, bMinZ, bMaxZ, y0, true, false);
              addIsoRefRect(`ref-pri-top-${pIdx}`, bMinX, bMaxX, bMinZ, bMaxZ, y1, false, false);
              const bc = [p3(bMinX, y0, bMinZ), p3(bMaxX, y0, bMinZ), p3(bMaxX, y0, bMaxZ), p3(bMinX, y0, bMaxZ)];
              const tc = [p3(bMinX, y1, bMinZ), p3(bMaxX, y1, bMinZ), p3(bMaxX, y1, bMaxZ), p3(bMinX, y1, bMaxZ)];
              refEls.push(
                <g key={`ref-pri-v-${pIdx}`}>
                  {[0, 1, 2, 3].map((i) => (
                    <line key={i} x1={bc[i].x} y1={bc[i].y} x2={tc[i].x} y2={tc[i].y} stroke="#CBD5E1" strokeWidth={0.7} strokeDasharray="3 2.5" />
                  ))}
                </g>
              );
            }
          }

          // Collect vertices & faces with outward normals
          const verts3: Vec3[] = b2.map((v) => ({ x: v.x, y: y0, z: v.y }));
          const faceIdxLists: number[][] = [];

          // Bottom face
          const botFace: number[] = [];
          for (let i = 0; i < n; i++) botFace.push(i);
          faceIdxLists.push(botFace);

          if (part.kind === 'pyramid') {
            const apexIdx = n;
            verts3.push({ x: 0, y: y1, z: 0 });
            for (let i = 0; i < n; i++) {
              faceIdxLists.push([i, (i + 1) % n, apexIdx]);
            }
          } else {
            t2.forEach((v) => verts3.push({ x: v.x, y: y1, z: v.y }));
            const topFace: number[] = [];
            for (let i = 0; i < n; i++) topFace.push(n + i);
            faceIdxLists.push(topFace);
            for (let i = 0; i < n; i++) {
              const ni = (i + 1) % n;
              faceIdxLists.push([i, ni, n + ni, n + i]);
            }
          }

          const isFaceVisible = (f: number[]): boolean => {
            const pts = f.map((idx) => verts3[idx]);
            const c = {
              x: pts.reduce((a, v) => a + v.x, 0) / pts.length,
              y: pts.reduce((a, v) => a + v.y, 0) / pts.length,
              z: pts.reduce((a, v) => a + v.z, 0) / pts.length,
            };
            const u = { x: pts[1].x - pts[0].x, y: pts[1].y - pts[0].y, z: pts[1].z - pts[0].z };
            const w = { x: pts[2].x - pts[0].x, y: pts[2].y - pts[0].y, z: pts[2].z - pts[0].z };
            let nx = u.y * w.z - u.z * w.y;
            let ny = u.z * w.x - u.x * w.z;
            let nz = u.x * w.y - u.y * w.x;
            const len = Math.hypot(nx, ny, nz) || 1;
            nx /= len;
            ny /= len;
            nz /= len;
            const outDot = nx * c.x + ny * (c.y - midY) + nz * c.z;
            if (outDot < 0) {
              nx = -nx;
              ny = -ny;
              nz = -nz;
            }
            return (nx + ny + nz) / Math.sqrt(3) > 0.002;
          };

          // Deduplicate every edge and mark visible if shared by at least 1 visible face
          const edgeMap = new Map<string, { a: number; b: number; visible: boolean }>();
          faceIdxLists.forEach((f) => {
            const vis = isFaceVisible(f);
            for (let i = 0; i < f.length; i++) {
              const ia = f[i];
              const ib = f[(i + 1) % f.length];
              const k = ia < ib ? `${ia}-${ib}` : `${ib}-${ia}`;
              const existing = edgeMap.get(k);
              if (existing) {
                if (vis) existing.visible = true;
              } else {
                edgeMap.set(k, { a: ia, b: ib, visible: vis });
              }
            }
          });

          edgeMap.forEach((edge, key) => {
            const pa = p3(verts3[edge.a].x, verts3[edge.a].y, verts3[edge.a].z);
            const pb = p3(verts3[edge.b].x, verts3[edge.b].y, verts3[edge.b].z);
            if (edge.visible) {
              visibleEls.push(
                <line
                  key={`ve-${pIdx}-${key}`}
                  x1={pa.x}
                  y1={pa.y}
                  x2={pb.x}
                  y2={pb.y}
                  stroke="#0F172A"
                  strokeWidth={1.5}
                  strokeLinecap="round"
                />
              );
            } else if (showHidden) {
              hiddenEls.push(
                <line
                  key={`he-${pIdx}-${key}`}
                  x1={pa.x}
                  y1={pa.y}
                  x2={pb.x}
                  y2={pb.y}
                  stroke="#475569"
                  strokeWidth={0.95}
                  strokeDasharray="3 3"
                  strokeLinecap="round"
                />
              );
            }
          });
        } else if (part.kind === 'cylinder' || part.kind === 'frustum_cone') {
          const rB = part.rBot ?? 20;
          const rT = part.rTop ?? rB;

          // Reference enclosing squares (rhombi in isometric — 4-center method!)
          if (showRefSquares) {
            addIsoRefRect(`ref-cyl-bot-${pIdx}`, -rB, rB, -rB, rB, y0, true, true);
            addIsoRefRect(`ref-cyl-top-${pIdx}`, -rT, rT, -rT, rT, y1, true, true);
          }

          const kRx = Math.SQRT2 * (Math.sqrt(3) / 2); // 1.224745
          const kRy = Math.SQRT2 * 0.5; // 0.707107
          const rxB = kRx * rB * s;
          const ryB = kRy * rB * s;
          const rxT = kRx * rT * s;
          const ryT = kRy * rT * s;
          const cB = p3(0, y0, 0);
          const cT = p3(0, y1, 0);

          const dyStretched = (cB.y - cT.y) * (kRx / kRy);
          const dR = rxB - rxT;
          const ratio = dyStretched > 0.001 ? Math.max(-0.99, Math.min(0.99, dR / dyStretched)) : 0;
          const tR = Math.asin(-ratio);
          const tL = Math.PI - tR;

          const bR = { x: cB.x + rxB * Math.cos(tR), y: cB.y + ryB * Math.sin(tR) };
          const bL = { x: cB.x + rxB * Math.cos(tL), y: cB.y + ryB * Math.sin(tL) };
          const tRPt = { x: cT.x + rxT * Math.cos(tR), y: cT.y + ryT * Math.sin(tR) };
          const tLPt = { x: cT.x + rxT * Math.cos(tL), y: cT.y + ryT * Math.sin(tL) };

          const frontArc = `M ${bL.x} ${bL.y} A ${rxB} ${ryB} 0 0 0 ${bR.x} ${bR.y}`;
          const rearArc = `M ${bR.x} ${bR.y} A ${rxB} ${ryB} 0 0 0 ${bL.x} ${bL.y}`;

          if (showHidden) {
            hiddenEls.push(
              <path
                key={`hcyl-${pIdx}`}
                d={rearArc}
                fill="none"
                stroke="#475569"
                strokeWidth={0.95}
                strokeDasharray="3 3"
              />
            );
          }

          visibleEls.push(
            <g key={`vcyl-${pIdx}`}>
              <path d={frontArc} fill="none" stroke="#0F172A" strokeWidth={1.5} strokeLinecap="round" />
              <line x1={bL.x} y1={bL.y} x2={tLPt.x} y2={tLPt.y} stroke="#0F172A" strokeWidth={1.5} strokeLinecap="round" />
              <line x1={bR.x} y1={bR.y} x2={tRPt.x} y2={tRPt.y} stroke="#0F172A" strokeWidth={1.5} strokeLinecap="round" />
              <ellipse cx={cT.x} cy={cT.y} rx={rxT} ry={ryT} fill="none" stroke="#0F172A" strokeWidth={1.5} />
            </g>
          );
        } else if (part.kind === 'sphere') {
          const rTrue = part.rBot ?? 25;
          const isIsoProj = isoScale < 0.9;
          // Isometric View: radius of sphere = 1.22 × R; Isometric Projection: true radius R
          const rDraw = isIsoProj ? rTrue * drawScale : rTrue * 1.22 * drawScale;
          const contactPt = p3(0, y0, 0);
          const centerPt = p3(0, y0 + rTrue, 0);

          hiddenEls.push(
            <line
              key={`sph-off-${pIdx}`}
              x1={contactPt.x}
              y1={contactPt.y}
              x2={centerPt.x}
              y2={centerPt.y}
              stroke="#475569"
              strokeWidth={0.95}
              strokeDasharray="3 2.5"
            />
          );

          visibleEls.push(
            <g key={`sph-${pIdx}`}>
              <circle cx={centerPt.x} cy={centerPt.y} r={rDraw} fill="none" stroke="#0F172A" strokeWidth={1.55} />
              <line x1={centerPt.x - 4} y1={centerPt.y} x2={centerPt.x + 4} y2={centerPt.y} stroke="#0F172A" strokeWidth={0.85} />
              <line x1={centerPt.x} y1={centerPt.y - 4} x2={centerPt.x} y2={centerPt.y + 4} stroke="#0F172A" strokeWidth={0.85} />
              <circle cx={contactPt.x} cy={contactPt.y} r={1.8} fill="#0F172A" />
              {opts?.showSphereCallout && (
                <g>
                  <line x1={centerPt.x} y1={centerPt.y} x2={centerPt.x + rDraw * 0.707} y2={centerPt.y - rDraw * 0.707} stroke="#0F172A" strokeWidth={0.9} />
                  <text x={centerPt.x + rDraw * 0.74} y={centerPt.y - rDraw * 0.72} className="fill-slate-900 font-mono text-[8px] font-semibold">
                    {isIsoProj ? `R = ${rTrue} (true)` : `1.22×R = ${round1(rTrue * 1.22)}`}
                  </text>
                </g>
              )}
            </g>
          );
        } else if (part.kind === 'hemisphere') {
          const rTrue = part.rBot ?? 20;
          const isIsoProj = isoScale < 0.9;

          // Reference enclosing square for flat circular base of hemisphere
          if (showRefSquares) {
            addIsoRefRect(`ref-hemi-bot-${pIdx}`, -rTrue, rTrue, -rTrue, rTrue, y0, true, true);
          }

          const kRx = Math.SQRT2 * (Math.sqrt(3) / 2);
          const kRy = Math.SQRT2 * 0.5;
          const rx = kRx * rTrue * s;
          const ry = kRy * rTrue * s;
          // Isometric View: dome radius ≈ 1.22 × R (matches rx); Isometric Projection: true radius R
          const domeR = isIsoProj ? rTrue * drawScale : rx;
          const cB = p3(0, y0, 0);

          const domeArc = `M ${cB.x - domeR} ${cB.y} A ${domeR} ${domeR} 0 0 1 ${cB.x + domeR} ${cB.y}`;
          const frontBaseArc = `M ${cB.x - rx} ${cB.y} A ${rx} ${ry} 0 0 0 ${cB.x + rx} ${cB.y}`;
          const rearBaseArc = `M ${cB.x - rx} ${cB.y} A ${rx} ${ry} 0 0 1 ${cB.x + rx} ${cB.y}`;

          if (showHidden) {
            hiddenEls.push(
              <path key={`hhemi-${pIdx}`} d={rearBaseArc} fill="none" stroke="#475569" strokeWidth={0.95} strokeDasharray="3 3" />
            );
          }

          visibleEls.push(
            <g key={`vhemi-${pIdx}`}>
              <path d={domeArc} fill="none" stroke="#0F172A" strokeWidth={1.55} strokeLinecap="round" />
              <path d={frontBaseArc} fill="none" stroke="#0F172A" strokeWidth={1.5} strokeLinecap="round" />
              <circle cx={cB.x} cy={cB.y} r={1.8} fill="#0F172A" />
              {opts?.showSphereCallout && (
                <g>
                  <line x1={cB.x} y1={cB.y} x2={cB.x + domeR * 0.707} y2={cB.y - domeR * 0.707} stroke="#0F172A" strokeWidth={0.9} />
                  <text x={cB.x + domeR * 0.74} y={cB.y - domeR * 0.72} className="fill-slate-900 font-mono text-[8px] font-semibold">
                    {isIsoProj ? `R = ${rTrue} (true)` : `1.22×R = ${round1(rTrue * 1.22)}`}
                  </text>
                </g>
              )}
            </g>
          );
        }
      });

      // Center vertical axis overlay
      if (opts?.showCenterAxis && opts.totalHeightMm) {
        const b = p3(0, -6, 0);
        const t = p3(0, opts.totalHeightMm + 10, 0);
        refEls.push(
          <line key="axis-line" x1={b.x} y1={b.y} x2={t.x} y2={t.y} stroke="#64748B" strokeWidth={0.9} strokeDasharray="8 3 1.5 3" />
        );
      }

      return (
        <g>
          {renderEls}
          {refEls}
          {hiddenEls}
          {visibleEls}
        </g>
      );
    };

    // --- MODULE 4 CONCEPT 1: ISOMETRIC VIEW vs PROJECTION + ISO SCALE CHART ---
    if (state.activeSimId === 'm4_c1_isometric_concept') {
      const p = state.m4c1;
      const sol = solveModule4Concept1(p);
      const showChart = p.showIsoScaleDiagram && isVis('scaleChart');
      const cubeDrawScale = showChart ? 1.45 : 2.1;

      const chartX = -295;
      const chartY = -45;
      const maxLen = 60;
      const pxPerMm = 3.2;

      return (
        <g>
          <text x={0} y={-212} textAnchor="middle" className="fill-slate-900 font-mono text-[12px] font-bold">
            Module 4 · Concept 1: Isometric View (1.0×) vs Isometric Projection (0.8165×)
          </text>
          <text x={0} y={-195} textAnchor="middle" className="fill-slate-600 font-mono text-[9.5px]">
            Iso Length = True Length × (cos 45° / cos 30°) = True Length × √2/√3 ≈ 0.8165
          </text>

          {showChart && (
            <g>
              <rect x={-322} y={-172} width={250} height={195} rx={6} fill="#FFFFFF" stroke="#CBD5E1" strokeWidth={1} />
              <text x={-197} y={-152} textAnchor="middle" className="fill-slate-900 font-mono text-[10px] font-bold">
                Isometric Scale (45° / 30° Method)
              </text>
              <line x1={chartX} y1={chartY} x2={chartX + 195} y2={chartY} stroke="#0F172A" strokeWidth={1.3} />
              <line
                x1={chartX}
                y1={chartY}
                x2={chartX + maxLen * pxPerMm * Math.cos(Math.PI / 4)}
                y2={chartY - maxLen * pxPerMm * Math.sin(Math.PI / 4)}
                stroke="#0F172A"
                strokeWidth={1.35}
              />
              <line
                x1={chartX}
                y1={chartY}
                x2={chartX + maxLen * pxPerMm * Math.cos(Math.PI / 4)}
                y2={chartY - maxLen * pxPerMm * Math.cos(Math.PI / 4) * Math.tan(Math.PI / 6)}
                stroke="#0F172A"
                strokeWidth={1.35}
                strokeDasharray="6 2"
              />
              {[10, 20, 30, 40, 50, 60].map((mm) => {
                const vx = chartX + mm * pxPerMm * Math.cos(Math.PI / 4);
                const vy45 = chartY - mm * pxPerMm * Math.sin(Math.PI / 4);
                const vy30 = chartY - mm * pxPerMm * Math.cos(Math.PI / 4) * Math.tan(Math.PI / 6);
                return (
                  <g key={mm}>
                    <line x1={vx} y1={vy45} x2={vx} y2={chartY} stroke="#64748B" strokeWidth={0.75} strokeDasharray="2.5 2.5" />
                    <circle cx={vx} cy={vy45} r={1.8} fill="#0F172A" />
                    <circle cx={vx} cy={vy30} r={1.8} fill="#475569" />
                    <text x={vx - 4} y={vy45 - 5} className="fill-slate-800 font-mono text-[7px]">{mm}</text>
                  </g>
                );
              })}
              <text x={chartX + 42} y={chartY - 56} className="fill-slate-900 font-mono text-[8px] font-semibold">45° True Scale</text>
              <text x={chartX + 86} y={chartY - 31} className="fill-slate-700 font-mono text-[8px] font-semibold">30° Iso Scale (0.8165×)</text>
              <text x={-197} y={10} textAnchor="middle" className="fill-slate-600 font-mono text-[8.5px]">
                Sample {p.sampleSize} mm → Iso {round1(p.sampleSize * ISO_SCALE_FACTOR)} mm
              </text>
            </g>
          )}

          {p.compareMode === 'both' ? (
            <g>
              {isVis('isoView') && (
                <g>
                  <rect x={showChart ? -52 : -305} y={-172} width={showChart ? 182 : 280} height={330} rx={6} fill="#FFFFFF" stroke="#CBD5E1" strokeWidth={1} />
                  {renderIsoParts(sol.parts, showChart ? 39 : -165, 62, cubeDrawScale, 1.0, {
                    showAxes: isVis('axes'),
                    axisLenMm: p.sampleSize * 1.15,
                    showHidden: true,
                    showRefSquares: true,
                  })}
                  <text x={showChart ? 39 : -165} y={132} textAnchor="middle" className="fill-slate-900 font-mono text-[10px] font-bold">
                    Isometric View (1.0×)
                  </text>
                  <text x={showChart ? 39 : -165} y={147} textAnchor="middle" className="fill-slate-600 font-mono text-[8.5px]">
                    Side = {p.sampleSize} mm (True)
                  </text>
                </g>
              )}
              {isVis('isoProj') && (
                <g>
                  <rect x={showChart ? 140 : 25} y={-172} width={showChart ? 182 : 280} height={330} rx={6} fill="#FFFFFF" stroke="#CBD5E1" strokeWidth={1} />
                  {renderIsoParts(sol.parts, showChart ? 231 : 165, 62, cubeDrawScale, ISO_SCALE_FACTOR, {
                    showAxes: isVis('axes'),
                    axisLenMm: p.sampleSize * 1.15,
                    showHidden: true,
                    showRefSquares: true,
                  })}
                  <text x={showChart ? 231 : 165} y={132} textAnchor="middle" className="fill-slate-900 font-mono text-[10px] font-bold">
                    Isometric Projection
                  </text>
                  <text x={showChart ? 231 : 165} y={147} textAnchor="middle" className="fill-slate-600 font-mono text-[8.5px]">
                    Side = {round1(p.sampleSize * ISO_SCALE_FACTOR)} mm (0.8165×)
                  </text>
                </g>
              )}
            </g>
          ) : (
            <g>
              <rect x={showChart ? -45 : -240} y={-172} width={showChart ? 365 : 480} height={340} rx={6} fill="#FFFFFF" stroke="#CBD5E1" strokeWidth={1} />
              {renderIsoParts(
                sol.parts,
                showChart ? 137 : 0,
                72,
                showChart ? 2.1 : 2.5,
                p.compareMode === 'projection' ? ISO_SCALE_FACTOR : 1.0,
                {
                  showAxes: isVis('axes'),
                  axisLenMm: p.sampleSize * 1.2,
                  showHidden: true,
                  showRefSquares: true,
                }
              )}
              <text x={showChart ? 137 : 0} y={142} textAnchor="middle" className="fill-slate-900 font-mono text-[10.5px] font-bold">
                {p.compareMode === 'projection'
                  ? `Isometric Projection · Side = ${round1(p.sampleSize * ISO_SCALE_FACTOR)} mm (0.8165×)`
                  : `Isometric View · Side = ${p.sampleSize} mm (1.0× True)`}
              </text>
            </g>
          )}
        </g>
      );
    }

    // --- MODULE 4 Q1: PENTAGONAL PRISM (ORTHOGRAPHIC + ISO VIEW + ISO PROJ) ---
    if (state.activeSimId === 'm4_qa1_pent_prism_iso') {
      const p = state.m4qa1;
      const sol = solveModule4QA1(p);
      const pts2D = sol.parts[0].botPts ?? [];
      const xs = pts2D.map((v) => v.x);
      const zs = pts2D.map((v) => v.y);
      const minX = Math.min(...xs);
      const maxX = Math.max(...xs);
      const minZ = Math.min(...zs);
      const maxZ = Math.max(...zs);
      const orthoS = 2.05;
      const ox = -218;
      const xyY = 12;

      return (
        <g>
          <text x={0} y={-212} textAnchor="middle" className="fill-slate-900 font-mono text-[12px] font-bold">
            Module 4 · Q1: Pentagonal Prism ({p.baseEdge} mm base, {p.axisHeight} mm axis)
          </text>

          {isVis('ortho') && (
            <g>
              <rect x={-322} y={-188} width={208} height={368} rx={6} fill="#FFFFFF" stroke="#CBD5E1" strokeWidth={1} />
              <text x={ox} y={-169} textAnchor="middle" className="fill-slate-900 font-mono text-[9.5px] font-bold">
                1. Orthographic (FV & TV)
              </text>
              <line x1={-308} y1={xyY} x2={-128} y2={xyY} stroke="#0F172A" strokeWidth={1.3} />
              <text x={-315} y={xyY + 3} className="fill-slate-900 font-mono text-[8px] font-bold">X</text>
              <text x={-124} y={xyY + 3} className="fill-slate-900 font-mono text-[8px] font-bold">Y</text>

              {/* FV uncolored rectangle with solid visible & dotted rear edges */}
              <rect
                x={ox + minX * orthoS}
                y={xyY - p.axisHeight * orthoS}
                width={(maxX - minX) * orthoS}
                height={p.axisHeight * orthoS}
                fill="none"
                stroke="#0F172A"
                strokeWidth={1.5}
              />
              {pts2D.map((v, i) => (
                <line
                  key={`fve-${i}`}
                  x1={ox + v.x * orthoS}
                  y1={xyY}
                  x2={ox + v.x * orthoS}
                  y2={xyY - p.axisHeight * orthoS}
                  stroke={i === 0 || i === 1 ? '#475569' : '#0F172A'}
                  strokeWidth={i === 0 || i === 1 ? 0.95 : 1.3}
                  strokeDasharray={i === 0 || i === 1 ? '3 3' : undefined}
                />
              ))}
              {pts2D.map((v, i) => (
                <line
                  key={`prj-${i}`}
                  x1={ox + v.x * orthoS}
                  y1={xyY}
                  x2={ox + v.x * orthoS}
                  y2={xyY + 75 + v.y * orthoS}
                  stroke="#94A3B8"
                  strokeWidth={0.7}
                />
              ))}
              {/* TV Reference Enclosing Square/Rectangle */}
              <rect
                x={ox + minX * orthoS}
                y={xyY + 75 + minZ * orthoS}
                width={(maxX - minX) * orthoS}
                height={(maxZ - minZ) * orthoS}
                fill="none"
                stroke="#64748B"
                strokeWidth={0.85}
                strokeDasharray="3.5 2.5"
              />
              {/* TV Pentagon uncolored */}
              <polygon
                points={pts2D.map((v) => `${ox + v.x * orthoS},${xyY + 75 + v.y * orthoS}`).join(' ')}
                fill="none"
                stroke="#0F172A"
                strokeWidth={1.5}
              />
              <text x={ox} y={164} textAnchor="middle" className="fill-slate-600 font-mono text-[8px]">
                Ref Box: {round1(sol.boundingWidth)} × {round1(sol.boundingDepth)} mm
              </text>
            </g>
          )}

          {isVis('isoView') && (
            <g>
              <rect x={-98} y={-188} width={204} height={368} rx={6} fill="#FFFFFF" stroke="#CBD5E1" strokeWidth={1} />
              <text x={4} y={-169} textAnchor="middle" className="fill-slate-900 font-mono text-[9.5px] font-bold">
                2. Isometric View (1.0×)
              </text>
              {renderIsoParts(sol.parts, 4, 72, 1.85, 1.0, {
                showAxes: isVis('axes'),
                axisLenMm: 45,
                showHidden: p.showHidden,
                showBoundingBox: true,
                showRefSquares: true,
                bw: sol.boundingWidth,
                bd: sol.boundingDepth,
                totalHeightMm: p.axisHeight,
              })}
              <text x={4} y={164} textAnchor="middle" className="fill-slate-600 font-mono text-[8px]">
                True: a={p.baseEdge}, H={p.axisHeight} mm
              </text>
            </g>
          )}

          {isVis('isoProj') && (
            <g>
              <rect x={118} y={-188} width={204} height={368} rx={6} fill="#FFFFFF" stroke="#CBD5E1" strokeWidth={1} />
              <text x={220} y={-169} textAnchor="middle" className="fill-slate-900 font-mono text-[9.5px] font-bold">
                3. Isometric Proj (0.8165×)
              </text>
              {renderIsoParts(sol.parts, 220, 72, 1.85, ISO_SCALE_FACTOR, {
                showAxes: isVis('axes'),
                axisLenMm: 45,
                showHidden: p.showHidden,
                showBoundingBox: true,
                showRefSquares: true,
                bw: sol.boundingWidth,
                bd: sol.boundingDepth,
                totalHeightMm: p.axisHeight,
              })}
              <text x={220} y={164} textAnchor="middle" className="fill-slate-600 font-mono text-[8px]">
                Iso: a={round1(p.baseEdge * ISO_SCALE_FACTOR)}, H={round1(p.axisHeight * ISO_SCALE_FACTOR)} mm
              </text>
            </g>
          )}
        </g>
      );
    }

    // --- MODULE 4 Q2: SPHERE ON SQUARE PLATE (ISO VIEW + ISO PROJECTION) ---
    if (state.activeSimId === 'm4_qa2_sphere_sq_plate') {
      const p = state.m4qa2;
      const sol = solveModule4QA2(p);
      return (
        <g>
          <text x={0} y={-212} textAnchor="middle" className="fill-slate-900 font-mono text-[12px] font-bold">
            Module 4 · Q2: Sphere (R{p.sphereRadius}) on Square Plate ({p.plateSide}×{p.plateSide}×{p.plateHeight} mm)
          </text>

          {isVis('isoView') && (
            <g>
              <rect x={-322} y={-186} width={310} height={352} rx={6} fill="#FFFFFF" stroke="#CBD5E1" strokeWidth={1} />
              <text x={-167} y={-166} textAnchor="middle" className="fill-slate-900 font-mono text-[10.5px] font-bold">
                Isometric View (True Length 1.0×)
              </text>
              {renderIsoParts(sol.parts, -167, 68, 2.0, 1.0, {
                showAxes: p.showIsoAxes && isVis('axes'),
                axisLenMm: p.plateSide * 0.85,
                showCenterAxis: isVis('axis'),
                totalHeightMm: sol.totalHeight,
                showHidden: true,
                showRefSquares: true,
                showSphereCallout: true,
              })}
              <text x={-167} y={136} textAnchor="middle" className="fill-slate-600 font-mono text-[8.5px]">
                Plate: {p.plateSide}×{p.plateHeight} mm · Center offset: {p.sphereRadius} mm
              </text>
              <text x={-167} y={150} textAnchor="middle" className="fill-slate-900 font-mono text-[8.5px] font-semibold">
                Radius of sphere = 1.22 × R = {round1(p.sphereRadius * 1.22)} mm
              </text>
            </g>
          )}

          {isVis('isoProj') && (
            <g>
              <rect x={12} y={-186} width={310} height={352} rx={6} fill="#FFFFFF" stroke="#CBD5E1" strokeWidth={1} />
              <text x={167} y={-166} textAnchor="middle" className="fill-slate-900 font-mono text-[10.5px] font-bold">
                Isometric Projection (Iso Scale 0.8165×)
              </text>
              {renderIsoParts(sol.parts, 167, 68, 2.0, ISO_SCALE_FACTOR, {
                showAxes: p.showIsoAxes && isVis('axes'),
                axisLenMm: p.plateSide * 0.85,
                showCenterAxis: isVis('axis'),
                totalHeightMm: sol.totalHeight,
                showHidden: true,
                showRefSquares: true,
                showSphereCallout: true,
              })}
              <text x={167} y={136} textAnchor="middle" className="fill-slate-600 font-mono text-[8.5px]">
                Plate: {round1(p.plateSide * ISO_SCALE_FACTOR)}×{round1(p.plateHeight * ISO_SCALE_FACTOR)} mm · Offset: {round1(p.sphereRadius * ISO_SCALE_FACTOR)} mm
              </text>
              <text x={167} y={150} textAnchor="middle" className="fill-slate-900 font-mono text-[8.5px] font-semibold">
                Isometric Projection: True radius R = {p.sphereRadius} mm
              </text>
            </g>
          )}

          <rect x={-322} y={176} width={644} height={28} rx={5} fill="#F8FAFC" stroke="#CBD5E1" strokeWidth={1} />
          <text x={0} y={194} textAnchor="middle" className="fill-slate-800 font-mono text-[8.5px] font-semibold">
            Sphere Rule: Isometric View → radius of sphere = 1.22 × R ({round1(p.sphereRadius * 1.22)} mm) · Isometric Projection → use true radius R ({p.sphereRadius} mm).
          </text>
        </g>
      );
    }

    // --- MODULE 4 Q3–Q6: COMBINED SOLIDS (UNCOLORED ORTHO FV/TV + ISOMETRIC) ---
    const solM4 =
      state.activeSimId === 'm4_qa3_sphere_frustum_cone'
        ? solveModule4QA3(state.m4qa3)
        : state.activeSimId === 'm4_qa4_hemi_hex_frustum'
          ? solveModule4QA4(state.m4qa4)
          : state.activeSimId === 'm4_qa5_sq_pyr_hex_slab'
            ? solveModule4QA5(state.m4qa5)
            : solveModule4QA6(state.m4qa6);

    const sheetTitle =
      state.activeSimId === 'm4_qa3_sphere_frustum_cone'
        ? `Module 4 · Q3: Sphere Ø${state.m4qa3.sphereDia} on Cone Frustum (Ø${state.m4qa3.baseDia}/Ø${state.m4qa3.topDia}, H${state.m4qa3.coneHeight})`
        : state.activeSimId === 'm4_qa4_hemi_hex_frustum'
          ? `Module 4 · Q4: Hemisphere Ø${state.m4qa4.hemiDia} on Hex Frustum (${state.m4qa4.baseSide}/${state.m4qa4.topSide}, H${state.m4qa4.frustumHeight})`
          : state.activeSimId === 'm4_qa5_sq_pyr_hex_slab'
            ? `Module 4 · Q5: Square Pyramid (${state.m4qa5.pyrSide}, H${state.m4qa5.pyrHeight}) on Hex Slab (${state.m4qa5.slabSide}, H${state.m4qa5.slabHeight})`
            : `Module 4 · Q6: Triangular Prism (${state.m4qa6.triEdge}, H${state.m4qa6.triHeight}) on Disc (Ø${state.m4qa6.discDia}×${state.m4qa6.discHeight})`;

    const maxExtent = Math.max(solM4.boundingWidth, solM4.boundingDepth, solM4.totalHeight * 0.9);
    const orthoScale = Math.min(1.6, 130 / maxExtent);
    const isoDrawScale = Math.min(2.15, 225 / Math.max(solM4.totalHeight + solM4.boundingDepth * 0.45, solM4.boundingWidth * 1.15));
    const orthoCx = -196;
    const orthoXY = 14;
    const tvCy = 98;

    const addOrthoRefRect = (key: string, minX: number, maxX: number, minZ: number, maxZ: number, diags = true) => (
      <g key={key}>
        <rect
          x={orthoCx + minX * orthoScale}
          y={tvCy + minZ * orthoScale}
          width={(maxX - minX) * orthoScale}
          height={(maxZ - minZ) * orthoScale}
          fill="none"
          stroke="#94A3B8"
          strokeWidth={0.8}
          strokeDasharray="3.5 2.5"
        />
        {diags && (
          <>
            <line
              x1={orthoCx + minX * orthoScale}
              y1={tvCy + minZ * orthoScale}
              x2={orthoCx + maxX * orthoScale}
              y2={tvCy + maxZ * orthoScale}
              stroke="#CBD5E1"
              strokeWidth={0.65}
              strokeDasharray="2.5 2.5"
            />
            <line
              x1={orthoCx + maxX * orthoScale}
              y1={tvCy + minZ * orthoScale}
              x2={orthoCx + minX * orthoScale}
              y2={tvCy + maxZ * orthoScale}
              stroke="#CBD5E1"
              strokeWidth={0.65}
              strokeDasharray="2.5 2.5"
            />
          </>
        )}
      </g>
    );

    const renderOrthoPart = (part: IsoSolidPart, idx: number) => {
      const y0 = part.y0;
      const y1 = part.y0 + part.height;
      if (part.kind === 'frustum_cone' || part.kind === 'cylinder') {
        const rBTrue = part.rBot ?? 20;
        const rTTrue = part.rTop ?? rBTrue;
        const rB = rBTrue * orthoScale;
        const rT = rTTrue * orthoScale;
        return (
          <g key={`o-${idx}`}>
            <polygon
              points={`${orthoCx - rB},${orthoXY - y0 * orthoScale} ${orthoCx + rB},${orthoXY - y0 * orthoScale} ${orthoCx + rT},${orthoXY - y1 * orthoScale} ${orthoCx - rT},${orthoXY - y1 * orthoScale}`}
              fill="none"
              stroke="#0F172A"
              strokeWidth={1.45}
            />
            {addOrthoRefRect(`oref-c-${idx}`, -rBTrue, rBTrue, -rBTrue, rBTrue, true)}
            <circle cx={orthoCx} cy={tvCy} r={rB} fill="none" stroke="#0F172A" strokeWidth={1.4} />
            {Math.abs(rB - rT) > 1 && (
              <>
                {addOrthoRefRect(`oref-ct-${idx}`, -rTTrue, rTTrue, -rTTrue, rTTrue, false)}
                <circle cx={orthoCx} cy={tvCy} r={rT} fill="none" stroke="#0F172A" strokeWidth={1.25} />
              </>
            )}
          </g>
        );
      }
      if (part.kind === 'sphere') {
        const r = (part.rBot ?? 25) * orthoScale;
        return (
          <g key={`o-${idx}`}>
            <circle cx={orthoCx} cy={orthoXY - (y0 + (part.rBot ?? 25)) * orthoScale} r={r} fill="none" stroke="#0F172A" strokeWidth={1.45} />
            <circle cx={orthoCx} cy={tvCy} r={r} fill="none" stroke="#475569" strokeWidth={1.0} strokeDasharray="3.5 2.5" />
          </g>
        );
      }
      if (part.kind === 'hemisphere') {
        const rTrue = part.rBot ?? 20;
        const r = rTrue * orthoScale;
        const by = orthoXY - y0 * orthoScale;
        return (
          <g key={`o-${idx}`}>
            <path d={`M ${orthoCx - r} ${by} A ${r} ${r} 0 0 1 ${orthoCx + r} ${by} Z`} fill="none" stroke="#0F172A" strokeWidth={1.45} />
            {addOrthoRefRect(`oref-h-${idx}`, -rTrue, rTrue, -rTrue, rTrue, true)}
            <circle cx={orthoCx} cy={tvCy} r={r} fill="none" stroke="#0F172A" strokeWidth={1.25} />
          </g>
        );
      }
      // Polygon prism, frustum_poly, pyramid
      const bPts = part.botPts ?? [];
      const tPts = part.kind === 'pyramid' ? [{ x: 0, y: 0 }] : part.topPts ?? bPts;
      const bMinX = Math.min(...bPts.map((v) => v.x));
      const bMaxX = Math.max(...bPts.map((v) => v.x));
      const bMinZ = Math.min(...bPts.map((v) => v.y));
      const bMaxZ = Math.max(...bPts.map((v) => v.y));
      const tMinX = Math.min(...tPts.map((v) => v.x));
      const tMaxX = Math.max(...tPts.map((v) => v.x));
      return (
        <g key={`o-${idx}`}>
          {addOrthoRefRect(`oref-p-${idx}`, bMinX, bMaxX, bMinZ, bMaxZ, part.kind === 'pyramid')}
          <polygon
            points={`${orthoCx + bMinX * orthoScale},${orthoXY - y0 * orthoScale} ${orthoCx + bMaxX * orthoScale},${orthoXY - y0 * orthoScale} ${orthoCx + tMaxX * orthoScale},${orthoXY - y1 * orthoScale} ${orthoCx + tMinX * orthoScale},${orthoXY - y1 * orthoScale}`}
            fill="none"
            stroke="#0F172A"
            strokeWidth={1.45}
          />
          {part.kind === 'pyramid'
            ? bPts.map((v, bi) => (
                <line
                  key={`fv-${bi}`}
                  x1={orthoCx + v.x * orthoScale}
                  y1={orthoXY - y0 * orthoScale}
                  x2={orthoCx}
                  y2={orthoXY - y1 * orthoScale}
                  stroke={v.y < 0 ? '#475569' : '#0F172A'}
                  strokeWidth={v.y < 0 ? 0.9 : 1.15}
                  strokeDasharray={v.y < 0 ? '3 3' : undefined}
                />
              ))
            : bPts.map((v, bi) => (
                <line
                  key={`fv-${bi}`}
                  x1={orthoCx + v.x * orthoScale}
                  y1={orthoXY - y0 * orthoScale}
                  x2={orthoCx + (tPts[bi]?.x ?? v.x) * orthoScale}
                  y2={orthoXY - y1 * orthoScale}
                  stroke={v.y < 0 ? '#475569' : '#0F172A'}
                  strokeWidth={v.y < 0 ? 0.9 : 1.15}
                  strokeDasharray={v.y < 0 ? '3 3' : undefined}
                />
              ))}
          <polygon
            points={bPts.map((v) => `${orthoCx + v.x * orthoScale},${tvCy + v.y * orthoScale}`).join(' ')}
            fill="none"
            stroke="#0F172A"
            strokeWidth={1.4}
          />
          {part.kind === 'frustum_poly' && (
            <polygon
              points={tPts.map((v) => `${orthoCx + v.x * orthoScale},${tvCy + v.y * orthoScale}`).join(' ')}
              fill="none"
              stroke="#0F172A"
              strokeWidth={1.25}
            />
          )}
          {part.kind === 'pyramid' &&
            bPts.map((v, bi) => (
              <line key={`tvs-${bi}`} x1={orthoCx + v.x * orthoScale} y1={tvCy + v.y * orthoScale} x2={orthoCx} y2={tvCy} stroke="#0F172A" strokeWidth={1.0} />
            ))}
        </g>
      );
    };

    const isIsoProjMode = solM4.scaleFactor < 0.9;
    return (
      <g>
        <text x={0} y={-212} textAnchor="middle" className="fill-slate-900 font-mono text-[11.5px] font-bold">
          {sheetTitle}
        </text>

        {/* Left Panel: Orthographic FV & TV Reference */}
        {isVis('ortho') && (
          <g>
            <rect x={-322} y={-186} width={252} height={378} rx={6} fill="#FFFFFF" stroke="#CBD5E1" strokeWidth={1} />
            <text x={orthoCx} y={-166} textAnchor="middle" className="fill-slate-900 font-mono text-[9.5px] font-bold">
              Orthographic Reference (FV / TV)
            </text>
            <line x1={-306} y1={orthoXY} x2={-86} y2={orthoXY} stroke="#0F172A" strokeWidth={1.3} />
            <text x={-314} y={orthoXY + 3} className="fill-slate-900 font-mono text-[8px] font-bold">X</text>
            <text x={-82} y={orthoXY + 3} className="fill-slate-900 font-mono text-[8px] font-bold">Y</text>
            {isVis('axis') && (
              <line x1={orthoCx} y1={orthoXY - solM4.totalHeight * orthoScale - 10} x2={orthoCx} y2={tvCy + (solM4.boundingDepth / 2) * orthoScale + 12} stroke="#64748B" strokeWidth={0.85} strokeDasharray="7 3 1.5 3" />
            )}
            {solM4.parts.map((part, idx) => renderOrthoPart(part, idx))}
            {solM4.orthoNote && (
              <text x={orthoCx} y={176} textAnchor="middle" className="fill-slate-700 font-mono text-[8px] font-semibold">
                {solM4.orthoNote}
              </text>
            )}
          </g>
        )}

        {/* Right Panel: Main Isometric View / Isometric Projection */}
        {isVis('iso') && (
          <g>
            <rect x={isVis('ortho') ? -54 : -310} y={-186} width={isVis('ortho') ? 376 : 620} height={378} rx={6} fill="#FFFFFF" stroke="#CBD5E1" strokeWidth={1} />
            <text x={isVis('ortho') ? 134 : 0} y={-166} textAnchor="middle" className="fill-slate-900 font-mono text-[10.5px] font-bold">
              {isIsoProjMode ? 'Isometric Projection (Iso Scale 0.8165×)' : 'Isometric View (True Length 1.0×)'}
            </text>
            {renderIsoParts(
              solM4.parts,
              isVis('ortho') ? 134 : 0,
              96,
              isoDrawScale,
              solM4.scaleFactor,
              {
                showAxes: isVis('axes'),
                axisLenMm: Math.max(solM4.boundingWidth, solM4.boundingDepth) * 0.72,
                showCenterAxis: isVis('axis'),
                totalHeightMm: solM4.totalHeight,
                showHidden: true,
                showRefSquares: true,
                showSphereCallout:
                  state.activeSimId === 'm4_qa3_sphere_frustum_cone' ||
                  state.activeSimId === 'm4_qa4_hemi_hex_frustum',
              }
            )}
            <text x={isVis('ortho') ? 134 : 0} y={176} textAnchor="middle" className="fill-slate-600 font-mono text-[8.5px]">
              Total Height: {round1(solM4.totalHeight)} mm · Scale: {isIsoProjMode ? '0.8165× (Iso Proj)' : '1.0× (Iso View)'}
              {solM4.isSphereTrueRadiusRule
                ? isIsoProjMode
                  ? ' · Sphere R = True R'
                  : ' · Radius of sphere = 1.22 × R'
                : ''}
            </text>
          </g>
        )}
      </g>
    );
  }, [state, activeStep]);

  return (
    <div className="relative flex h-full w-full flex-col bg-white">
      <div className="flex items-center justify-between border-b border-slate-200 px-4 py-2 text-xs text-slate-600">
        <div className="flex items-center gap-2 font-mono">
          <span className="font-semibold text-slate-900">2D Projections Sheet</span>
          <span aria-hidden="true" className="text-slate-300">·</span>
          <span>First Angle (KTU)</span>
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(0.6, Math.round((z - 0.15) * 100) / 100))}
            className="rounded border border-slate-200 p-1 text-slate-600 hover:bg-slate-50 cursor-pointer"
          >
            <ZoomOut className="h-3.5 w-3.5" />
          </button>
          <span className="w-11 text-center font-mono text-[11px] tabular-nums">{Math.round(zoom * 100)}%</span>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(2.0, Math.round((z + 0.15) * 100) / 100))}
            className="rounded border border-slate-200 p-1 text-slate-600 hover:bg-slate-50 cursor-pointer"
          >
            <ZoomIn className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setZoom(1)}
            className="rounded border border-slate-200 p-1 text-slate-600 hover:bg-slate-50 cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <div className="relative flex-1 overflow-hidden bg-white">
        <svg viewBox={`${vbX} ${vbY} ${vbW} ${vbH}`} className="h-full w-full" preserveAspectRatio="xMidYMid meet">
          <defs>
            <pattern id="draftGridSmall" width="20" height="20" patternUnits="userSpaceOnUse">
              <path d="M 20 0 L 0 0 0 20" fill="none" stroke="#F1F5F9" strokeWidth="1" />
            </pattern>
            <pattern id="draftGridLarge" width="100" height="100" patternUnits="userSpaceOnUse">
              <rect width="100" height="100" fill="url(#draftGridSmall)" />
              <path d="M 100 0 L 0 0 0 100" fill="none" stroke="#E2E8F0" strokeWidth="1" />
            </pattern>
            <marker id="egDimArrowEnd" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="5" markerHeight="5" orient="auto">
              <path d="M 0 1 L 7 4 L 0 7 Z" fill="#334155" />
            </marker>
            <marker id="egDimArrowStart" viewBox="0 0 8 8" refX="1" refY="4" markerWidth="5" markerHeight="5" orient="auto">
              <path d="M 8 1 L 1 4 L 8 7 Z" fill="#334155" />
            </marker>
          </defs>
          <rect x={vbX - 400} y={vbY - 400} width={vbW + 800} height={vbH + 800} fill="url(#draftGridLarge)" />
          {content}
        </svg>
      </div>
    </div>
  );
};
