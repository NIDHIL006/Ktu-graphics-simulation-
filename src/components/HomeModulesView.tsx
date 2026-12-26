import React from 'react';
import { ArrowRight } from 'lucide-react';
import { ModuleId, SimulationItem } from '../types/eg';
import { getItemsForModule, KTU_FOUR_MODULES } from '../data/ktuSyllabus';

interface HomeModulesViewProps {
  onOpenModule: (moduleId: ModuleId) => void;
  onLaunchSimulation: (item: SimulationItem) => void;
}

export const HomeModulesView: React.FC<HomeModulesViewProps> = ({
  onOpenModule,
  onLaunchSimulation,
}) => {
  return (
    <div className="flex-1 overflow-y-auto bg-slate-50 px-6 py-8">
      <div className="mx-auto max-w-6xl space-y-6">
        <div className="max-w-2xl">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 text-balance">
            KTU B.Tech 2024 Scheme · Engineering Graphics Modules
          </h1>
          <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
            Select any module below to explore its Concepts and Question-Answers, or click an item directly to launch its interactive 3D and 2D projection simulation.
          </p>
        </div>

        {/* 4 Module Sections Grid */}
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          {KTU_FOUR_MODULES.map((mod) => {
            const items = getItemsForModule(mod.id);
            const concepts = items.filter((i) => i.kind === 'concept');
            const qas = items.filter((i) => i.kind === 'qa');

            return (
              <section
                key={mod.id}
                className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6"
              >
                <div>
                  <div className="flex items-center justify-between gap-4">
                    <span className="font-mono text-xs font-semibold text-sky-700">
                      {mod.numberLabel}
                    </span>
                    <button
                      type="button"
                      onClick={() => onOpenModule(mod.id)}
                      className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
                    >
                      <span>Open Module</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <h2 className="mt-1.5 text-lg font-semibold text-slate-900">
                    {mod.title}
                  </h2>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">
                    {mod.description}
                  </p>

                  {/* Concepts List */}
                  <div className="mt-5 border-t border-slate-100 pt-4">
                    <h3 className="text-xs font-semibold text-slate-800">Concepts</h3>
                    <div className="mt-2 space-y-1.5">
                      {concepts.map((c) => (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => onLaunchSimulation(c)}
                          className="group flex w-full items-center justify-between rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-2 text-left hover:border-sky-300 hover:bg-sky-50/60 transition-colors cursor-pointer"
                        >
                          <div className="min-w-0 pr-3">
                            <div className="text-xs font-semibold text-slate-900 truncate">
                              {c.code}: {c.title}
                            </div>
                            <div className="mt-0.5 text-[11px] text-slate-500 truncate">
                              {c.topicLabel}
                            </div>
                          </div>
                          <ArrowRight className="h-3.5 w-3.5 shrink-0 text-slate-400 group-hover:text-sky-600" />
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Question-Answers List */}
                  <div className="mt-4 border-t border-slate-100 pt-4">
                    <h3 className="text-xs font-semibold text-slate-800">Question-Answers</h3>
                    {qas.length > 0 ? (
                      <div className="mt-2 space-y-1.5">
                        {qas.map((q) => (
                          <button
                            key={q.id}
                            type="button"
                            onClick={() => onLaunchSimulation(q)}
                            className="group flex w-full items-center justify-between rounded-lg border border-slate-200 bg-white px-3 py-2 text-left hover:border-sky-300 hover:bg-sky-50/60 transition-colors cursor-pointer"
                          >
                            <div className="min-w-0 pr-3">
                              <div className="text-xs font-semibold text-slate-900 truncate">
                                {q.code}: {q.title}
                              </div>
                            </div>
                            <ArrowRight className="h-3.5 w-3.5 shrink-0 text-slate-400 group-hover:text-sky-600" />
                          </button>
                        ))}
                      </div>
                    ) : (
                      <p className="mt-1.5 text-xs text-slate-500">
                        Share your question-answers for {mod.numberLabel} to add their interactive simulations here.
                      </p>
                    )}
                  </div>
                </div>
              </section>
            );
          })}
        </div>
      </div>
    </div>
  );
};
