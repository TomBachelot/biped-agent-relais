import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bilanMensuel, renouvellement } from '../skills/relais/scripts/bilan.mjs';

const notes = [
  { id: '1001', texte: '[Relais] 2026-11-02 · proposé · Mail · brouillon r-1' },
  { id: '1001', texte: '[Relais] 2026-11-03 · modifié · Mail' },
  { id: '1001', texte: '[Relais] 2026-11-10 · réponse · Mail' },
  { id: '1002', texte: '[Relais] 2026-11-04 · proposé · Appel · créneau 2026-11-05' },
  { id: '1002', texte: '[Relais] 2026-11-05 · fait · Appel' },
  { id: '1003', texte: '[Relais] 2026-11-06 · proposé · RDV visio' },
  { id: '1003', texte: '[Relais] 2026-11-07 · reporté · RDV visio · au 2026-11-20' },
  { id: '1004', texte: '[Relais] 2026-11-09 · proposé · Reconquête' },
  { id: '1004', texte: '[Relais] 2026-11-10 · refusé · Reconquête' },
  { id: '1005', texte: '[Relais] 2026-10-30 · proposé · Mail' },
  { id: '1005', texte: '[Relais] 2026-11-02 · envoyé · Mail' },
  { id: '1006', texte: '[Relais] Pierre : rappeler en mai' },
];

test('bilan du mois : chaque ligne comptée depuis les notes [Relais]', () => {
  const b = bilanMensuel({ mois: '2026-11', notes, ventes: [{ montant: 1200 }, { montant: 900 }] });
  assert.equal(b, [
    '📊 Relais · bilan de novembre 2026',
    '- Propositions : 4 (mail 1, appel 1, rendez-vous 1, autre 1)',
    '- Validées : 2 · modifiées puis envoyées : 1 · refusées : 1 · reportées : 1',
    '- Réponses de clients : 1',
    '- Clients revenus (nouvelle transaction gagnée) : 2, pour 2 100 € HT',
    '- Renouvellement : inconnu',
    '- Clients passés en reconquête : 1',
  ].join('\n'));
});

const challenges = [
  { id: 'A', debuts: ['2026-03-01', '2025-06-01'] },
  { id: 'B', debuts: ['2025-09-01'] },
  { id: 'C', debuts: ['2026-05-01'] },
  { id: 'D', debuts: ['2023-01-01'] },
];

test('taux de renouvellement : jugeables = challenge commencé il y a 13 à 25 mois', () => {
  assert.deepEqual(renouvellement(challenges, '2026-11'), { jugeables: 2, revenus: 1 });
  assert.match(
    bilanMensuel({ mois: '2026-11', notes, challenges }),
    /^- Renouvellement : 50 % des clients jugeables revenus dans les 13 mois \(1 sur 2\)$/m,
  );
});

test('revenu au-delà de 13 mois : pas compté comme renouvelé', () => {
  assert.deepEqual(renouvellement([{ id: 'E', debuts: ['2025-01-10', '2026-03-01'] }], '2026-11'), { jugeables: 1, revenus: 0 });
});

test('aucun client jugeable : inconnu, jamais un chiffre inventé', () => {
  assert.match(bilanMensuel({ mois: '2026-11', notes, challenges: [] }), /Renouvellement : inconnu \(aucun client jugeable\)/);
});

test('ventes inconnues : « inconnu », jamais une estimation', () => {
  assert.match(bilanMensuel({ mois: '2026-11', notes }), /gagnée\) : inconnu$/m);
});

test('fiches à corriger : ligne seulement s\'il y en a, codes en mode démo', () => {
  const aCorriger = [{ id: '53416550918', nom: 'Entreprise Test', raison: 'client absent des transactions' }];
  assert.ok(!bilanMensuel({ mois: '2026-11', notes }).includes('Fiches'));
  const b = bilanMensuel({ mois: '2026-11', notes, aCorriger, demo: true });
  assert.ok(b.endsWith('- Fiches à corriger dans HubSpot : Client 0918 (client absent des transactions)'));
  assert.ok(!b.includes('Entreprise Test'));
});
