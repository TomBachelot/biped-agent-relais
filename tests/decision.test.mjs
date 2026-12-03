import { test } from 'node:test';
import assert from 'node:assert/strict';
import { decider, passage, estGros } from '../skills/relais/scripts/decision.mjs';

const base = { id: 'C1', debut: '2026-09-01', fin: '2026-09-12', montant: 500 };

test('gros client : montant du dernier challenge, sinon cumul 12 mois', () => {
  assert.equal(estGros({ montant: 1000 }), true);
  assert.equal(estGros({ montant: 999 }), false);
  assert.equal(estGros({ montant12mois: 1200 }), true);
  assert.equal(estGros({}), false);
});

test('fin du challenge sans rendez-vous : bilan pour Hugues', () => {
  const r = decider(base, '2026-09-15');
  assert.equal(r.action, 'RDV visio');
  assert.equal(r.pour, 'Hugues');
  assert.equal(r.dateLimite, '2026-10-01');
});

test('bilan physique pour un gros client en Pays de la Loire', () => {
  const r = decider({ ...base, montant: 1500, paysDeLaLoire: true }, '2026-09-15');
  assert.equal(r.action, 'RDV physique');
});

test('bilan jamais fait après J+30 : toujours proposé, en retard et urgent', () => {
  const r = decider({ ...base, echanges: ['2026-10-01'] }, '2026-10-15');
  assert.equal(r.action, 'RDV visio');
  assert.equal(r.pour, 'Hugues');
  assert.equal(r.urgent, true);
  assert.match(r.jalon, /bilan en retard/);
});

test('bilan : plus proposé à partir de J+120, le rendez-vous de suivi prend le relais', () => {
  const r = decider({ ...base, echanges: ['2026-12-20'] }, '2026-12-30');
  assert.match(r.jalon, /J\+120/);
});

test('proposition de bilan sans réponse : appel 10 jours après', () => {
  const c = { ...base, relances: [{ date: '2026-09-14', type: 'Mail', repondue: false }] };
  assert.equal(decider(c, '2026-09-20').action, 'Attente');
  assert.equal(decider(c, '2026-09-24').action, 'Appel');
});

test('le client a répondu sans fixer de rendez-vous : le bilan est reproposé', () => {
  const c = { ...base, relances: [{ date: '2026-09-14', type: 'Mail', repondue: true }], echanges: ['2026-09-16'] };
  assert.equal(decider(c, '2026-09-20').action, 'RDV visio');
});

test('bilan fait puis 60 jours sans échange : appel si gros client, sinon mail', () => {
  const c = { ...base, rendezVous: ['2026-09-20'] };
  assert.equal(decider(c, '2026-11-18').action, 'Aucune');
  assert.equal(decider(c, '2026-11-19').action, 'Mail');
  assert.equal(decider({ ...c, montant: 2000 }, '2026-11-19').action, 'Appel');
});

test('J+120 sans rendez-vous : Hugues, rendez-vous si gros sinon appel', () => {
  const echanges = ['2026-12-20'];
  assert.equal(decider({ ...base, echanges }, '2026-12-30').action, 'Appel');
  const r = decider({ ...base, echanges, montant: 3000, paysDeLaLoire: true }, '2026-12-30');
  assert.equal(r.action, 'RDV physique');
  assert.equal(r.pour, 'Hugues');
});

test('J+213 : proposer le prochain challenge', () => {
  const c = { ...base, echanges: ['2027-03-20'], rendezVous: ['2026-12-01'] };
  const r = decider(c, '2027-04-02');
  assert.equal(r.action, 'Mail');
  assert.match(r.jalon, /J\+213/);
});

test('J+395 : reconquête', () => {
  const c = { ...base, relances: [{ date: '2027-04-05', repondue: true }], echanges: ['2027-09-01'] };
  assert.equal(decider(c, '2027-10-01').action, 'Reconquête');
});

test('prochain challenge prévu : au vert', () => {
  const r = decider({ ...base, prochainChallenge: '2027-03-01' }, '2026-11-01');
  assert.equal(r.action, 'Aucune');
  assert.equal(r.aFaire, false);
});

test('le client a demandé d\'attendre : rien avant la date', () => {
  const r = decider({ ...base, attente: '2027-05-01' }, '2026-11-01');
  assert.equal(r.action, 'Attente');
  assert.equal(r.dateLimite, '2027-05-01');
});

test('promesse non tenue : à faire en premier', () => {
  const r = decider({ ...base, promesse: { quoi: 'devis' } }, '2026-11-01');
  assert.equal(r.action, 'Promesse');
  assert.equal(r.urgent, true);
});

test('escalade : mail sans réponse 10 jours → appel → décideur', () => {
  const mail = { ...base, relances: [{ date: '2026-10-02', type: 'Mail', repondue: false }] };
  assert.equal(decider(mail, '2026-10-08').action, 'Attente');
  assert.equal(decider(mail, '2026-10-12').action, 'Appel');
  const appel = { ...base, relances: [...mail.relances, { date: '2026-10-12', type: 'Appel', repondue: false }] };
  assert.equal(decider(appel, '2026-10-22').action, 'Décideur');
});

test('après le décideur sans réponse : rien jusqu\'au prochain jalon', () => {
  const c = { ...base, relances: [{ date: '2026-10-25', type: 'Décideur', repondue: false }] };
  assert.equal(decider(c, '2026-11-10').action, 'Aucune');
});

test('3 refus du même type : action suivante', () => {
  const r = decider({ ...base, rendezVous: ['2026-09-20'], refusParAction: { Mail: 3 } }, '2026-11-19');
  assert.equal(r.action, 'Appel');
});

test('3 refus sans action suivante : à voir avec Hugues', () => {
  const r = decider({ ...base, refusParAction: { 'RDV visio': 3 } }, '2026-09-15');
  assert.equal(r.action, 'Aucune');
  assert.equal(r.pour, 'Hugues');
});

test('refus clair : urgent', () => {
  const r = decider({ ...base, refus: { date: '2026-10-01' } }, '2026-10-02');
  assert.equal(r.urgent, true);
});

test('passage : 5 clients au maximum, classés par note × montant', () => {
  const clients = [
    { ...base, id: 'A', montant: 200 },
    { ...base, id: 'B', montant: 5000 },
    { ...base, id: 'C', montant: 300, refus: { date: '2026-11-01' } },
    { ...base, id: 'D', montant: 800 },
    { ...base, id: 'E', montant: 900 },
    { ...base, id: 'F', montant: 400 },
    { ...base, id: 'G', prochainChallenge: '2027-01-10' },
  ];
  const { jour, tous } = passage(clients, '2026-11-15');
  assert.equal(tous.length, 7);
  assert.deepEqual(jour.map((r) => r.id), ['B', 'E', 'D', 'C', 'F']);
});

test('passage : un urgent passe avant un client plus gros mais pas urgent', () => {
  const clients = [
    { ...base, id: 'X', montant: 10000 },
    { ...base, id: 'Y', montant: 200, refus: { date: '2026-09-14' } },
  ];
  const { jour } = passage(clients, '2026-09-15');
  assert.deepEqual(jour.map((r) => r.id), ['Y', 'X']);
});

test('passage : jour calme, liste vide', () => {
  const { jour } = passage([{ ...base, prochainChallenge: '2027-01-10' }], '2026-11-15');
  assert.equal(jour.length, 0);
});
