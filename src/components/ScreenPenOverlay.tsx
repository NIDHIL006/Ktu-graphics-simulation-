import React, { useEffect, useRef, useState } from 'react';
import { Trash2, X } from 'lucide-react';

interface StrokePoint {
  x: number;
  y: number;
}

interface PenStroke {
  points: StrokePoint[];
  colorHex: string;
  lineWidth: number;
  createdAt: number;
  settled?: boolean;
}

interface ScreenPenOverlayProps {
  isActive: boolean;
  onDeactivate: () => void;
}

const STROKE_HOLD_MS = 300_000; // Stay full opacity for 5 minutes
const AUTO_FADE_MS = 3_000; // Smoothly diminish after 5 minutes
const OFF_FADE_MS = 900; // Smoothly fade away when pen button is turned off
const MAX_DPR = 2;

const INK_OPTIONS: { id: string; label: string; hex: string; swatchClass: string }[] = [
  { id: 'red', label: 'Red ink', hex: '#dc2626', swatchClass: 'bg-red-600' },
  { id: 'sky', label: 'Blue ink', hex: '#0284c7', swatchClass: 'bg-sky-600' },
  { id: 'emerald', label: 'Green ink', hex: '#059669', swatchClass: 'bg-emerald-600' },
  { id: 'slate', label: 'Dark ink', hex: '#0f172a', swatchClass: 'bg-slate-900' },
];

function strokeSinglePath(
  ctx: CanvasRenderingContext2D,
  stroke: PenStroke,
  alpha: number
) {
  const pts = stroke.points;
  if (pts.length === 0 || alpha <= 0.004) return;

  ctx.globalAlpha = alpha;
  ctx.strokeStyle = stroke.colorHex;
  ctx.fillStyle = stroke.colorHex;
  ctx.lineWidth = stroke.lineWidth;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (pts.length === 1) {
    ctx.beginPath();
    ctx.arc(pts[0].x, pts[0].y, stroke.lineWidth / 2, 0, Math.PI * 2);
    ctx.fill();
    return;
  }

  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i++) {
    const prev = pts[i - 1];
    const curr = pts[i];
    const midX = (prev.x + curr.x) / 2;
    const midY = (prev.y + curr.y) / 2;
    ctx.quadraticCurveTo(prev.x, prev.y, midX, midY);
  }
  const last = pts[pts.length - 1];
  ctx.lineTo(last.x, last.y);
  ctx.stroke();
}

