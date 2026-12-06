// node --test src/utils/schedule.test.mjs
import assert from 'node:assert/strict';
import test from 'node:test';

import { scheduleText, stripDays, weekLater } from './schedule.ts';

test('the days start at the tournament, never after the day already chosen', () => {
  const first = (chosen, start) => stripDays(chosen, start, new Date(2026, 11, 5)).at(0).getDate();
  assert.equal(first('', null), 5);
  assert.equal(first('', '2026-12-12'), 12);
  assert.equal(first('2026-12-08', '2026-12-12'), 8);
  assert.equal(first('', '2026-11-01'), 5);
  assert.equal(stripDays('', null, new Date(2026, 11, 5)).length, 30);
});

test('matches are listed under their round, and unset times are said', () => {
  const text = scheduleText(
    'كأس',
    [
      { section: 'R1', home: 'A', away: 'B', when: 'Sat 18:00', stadium: 'S' },
      { section: 'R1', home: 'C', away: 'D', when: null },
      { section: 'R2', home: 'A', away: 'C', when: null, stadium: 'S' },
    ],
    'TBD',
  );
  assert.equal(text, 'كأس\n\nR1\nA - B\nSat 18:00 | S\nC - D\nTBD\n\nR2\nA - C\nTBD | S');
});

test('a week later crosses months and years', () => {
  assert.equal(weekLater('2026-12-28'), '2027-01-04');
});
