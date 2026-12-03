import { test } from 'node:test';
import assert from 'node:assert/strict';
import { messageSlack, code } from '../skills/relais/scripts/slack.mjs';

const aujourdhui = '2026-12-03';
const client = {
  id: '12345678',
  debut: '2026-09-01',
  fin: '2026-09-12',
  montant: 2000,
  relances: [{ date: '2026-11-12', type: 'Mail', repondue: false }],
  echanges: ['2026-09-19'],
  affichage: {
    nom: 'Entreprise Test',
    lien: 'https://crm.exemple/fiche/1',
    contact: { nom: 'Contact Test', role: 'DRH', lien: 'https://crm.exemple/contact/2' },
    derniereReponse: { date: '2026-09-19', canal: 'mail', lien: 'https://mail.exemple/fil/3', qui: { nom: 'Contact Test', role: 'DRH' }, citation: 'on en reparle à la rentrée' },
    dernierEchange: { date: '2026-09-19', canal: 'mail', qui: { nom: 'Contact Test', role: 'DRH' } },
    derniereRelance: { date: '2026-11-12', canal: 'mail', lien: 'https://mail.exemple/fil/4', qui: 'Hugues' },
    dernierRdv: { date: '2026-09-15', type: 'bilan en visio', compteRendu: 'https://docs.exemple/cr/5', resume: 'veulent ouvrir à 2 autres sites' },
    pret: { texte: 'créneau jeudi 10h-10h15', lien: 'https://agenda.exemple/6', complement: 'dans ton agenda, fiche d\'appel dans la description' },
  },
};

test('message complet : en-tête, note en calcul, action, échanges, liens', () => {
  const m = messageSlack({ clients: [client] }, aujourdhui);
  const lignes = m.split('\n');
  assert.equal(lignes[0], '☀️ Relais · jeudi 3 décembre · 1 client à voir');
  assert.equal(lignes[2], '🔴 *<https://crm.exemple/fiche/1|Entreprise Test>* · 8/10 · J+93');
  assert.equal(lignes[3], 'Note : 7 (aucun échange depuis 75 jours) + 1 (relance du 12/11 sans réponse) = 8');
  assert.equal(lignes[4], '→ Appeler <https://crm.exemple/contact/2|Contact Test> (DRH) · Pierre · aujourd\'hui');
  assert.equal(lignes[5], 'Dernière réponse : 19/09 · <https://mail.exemple/fil/3|mail> de Contact Test (DRH) : « on en reparle à la rentrée »');
  assert.equal(lignes[6], 'Dernière relance : 12/11 · <https://mail.exemple/fil/4|mail> de Hugues · sans réponse');
  assert.equal(lignes[7], 'Dernier RDV : 15/09 · bilan en visio · <https://docs.exemple/cr/5|compte rendu> : veulent ouvrir à 2 autres sites');
  assert.equal(lignes[8], 'Prêt : <https://agenda.exemple/6|créneau jeudi 10h-10h15> dans ton agenda, fiche d\'appel dans la description');
});

test('pas de doublon : le dernier échange identique à la dernière réponse disparaît', () => {
  const m = messageSlack({ clients: [client] }, aujourdhui);
  assert.ok(!m.includes('Dernier échange'));
});

test('une ligne sans information n\'apparaît pas', () => {
  const vide = { ...client, affichage: { nom: 'Entreprise Test' } };
  const m = messageSlack({ clients: [vide] }, aujourdhui);
  for (const mot of ['Dernière réponse', 'Dernière relance', 'Dernier RDV', 'Prêt', '⚠️', '🔎']) {
    assert.ok(!m.includes(mot), mot);
  }
});

test('mode démo : codes à la place des noms, aucun lien', () => {
  const m = messageSlack({ clients: [client], demo: true }, aujourdhui);
  assert.ok(m.includes('*Client 5678*'));
  assert.ok(m.includes('Appeler le contact DRH'));
  assert.ok(!m.includes('Entreprise Test'));
  assert.ok(!m.includes('Contact Test'));
  assert.ok(!m.includes('http'));
});

