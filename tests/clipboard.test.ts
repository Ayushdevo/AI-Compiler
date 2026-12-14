import assert from 'node:assert/strict';
import { test } from 'node:test';
import { copyArtifact } from '../src/clipboard';

test('copy reports success only after the browser resolves the write', async () => {
  let allow!: () => void;
  let given: string | undefined;
  let outcome: string | undefined;
  const copy = copyArtifact('document text', {
    writeText(text) {
      given = text;
      return new Promise<void>(resolve => { allow = resolve; });
    },
  }).then(result => { outcome = result; });
  assert.equal(given, 'document text');
  assert.equal(outcome, undefined);
  allow();
  await copy;
  assert.equal(outcome, 'copied');
});

test('copy treats unavailable and denied clipboards as distinct failures', async () => {
  assert.equal(await copyArtifact('text'), 'unavailable');
  assert.equal(await copyArtifact('text', {
    writeText: async () => { throw new DOMException('Permission denied', 'NotAllowedError'); },
  }), 'failed');
});
