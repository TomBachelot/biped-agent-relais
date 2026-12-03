import { test } from 'node:test';
import assert from 'node:assert/strict';
import { estFerie, estOuvre, joursOuvres, premierOuvreDuMois } from '../skills/relais/scripts/calendrier.mjs';

test('jours fériés fixes et mobiles (Pâques 2026 le 5 avril)', () => {
  for (const d of ['2026-01-01', '2026-04-06', '2026-05-01', '2026-05-08', '2026-05-14', '2026-05-25', '2026-07-14', '2026-08-15', '2026-11-01', '2026-11-11', '2026-12-25']) {
    assert.equal(estFerie(d), true, d);
  }
  assert.equal(estFerie('2026-04-05'), false);
  assert.equal(estFerie('2026-12-03'), false);
});

test('jour ouvré : ni week-end, ni férié', () => {
  assert.equal(estOuvre('2026-12-03'), true);
  assert.equal(estOuvre('2026-12-05'), false);
  assert.equal(estOuvre('2026-12-25'), false);
});

test('jours ouvrés : week-end et fériés exclus', () => {
  assert.equal(joursOuvres('2026-12-04', '2026-12-07'), 1);
  assert.equal(joursOuvres('2026-12-01', '2026-12-04'), 3);
  assert.equal(joursOuvres('2026-12-03', '2026-12-03'), 0);
  assert.equal(joursOuvres('2026-12-24', '2026-12-28'), 1);
});

test('premier jour ouvré du mois : le 1er janvier ne compte pas', () => {
  assert.equal(premierOuvreDuMois('2027-01-01'), false);
  assert.equal(premierOuvreDuMois('2026-12-01'), true);
  assert.equal(premierOuvreDuMois('2026-12-02'), false);
  assert.equal(premierOuvreDuMois('2026-11-02'), true);
});
