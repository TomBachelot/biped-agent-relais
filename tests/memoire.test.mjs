import { test } from 'node:test';
import assert from 'node:assert/strict';
import { lireNote, lireNotes, joursOuvres } from '../skills/relais/scripts/memoire.mjs';

test('note de proposition : date, événement, action, brouillon, texte', () => {
  const e = lireNote('[Relais] 2026-12-02 · proposé · Mail · brouillon r-8f2 · texte : Bonjour · à bientôt');
  assert.deepEqual(e, { date: '2026-12-02', evenement: 'proposé', action: 'Mail', brouillon: 'r-8f2', texte: 'Bonjour · à bientôt' });
});

test('note de créneau et de report', () => {
  assert.deepEqual(lireNote('[Relais] 2026-12-02 · proposé · Appel · créneau 2026-12-04 evt-1'), {
    date: '2026-12-02', evenement: 'proposé', action: 'Appel', creneau: '2026-12-04', idAgenda: 'evt-1',
  });
  assert.equal(lireNote('[Relais] 2026-12-03 · reporté · Appel · au 2026-12-10').au, '2026-12-10');
});

test('lien du brouillon et de l\'événement gardés dans la note', () => {
  assert.equal(lireNote('[Relais] 2026-12-02 · proposé · Mail · brouillon r-1 https://mail.exemple/b/1').lien, 'https://mail.exemple/b/1');
  const e = lireNote('[Relais] 2026-12-02 · proposé · Appel · créneau 2026-12-04 evt-1 https://agenda.exemple/e/1');
  assert.equal(e.idAgenda, 'evt-1');
  assert.equal(e.lien, 'https://agenda.exemple/e/1');
});

test('note libre ou d\'un autre format : ignorée', () => {
  assert.equal(lireNote('[Relais] Pierre : il revient en mai'), null);
  assert.equal(lireNote('Appel avec le client'), null);
  assert.equal(lireNote('[Relais] 2026-12-02 · bizarre · Mail'), null);
});

test('proposition sans geste : en cours', () => {
  const { enCours } = lireNotes(['[Relais] 2026-12-02 · proposé · Mail · brouillon r-1']);
  assert.equal(enCours.action, 'Mail');
  assert.equal(enCours.brouillon, 'r-1');
});

test('envoyé, modifié, fait, refusé ou obsolète : plus en cours', () => {
  for (const ev of ['envoyé', 'modifié', 'fait', 'refusé', 'obsolète']) {
    const { enCours } = lireNotes(['[Relais] 2026-12-02 · proposé · Mail', `[Relais] 2026-12-03 · ${ev} · Mail`]);
    assert.equal(enCours, null, ev);
  }
});

test('report : la proposition reste en cours avec sa nouvelle date', () => {
  const { enCours } = lireNotes(['[Relais] 2026-12-02 · proposé · Appel', '[Relais] 2026-12-03 · reporté · Appel · au 2026-12-10']);
  assert.equal(enCours.reporteAu, '2026-12-10');
});

test('refus comptés par action, dans le désordre', () => {
  const { refusParAction } = lireNotes([
    '[Relais] 2026-11-20 · refusé · Mail',
    '[Relais] 2026-10-01 · proposé · Mail',
    '[Relais] 2026-10-02 · refusé · Mail',
    '[Relais] 2026-11-25 · refusé · Appel',
  ]);
  assert.deepEqual(refusParAction, { Mail: 2, Appel: 1 });
});

test('aucune note : rien en cours, aucun refus', () => {
  assert.deepEqual(lireNotes(), { evenements: [], enCours: null, refusParAction: {} });
});

test('jours ouvrés : week-end exclu', () => {
  assert.equal(joursOuvres('2026-12-04', '2026-12-07'), 1);
  assert.equal(joursOuvres('2026-12-01', '2026-12-04'), 3);
  assert.equal(joursOuvres('2026-12-03', '2026-12-03'), 0);
});
