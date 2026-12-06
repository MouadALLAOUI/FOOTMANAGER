// node --test src/utils/groups.test.mjs
import assert from 'node:assert/strict';
import test from 'node:test';

import { GROUP_COLORS, groupColor, potDraw } from './groups.ts';

test('a colour follows the group, not its place in the list', () => {
  assert.equal(groupColor(7, [9, 7, 8]), GROUP_COLORS[0]);
  assert.equal(groupColor(9, [7, 8, 9]), GROUP_COLORS[2]);
  assert.equal(groupColor(1, [7]), undefined);
});

test('each group gets one team of every pot', () => {
  const pots = [[1, 2, 3, 4], [11, 12, 13, 14], [21, 22, 23, 24]];
  for (let run = 0; run < 200; run++) {
    const drawn = potDraw(pots, [5, 6, 7, 8], 3);
    assert.equal(drawn.length, 12);
    for (const group of [5, 6, 7, 8]) {
      const ids = drawn.filter((d) => d.group_id === group).map((d) => d.team_id);
      assert.deepEqual(ids.map((id) => Math.floor(id / 10)).sort(), [0, 1, 2]);
    }
  }
});

test('uneven pots still fill every group without passing its capacity', () => {
  for (let run = 0; run < 200; run++) {
    const drawn = potDraw([[1, 2, 3, 4, 5], [6], [7, 8]], [1, 2], 4);
    assert.equal(drawn.length, 8);
    assert.deepEqual([1, 2].map((g) => drawn.filter((d) => d.group_id === g).length), [4, 4]);
  }
});