test('mode démo : français correct avec « le contact »', () => {
  const appel = messageSlack({ clients: [client], demo: true }, aujourdhui);
  assert.ok(appel.includes('mail du contact DRH : « on en reparle à la rentrée »'));
  const petit = { ...client, debut: '2026-07-01', fin: '2026-07-12', montant: 500, rendezVous: ['2026-07-20'], echanges: ['2026-07-20'], relances: [] };
  assert.ok(messageSlack({ clients: [petit], demo: true }, aujourdhui).includes('→ Mail au contact DRH · Pierre'));
  const decideur = { ...client, relances: [{ date: '2026-11-02', type: 'Mail', repondue: false }, { date: '2026-11-12', type: 'Appel', repondue: false }] };
  assert.ok(messageSlack({ clients: [decideur], demo: true }, aujourdhui).includes('→ Contacter le décideur (DRH) · Pierre'));
  for (const m of [appel, messageSlack({ clients: [petit, decideur], demo: true }, aujourdhui)]) {
    assert.ok(!/ de le | à le |décideur le /.test(m), m);
  }
});

test('code démo stable : 4 derniers caractères de l\'identifiant', () => {
  assert.equal(code(53416550918), 'Client 0918');
  assert.equal(code('53416550918'), 'Client 0918');
});

test('note provisoire écrite comme telle', () => {
  const p = { ...client, affichage: { ...client.affichage, provisoire: true } };
  const m = messageSlack({ clients: [p] }, aujourdhui);
  assert.ok(m.includes('· provisoire 8/10 ·'));
  assert.ok(m.includes('Note provisoire : 7'));
});

test('source illisible : en tête, juste sous le titre', () => {
  const m = messageSlack({ clients: [client], sourcesNonLues: [{ source: 'Gmail', reparation: 'reconnecter Gmail dans Claude' }] }, aujourdhui);
  assert.equal(m.split('\n\n')[1], '⚠️ Je n\'ai pas pu lire Gmail. Pour réparer : reconnecter Gmail dans Claude. Notes provisoires, aucune relance fondée sur le silence.');
});

test('clients à vérifier : dernière ligne, seulement s\'il y en a', () => {
  const m = messageSlack({ clients: [client], aVerifier: [{ id: '999', nom: 'Autre', lien: 'https://crm.exemple/7', raison: 'date du challenge introuvable' }] }, aujourdhui);
  assert.equal(m.split('\n\n').at(-1), '🔎 À vérifier : <https://crm.exemple/7|Autre>, date du challenge introuvable');
});

test('jour calme : pas de message', () => {
  const vert = { ...client, prochainChallenge: '2027-01-10' };
  assert.equal(messageSlack({ clients: [vert] }, aujourdhui), '');
});

const avecNotes = (...notesRelais) => ({ ...client, notesRelais });

test('proposition en cours : rappel sous le bloc', () => {
  const m = messageSlack({ clients: [avecNotes('[Relais] 2026-12-02 · proposé · Appel · créneau 2026-12-04 evt-1')] }, aujourdhui);
  assert.equal(m.split('\n').at(-1), '⏳ Prêt depuis le 02/12, pas encore traité');
});

test('proposition oubliée 3 jours ouvrés : Hugues prévenu', () => {
  const m = messageSlack({ clients: [avecNotes('[Relais] 2026-11-27 · proposé · Appel')] }, aujourdhui);
  assert.ok(m.includes('⏳ Prêt depuis le 27/11, pas encore traité · Hugues, tu peux regarder ?'));
});

test('créneau passé : question à la place de l\'action', () => {
  const m = messageSlack({ clients: [avecNotes('[Relais] 2026-11-30 · proposé · Appel · créneau 2026-12-01 evt-1')] }, aujourdhui);
  assert.ok(m.includes('❓ Comment s\'est passé l\'appel prévu le 01/12 ? Dis-le-moi ici, je prépare la suite.'));
  assert.ok(!m.includes('→ '));
  assert.ok(!m.includes('Prêt'));
});

