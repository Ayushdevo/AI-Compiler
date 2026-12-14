import assert from 'node:assert/strict';
import { test } from 'node:test';
import { renderToStaticMarkup } from 'react-dom/server';
import Sidebar from '../src/components/Sidebar';
import { normalizeCompilationResult } from '../src/App';

const run = normalizeCompilationResult({
  ir: { version: 1 },
  id: 'run_measured',
  metrics: { durationMs: 84, tokensUsed: 125, llmCalls: 3 },
})!;

test('compiler sidebar distinguishes waiting, queued work and a completed response', () => {
  const before = renderToStaticMarkup(<Sidebar currentScreen="compiler" isCompiling={false}
    compilationResult={null} compileError={null} onNavigate={() => {}} />);
  assert.match(before, /Waiting for a compilation/);
  assert.doesNotMatch(before, /AUTO-REPAIR ON|2 logical inconsistencies/);
  const waiting = renderToStaticMarkup(<Sidebar currentScreen="compiler" isCompiling={true}
    compilationResult={null} compileError={null} onNavigate={() => {}} />);
  assert.match(waiting, /Stage-by-stage progress is not available/);
  assert.doesNotMatch(waiting, /COMPILING…/);
  const done = renderToStaticMarkup(<Sidebar currentScreen="compiler" isCompiling={false}
    compilationResult={run} compileError={null} onNavigate={() => {}} />);
  assert.match(done, /Review its validation output/);
  const failed = renderToStaticMarkup(<Sidebar currentScreen="compiler" isCompiling={false}
    compilationResult={null} compileError="Request failed" onNavigate={() => {}} />);
  assert.match(failed, /Compilation did not finish/);
});

test('metrics and the explorer distinguish measured runs from reference examples', () => {
  const empty = renderToStaticMarkup(<Sidebar currentScreen="metrics" isCompiling={false}
    compilationResult={null} compileError={null} onNavigate={() => {}} />);
  const explorer = renderToStaticMarkup(<Sidebar currentScreen="schema" isCompiling={false}
    compilationResult={null} compileError={null} onNavigate={() => {}} />);
  assert.match(empty, /No measured compilation yet/);
  assert.doesNotMatch(empty, /98\.2%|14ms|Shard_Live_L4|72%/);
  assert.match(explorer, /Reference artifacts/);
  assert.doesNotMatch(explorer, /EXECUTION READY|EXPORT RUNTIME/);
  const measured = renderToStaticMarkup(<Sidebar currentScreen="metrics" isCompiling={false}
    compilationResult={run} compileError={null} onNavigate={() => {}} />);
  assert.match(measured, /run_measured/);
  assert.match(measured, /84ms/);
  assert.match(measured, /125/);
});
