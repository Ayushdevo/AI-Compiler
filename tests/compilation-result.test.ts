import assert from 'node:assert/strict';
import { test } from 'node:test';
import { normalizeCompilationResult } from '../src/App';

test('rejects successful responses without a compilation payload', () => {
  for (const response of [{}, { data: {} }, { data: [] }, { data: { message: 'ok' } }, { data: { ir: {} } }, { data: { pipelineOutputJson: '  ' } }, { data: { pipelineOutputJson: '{bad' } }, { data: { pipelineOutputJson: '42' } }]) {
    assert.equal(normalizeCompilationResult(response), null);
  }
});

test('accepts both backend JSON and structured IR forms', () => {
  assert.equal(normalizeCompilationResult({ data: { pipelineOutputJson: '{"entities":[]}' } })?.pipelineOutputJson, '{"entities":[]}');
  assert.deepEqual(JSON.parse(normalizeCompilationResult({ ir: { entities: [] } })!.pipelineOutputJson), { entities: [] });
  assert.deepEqual(JSON.parse(normalizeCompilationResult({ pipelineOutputJson: '{bad', ir: { entities: [] } })!.pipelineOutputJson), { entities: [] });
});

test('does not treat string flags as successful validation', () => {
  const result = normalizeCompilationResult({
    pipelineOutputJson: '{"entities":[]}',
    typeSafetyChecked: 'false',
    validation: { valid: 'false' },
  });
  assert.equal(result?.typeSafetyChecked, false);
  assert.equal(result?.validation.valid, false);
  assert.equal(normalizeCompilationResult({ pipelineOutputJson: '{}', typeSafetyChecked: true, validation: { valid: true } })?.validation.valid, true);
});
