// node --test src/utils/squad.test.mjs
import assert from 'node:assert/strict';
import test from 'node:test';

import { slotProblems } from './squad.ts';

const slot = (key, name, number = '') => ({ key, position: 'defender', name, number });

test('empty slots are ignored; shared names and numbers are caught', () => {
  const found = slotProblems(
    [slot('a', ''), slot('b', '', '4'), slot('c', 'Ali', '10'), slot('d', 'Omar', '7'), slot('e', 'omar'), slot('f', 'Said', '7'), slot('g', 'Karim', 'x')],
    [{ name: 'Hamza', number: 10 }],
  );
  assert.deepEqual(Object.fromEntries(found), { b: 'name', c: 'sameNumber', e: 'sameName', f: 'sameNumber', g: 'number' });
});
