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

test('J+120 : appel de suivi fait, plus reproposé', () => {
  const c = { ...base, echanges: ['2026-12-20'], relances: [{ date: '2027-01-02', type: 'Appel', repondue: true }] };
  assert.equal(decider(c, '2027-01-05').action, 'Aucune');
});

test('refus clair : reconquête une fois, puis fin du suivi', () => {
  const c = { ...base, refus: { date: '2026-10-01' }, relances: [{ date: '2026-10-03', type: 'Appel', repondue: true }] };
  const r = decider(c, '2026-10-10');
  assert.equal(r.action, 'Aucune');
  assert.equal(r.finSuivi, true);
  assert.equal(r.aFaire, false);
});

test('J+395 : reconquête faite, puis fin du suivi', () => {
  const c = { ...base, relances: [{ date: '2027-10-01', type: 'Mail', repondue: true }] };
  const r = decider(c, '2027-10-20');
  assert.equal(r.action, 'Aucune');
  assert.equal(r.finSuivi, true);
  assert.equal(r.revue, null);
});

test('J+395 : reconquête sans réponse, escalade puis fin du suivi', () => {
  const c = { ...base, relances: [{ date: '2027-10-01', type: 'Mail', repondue: false }] };
  assert.equal(decider(c, '2027-10-12').action, 'Appel');
  const fin = { ...base, relances: [{ date: '2027-10-01', type: 'Décideur', repondue: false }] };
  assert.equal(decider(fin, '2027-10-20').finSuivi, true);
});

test('bilan décliné clairement : plus reproposé', () => {
  const c = { ...base, relances: [{ date: '2026-09-14', type: 'Mail', repondue: true }], echanges: ['2026-09-16'], bilanDecline: { date: '2026-09-16' } };
  assert.equal(decider(c, '2026-09-20').action, 'Aucune');
});

test('rendez-vous fixé mais pas encore passé : attente jusqu\'à sa date', () => {
  const c = { ...base, relances: [{ date: '2026-09-14', type: 'Mail', repondue: true }], echanges: ['2026-09-15'], rdvPrevu: '2026-09-25' };
  const r = decider(c, '2026-09-17');
  assert.equal(r.action, 'Attente');
  assert.equal(r.dateLimite, '2026-09-25');
});

test('refus clair : la relance du jour du refus ne compte pas comme reconquête', () => {
  const c = { ...base, refus: { date: '2026-10-01' }, relances: [{ date: '2026-10-01', type: 'Mail', repondue: true }] };
  assert.equal(decider(c, '2026-10-02').action, 'Reconquête');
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
  const r = decider(c, '2026-12-26');
  assert.equal(r.action, 'Aucune');
  assert.equal(r.revue, '2026-12-30');
});

test('J+213 : une relance en cours ne fait pas sauter la proposition du prochain challenge', () => {
  const c = { ...base, rendezVous: ['2026-12-01'], relances: [{ date: '2027-03-25', type: 'Mail', repondue: false }] };
  const r = decider(c, '2027-04-05');
  assert.equal(r.action, 'Mail');
  assert.match(r.jalon, /J\+213/);
});

test('« pas maintenant » au bilan : attente 30 jours, reproposé une fois', () => {
  const c = { ...base, relances: [{ date: '2026-09-14', type: 'Mail', repondue: true }], echanges: ['2026-09-16'], bilanReporte: ['2026-09-16'] };
  const r = decider(c, '2026-09-20');
  assert.equal(r.action, 'Attente');
  assert.equal(r.dateLimite, '2026-10-16');
  assert.equal(decider(c, '2026-10-16').action, 'RDV visio');
  const deux = { ...c, echanges: ['2026-09-16', '2026-10-16'], bilanReporte: ['2026-09-16', '2026-10-16'] };
  assert.equal(decider(deux, '2026-10-20').action, 'Aucune');
});

test('« pas maintenant » qui dépasse J+120 : le rendez-vous de suivi prend le relais', () => {
  const c = { ...base, echanges: ['2026-12-15'], bilanReporte: ['2026-12-15'] };
  assert.equal(decider(c, '2026-12-30').action, 'Attente');
  const r = decider(c, '2027-01-14');
  assert.equal(r.action, 'Appel');
  assert.match(r.jalon, /J\+120/);
});

