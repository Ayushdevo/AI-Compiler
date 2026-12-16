import assert from 'node:assert/strict';
import { test } from 'node:test';
import { compilationPermissions } from '../src/permissions';
import { renderToStaticMarkup } from 'react-dom/server';
import { createElement } from 'react';
import SchemaScreen from '../src/components/SchemaScreen';
import { GOLD_TEMPLATES } from '../src/types';

test('maps generated permissions and never treats string values as grants', () => {
  assert.deepEqual(compilationPermissions({ admin: [
    { entity: 'Invoice', read: true, write: false, update: 'true', delete: null },
    { entity: '' }, null,
  ] }), {
    admin: [{ entity: 'Invoice', icon: 'database', read: true, write: false, update: false, delete: false }],
    member: [], guest: [],
  });
});

test('missing or malformed permissions produce empty role lists', () => {
  for (const value of [undefined, null, {}, { admin: 'bad', guest: [42] }]) {
    assert.deepEqual(compilationPermissions(value), { admin: [], member: [], guest: [] });
  }
});

test('preserves custom grants from generated roles and ignores malformed rows', () => {
  const permissions = compilationPermissions([
    { role: 'reviewer', grants: [{ entity: 'Report', read: true }, { entity: '', write: true }] },
    { role: 'reviewer', grants: [{ entity: 'Summary', write: true }] },
    { role: '', grants: [{ entity: 'ignored', read: true }] },
  ]);
  assert.deepEqual(Object.keys(permissions), ['reviewer']);
  assert.deepEqual(permissions.reviewer.map(row => [row.entity, row.read, row.write]), [
    ['Report', true, false], ['Summary', false, true],
  ]);

  const template = { ...GOLD_TEMPLATES.crm, permissions };
  const html = renderToStaticMarkup(createElement(SchemaScreen, {
    selectedTemplate: template, setTemplate: () => {}, initialSchemaTab: 'auth',
  }));
  assert.match(html, /REVIEWER ROLE/);
  assert.match(html, /Report/);
  assert.doesNotMatch(html, /ADMIN ROLE/);
});
