// node --test src/utils/tournamentStep.test.mjs
import assert from 'node:assert/strict';
import test from 'node:test';

import { barAction, nextStep } from './tournamentStep.ts';

const t = (status, extra = {}) => ({ status, tournament_format: 'groups_knockout', teams_count: 4, ...extra });

test('a tournament is guided from draft to champion', () => {
  assert.equal(nextStep(t('draft')).key, 'openRegistration');
  assert.equal(nextStep(t('open_for_registration')).key, 'addTeams');
  assert.equal(nextStep(t('registration_closed', { stats: { registered_teams: 3 } })).key, 'addTeams');
  assert.equal(nextStep(t('registration_closed', { stats: { registered_teams: 4 } })).key, 'draw');
  const drawn = { stats: { registered_teams: 4 }, draw_confirmed_at: '2027-01-01' };
  assert.equal(nextStep(t('registration_closed', drawn)).key, 'generate');
  assert.equal(nextStep(t('registration_closed', { ...drawn, stats: { registered_teams: 4, fixtures: 6 } })).key, 'start');
  assert.equal(nextStep(t('in_progress', { stats: { fixtures: 6, finished_matches: 2 } })).key, 'play');
  assert.equal(nextStep(t('in_progress', { stats: { fixtures: 6, finished_matches: 6 } })).key, 'knockout');
  assert.equal(nextStep(t('completed')).key, null);
  assert.equal(nextStep(t('cancelled')), null);
});

test('a straight knockout skips the group draw', () => {
  const step = nextStep(t('registration_closed', { tournament_format: 'knockout_only', stats: { registered_teams: 4 } }));
  assert.equal(step.key, 'start');
});

test('the pinned button does the next thing, or leads to it', () => {
  assert.equal(barAction(t('draft'), 0), 'openRegistration');
  assert.equal(barAction(t('open_for_registration', { stats: { registered_teams: 2 } }), 1), null);
  assert.equal(barAction(t('open_for_registration', { stats: { registered_teams: 2 } }), 0), 'continue');
  assert.equal(barAction(t('open_for_registration', { stats: { registered_teams: 4 } }), 1), 'closeRegistration');
  assert.equal(barAction(t('registration_closed', { stats: { registered_teams: 4, fixtures: 6 }, draw_confirmed_at: 'x' }), 2), 'start');
  assert.equal(barAction(t('cancelled'), 0), null);
});