export const ScreenPenOverlay: React.FC<ScreenPenOverlayProps> = ({ isActive, onDeactivate }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const settledCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const strokesRef = useRef<PenStroke[]>([]);
  const activeStrokeRef = useRef<PenStroke | null>(null);
  const lastMidRef = useRef<StrokePoint | null>(null);
  const fadeOutStartedAtRef = useRef<number | null>(null);
  const rafRef = useRef<number | null>(null);
  const wakeTimerRef = useRef<number | null>(null);
  const prevActiveRef = useRef<boolean>(isActive);
  const hasStrokesRef = useRef<boolean>(false);
  const dprRef = useRef<number>(1);
  const sizeRef = useRef<{ w: number; h: number }>({ w: 1, h: 1 });

  const setHasStrokesSafe = (next: boolean) => {
    if (hasStrokesRef.current !== next) {
      hasStrokesRef.current = next;
      setHasStrokes(next);
    }
  };

  const [selectedColor, setSelectedColor] = useState(INK_OPTIONS[0].hex);
  const [lineWidth, setLineWidth] = useState<number>(3.5);
  const [hasStrokes, setHasStrokes] = useState<boolean>(false);

  const stopRaf = () => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  };

  const clearWakeTimer = () => {
    if (wakeTimerRef.current !== null) {
      window.clearTimeout(wakeTimerRef.current);
      wakeTimerRef.current = null;
    }
  };

  // Bake all non-fading settled strokes onto the offscreen canvas once
  const rebuildSettledCanvas = (now: number): boolean => {
    const off = settledCanvasRef.current;
    if (!off) return false;
    const ctx = off.getContext('2d');
    if (!ctx) return false;

    const dpr = dprRef.current;
    const { w, h } = sizeRef.current;
    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    let hasAnyFading = false;
    for (const s of strokesRef.current) {
      if (s === activeStrokeRef.current) {
        s.settled = false;
        continue;
      }
      if (now - s.createdAt > STROKE_HOLD_MS) {
        s.settled = false;
        hasAnyFading = true;
      } else {
        s.settled = true;
        strokeSinglePath(ctx, s, 1);
      }
    }
    ctx.restore();
    return hasAnyFading;
  };

  // Composite settled layer + fading strokes + active stroke onto the visible canvas
  const renderFrame = (now: number): boolean => {
    const canvas = canvasRef.current;
    const off = settledCanvasRef.current;
    if (!canvas || !off) return false;
    const ctx = canvas.getContext('2d');
    if (!ctx) return false;

    const dpr = dprRef.current;
    const { w, h } = sizeRef.current;

    let offFadeFactor = 1;
    if (fadeOutStartedAtRef.current !== null) {
      const elapsedOff = now - fadeOutStartedAtRef.current;
      offFadeFactor = Math.max(0, 1 - elapsedOff / OFF_FADE_MS);
    }

    // Prune fully faded strokes & check if any stroke just entered auto-fade
    const surviving: PenStroke[] = [];
    const fadingNow: { stroke: PenStroke; alpha: number }[] = [];
    let needsSettledRebuild = false;

    for (const stroke of strokesRef.current) {
      if (stroke === activeStrokeRef.current) {
        surviving.push(stroke);
        continue;
      }
      const age = now - stroke.createdAt;
      if (age >= STROKE_HOLD_MS + AUTO_FADE_MS || offFadeFactor <= 0.005) {
        needsSettledRebuild = true;
        continue;
      }
      if (age > STROKE_HOLD_MS) {
        // Stroke left the settled layer and is now fading
        if (stroke.settled) {
          needsSettledRebuild = true;
        }
        const alpha = Math.max(0, 1 - (age - STROKE_HOLD_MS) / AUTO_FADE_MS);
        fadingNow.push({ stroke, alpha });
      }
      surviving.push(stroke);
    }

    if (surviving.length !== strokesRef.current.length || needsSettledRebuild) {
      strokesRef.current = surviving;
      rebuildSettledCanvas(now);
    }

    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    if (offFadeFactor > 0.005 && strokesRef.current.length > 0) {
      ctx.globalAlpha = offFadeFactor;
      ctx.drawImage(off, 0, 0, w, h);

      for (const item of fadingNow) {
        strokeSinglePath(ctx, item.stroke, item.alpha * offFadeFactor);
      }
      if (activeStrokeRef.current) {
        strokeSinglePath(ctx, activeStrokeRef.current, offFadeFactor);
      }
    }

    ctx.restore();

    if (strokesRef.current.length === 0) {
      fadeOutStartedAtRef.current = null;
      setHasStrokesSafe(false);
      return false;
    }

    setHasStrokesSafe(true);
    // Keep animating ONLY while turning pen off OR while at least one stroke is actively fading
    return fadeOutStartedAtRef.current !== null || fadingNow.length > 0;
  };

  const scheduleNextFadeWake = () => {
    clearWakeTimer();
    if (strokesRef.current.length === 0 || fadeOutStartedAtRef.current !== null) return;

    const now = performance.now();
    let earliestFadeAt = Infinity;
    for (const s of strokesRef.current) {
      if (s === activeStrokeRef.current) continue;
      const fadeAt = s.createdAt + STROKE_HOLD_MS;
      if (fadeAt < earliestFadeAt) earliestFadeAt = fadeAt;
    }
    if (earliestFadeAt === Infinity) return;

    const delay = Math.max(0, earliestFadeAt - now + 10);
    wakeTimerRef.current = window.setTimeout(() => {
      wakeTimerRef.current = null;
      rebuildSettledCanvas(performance.now());
      startFadeLoop();
    }, delay);
  };

  const startFadeLoop = () => {
    if (rafRef.current !== null) return;
    const tick = () => {
      const keepGoing = renderFrame(performance.now());
      if (keepGoing) {
        rafRef.current = requestAnimationFrame(tick);
      } else {
        rafRef.current = null;
        scheduleNextFadeWake();
      }
    };
    rafRef.current = requestAnimationFrame(tick);
  };

  // Resize both visible and offscreen canvases (dpr clamped to 2 for silky performance)
  useEffect(() => {
    if (!settledCanvasRef.current) {
      settledCanvasRef.current = document.createElement('canvas');
    }

    const syncSize = () => {
      const canvas = canvasRef.current;
      const off = settledCanvasRef.current;
      if (!canvas || !off) return;
      const dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);
      const w = Math.max(1, window.innerWidth);
      const h = Math.max(1, window.innerHeight);
      dprRef.current = dpr;
      sizeRef.current = { w, h };

      const pw = Math.floor(w * dpr);
      const ph = Math.floor(h * dpr);
      canvas.width = pw;
      canvas.height = ph;
      off.width = pw;
      off.height = ph;

      const now = performance.now();
      rebuildSettledCanvas(now);
      if (strokesRef.current.length > 0) {
        renderFrame(now);
      }
    };

    syncSize();
    window.addEventListener('resize', syncSize);
    return () => {
      window.removeEventListener('resize', syncSize);
    };
  }, []);

  // React to pen toggling ON / OFF
  useEffect(() => {
    const wasActive = prevActiveRef.current;
    prevActiveRef.current = isActive;

    if (wasActive && !isActive) {
      activeStrokeRef.current = null;
      lastMidRef.current = null;
      clearWakeTimer();
      if (strokesRef.current.length > 0) {
        rebuildSettledCanvas(performance.now());
        fadeOutStartedAtRef.current = performance.now();
        startFadeLoop();
      }
    } else if (!wasActive && isActive) {
      // Cancel pending fade-out immediately so strokes stay crisp
      fadeOutStartedAtRef.current = null;
      stopRaf();
      const now = performance.now();
      const hasAnyFading = rebuildSettledCanvas(now);
      renderFrame(now);
      if (hasAnyFading) {
        startFadeLoop();
      } else {
        scheduleNextFadeWake();
      }
    }
  }, [isActive]);

  // Allow Escape key to turn pen mode off
  useEffect(() => {
    if (!isActive) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onDeactivate();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isActive, onDeactivate]);

  // Cleanup timers and animation frames on unmount
  useEffect(() => {
    return () => {
      stopRaf();
      clearWakeTimer();
    };
  }, []);

  // O(1) incremental segment draw — zero full-canvas redraw during pointermove!
  const drawIncrementalSegment = (prev: StrokePoint, curr: StrokePoint, color: string, width: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const midX = (prev.x + curr.x) / 2;
    const midY = (prev.y + curr.y) / 2;
    const dpr = dprRef.current;

    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.globalAlpha = 1;
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    if (lastMidRef.current) {
      ctx.moveTo(lastMidRef.current.x, lastMidRef.current.y);
    } else {
      ctx.moveTo(prev.x, prev.y);
    }
    ctx.quadraticCurveTo(prev.x, prev.y, midX, midY);
    ctx.stroke();
    ctx.restore();

    lastMidRef.current = { x: midX, y: midY };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isActive) return;
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.setPointerCapture(e.pointerId);

    // If a fade-out animation was somehow running while pen is active, commit frame once
    const hasFading = rafRef.current !== null;
    const pt = { x: e.clientX, y: e.clientY };
    const stroke: PenStroke = {
      points: [pt],
      colorHex: selectedColor,
      lineWidth,
      createdAt: performance.now(),
    };
    activeStrokeRef.current = stroke;
    lastMidRef.current = null;
    strokesRef.current.push(stroke);
    setHasStrokesSafe(true);

    if (hasFading) {
      // Keep fading background synced while drawing
      renderFrame(performance.now());
      return;
    }

    const ctx = canvas.getContext('2d');
    if (ctx) {
      const dpr = dprRef.current;
      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.globalAlpha = 1;
      ctx.fillStyle = selectedColor;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, lineWidth / 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const stroke = activeStrokeRef.current;
    if (!stroke || !isActive) return;

    const nativeEvent = e.nativeEvent as PointerEvent;
    const samples =
      typeof nativeEvent.getCoalescedEvents === 'function'
        ? nativeEvent.getCoalescedEvents()
        : [nativeEvent];

    const isBackgroundFading = rafRef.current !== null;

    for (const sample of samples) {
      const prev = stroke.points[stroke.points.length - 1];
      const curr = { x: sample.clientX, y: sample.clientY };
      if (!prev || Math.hypot(curr.x - prev.x, curr.y - prev.y) >= 1.2) {
        stroke.points.push(curr);
        stroke.createdAt = performance.now();
        if (!isBackgroundFading && prev) {
          drawIncrementalSegment(prev, curr, stroke.colorHex, stroke.lineWidth);
        }
      }
    }
  };

  const handlePointerEnd = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const stroke = activeStrokeRef.current;
    if (!stroke) return;
    const canvas = canvasRef.current;
    if (canvas && canvas.hasPointerCapture(e.pointerId)) {
      canvas.releasePointerCapture(e.pointerId);
    }

    const now = performance.now();
    stroke.createdAt = now;
    activeStrokeRef.current = null;
    lastMidRef.current = null;

    // Bake just this finished stroke into settledCanvas in O(1)
    const off = settledCanvasRef.current;
    if (off && rafRef.current === null) {
      const offCtx = off.getContext('2d');
      if (offCtx) {
        const dpr = dprRef.current;
        offCtx.save();
        offCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
        strokeSinglePath(offCtx, stroke, 1);
        stroke.settled = true;
        offCtx.restore();
      }
      renderFrame(now);
    } else {
      renderFrame(now);
    }

    scheduleNextFadeWake();
  };

  const handleClearNow = () => {
    stopRaf();
    clearWakeTimer();
    strokesRef.current = [];
    activeStrokeRef.current = null;
    lastMidRef.current = null;
    fadeOutStartedAtRef.current = null;
    setHasStrokesSafe(false);

    const dpr = dprRef.current;
    const { w, h } = sizeRef.current;
    [canvasRef.current, settledCanvasRef.current].forEach((c) => {
      if (!c) return;
      const ctx = c.getContext('2d');
      if (!ctx) return;
      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      ctx.restore();
    });
  };

  return (
    <>
      <canvas
        ref={canvasRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerEnd}
        onPointerCancel={handlePointerEnd}
        aria-label="Screen annotation drawing layer"
        className={`fixed inset-0 z-40 h-full w-full ${
          isActive ? 'pointer-events-auto cursor-crosshair touch-none' : 'pointer-events-none'
        }`}
      />

      {isActive && (
        <div className="fixed bottom-18 right-5 z-50 flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 shadow-sm">
          <div className="flex items-center gap-1.5 pr-1 border-r border-slate-200">
            {INK_OPTIONS.map((opt) => {
              const selected = selectedColor === opt.hex;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setSelectedColor(opt.hex)}
                  aria-label={opt.label}
                  title={opt.label}
                  className={`h-5 w-5 rounded-full transition-transform cursor-pointer ${opt.swatchClass} ${
                    selected ? 'ring-2 ring-offset-1 ring-slate-900 scale-110' : 'opacity-75 hover:opacity-100'
                  }`}
                />
              );
            })}
          </div>

          <div className="flex items-center gap-1 pr-1 border-r border-slate-200">
            {[
              { size: 2, label: 'Fine', dotClass: 'h-1.5 w-1.5' },
              { size: 3.5, label: 'Medium', dotClass: 'h-2.5 w-2.5' },
              { size: 6, label: 'Bold', dotClass: 'h-3.5 w-3.5' },
            ].map((w) => (
              <button
                key={w.label}
                type="button"
                onClick={() => setLineWidth(w.size)}
                aria-label={`${w.label} pen`}
                title={`${w.label} pen`}
                className={`flex h-6 w-6 items-center justify-center rounded-md cursor-pointer ${
                  lineWidth === w.size ? 'bg-slate-100 text-slate-900' : 'text-slate-500 hover:bg-slate-50'
                }`}
              >
                <span className={`rounded-full bg-slate-800 ${w.dotClass}`} />
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleClearNow}
            disabled={!hasStrokes}
            title="Clear drawings"
            aria-label="Clear drawings"
            className="inline-flex h-6 w-6 items-center justify-center rounded-md text-slate-600 hover:bg-slate-100 hover:text-slate-900 disabled:opacity-35 cursor-pointer"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={onDeactivate}
            title="Turn off pen (fades drawings)"
            aria-label="Turn off pen"
            className="inline-flex h-6 w-6 items-center justify-center rounded-md text-slate-600 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
    </>
  );
};
