import assert from 'node:assert/strict';
import { test } from 'node:test';
import { compilerErrorMessage, normalizeCompilationResult } from '../src/App';

test('rejects successful responses without a compilation payload', () => {
  for (const response of [{}, { data: {} }, { data: [] }, { data: { message: 'ok' } }, { data: { ir: {} } }, { data: { pipelineOutputJson: '  ' } }, { data: { pipelineOutputJson: '{}' } }, { data: { pipelineOutputJson: '{bad' } }, { data: { pipelineOutputJson: '42' } }]) {
    assert.equal(normalizeCompilationResult(response), null);
  }
});

test('accepts both backend JSON and structured IR forms', () => {
  assert.equal(normalizeCompilationResult({ data: { pipelineOutputJson: '{"entities":[]}' } })?.pipelineOutputJson, '{"entities":[]}');
  assert.deepEqual(JSON.parse(normalizeCompilationResult({ ir: { entities: [] } })!.pipelineOutputJson), { entities: [] });
  assert.deepEqual(JSON.parse(normalizeCompilationResult({ pipelineOutputJson: '{bad', ir: { entities: [] } })!.pipelineOutputJson), { entities: [] });
  assert.equal(normalizeCompilationResult({ pipelineOutputJson: '{bad', pipeline_output_json: '{"entities":[1]}' })?.pipelineOutputJson, '{"entities":[1]}');
});

test('does not treat string flags as successful validation', () => {
  const result = normalizeCompilationResult({
    pipelineOutputJson: '{"entities":[]}',
    typeSafetyChecked: 'false',
    validation: { valid: 'false' },
  });
  assert.equal(result?.typeSafetyChecked, false);
  assert.equal(result?.validation.valid, false);
  assert.equal(normalizeCompilationResult({ pipelineOutputJson: '{"entities":[]}', typeSafetyChecked: true, validation: { valid: true } })?.validation.valid, true);
});

test('replaces nonfinite and negative API metrics with safe values', () => {
  const result = normalizeCompilationResult({
    pipelineOutputJson: '{"entities":[]}', tokensUsed: 'NaN',
    metrics: { durationMs: 'Infinity', tokensUsed: -4, llmCalls: 'invalid' },
    stageTimings: { validation: { durationMs: -20 } },
  });
  assert.equal(result?.tokensUsed, 0);
  assert.equal(result?.metrics.durationMs, 0);
  assert.equal(result?.metrics.tokensUsed, 0);
  assert.equal(result?.metrics.llmCalls, 1);
  assert.equal(result?.stageTimings.validation.durationMs, 0);
  assert.equal(result?.inferenceTime, '0ms');
});

test('keeps only displayable text in model-provided lists', () => {
  const result = normalizeCompilationResult({
    pipelineOutputJson: '{"entities":[]}',
    optimizationFlags: ['cache', { label: 'bad' }, null],
    validation: { valid: false, errors: ['missing schema', { message: 'bad' }], warnings: [1, 'slow'] },
  });
  assert.deepEqual(result?.optimizationFlags, ['cache']);
  assert.deepEqual(result?.validation.errors, ['missing schema']);
  assert.deepEqual(result?.validation.warnings, ['slow']);
});

test('falls back when model metadata is not displayable text', () => {
  const result = normalizeCompilationResult({
    pipelineOutputJson: '{"entities":[]}', id: { bad: true },
    name: { bad: true }, complexity: ['bad'], prompt: { bad: true },
    repairLog: { bad: true }, uiSchemaCode: { bad: true },
  });
  assert.equal(result?.name, 'Untitled Compilation');
  assert.equal(result?.complexity, 'UNKNOWN');
  assert.equal(result?.prompt, '');
  assert.equal(result?.repairLog, 'No repair information returned.');
  assert.equal(result?.uiSchemaCode, '');
  assert.match(result?.id ?? '', /^run_\d+$/);
});

test('structured values and whitespace cannot masquerade as call counts', () => {
  for (const llmCalls of [[9], [], {}, '  ']) {
    const result = normalizeCompilationResult({ir: {entities: []}, metrics: {llmCalls}});
    assert.equal(result?.metrics.llmCalls, 1);
  }
});

