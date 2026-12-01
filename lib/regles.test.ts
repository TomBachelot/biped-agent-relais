import { test } from "node:test";
import assert from "node:assert/strict";
import { aujourdhuiParis, comparer, evaluer, type ClientRegles } from "./regles.ts";

const AUJ = "2026-12-01";

function debutIlYa(jours: number): string {
  return new Date(Date.parse(AUJ) - jours * 86_400_000).toISOString().slice(0, 10);
}

function client(jours: number, autres: Partial<ClientRegles> = {}): ClientRegles {
  return {
    dernier_debut: debutIlYa(jours),
    echange_60j: true,
    rdv_120j: true,
    rdv_confirme: false,
    prochain_prevu: null,
    ...autres,
  };
}

test("calcule les jours depuis le dernier début", () => {
  assert.equal(evaluer(client(100), AUJ).jours, 100);
});

test("prochain challenge prévu aujourd'hui ou plus tard : vert sans action", () => {
  for (const prochain_prevu of [AUJ, "2027-03-01"]) {
    const e = evaluer(client(500, { echange_60j: false, prochain_prevu }), AUJ);
    assert.equal(e.couleur, "vert");
    assert.equal(e.type, null);
    assert.match(e.raison, /prochain challenge déjà prévu/i);
  }
});

test("prochain challenge passé : ignoré", () => {
  const e = evaluer(client(100, { echange_60j: false, prochain_prevu: "2026-11-30" }), AUJ);
  assert.equal(e.couleur, "rouge");
});

test("plus de 395 jours : reconquête", () => {
  const e = evaluer(client(396, { echange_60j: null }), AUJ);
  assert.equal(e.couleur, "reconquete");
  assert.equal(e.type, "reconquete");
  assert.match(e.raison, /13 mois/);
});

test("395 jours : pas encore reconquête", () => {
  assert.equal(evaluer(client(395), AUJ).couleur, "vert");
  assert.equal(evaluer(client(395, { echange_60j: false }), AUJ).couleur, "rouge");
});

test("échanges non mesurés : gris sans action", () => {
  const e = evaluer(client(100, { echange_60j: null }), AUJ);
  assert.equal(e.couleur, "gris");
  assert.equal(e.type, null);
  assert.match(e.raison, /non mesurés/);
});

test("aucun échange retrouvé, 60 jours ou moins : rouge avec jours restants", () => {
  const e = evaluer(client(60, { echange_60j: false }), AUJ);
  assert.equal(e.couleur, "rouge");
  assert.equal(e.type, "prise_de_contact");
  assert.match(e.raison, /aucun échange retrouvé pour l'instant, il reste 0 jours avant le 60e jour/i);
  assert.match(evaluer(client(40, { echange_60j: false }), AUJ).raison, /il reste 20 jours/);
});

test("aucun échange retrouvé, 61 jours : rouge, prise de contact", () => {
  const e = evaluer(client(61, { echange_60j: false }), AUJ);
  assert.equal(e.couleur, "rouge");
  assert.equal(e.type, "prise_de_contact");
  assert.equal(e.raison, "Aucun échange retrouvé dans les 60 jours.");
});

test("aucun échange retrouvé : prise de contact à 212, relance à 213", () => {
  assert.equal(evaluer(client(212, { echange_60j: false }), AUJ).type, "prise_de_contact");
  assert.equal(evaluer(client(213, { echange_60j: false }), AUJ).type, "relance");
});

test("échange, pas de rendez-vous : vert à 60, orange à 61", () => {
  const sansRdv = { rdv_120j: false };
  assert.equal(evaluer(client(60, sansRdv), AUJ).couleur, "vert");
  const e = evaluer(client(61, sansRdv), AUJ);
  assert.equal(e.couleur, "orange");
  assert.equal(e.type, "rdv_bilan");
  assert.match(e.raison, /il reste 59 jours avant le 120e/);
  assert.match(e.raison, /Hypothèse à confirmer/);
});

test("orange : 120 jours (jours restants), 121 jours (4 mois)", () => {
  const e120 = evaluer(client(120, { rdv_120j: null }), AUJ);
  assert.equal(e120.couleur, "orange");
  assert.match(e120.raison, /il reste 0 jours avant le 120e/);
  const e121 = evaluer(client(121, { rdv_120j: false }), AUJ);
  assert.equal(e121.couleur, "orange");
  assert.match(e121.raison, /aucun rendez-vous retrouvé dans les 4 mois/);
  assert.match(e121.raison, /Hypothèse à confirmer/);
});

test("orange : rdv bilan à 212, relance à 213", () => {
  assert.equal(evaluer(client(212, { rdv_120j: false }), AUJ).type, "rdv_bilan");
  assert.equal(evaluer(client(213, { rdv_120j: false }), AUJ).type, "relance");
});

test("rendez-vous confirmé à la main : vert", () => {
  assert.equal(evaluer(client(100, { rdv_120j: false, rdv_confirme: true }), AUJ).couleur, "vert");
});

test("vert : pas d'action à 212, relance à 213", () => {
  const e212 = evaluer(client(212), AUJ);
  assert.equal(e212.couleur, "vert");
  assert.equal(e212.type, null);
  const e213 = evaluer(client(213), AUJ);
  assert.equal(e213.couleur, "vert");
  assert.equal(e213.type, "relance");
});

test("vert à 120 et 121 jours avec rendez-vous", () => {
  assert.equal(evaluer(client(120), AUJ).couleur, "vert");
  assert.equal(evaluer(client(121), AUJ).couleur, "vert");
});

test("aucun pourcentage ni « aucun échange » seul", () => {
  for (const j of [10, 60, 61, 120, 121, 212, 213, 395, 396]) {
    for (const autres of [{}, { echange_60j: false }, { echange_60j: null }, { rdv_120j: false }]) {
      const { raison } = evaluer(client(j, autres), AUJ);
      assert.doesNotMatch(raison, /%|probabilit/i);
      assert.doesNotMatch(raison, /aucun échange(?! retrouvé)/i);
    }
  }
});

test("tri : rouge, orange, vert, gris, reconquête ; échéance la plus proche d'abord", () => {
  const liste = [
    evaluer(client(400), AUJ),
    evaluer(client(100, { echange_60j: null }), AUJ),
    evaluer(client(100), AUJ),
    evaluer(client(200, { rdv_120j: false }), AUJ),
    evaluer(client(110, { rdv_120j: false }), AUJ),
    evaluer(client(100, { echange_60j: false }), AUJ),
    evaluer(client(55, { echange_60j: false }), AUJ),
  ].sort(comparer);
  assert.deepEqual(
    liste.map((e) => [e.couleur, e.jours]),
    [
      ["rouge", 55],
      ["rouge", 100],
      ["orange", 110],
      ["orange", 200],
      ["vert", 100],
      ["gris", 100],
      ["reconquete", 400],
    ],
  );
});

test("date du jour en heure de Paris", () => {
  assert.equal(aujourdhuiParis(new Date("2026-12-01T23:30:00Z")), "2026-12-02");
  assert.equal(aujourdhuiParis(new Date("2026-07-01T21:59:00Z")), "2026-07-01");
  assert.equal(aujourdhuiParis(new Date("2026-07-01T22:00:00Z")), "2026-07-02");
});