const refus = (action, n) => Array.from({ length: n }, (_, i) => `[Relais] 2026-09-1${i} · refusé · ${action}`);

test('3 refus du même type : action suivante', () => {
  const r = decider({ ...base, rendezVous: ['2026-09-20'], notesRelais: refus('Mail', 3) }, '2026-11-19');
  assert.equal(r.action, 'Appel');
});

test('2 refus seulement : même action', () => {
  const r = decider({ ...base, rendezVous: ['2026-09-20'], notesRelais: refus('Mail', 2) }, '2026-11-19');
  assert.equal(r.action, 'Mail');
});

test('3 refus sans action suivante : à voir avec Hugues', () => {
  const r = decider({ ...base, notesRelais: refus('RDV visio', 3) }, '2026-09-15');
  assert.equal(r.action, 'Aucune');
  assert.equal(r.pour, 'Hugues');
});

test('promesse avec échéance future : pas encore due', () => {
  const r = decider({ ...base, promesse: { quoi: 'devis', echeance: '2026-09-20', qui: 'Hugues' } }, '2026-09-15');
  assert.notEqual(r.action, 'Promesse');
});

test('promesse échue : pour la personne qui a promis, date prévue', () => {
  const r = decider({ ...base, promesse: { quoi: 'devis', echeance: '2026-09-20', qui: 'Hugues' } }, '2026-09-22');
  assert.equal(r.action, 'Promesse');
  assert.equal(r.pour, 'Hugues');
  assert.equal(r.dateLimite, '2026-09-20');
});

test('client au vert : date de revue = prochain jalon', () => {
  const r = decider({ ...base, rendezVous: ['2026-09-20'] }, '2026-10-01');
  assert.equal(r.action, 'Aucune');
  assert.equal(r.revue, '2026-11-19');
});

test('prochain challenge prévu : revue à sa date', () => {
  assert.equal(decider({ ...base, prochainChallenge: '2027-03-01' }, '2026-11-01').revue, '2027-03-01');
});

test('proposition en cours : rappel, pas de nouvelle proposition', () => {
  const c = { ...base, notesRelais: ['[Relais] 2026-09-14 · proposé · RDV visio · brouillon r-1'] };
  const r = decider(c, '2026-09-15');
  assert.equal(r.action, 'RDV visio');
  assert.equal(r.enCours.brouillon, 'r-1');
  assert.equal(r.oublie, false);
});

test('proposition sans geste depuis 3 jours ouvrés : urgente', () => {
  const c = { ...base, notesRelais: ['[Relais] 2026-09-14 · proposé · RDV visio · brouillon r-1'] };
  assert.equal(decider(c, '2026-09-16').oublie, false);
  const r = decider(c, '2026-09-17');
  assert.equal(r.oublie, true);
  assert.equal(r.urgent, true);
});

test('proposition reportée : attente jusqu\'à la nouvelle date, puis rappel', () => {
  const c = {
    ...base,
    notesRelais: [
      '[Relais] 2026-09-14 · proposé · RDV visio · brouillon r-1',
      '[Relais] 2026-09-15 · reporté · RDV visio · au 2026-09-21',
    ],
  };
  const r = decider(c, '2026-09-16');
  assert.equal(r.action, 'Attente');
  assert.equal(r.dateLimite, '2026-09-21');
  assert.equal(decider(c, '2026-09-21').action, 'RDV visio');
});

test('créneau d\'appel passé sans suite : question', () => {
  const c = {
    ...base,
    relances: [{ date: '2026-09-14', type: 'Mail', repondue: false }],
    notesRelais: ['[Relais] 2026-09-24 · proposé · Appel · créneau 2026-09-25 evt-1'],
  };
  assert.equal(decider(c, '2026-09-25').question, undefined);
  assert.equal(decider(c, '2026-09-28').question, true);
});

test('proposition devenue inutile : signalée à supprimer', () => {
  const c = { ...base, prochainChallenge: '2027-03-01', notesRelais: ['[Relais] 2026-09-14 · proposé · RDV visio · brouillon r-1'] };
  const r = decider(c, '2026-09-15');
  assert.equal(r.action, 'Aucune');
  assert.equal(r.obsolete.brouillon, 'r-1');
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
