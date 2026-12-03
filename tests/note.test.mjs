import { test } from 'node:test';
import assert from 'node:assert/strict';
import { noter } from '../skills/relais/scripts/note.mjs';

const debut = '2026-09-01';
const jour = (n) => new Date(Date.parse(`${debut}T00:00:00Z`) + n * 86400000).toISOString().slice(0, 10);
const cas = (n, faits = {}) => noter({ debut, ...faits }, jour(n));

test('J+59 sans échange : pas encore de note, compte à rebours', () => {
  const r = cas(59);
  assert.equal(r.note, null);
  assert.equal(r.compteARebours, 'seuil des 60 jours dans 1 jour');
  assert.equal(r.detail, 'aucun échange pour l\'instant, seuil des 60 jours dans 1 jour');
});

test('sans ajustement : la base seule, sans total', () => {
  assert.equal(cas(60).detail, '7 (aucun échange depuis 60 jours)');
});

test('J+60 sans échange : base 7', () => {
  assert.equal(cas(60).note, 7);
});

test('dernier échange il y a 60 jours : base 7', () => {
  assert.equal(cas(70, { echanges: [jour(10)] }).note, 7);
});

test('échange récent avant J+120 sans rendez-vous : base 2 et compte à rebours du rendez-vous', () => {
  const r = cas(70, { echanges: [jour(20)] });
  assert.equal(r.note, 2);
  assert.equal(r.compteARebours, 'rendez-vous attendu dans 50 jours');
});

test('échange récent et rendez-vous avant J+120 : base 2 sans compte à rebours', () => {
  const r = cas(100, { echanges: [jour(90)], rendezVous: [jour(30)] });
  assert.equal(r.note, 2);
  assert.equal(r.compteARebours, null);
});

test('J+119 sans rendez-vous : encore base 2', () => {
  const r = cas(119, { echanges: [jour(100)] });
  assert.equal(r.note, 2);
  assert.equal(r.compteARebours, 'rendez-vous attendu dans 1 jour');
});

test('J+120 sans rendez-vous : base 4', () => {
  assert.equal(cas(120, { echanges: [jour(100)] }).note, 4);
});

test('dernier rendez-vous il y a plus de 120 jours : base 4', () => {
  assert.equal(cas(200, { echanges: [jour(190)], rendezVous: [jour(70)] }).note, 4);
});

test('dernier rendez-vous il y a moins de 120 jours : base 2', () => {
  assert.equal(cas(200, { echanges: [jour(190)], rendezVous: [jour(100)] }).note, 2);
});

test('un rendez-vous compte comme un échange', () => {
  const r = cas(70, { rendezVous: [jour(50)] });
  assert.equal(r.note, 2);
  assert.equal(r.compteARebours, null);
});

test('base 7 + 1 relance sans réponse depuis 15 jours = 8, avec le détail', () => {
  const r = cas(63, { relances: [{ date: jour(48), repondue: false }] });
  assert.equal(r.note, 8);
  assert.equal(r.detail, '7 (aucun échange depuis 63 jours) + 1 (relance du 19/10 sans réponse) = 8');
});

test('relance envoyée il y a 5 jours : pas encore comptée', () => {
  assert.equal(cas(63, { relances: [{ date: jour(58), repondue: false }] }).note, 7);
});

test('relance qui a eu une réponse : pas comptée', () => {
  assert.equal(cas(63, { relances: [{ date: jour(40), repondue: true }] }).note, 7);
});

test('un seul indice de baisse : pas de +1', () => {
  const faits = { echanges: [jour(100)], indicesBaisse: [{ date: jour(90), type: 'réponses plus courtes' }] };
  assert.equal(cas(120, faits).note, 4);
});

test('deux indices de baisse : +1', () => {
  const faits = {
    echanges: [jour(100)],
    indicesBaisse: [
      { date: jour(90), type: 'réponses plus courtes' },
      { date: jour(100), type: 'décideur remplacé' },
    ],
  };
  assert.equal(cas(120, faits).note, 5);
});

test('signe positif : −1', () => {
  const faits = { echanges: [jour(90)], rendezVous: [jour(30)], signePositif: { date: jour(90) } };
  const r = cas(100, faits);
  assert.equal(r.note, 1);
  assert.equal(r.detail, '2 (échange récent) − 1 (signe positif le 30/11) = 1');
});

test('vente ouverte pour le prochain challenge : −1 avec sa raison', () => {
  const faits = { echanges: [jour(90)], signePositif: { date: jour(93), raison: 'vente 2027 ouverte' } };
  assert.equal(cas(100, faits).detail, '2 (échange récent) − 1 (vente 2027 ouverte le 03/12) = 1');
});

test('refus clair : 10, quoi qu\'il arrive', () => {
  const faits = { echanges: [jour(90)], rendezVous: [jour(30)], refus: { date: jour(95) } };
  const r = cas(100, faits);
  assert.equal(r.note, 10);
  assert.equal(r.detail, '10 (refus clair le 05/12)');
});

test('la note ne dépasse jamais 10', () => {
  const faits = {
    indicesBaisse: [
      { date: jour(20), type: 'ton qui refroidit' },
      { date: jour(30), type: 'réponses plus lentes' },
    ],
    relances: [
      { date: jour(20), repondue: false },
      { date: jour(30), repondue: false },
      { date: jour(40), repondue: false },
    ],
  };
  const r = cas(63, faits);
  assert.equal(r.note, 10);
  assert.match(r.detail, /= 11, plafonnée à 10$/);
});

test('un échange daté après aujourd\'hui est ignoré', () => {
  assert.equal(cas(63, { echanges: [jour(80)] }).note, 7);
});
