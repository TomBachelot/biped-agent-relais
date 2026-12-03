import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { lireNote } from './memoire.mjs';
import { code } from './slack.mjs';

const JOUR = 86400000;
const ecart = (de, a) => Math.round((Date.parse(`${a}T00:00:00Z`) - Date.parse(`${de}T00:00:00Z`)) / JOUR);
export const HORIZON = 395;

export function renouvellement(challenges, mois) {
  const [annee, m] = mois.split('-').map(Number);
  const finMois = new Date(Date.UTC(annee, m, 0)).toISOString().slice(0, 10);
  let jugeables = 0;
  let revenus = 0;
  for (const { debuts } of challenges) {
    const tries = [...debuts].sort();
    const depart = tries.filter((d) => ecart(d, finMois) >= HORIZON && ecart(d, finMois) < HORIZON + 365).at(-1);
    if (!depart) continue;
    jugeables += 1;
    if (tries.some((d) => ecart(depart, d) > 0 && ecart(depart, d) <= HORIZON)) revenus += 1;
  }
  return { jugeables, revenus };
}

function ligneRenouvellement(challenges, mois) {
  if (challenges == null) return 'inconnu';
  const { jugeables, revenus } = renouvellement(challenges, mois);
  if (!jugeables) return 'inconnu (aucun client jugeable)';
  return `${Math.round((100 * revenus) / jugeables)} % des clients jugeables revenus dans les 13 mois (${revenus} sur ${jugeables})`;
}

const euros = (n) => `${String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ')} € HT`;
const nomMois = (mois) =>
  new Date(`${mois}-15T12:00:00Z`).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric', timeZone: 'UTC' });

export function bilanMensuel({ mois, notes = [], ventes = null, challenges = null, aCorriger = [], demo = false }) {
  const evenements = notes
    .map((n) => ({ id: n.id, ...lireNote(n.texte) }))
    .filter((e) => e.date?.startsWith(mois));
  const compter = (ev, filtre = () => true) => evenements.filter((e) => e.evenement === ev && filtre(e)).length;
  const proposees = (actions) => compter('proposé', (e) => actions.includes(e.action));

  const total = compter('proposé');
  const rdv = proposees(['RDV physique', 'RDV visio']);
  const autres = total - proposees(['Mail', 'Appel']) - rdv;
  const detail = [`mail ${proposees(['Mail'])}`, `appel ${proposees(['Appel'])}`, `rendez-vous ${rdv}`];
  if (autres) detail.push(`autre ${autres}`);
  const reconquete = new Set(evenements.filter((e) => e.evenement === 'proposé' && e.action === 'Reconquête').map((e) => e.id)).size;
  const revenus = ventes == null
    ? 'inconnu'
    : `${ventes.length}${ventes.length ? `, pour ${euros(ventes.reduce((s, v) => s + (v.montant ?? 0), 0))}` : ''}`;

  const lignes = [
    `📊 Relais · bilan de ${nomMois(mois)}`,
    `- Propositions : ${total} (${detail.join(', ')})`,
    `- Validées : ${compter('envoyé') + compter('fait')} · modifiées puis envoyées : ${compter('modifié')} · refusées : ${compter('refusé')} · reportées : ${compter('reporté')}`,
    `- Réponses de clients : ${compter('réponse')}`,
    `- Clients revenus (nouvelle transaction gagnée) : ${revenus}`,
    `- Renouvellement : ${ligneRenouvellement(challenges, mois)}`,
    `- Clients passés en reconquête : ${reconquete}`,
  ];
  if (aCorriger.length) {
    const liste = aCorriger.map((f) => `${demo ? code(f.id) : f.nom} (${f.raison})`).join(', ');
    lignes.push(`- Fiches à corriger dans HubSpot : ${liste}`);
  }
  return lignes.join('\n');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  console.log(bilanMensuel(JSON.parse(readFileSync(process.argv[2], 'utf8'))));
}
