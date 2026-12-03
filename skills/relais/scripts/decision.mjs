import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { noter, DELAI_RELANCE, SEUIL_SILENCE } from './note.mjs';
import { lireNotes } from './memoire.mjs';
import { joursOuvres } from './calendrier.mjs';

const JOUR = 86400000;

export const GROS_CLIENT = 1000;
export const PRIX_PLANCHER = 180;
export const MAX_PAR_JOUR = 5;
export const MAX_REFUS = 3;
export const DUREE_CHALLENGE = 12;
export const DELAI_BILAN = 30;
export const REPORT_BILAN = 30;
export const OUBLI = 3;

const temps = (d) => Date.parse(`${d}T00:00:00Z`);
const ecart = (de, a) => Math.round((temps(a) - temps(de)) / JOUR);
const plus = (d, n) => new Date(temps(d) + n * JOUR).toISOString().slice(0, 10);

const ESCALADE = ['Mail', 'Appel', 'Décideur'];

export function estGros(client) {
  if (client.montant != null) return client.montant >= GROS_CLIENT;
  return (client.montant12mois ?? 0) >= GROS_CLIENT;
}

function rdv(client) {
  return estGros(client) && client.paysDeLaLoire ? 'RDV physique' : 'RDV visio';
}

function finSuivi(raison) {
  return { action: 'Aucune', pour: null, dateLimite: null, revue: null, jalon: `fin du suivi : ${raison}`, finSuivi: true };
}

function brute(client, aujourdhui) {
  const { debut, echanges = [], rendezVous = [], relances = [] } = client;
  const fin = client.fin ?? plus(debut, DUREE_CHALLENGE);
  const j = ecart(debut, aujourdhui);
  const gros = estGros(client);
  const contacts = [...echanges, ...rendezVous].filter((d) => d <= aujourdhui);
  const relanceDepuis = (date) => relances.some((r) => r.date >= date && r.date <= aujourdhui);

  if (client.refus) {
    if (relances.some((r) => r.date > client.refus.date && r.date <= aujourdhui)) return finSuivi('reconquête faite après le refus');
    return { action: 'Reconquête', pour: 'Pierre', dateLimite: aujourdhui, jalon: 'refus clair' };
  }
  if (client.prochainChallenge) {
    return { action: 'Aucune', pour: null, dateLimite: null, revue: client.prochainChallenge, jalon: `prochain challenge le ${client.prochainChallenge}` };
  }
  if (client.attente && client.attente > aujourdhui) {
    return { action: 'Attente', pour: null, dateLimite: client.attente, jalon: 'le client a demandé d\'attendre' };
  }
  if (client.rdvPrevu && client.rdvPrevu >= aujourdhui) {
    return { action: 'Attente', pour: null, dateLimite: client.rdvPrevu, jalon: `rendez-vous prévu le ${client.rdvPrevu}` };
  }
  if (client.promesse && !(client.promesse.echeance > aujourdhui)) {
    const { quoi, echeance = aujourdhui, qui = 'Pierre' } = client.promesse;
    return { action: 'Promesse', pour: qui, dateLimite: echeance, jalon: `promesse non tenue : ${quoi}` };
  }

  const reports = client.bilanReporte ?? [];
  const bilanDecline = Boolean(client.bilanDecline) || reports.length >= 2;
  if (reports.length === 1 && plus(reports[0], REPORT_BILAN) > aujourdhui) {
    return { action: 'Attente', pour: null, dateLimite: plus(reports[0], REPORT_BILAN), jalon: 'bilan reporté par le client' };
  }

  const derniere = [...relances].filter((r) => r.date <= aujourdhui).sort((a, b) => a.date.localeCompare(b.date)).at(-1);
  const sansReponse = derniere && !derniere.repondue;
  const age = sansReponse ? ecart(derniere.date, aujourdhui) : null;
  if (sansReponse && age < DELAI_RELANCE) {
    return { action: 'Attente', pour: null, dateLimite: plus(derniere.date, DELAI_RELANCE), jalon: `réponse attendue à la relance du ${derniere.date}` };
  }

  if (j >= 395 && !relanceDepuis(plus(debut, 395))) {
    return { action: 'Reconquête', pour: 'Pierre', dateLimite: plus(debut, 395), jalon: 'J+395 · pas revenu' };
  }
  if (j >= 213 && j < 395 && !relanceDepuis(plus(debut, 213))) {
    return { action: gros ? rdv(client) : 'Mail', pour: 'Pierre', dateLimite: plus(debut, 213), jalon: 'J+213 · proposer le prochain challenge' };
  }
  if (j >= 120 && j < 213 && !rendezVous.some((d) => d >= debut && d <= aujourdhui) && !relanceDepuis(plus(debut, 120))) {
    return { action: gros ? rdv(client) : 'Appel', pour: 'Hugues', dateLimite: plus(debut, 120), jalon: 'J+120 · aucun rendez-vous depuis le challenge' };
  }

  const type = sansReponse ? derniere.type ?? 'Mail' : null;
  const suivante = sansReponse ? ESCALADE[ESCALADE.indexOf(type) + 1] : null;
  if (suivante) {
    return { action: suivante, pour: 'Pierre', dateLimite: aujourdhui, jalon: `${type} sans réponse depuis ${age} jours` };
  }
  const serieEpuisee = sansReponse && !contacts.some((d) => d > derniere.date);

  if (j >= 395) return finSuivi('reconquête faite à J+395');

  const relancesDepuisFin = relances.filter((r) => r.date >= fin && r.date <= aujourdhui);
  const relanceSansSuite = relancesDepuisFin.length > 0 && !relancesDepuisFin.at(-1).repondue;
  const dernierContact = [...contacts, ...relances.map((r) => r.date).filter((d) => d <= aujourdhui)].sort().at(-1) ?? fin;

  if (aujourdhui >= fin && j < 120 && !bilanDecline && !rendezVous.some((d) => d >= fin && d <= aujourdhui) && !relanceSansSuite) {
    const dateLimite = plus(debut, DELAI_BILAN);
    const retard = dateLimite < aujourdhui ? `bilan en retard (prévu avant le ${dateLimite})` : 'bilan à faire';
    return { action: rdv(client), pour: 'Hugues', dateLimite, jalon: `fin du challenge · ${retard}` };
  }
  if (!serieEpuisee && ecart(dernierContact, aujourdhui) >= SEUIL_SILENCE) {
    return { action: gros ? 'Appel' : 'Mail', pour: 'Pierre', dateLimite: aujourdhui, jalon: `aucun échange depuis ${ecart(dernierContact, aujourdhui)} jours` };
  }

  const jalons = [
    ...(serieEpuisee ? [] : [[plus(dernierContact, SEUIL_SILENCE), `${SEUIL_SILENCE} jours sans échange`]]),
    ...[120, 213, 395].map((n) => [plus(debut, n), `J+${n}`]),
  ].filter(([d]) => d > aujourdhui).sort(([a], [b]) => a.localeCompare(b));
  return {
    action: 'Aucune',
    pour: null,
    dateLimite: null,
    revue: jalons[0]?.[0] ?? null,
    jalon: jalons.length ? `prochain jalon ${jalons[0][1]} le ${jalons[0][0]}` : 'aucun jalon',
  };
}