test('proposition devenue inutile : ligne 🧹, même un jour calme', () => {
  const vert = { ...avecNotes('[Relais] 2026-12-01 · proposé · Mail · brouillon r-1'), prochainChallenge: '2027-01-10' };
  const m = messageSlack({ clients: [vert] }, aujourdhui);
  assert.equal(m, '☀️ Relais · jeudi 3 décembre · aucun client à voir\n\n🧹 Plus utile, tu peux supprimer : <https://crm.exemple/fiche/1|Entreprise Test> (brouillon Mail du 01/12)');
});

test('liens vers ce qui est prêt : rappel, question, à supprimer', () => {
  const rappel = messageSlack({ clients: [avecNotes('[Relais] 2026-12-02 · proposé · Appel · créneau 2026-12-04 evt-1 https://agenda.exemple/e/1')] }, aujourdhui);
  assert.equal(rappel.split('\n').at(-1), '⏳ <https://agenda.exemple/e/1|Prêt> depuis le 02/12, pas encore traité');
  const question = messageSlack({ clients: [avecNotes('[Relais] 2026-11-30 · proposé · Appel · créneau 2026-12-01 evt-1 https://agenda.exemple/e/1')] }, aujourdhui);
  assert.ok(question.includes('❓ Comment s\'est passé <https://agenda.exemple/e/1|l\'appel> prévu le 01/12 ?'));
  const vert = { ...avecNotes('[Relais] 2026-12-01 · proposé · Mail · brouillon r-1 https://mail.exemple/b/1'), prochainChallenge: '2027-01-10' };
  assert.ok(messageSlack({ clients: [vert] }, aujourdhui).endsWith('(<https://mail.exemple/b/1|brouillon Mail> du 01/12)'));
});

test('mode démo : aucun lien dans les lignes ⏳ et 🧹', () => {
  const vert = { ...avecNotes('[Relais] 2026-12-01 · proposé · Mail · brouillon r-1 https://mail.exemple/b/1'), prochainChallenge: '2027-01-10' };
  const enCours = { ...avecNotes('[Relais] 2026-12-02 · proposé · Appel · créneau 2026-12-04 evt-1 https://agenda.exemple/e/1'), id: '87654321' };
  const m = messageSlack({ clients: [vert, enCours], demo: true }, aujourdhui);
  assert.ok(m.includes('⏳ Prêt depuis le 02/12'));
  assert.ok(m.includes('🧹 Plus utile, tu peux supprimer : Client 5678 (brouillon Mail du 01/12)'));
  assert.ok(!m.includes('http'));
});

test('clients pas encore lus : ligne 📚, même un jour calme', () => {
  const vert = { ...client, prochainChallenge: '2027-01-10' };
  assert.equal(
    messageSlack({ clients: [vert], nonLus: 40 }, aujourdhui),
    '☀️ Relais · jeudi 3 décembre · aucun client à voir\n\n📚 40 clients pas encore lus : je continue au prochain passage.',
  );
});

test('jour férié ou week-end : pas de message', () => {
  assert.equal(messageSlack({ clients: [client], nonLus: 3 }, '2026-12-25'), '');
  assert.equal(messageSlack({ clients: [client] }, '2026-12-05'), '');
});

test('source illisible 3 jours de suite : Hugues prévenu', () => {
  const s = { source: 'Gmail', reparation: 'reconnecter Gmail dans Claude', joursDeSuite: 3 };
  const m = messageSlack({ clients: [client], sourcesNonLues: [s] }, aujourdhui);
  assert.ok(m.split('\n\n')[1].endsWith('silence. 3ᵉ jour de suite : Hugues, tu peux regarder ?'));
});

test('date limite passée : aujourd\'hui, avec la date prévue', () => {
  const sansRelance = { ...client, relances: [], echanges: [] };
  const m = messageSlack({ clients: [sansRelance] }, aujourdhui);
  assert.ok(m.includes('· aujourd\'hui (prévu le 01/10)'));
  assert.ok(m.includes('RDV bilan visio'));
});
