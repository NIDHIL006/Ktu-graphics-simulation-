import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Eye, EyeOff, Pause, PenLine, Play, SkipBack, SkipForward } from 'lucide-react';
import {
  EGSimulationState,
  ModuleId,
  ProjectionMode,
  RightPanelTab,
  SimulationItem,
} from './types/eg';
import {
  getItemsForModule,
  INITIAL_SIMULATION_STATE,
  KTU_FOUR_MODULES,
  LINE_TOGGLES_BY_SIM,
  SIMULATION_ITEMS,
} from './data/ktuSyllabus';
import { getActiveSolutionSummary } from './math/egGeometry';
import { HomeModulesView } from './components/HomeModulesView';
import { Viewport3D } from './components/Viewport3D';
import { DraftingSheet2D } from './components/DraftingSheet2D';
import { StepAnswerPanel } from './components/StepAnswerPanel';
import { ParameterControls } from './components/ParameterControls';
import { ScreenPenOverlay } from './components/ScreenPenOverlay';

export default function App() {
  const [simState, setSimState] = useState<EGSimulationState>(INITIAL_SIMULATION_STATE);
  const [projectionMode, setProjectionMode] = useState<ProjectionMode>('perspective');
  const [rightTab, setRightTab] = useState<RightPanelTab>('sheet');
  const [activeStep, setActiveStep] = useState<number>(4);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [penEnabled, setPenEnabled] = useState<boolean>(false);

  const activeModuleInfo = useMemo(
    () => KTU_FOUR_MODULES.find((m) => m.id === simState.activeModule) ?? KTU_FOUR_MODULES[0],
    [simState.activeModule]
  );

  const activeItem = useMemo(
    () => SIMULATION_ITEMS.find((i) => i.id === simState.activeSimId) ?? SIMULATION_ITEMS[0],
    [simState.activeSimId]
  );

  const moduleItems = useMemo(
    () => getItemsForModule(simState.activeModule),
    [simState.activeModule]
  );

  const solutionSummary = useMemo(() => getActiveSolutionSummary(simState), [simState]);
  const totalSteps = solutionSummary.steps.length;

  useEffect(() => {
    setActiveStep((prev) => Math.min(Math.max(1, prev), totalSteps));
  }, [totalSteps]);

  useEffect(() => {
    if (!isPlaying) return;
    const timer = window.setInterval(() => {
      setActiveStep((prev) => {
        if (prev >= totalSteps) {
          setIsPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, 1350);
    return () => window.clearInterval(timer);
  }, [isPlaying, totalSteps]);

  const handleOpenHome = () => {
    setIsPlaying(false);
    setSimState((s) => ({ ...s, activeScreen: 'home' }));
  };

  const handleOpenModule = (moduleId: ModuleId) => {
    setIsPlaying(false);
    setSimState((s) => ({
      ...s,
      activeScreen: 'module',
      activeModule: moduleId,
    }));
  };

  const handleLaunchSimulation = (item: SimulationItem) => {
    setIsPlaying(false);
    const nextState: EGSimulationState = {
      ...simState,
      activeScreen: 'simulation',
      activeModule: item.moduleId,
      activeSimId: item.id,
      lineVisibility: {},
    };
    const nextTotal = getActiveSolutionSummary(nextState).steps.length;
    setSimState(nextState);
    setActiveStep(nextTotal);
    setRightTab('sheet');
  };

  const activeLineOptions = LINE_TOGGLES_BY_SIM[simState.activeSimId] ?? [];
  const allLinesHidden =
    activeLineOptions.length > 0 &&
    activeLineOptions.every((opt) => simState.lineVisibility[opt.key] === false);

  const handleToggleLine = (key: string) => {
    setSimState((prev) => {
      const currentlyVisible = prev.lineVisibility[key] !== false;
      return {
        ...prev,
        lineVisibility: {
          ...prev.lineVisibility,
          [key]: !currentlyVisible,
        },
      };
    });
  };

  const handleToggleLocusesOnly = () => {
    setSimState((prev) => {
      if (allLinesHidden) {
        return { ...prev, lineVisibility: {} };
      }
      const nextVis: Record<string, boolean> = {};
      activeLineOptions.forEach((opt) => {
        nextVis[opt.key] = false;
      });
      return { ...prev, lineVisibility: nextVis };
    });
  };

  const handleTogglePlay = () => {
    if (isPlaying) {
      setIsPlaying(false);
      return;
    }
    if (activeStep >= totalSteps) setActiveStep(1);
    setIsPlaying(true);
  };

  return (
    <div className="flex h-screen w-full flex-col overflow-hidden bg-slate-50 text-slate-900">
      {/* 3-Zone Top Bar */}
      <header className="relative z-50 flex h-14 shrink-0 items-center justify-between gap-8 border-b border-slate-200 bg-white px-6">
        <a
          href="#home"
          onClick={(e) => {
            e.preventDefault();
            handleOpenHome();
          }}
          className="text-base font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
        >
          KTU EG Studio
        </a>

        <nav className="hidden md:flex items-center gap-6">
          {KTU_FOUR_MODULES.map((mod) => {
            const active = simState.activeScreen !== 'home' && simState.activeModule === mod.id;
            return (
              <button
                key={mod.id}
                type="button"
                onClick={() => handleOpenModule(mod.id)}
                className={`relative py-4 text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  active ? 'text-sky-700 font-semibold' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {mod.shortLabel}
                {active && <span className="absolute right-0 bottom-0 left-0 h-0.5 bg-sky-600" />}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setPenEnabled((v) => !v)}
            aria-label={penEnabled ? 'Turn off screen pen' : 'Turn on screen pen'}
            aria-pressed={penEnabled}
            title={penEnabled ? 'Pen On — Click to turn off & fade drawings' : 'Screen Pen — Draw anywhere (fades after 5 min)'}
            className={`inline-flex h-8 w-8 items-center justify-center rounded-lg border transition-colors shrink-0 cursor-pointer ${
              penEnabled
                ? 'border-sky-600 bg-sky-600 text-white hover:bg-sky-700'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            <PenLine className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={handleOpenHome}
            className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            All 4 Modules
          </button>
        </div>
      </header>

      {/* SCREEN 1: 4-MODULE HOME GRID */}
      {simState.activeScreen === 'home' && (
        <HomeModulesView
          onOpenModule={handleOpenModule}
          onLaunchSimulation={handleLaunchSimulation}
        />
      )}

      {/* SCREEN 2: MODULE OVERVIEW (CONCEPTS & QUESTION-ANSWERS) */}
      {simState.activeScreen === 'module' && (
        <div className="flex-1 overflow-y-auto bg-slate-50 px-6 py-8">
          <div className="mx-auto max-w-4xl space-y-6">
            <div>
              <button
                type="button"
                onClick={handleOpenHome}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>Back to 4 Modules</span>
              </button>
              <div className="mt-3 font-mono text-xs font-semibold text-sky-700">
                {activeModuleInfo.numberLabel}
              </div>
              <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
                {activeModuleInfo.title}
              </h1>
              <p className="mt-1 text-sm text-slate-600">{activeModuleInfo.description}</p>
            </div>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <div className="rounded-xl border border-slate-200 bg-white p-5">
                <h2 className="text-sm font-semibold text-slate-900">Concepts</h2>
                <div className="mt-3 space-y-2">
                  {moduleItems
                    .filter((i) => i.kind === 'concept')
                    .map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleLaunchSimulation(item)}
                        className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-3 text-left hover:border-sky-300 hover:bg-sky-50/60 transition-colors cursor-pointer"
                      >
                        <div className="font-mono text-[11px] font-semibold text-sky-700">
                          {item.code} · {item.topicLabel}
                        </div>
                        <div className="mt-0.5 text-xs font-semibold text-slate-900">
                          {item.title}
                        </div>
                        <p className="mt-1 text-xs text-slate-600">{item.summary}</p>
                      </button>
                    ))}
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-5">
                <h2 className="text-sm font-semibold text-slate-900">Question-Answers</h2>
                {moduleItems.some((i) => i.kind === 'qa') ? (
                  <div className="mt-3 space-y-2">
                    {moduleItems
                      .filter((i) => i.kind === 'qa')
                      .map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => handleLaunchSimulation(item)}
                          className="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-3 text-left hover:border-sky-300 hover:bg-sky-50/60 transition-colors cursor-pointer"
                        >
                          <div className="font-mono text-[11px] font-semibold text-sky-700">
                            {item.code}
                          </div>
                          <div className="mt-0.5 text-xs font-semibold text-slate-900">
                            {item.title}
                          </div>
                        </button>
                      ))}
                  </div>
                ) : (
                  <p className="mt-3 text-xs leading-relaxed text-slate-500">
                    No Question-Answers added to {activeModuleInfo.numberLabel} yet. Share the questions you want to simulate and we will add them here.
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SCREEN 3: ACTIVE SIMULATION WORKBENCH */}
      {simState.activeScreen === 'simulation' && (
        <>
          <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-50 px-6 py-2">
            <div className="flex items-center gap-2.5 text-xs min-w-0">
              <button
                type="button"
                onClick={() => handleOpenModule(simState.activeModule)}
                className="inline-flex items-center gap-1 font-medium text-slate-700 hover:text-slate-900 shrink-0 cursor-pointer"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>{activeModuleInfo.numberLabel}</span>
              </button>
              <span aria-hidden="true" className="text-slate-300">/</span>
              <span className="font-mono font-semibold text-sky-700 shrink-0">
                {activeItem.code}
              </span>
              <span aria-hidden="true" className="text-slate-300">·</span>
              <span className="font-medium text-slate-900 truncate">{activeItem.title}</span>
            </div>

            {/* Quick switcher within active module */}
            <div className="flex items-center gap-2 shrink-0">
              <label htmlFor="sim-switcher" className="text-xs text-slate-500">
                Switch:
              </label>
              <select
                id="sim-switcher"
                value={simState.activeSimId}
                onChange={(e) => {
                  const found = SIMULATION_ITEMS.find((i) => i.id === e.target.value);
                  if (found) handleLaunchSimulation(found);
                }}
                className="max-w-[260px] rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-800"
              >
                {moduleItems.map((it) => (
                  <option key={it.id} value={it.id}>
                    {it.code}: {it.title}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <main className="grid flex-1 min-h-0 grid-cols-1 lg:grid-cols-[55fr_45fr]">
            <section className="relative min-h-[360px] lg:min-h-0 border-b lg:border-b-0 lg:border-r border-slate-200">
              <Viewport3D
                state={simState}
                activeStep={activeStep}
                projectionMode={projectionMode}
                onProjectionModeChange={setProjectionMode}
              />
            </section>

            <section className="flex min-h-0 flex-col bg-white">
              <div className="flex shrink-0 items-center justify-between border-b border-slate-200 bg-slate-50 px-4 py-2">
                <div className="flex items-center gap-1 rounded-lg bg-slate-200/70 p-0.5">
                  {(
                    [
                      { id: 'sheet', label: '2D Projections' },
                      { id: 'notes', label: 'Concept & Steps' },
                      { id: 'params', label: 'Controls' },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setRightTab(tab.id)}
                      className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                        rightTab === tab.id
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setIsPlaying(false);
                      setActiveStep((s) => Math.max(1, s - 1));
                    }}
                    disabled={activeStep <= 1}
                    className="rounded border border-slate-200 bg-white p-1 text-slate-600 hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
                  >
                    <SkipBack className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={handleTogglePlay}
                    className="inline-flex items-center gap-1 rounded border border-sky-600 bg-sky-600 px-2 py-1 text-[11px] font-medium text-white hover:bg-sky-700 cursor-pointer"
                  >
                    {isPlaying ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
                    <span className="font-mono tabular-nums">
                      {activeStep}/{totalSteps}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsPlaying(false);
                      setActiveStep((s) => Math.min(totalSteps, s + 1));
                    }}
                    disabled={activeStep >= totalSteps}
                    className="rounded border border-slate-200 bg-white p-1 text-slate-600 hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
                  >
                    <SkipForward className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {/* Per-Line Visibility Controls (keeps locuses & X-Y visible) */}
              <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-white px-4 py-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="mr-1 text-[11px] font-medium text-slate-500">Lines:</span>
                  {activeLineOptions.map((opt) => {
                    const vis = simState.lineVisibility[opt.key] !== false;
                    return (
                      <button
                        key={opt.key}
                        type="button"
                        onClick={() => handleToggleLine(opt.key)}
                        className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                          vis
                            ? 'border-sky-200 bg-sky-50 text-sky-800 hover:bg-sky-100'
                            : 'border-slate-200 bg-slate-100 text-slate-400 line-through hover:text-slate-600'
                        }`}
                      >
                        {vis ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
                        <span>{opt.label}</span>
                      </button>
                    );
                  })}
                </div>
                <button
                  type="button"
                  onClick={handleToggleLocusesOnly}
                  className={`rounded-md border px-2.5 py-1 text-[11px] font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    allLinesHidden
                      ? 'border-slate-900 bg-slate-900 text-white hover:bg-slate-800'
                      : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {allLinesHidden ? 'Show All Lines' : 'Locuses Only'}
                </button>
              </div>

              <div className="flex-1 min-h-0 overflow-hidden">
                {rightTab === 'sheet' && (
                  <DraftingSheet2D state={simState} activeStep={activeStep} />
                )}
                {rightTab === 'notes' && (
                  <StepAnswerPanel
                    item={activeItem}
                    steps={solutionSummary.steps}
                    metrics={solutionSummary.metrics}
                    activeStep={activeStep}
                    isPlaying={isPlaying}
                    onSelectStep={(st) => {
                      setIsPlaying(false);
                      setActiveStep(st);
                    }}
                    onTogglePlay={handleTogglePlay}
                    onResetSteps={() => {
                      setIsPlaying(false);
                      setActiveStep(1);
                    }}
                  />
                )}
                {rightTab === 'params' && (
                  <ParameterControls state={simState} onUpdateState={setSimState} />
                )}
              </div>
            </section>
          </main>
        </>
      )}

      <button
        type="button"
        onClick={() => setPenEnabled((v) => !v)}
        aria-label={penEnabled ? 'Turn off screen pen' : 'Turn on screen pen'}
        aria-pressed={penEnabled}
        title={penEnabled ? 'Pen On — Click to turn off & fade drawings' : 'Screen Pen — Draw anywhere (fades after 5 min)'}
        className={`fixed bottom-5 right-5 z-50 inline-flex h-11 w-11 items-center justify-center rounded-full border shadow-md transition-colors cursor-pointer ${
          penEnabled
            ? 'border-sky-600 bg-sky-600 text-white hover:bg-sky-700'
            : 'border-slate-200 bg-white text-slate-800 hover:bg-slate-50'
        }`}
      >
        <PenLine className="h-5 w-5" />
      </button>

      <ScreenPenOverlay isActive={penEnabled} onDeactivate={() => setPenEnabled(false)} />
    </div>
  );
}
