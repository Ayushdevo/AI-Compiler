import assert from 'node:assert/strict';
import {test} from 'node:test';
import {copyArtifact,copyFromNavigator} from '../src/clipboard.ts';

test('throwing clipboard getters are reported as failure', async () => {
  assert.equal(await copyFromNavigator('hello', {
    get clipboard() { throw new DOMException('Denied','SecurityError'); },
  }), 'failed');
  assert.equal(await copyArtifact('hello', {
    get writeText() { throw new DOMException('Denied','SecurityError'); },
  }), 'failed');
});
