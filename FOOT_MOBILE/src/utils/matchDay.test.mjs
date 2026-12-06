import assert from 'node:assert/strict';
import { test } from 'node:test';

import { canOfferFinish, countEvents, eventClock, liveMinute, needsPenalties, parsePlayers, playerStats, splitSquad, toEventTime } from './matchDay.ts';

test('match minute becomes minute within the half', () => {
  assert.deepEqual(toEventTime(10, 'first', 45), { minute: 10, added_time: 0 });
  assert.deepEqual(toEventTime(47, 'first', 45), { minute: 45, added_time: 2 });
  assert.deepEqual(toEventTime(60, 'second', 45), { minute: 15, added_time: 0 });
  assert.equal(toEventTime(10, 'second', 45), null);
  assert.equal(toEventTime(80, 'first', 45), null);
  assert.equal(toEventTime(NaN, 'first', 45), null);
});

test('clock shows the match minute again', () => {
  assert.equal(eventClock({ minute: 15, added_time: 0, half: 'second' }, 45), "60'");
  assert.equal(eventClock({ minute: 45, added_time: 2, half: 'first' }, 45), "45+2'");
});

test('only level knockout matches need penalties', () => {
  assert.equal(needsPenalties('final', 1, 1), true);
  assert.equal(needsPenalties('group', 1, 1), false);
  assert.equal(needsPenalties('final', 2, 1), false);
});

test('players typed on one line', () => {
  assert.deepEqual(parsePlayers('أحمد 10، سعيد, Ali B 7'), [{ name: 'أحمد', number: 10 }, { name: 'سعيد' }, { name: 'Ali B', number: 7 }]);
});

test('clock gives the minute within the half', () => {
  const start = '2026-12-05T18:00:00+00:00';
  const at = (min) => Date.parse(start) + min * 60000;
  assert.deepEqual(liveMinute({ status: 'first_half', kicked_off_at: start }, at(11.5)), { half: 'first', minute: 12, added_time: 0 });
  assert.deepEqual(liveMinute({ status: 'second_half', second_half_started_at: start }, at(46.2)), { half: 'second', minute: 45, added_time: 2 });
  assert.equal(liveMinute({ status: 'first_half', kicked_off_at: start }, at(-3)).minute, 1);
  assert.equal(liveMinute({ status: 'halftime' }, at(1)), null);
});

test('substitutions move players between pitch and bench', () => {
  const players = [1, 2, 3].map((id) => ({ id }));
  const sub = (out, into, minute) => ({ type: 'substitution', player: { id: out }, assist_player: { id: into }, minute, half: 'first' });
  const one = splitSquad(players, [sub(1, 3, 5)], [], 2);
  assert.deepEqual(one.pitch.map((p) => p.id), [2, 3]);
  assert.equal(one.subbedOut.has(1), true);
  const back = splitSquad(players, [sub(3, 1, 9), sub(1, 3, 5)], [], 2);
  assert.deepEqual(back.pitch.map((p) => p.id), [1, 2]);
});

test('badges count goals and the worst card', () => {
  const events = [
    { type: 'goal', player: { id: 1 } },
    { type: 'foul', punishment: 'yellow', player: { id: 1 } },
    { type: 'foul', punishment: 'second_yellow', player: { id: 1 } },
  ];
  assert.deepEqual(playerStats(events, 1), { goals: 1, card: 'red' });
});

test('totals count a second yellow as yellow and red', () => {
  const events = [{ type: 'goal' }, { type: 'foul', punishment: 'second_yellow' }, { type: 'foul', punishment: 'none' }, { type: 'substitution' }];
  assert.deepEqual(countEvents(events), { goals: 1, yellow: 1, red: 1, fouls: 2, substitutions: 1 });
});

test('end match is offered only near the end of the final half', () => {
  const start = '2026-12-05T18:00:00+00:00';
  const at = (min) => Date.parse(start) + min * 60000;
  const second = (half) => ({ status: 'second_half', half_duration_minutes: half, second_half_started_at: start });
  assert.equal(canOfferFinish(second(45), at(40)), false);
  assert.equal(canOfferFinish(second(45), at(41)), true);
  assert.equal(canOfferFinish(second(45), at(60)), true);
  // the window follows the configured length
  assert.equal(canOfferFinish(second(20), at(17)), false);
  assert.equal(canOfferFinish(second(20), at(18)), true);
  // an earlier period never offers it, however late
  assert.equal(canOfferFinish({ status: 'first_half', half_duration_minutes: 45, second_half_started_at: start }, at(90)), false);
  assert.equal(canOfferFinish({ status: 'halftime', half_duration_minutes: 45 }, at(90)), false);
  assert.equal(canOfferFinish(second(null), at(90)), false);
  assert.equal(canOfferFinish({ status: 'second_half', half_duration_minutes: 45 }, at(90)), false);
});

test('a paused clock stands still and added time delays the end-match action', () => {
  const start = '2026-12-05T18:00:00+00:00';
  const at = (min) => Date.parse(start) + min * 60000;
  const paused = { status: 'first_half', kicked_off_at: start, clock_paused_at: '2026-12-05T18:10:30+00:00' };
  assert.equal(liveMinute(paused, at(40)).minute, 11);
  const second = { status: 'second_half', half_duration_minutes: 45, second_half_started_at: start };
  assert.equal(canOfferFinish({ ...second, second_half_extra_minutes: 5 }, at(44)), false);
  assert.equal(canOfferFinish({ ...second, second_half_extra_minutes: 5 }, at(46)), true);
  assert.equal(canOfferFinish({ ...second, clock_paused_at: '2026-12-05T18:20:00+00:00' }, at(90)), false);
});