test('invalid pipeline output does not shadow the valid IR alias', () => {
  for (const pipelineOutput of ['', [], {}]) {
    const result = normalizeCompilationResult({pipelineOutput, ir: {entities: ['book']}});
    assert.deepEqual(JSON.parse(result!.pipelineOutputJson), {entities: ['book']});
  }
});

test('an explicit failed response cannot populate a completed run', () => {
  assert.equal(normalizeCompilationResult({success: false, data: {ir: {entities: []}}}), null);
});

test('compiler and metrics views agree on durations across API spellings', () => {
  for (const fields of [{metrics: {duration_ms: 84}}, {durationMs: 84}]) {
    const result = normalizeCompilationResult({ir: {version: 1}, ...fields});
    assert.equal(result?.inferenceTime, '84ms');
    assert.equal(result?.metrics.inferenceTime, '84ms');
    assert.equal(result?.metrics.durationMs, 84);
  }
});

test('snake-case pipeline timing fields retain their measurements', () => {
  const result = normalizeCompilationResult({ir: {version: 1}, stage_timings: {
    intent_extraction: {duration_ms: 21}, system_design: {duration_ms: 33},
    code_emission: {duration_ms: 45}, validation: {duration_ms: 6},
  }});
  assert.deepEqual(Object.values(result!.stageTimings).map(stage => stage.durationMs), [21, 33, 45, 6]);
});

test('blank model identifiers use the unavailable marker', () => {
  assert.equal(normalizeCompilationResult({ir: {version: 1}, model: '   '})?.model, '—');
});

test('API metrics only accept decimal numeric strings', () => {
  for (const llmCalls of ['0x10', '0b10', '0o11']) {
    assert.equal(normalizeCompilationResult({ir: {version: 1}, metrics: {llmCalls}})?.metrics.llmCalls, 1);
  }
  assert.equal(normalizeCompilationResult({ir: {version: 1}, durationMs: ' 1.25e2 '})?.metrics.durationMs, 125);
});

test('omits empty optimization flags', () => {
  const result = normalizeCompilationResult({ir: {version: 1}, optimizationFlags: ['', '  ', 'cache']});
  assert.deepEqual(result?.optimizationFlags, ['cache']);
});

test('token counts are consistent across screens and must be whole safe integers', () => {
  const result = normalizeCompilationResult({ir: {version: 1}, tokensUsed: 22,
    metrics: {tokensUsed: 33, llmCalls: 1.5}});
  assert.equal(result?.tokensUsed, 33);
  assert.equal(result?.metrics.tokensUsed, 33);
  assert.equal(result?.metrics.llmCalls, 1);
  assert.equal(normalizeCompilationResult({ir: {version: 1}, tokensUsed: 1e20})?.tokensUsed, 0);
});

test('compiler accepts mixed casing within a stage measurement', () => {
  const result = normalizeCompilationResult({ir: {version: 1}, stage_timings: {
    intent_extraction: {durationMs: 21}, system_design: {durationMs: 33},
    code_emission: {durationMs: 45}, validation: {durationMs: 6},
  }});
  assert.deepEqual(Object.values(result!.stageTimings).map(stage => stage.durationMs), [21, 33, 45, 6]);
});

test('compiler errors keep readable server text and fall back safely for JSON null', () => {
  assert.equal(compilerErrorMessage(null, 502), 'Compiler request failed with HTTP 502.');
  assert.equal(compilerErrorMessage({error: {}, message: ' Service unavailable '}, 503), 'Service unavailable');
  assert.equal(compilerErrorMessage({success: false, error: 'No capacity'}), 'No capacity');
  assert.equal(compilerErrorMessage({error: []}), 'Compiler returned no usable compilation result.');
});

test('a success flag cannot hide validation errors', () => {
  const result = normalizeCompilationResult({ir: {version: 1},
    validation: {valid: true, errors: ['missing entity'], warnings: ['review index']}});
  assert.equal(result?.validation.valid, false);
  assert.deepEqual(result?.validation.errors, ['missing entity']);
  assert.equal(normalizeCompilationResult({ir: {version: 1},
    validation: {valid: true, warnings: ['review index']}})?.validation.valid, true);
});
