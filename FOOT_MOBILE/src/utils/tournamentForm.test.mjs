// node --test src/utils/tournamentForm.test.mjs
import assert from 'node:assert/strict';
import test from 'node:test';

import { isDate, tournamentBody } from './tournamentForm.ts';

const base = {
  name: 'Cup', tournament_format: 'groups_knockout', teams_count: '8', teams_per_group: '4', qualify_per_group: '2',
  knockout_teams: '4', start_date: '2027-01-10', end_date: '', location: '', description: '', registration_fee: '',
  max_players_per_team: '', points_for_win: '3', points_for_draw: '1', points_for_loss: '0',
};

test('create derives knockout teams and drops empty fields', () => {
  const body = tournamentBody(base);
  assert.equal(body.knockout_teams, 4);
  assert.equal(body.teams_count, 8);
  assert.ok(!('end_date' in body));
});

test('league sends no group fields', () => {
  const body = tournamentBody({ ...base, tournament_format: 'league' });
  assert.ok(!('teams_per_group' in body) && !('knockout_teams' in body));
});

test('edit sends only changes', () => {
  assert.deepEqual(tournamentBody({ ...base, name: 'New' }, base), { name: 'New' });
});

test('Arabic digits are accepted', () => {
  assert.equal(tournamentBody({ ...base, teams_count: '١٦' }).teams_count, 16);
});

test('impossible dates are rejected', () => {
  assert.ok(isDate('2027-02-28'));
  assert.ok(!isDate('2027-02-30'));
});
