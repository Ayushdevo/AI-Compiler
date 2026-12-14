import React from 'react';
import { Play, Plus } from 'lucide-react';
import type { Screen } from '../types';
import type { CompilationResult } from './CompilerScreen';

interface SidebarProps {
  currentScreen: Screen;
  isCompiling: boolean;
  compilationResult: CompilationResult | null;
  compileError: string | null;
  onNavigate: (screen: Screen) => void;
}

export default function Sidebar({
  currentScreen, isCompiling, compilationResult, compileError, onNavigate,
}: SidebarProps) {
  if (currentScreen === 'compiler' || currentScreen === 'schema' || currentScreen === 'metrics') {
    const asideClass = 'hidden lg:flex w-[282px] flex-col border-r border-[#152538] bg-[#030d19]/90 sticky top-16 h-[calc(100vh-64px)] overflow-y-auto p-6 shrink-0';
    const definition = currentScreen === 'compiler'
      ? { title: 'PIPELINE STATUS', caption: isCompiling
        ? 'Compilation in progress. Stage-by-stage progress is not available.'
        : compileError ? 'Compilation did not finish.' : compilationResult
          ? 'The compiler returned a result. Review its validation output.'
          : 'Waiting for a compilation.' }
      : currentScreen === 'schema'
        ? { title: 'OUTPUT EXPLORER', caption: compilationResult
          ? 'Generated artifacts. Preview and export them here; no code is executed.'
          : 'Reference artifacts. Run a compilation to generate your own output.' }
        : { title: 'LATEST RUN', caption: compilationResult
          ? `Measured metrics for run ${compilationResult.id}.`
          : 'No measured compilation yet.' };

    return (
      <aside className={asideClass}>
        <h3 className="font-label-caps text-[10px] text-[#908fa0] mb-4 tracking-widest font-bold">{definition.title}</h3>
        <p className="text-xs text-[#c7c4d7] leading-relaxed break-words" role="status">{definition.caption}</p>
        {currentScreen !== 'compiler' && compilationResult && (
          <dl className="mt-5 grid gap-3">
            <div className="bg-[#071424] p-3 rounded-xl border border-[#1a2d3e]">
              <dt className="text-xs text-[#908fa0]">Compilation duration</dt>
              <dd className="text-lg text-[#c0c1ff] font-bold">{compilationResult.metrics.inferenceTime}</dd>
            </div>
            <div className="bg-[#071424] p-3 rounded-xl border border-[#1a2d3e]">
              <dt className="text-xs text-[#908fa0]">Tokens used</dt>
              <dd className="text-lg text-[#d4e4fa] font-bold">{compilationResult.metrics.tokensUsed.toLocaleString()}</dd>
            </div>
          </dl>
        )}
        {currentScreen !== 'compiler' && (
          <button type="button" onClick={() => onNavigate('compiler')}
            className="mt-5 text-left text-xs text-[#c0c1ff] hover:underline">Back to compiler</button>
        )}
      </aside>
    );
  }

  if (currentScreen === 'library') {
    return (
      <aside className="hidden lg:flex flex-col w-[282px] border-r border-[#152538] bg-[#030d19]/90 backdrop-blur-md shrink-0 p-6 overscroll-y-auto custom-scrollbar sticky top-16 h-[calc(100vh-64px)] shadow-[4px_0_24px_rgba(0,0,0,0.3)] select-none">
        <div className="space-y-8 flex-grow">
          <div>
            <h3 className="font-label-caps text-[10px] text-[#908fa0] mb-4 tracking-widest font-bold">DATASET WORKBENCH</h3>
            <div className="space-y-4">
              <div className="flex items-start gap-3 bg-[#071424] p-3.5 rounded-xl border border-[#1a2d3e] shadow relative">
                <div className="pt-1.5">
                  <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)] animate-pulse" />
                </div>
                <div>
                  <p className="font-code-sm text-xs text-[#d4e4fa] font-bold">Verified Presets</p>
                  <p className="text-[10px] text-[#908fa0] font-label-caps uppercase mt-0.5">12 COMPLETE</p>
                </div>
              </div>

              <div className="flex items-start gap-3 bg-[#071424] p-3.5 rounded-xl border border-[#1a2d3e] shadow relative">
                <div className="pt-1.5">
                  <div className="w-2.5 h-2.5 rounded-full bg-[#c0c1ff] animate-pulse shadow-[0_0_8px_rgba(192,193,255,0.5)]" />
                </div>
                <div>
                  <p className="font-code-sm text-xs text-[#d4e4fa] font-bold">Stress Tuning</p>
                  <p className="text-[10px] text-[#908fa0] font-label-caps uppercase mt-0.5">ACTIVE BIAS CHECK</p>
                </div>
              </div>

              <div className="flex items-start gap-3 bg-[#071424] p-3.5 rounded-xl border border-[#1a2d3e] shadow relative opacity-50">
                <div className="pt-1.5">
                  <div className="w-2.5 h-2.5 rounded-full bg-[#253344]" />
                </div>
                <div>
                  <p className="font-code-sm text-xs text-[#d4e4fa] font-bold">User Repositories</p>
                  <p className="text-[10px] text-[#908fa0] font-label-caps uppercase mt-0.5">GATED</p>
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-2.5 pt-4 border-t border-[#1a2d3e]">
            <h3 className="font-label-caps text-[10px] text-[#908fa0] mb-4 tracking-widest font-bold">SUITE CONTROLS</h3>
            
            <button className="w-full text-left px-4 py-3 rounded-xl bg-[#071424] border border-[#1e2d3d] flex items-center justify-between group hover:border-[#8083ff]/40 transition-colors cursor-pointer shadow">
              <span className="font-mono text-xs text-[#d4e4fa] font-bold transition-colors group-hover:text-white">Scaffold Factory</span>
              <Plus className="h-4 w-4 text-[#908fa0] group-hover:text-[#c0c1ff] transition-colors" />
            </button>
            
            <button className="w-full text-left px-4 py-3 rounded-xl bg-[#071424] border border-[#1e2d3d] flex items-center justify-between group hover:border-[#8083ff]/40 transition-colors cursor-pointer shadow">
              <span className="font-mono text-xs text-[#d4e4fa] font-bold transition-colors group-hover:text-white">Batch Bench Test</span>
              <Play className="h-3.5 w-3.5 text-[#908fa0] group-hover:text-[#c0c1ff] transition-colors fill-current" />
            </button>
          </div>
        </div>
      </aside>
    );
  }

  return null;
}