function suivi(choix, enCours, aujourdhui) {
  if (!enCours) return choix;
  const depuis = enCours.reporteAu ?? enCours.date;
  if (depuis > aujourdhui) {
    return { action: 'Attente', pour: null, dateLimite: depuis, jalon: `${enCours.action} reporté au ${depuis}`, enCours };
  }
  if (enCours.action !== choix.action) return { ...choix, obsolete: enCours };
  const creneau = enCours.reporteAu ?? enCours.creneau;
  if (creneau && creneau < aujourdhui) return { ...choix, enCours, question: true };
  return { ...choix, enCours, oublie: joursOuvres(depuis, aujourdhui) >= OUBLI };
}

export function decider(client, aujourdhui, note = noter(client, aujourdhui).note) {
  const { enCours, refusParAction: refuses } = lireNotes(client.notesRelais);
  let choix = brute(client, aujourdhui);
  if ((refuses[choix.action] ?? 0) >= MAX_REFUS) {
    const suivante = ESCALADE.slice(ESCALADE.indexOf(choix.action) + 1).find((a) => (refuses[a] ?? 0) < MAX_REFUS);
    choix = suivante && ESCALADE.includes(choix.action)
      ? { ...choix, action: suivante, jalon: `${choix.jalon} · ${choix.action} refusé ${MAX_REFUS} fois` }
      : { action: 'Aucune', pour: 'Hugues', dateLimite: null, jalon: `${choix.action} refusé ${MAX_REFUS} fois : à voir avec Hugues` };
  }
  choix = suivi(choix, enCours, aujourdhui);

  const aFaire = !['Aucune', 'Attente'].includes(choix.action);
  const urgent = aFaire && (Boolean(client.refus) || (note ?? 0) >= 8 || choix.dateLimite <= aujourdhui || Boolean(choix.oublie));
  const montant = client.montant ?? client.montant12mois ?? PRIX_PLANCHER;
  return { ...choix, gros: estGros(client), aFaire, urgent, priorite: (note ?? 0) * montant };
}

export function passage(clients, aujourdhui) {
  const tous = clients.map((c) => {
    const n = noter(c, aujourdhui);
    return { id: c.id, j: ecart(c.debut, aujourdhui), ...n, ...decider(c, aujourdhui, n.note) };
  });
  const jour = tous
    .filter((r) => r.aFaire)
    .sort((a, b) => Number(b.urgent) - Number(a.urgent) || b.priorite - a.priorite)
    .slice(0, MAX_PAR_JOUR);
  return { jour, tous };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [fichier, aujourdhui = new Date().toISOString().slice(0, 10)] = process.argv.slice(2);
  const donnees = JSON.parse(readFileSync(fichier, 'utf8'));
  const clients = Array.isArray(donnees) ? donnees : donnees.clients;
  console.log(JSON.stringify(passage(clients, aujourdhui), null, 2));
}
