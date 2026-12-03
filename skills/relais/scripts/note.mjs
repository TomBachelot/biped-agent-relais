import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const JOUR = 86400000;

export const SEUIL_SILENCE = 60;
export const SEUIL_RDV = 120;
export const DELAI_RELANCE = 10;

const temps = (d) => Date.parse(`${d}T00:00:00Z`);
const ecart = (de, a) => Math.round((temps(a) - temps(de)) / JOUR);
const jjmm = (d) => `${d.slice(8, 10)}/${d.slice(5, 7)}`;
const jours = (n) => `${n} jour${n > 1 ? 's' : ''}`;

export function noter(client, aujourdhui) {
  const {
    debut,
    echanges = [],
    rendezVous = [],
    relances = [],
    indicesBaisse = [],
    signePositif = null,
    refus = null,
  } = client;

  if (refus) {
    return { note: 10, detail: `10/10 = refus clair (${jjmm(refus.date)})`, compteARebours: null };
  }

  const passes = (liste) => liste.filter((d) => d <= aujourdhui).sort();
  const j = ecart(debut, aujourdhui);
  const rdv = passes(rendezVous);
  const dernier = passes([...echanges, ...rendezVous]).at(-1);
  const silence = dernier ? ecart(dernier, aujourdhui) : j;

  if (!dernier && j < SEUIL_SILENCE) {
    return {
      note: null,
      detail: `J+${j} · aucun échange pour l'instant`,
      compteARebours: `seuil des ${SEUIL_SILENCE} jours dans ${jours(SEUIL_SILENCE - j)}`,
    };
  }

  let base;
  let raison;
  let compteARebours = null;

  if (silence >= SEUIL_SILENCE) {
    base = 7;
    raison = `aucun échange depuis ${silence} jours`;
  } else if (j >= SEUIL_RDV) {
    const recent = rdv.some((d) => ecart(d, aujourdhui) < SEUIL_RDV);
    base = recent ? 2 : 4;
    raison = recent ? 'échange et rendez-vous récents' : `échange, mais aucun rendez-vous depuis ${SEUIL_RDV} jours`;
  } else {
    base = 2;
    raison = 'échange récent';
    if (!rdv.some((d) => d >= debut)) {
      compteARebours = `rendez-vous attendu dans ${jours(SEUIL_RDV - j)}`;
    }
  }

  const ajustements = [];
  if (indicesBaisse.length >= 2) {
    const liste = indicesBaisse.map((i) => `${i.type} ${jjmm(i.date)}`).join(', ');
    ajustements.push({ valeur: 1, texte: `baisse d'intérêt (${liste})` });
  }
  for (const r of relances) {
    if (!r.repondue && ecart(r.date, aujourdhui) >= DELAI_RELANCE) {
      ajustements.push({ valeur: 1, texte: `relance sans réponse (${jjmm(r.date)})` });
    }
  }
  if (signePositif) {
    ajustements.push({ valeur: -1, texte: `signe positif (${jjmm(signePositif.date)})` });
  }

  const brut = ajustements.reduce((somme, a) => somme + a.valeur, base);
  const note = Math.min(10, Math.max(0, brut));
  const morceaux = [
    `${note}/10 = base ${base} (${raison})`,
    ...ajustements.map((a) => `${a.valeur > 0 ? '+' : '−'} 1 ${a.texte}`),
  ];
  if (brut !== note) morceaux.push(`(plafonné, total brut ${brut})`);

  return { note, detail: morceaux.join(' '), compteARebours };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [fichier, aujourdhui = new Date().toISOString().slice(0, 10)] = process.argv.slice(2);
  const clients = JSON.parse(readFileSync(fichier, 'utf8'));
  const resultats = clients.map((c) => ({ id: c.id, ...noter(c, aujourdhui) }));
  console.log(JSON.stringify(resultats, null, 2));
}
