// node --test src/utils/cover.test.mjs
import assert from 'node:assert/strict';
import test from 'node:test';

import { coverFor } from './cover.ts';

test('a tournament keeps its cover, and eighteen in a row are all different', () => {
  assert.deepEqual(coverFor(31), coverFor(31));
  const seen = new Set(Array.from({ length: 18 }, (_, i) => JSON.stringify(coverFor(i + 1))));
  assert.equal(seen.size, 18);
  for (let id = 1; id < 40; id++) assert.notEqual(coverFor(id).scene, coverFor(id + 1).scene);
});
