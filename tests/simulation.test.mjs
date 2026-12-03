import { test } from 'node:test';
import assert from 'node:assert/strict';
import { decider } from '../skills/relais/scripts/decision.mjs';
import { estOuvre } from '../skills/relais/scripts/calendrier.mjs';

const plus = (d, n) => new Date(Date.parse(`${d}T00:00:00Z`) + n * 86400000).toISOString().slice(0, 10);
const debut = '2026-01-05';

function vivre(reagir, jours = 450) {
  const c = { id: 'S', debut, fin: plus(debut, 11), montant: 500, echanges: [], rendezVous: [], relances: [] };
  const journal = [];
  let dernier = null;
  for (let n = 0; n <= jours; n += 1) {
    const jour = plus(debut, n);
    if (!estOuvre(jour)) continue;
    dernier = decider(c, jour);
    if (!dernier.aFaire) continue;
    journal.push({ jour, action: dernier.action, jalon: dernier.jalon });
    const type = ['Appel', 'Décideur'].includes(dernier.action) ? dernier.action : 'Mail';
    const repondue = reagir(c, dernier, jour) ?? false;
    c.relances.push({ date: jour, type, repondue });
    if (repondue) c.echanges.push(jour);
  }
  return { journal, fin: dernier };
}

function sansDoublonDuJour(journal) {
  for (let i = 1; i < journal.length; i += 1) {
    assert.notEqual(journal[i].jour, plus(journal[i - 1].jour, 1), `deux propositions de suite le ${journal[i].jour}`);
  }
}

test('client silencieux : relancé avec escalade, puis fin du suivi', () => {
  const { journal, fin } = vivre(() => false);
  sansDoublonDuJour(journal);
  assert.equal(journal[0].action, 'RDV visio');
  assert.equal(journal.filter((p) => p.action === 'Reconquête').length, 1);
  assert.ok(journal.some((p) => p.jalon.startsWith('J+213')));
  assert.ok(journal.length <= 12, `${journal.length} propositions`);
  assert.equal(fin.finSuivi, true);
});

test('client qui dit « pas maintenant » au bilan : reproposé une fois, 30 jours après', () => {
  const { journal } = vivre((c, r, jour) => {
    if (r.action === 'RDV visio') (c.bilanReporte ??= []).push(jour);
    return true;
  }, 120);
  const bilans = journal.filter((p) => p.action === 'RDV visio');
  assert.equal(bilans.length, 2);
  assert.ok(Date.parse(bilans[1].jour) - Date.parse(bilans[0].jour) >= 30 * 86400000);
  sansDoublonDuJour(journal);
});

test('client qui refuse : une reconquête, puis fin du suivi', () => {
  const { journal, fin } = vivre((c, r, jour) => {
    if (!c.refus) c.refus = { date: jour };
    return true;
  });
  assert.deepEqual(journal.map((p) => p.action), ['RDV visio', 'Reconquête']);
  assert.equal(fin.finSuivi, true);
});

test('client qui décline le bilan : bilan proposé une seule fois', () => {
  const { journal } = vivre((c, r, jour) => {
    if (r.action === 'RDV visio') {
      c.bilanDecline = { date: jour };
      return true;
    }
    return false;
  }, 120);
  assert.equal(journal.filter((p) => p.action === 'RDV visio').length, 1);
  sansDoublonDuJour(journal);
});

test('client engagé : bilan fait, suivi, revient à J+213, puis plus rien', () => {
  const { journal, fin } = vivre((c, r, jour) => {
    if (r.action === 'RDV visio') {
      c.rdvPrevu = plus(jour, 7);
      c.rendezVous.push(c.rdvPrevu);
    }
    if (r.jalon.startsWith('J+213')) c.prochainChallenge = plus(debut, 300);
    return true;
  });
  sansDoublonDuJour(journal);
  assert.equal(journal.filter((p) => p.action === 'RDV visio').length, 1);
  assert.ok(journal.some((p) => p.jalon.startsWith('J+213')));
  assert.ok(journal.at(-1).jalon.startsWith('J+213'));
  assert.equal(fin.action, 'Aucune');
});
