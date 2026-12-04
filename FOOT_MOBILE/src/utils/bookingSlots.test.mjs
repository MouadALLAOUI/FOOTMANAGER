// Run: node --test src/utils/bookingSlots.test.mjs
import assert from 'node:assert/strict';
import test from 'node:test';

import { bookableStarts, endOf, reservations } from './bookingSlots.ts';

const slot = (start, end, status = 'available', extra = {}) => ({ start, end, status, ...extra });
const now = new Date(2026, 0, 4, 17, 30);

test('end is exactly 60 minutes later', () => {
  assert.equal(endOf('18:00'), '19:00');
  assert.equal(endOf('09:30'), '10:30');
});

test('only free hours that have not begun are offered', () => {
  const slots = [slot('17:00', '18:00'), slot('18:00', '19:00'), slot('19:00', '20:00', 'booked'), slot('20:00', '21:00', 'closed')];
  assert.deepEqual(bookableStarts(slots, '2026-01-04', now), ['18:00']);
  assert.deepEqual(bookableStarts(slots, '2026-01-05', now), ['17:00', '18:00']);
  assert.deepEqual(bookableStarts(slots, '2026-01-03', now), []);
});

test('half-hour grids need two free halves; midnight is not offered', () => {
  const slots = [slot('18:00', '18:30'), slot('18:30', '19:00'), slot('19:00', '19:30'), slot('19:30', '20:00', 'booked'), slot('23:00', '24:00')];
  assert.deepEqual(bookableStarts(slots, '2026-01-05', now), ['18:00', '18:30']);
});

test('reservations never carry personal names, skip private ones, and merge a long one', () => {
  const booked = (start, end, booking) =>
    slot(start, end, 'booked', {
      booking: { manager: { name: 'PERSON' }, guest_name: 'GUEST', ...booking },
      unavailability_reason: 'محجوز: GUEST',
    });
  const out = reservations([
    booked('15:00', '16:00', { team: { name: 'Team A' } }),
    booked('16:00', '17:00', { team: { name: 'Team A' } }),
    booked('18:00', '19:00', { team: null }),
    booked('20:00', '21:00', { booking_type: 'private', team: { name: 'Secret' } }),
  ]);
  assert.deepEqual(out, [
    { start: '15:00', end: '17:00', team: 'Team A' },
    { start: '18:00', end: '19:00', team: null },
  ]);
  assert.ok(!JSON.stringify(out).match(/PERSON|GUEST|Secret/));
});
