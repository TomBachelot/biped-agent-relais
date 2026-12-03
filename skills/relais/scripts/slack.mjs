import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { passage } from './decision.mjs';

const jjmm = (d) => `${d.slice(8, 10)}/${d.slice(5, 7)}`;
const jourLong = (d) =>
  new Date(`${d}T12:00:00Z`).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });

export function code(id) {
  return `Client ${String(id).replace(/[^0-9a-z]/gi, '').slice(-4)}`;
}

function lien(texte, url, demo) {
  return url && !demo ? `<${url}|${texte}>` : texte;
}

function personne(p, demo) {
  if (!p) return '';
  if (typeof p === 'string') return p;
  if (demo) return p.role ? `le contact ${p.role}` : 'le contact';
  return `${lien(p.nom, p.lien, demo)}${p.role ? ` (${p.role})` : ''}`;
}

function couleur(note) {
  if (note == null) return '⚪';
  if (note >= 8) return '🔴';
  if (note >= 5) return '🟠';
  return '🟢';
}

function texteAction(r, a, demo) {
  const avec = a.contact ? ` ${personne(a.contact, demo)}` : '';
  const bilan = r.jalon.startsWith('fin du challenge');
  switch (r.action) {
    case 'Mail': return `Mail à${avec || ' l\'interlocuteur'}`;
    case 'Appel': return `Appeler${avec || ' l\'interlocuteur'}`;
    case 'RDV physique': return `RDV ${bilan ? 'bilan ' : ''}sur place${avec ? ` avec${avec}` : ''}`;
    case 'RDV visio': return `RDV ${bilan ? 'bilan ' : ''}visio${avec ? ` avec${avec}` : ''}`;
    case 'Décideur': return `Contacter le décideur${avec}`;
    case 'Promesse': return `Tenir la promesse : ${r.jalon.replace('promesse non tenue : ', '')}`;
    case 'Reconquête': return `Reconquête${avec ? ` avec${avec}` : ''}`;
    default: return r.action;
  }
}

function quand(dateLimite, aujourdhui) {
  if (dateLimite > aujourdhui) return `avant le ${jjmm(dateLimite)}`;
  if (dateLimite < aujourdhui) return `aujourd'hui (prévu le ${jjmm(dateLimite)})`;
  return 'aujourd\'hui';
}

function memeEchange(a, b) {
  return a && b && a.date === b.date && a.canal === b.canal;
}

function bloc(r, a, aujourdhui, demo) {
  const nom = demo ? code(r.id) : lien(a.nom ?? code(r.id), a.lien, demo);
  const note = r.note == null ? 'pas encore de note' : `${a.provisoire ? 'provisoire ' : ''}${r.note}/10`;
  const lignes = [
    `${couleur(r.note)} *${nom}* · ${note} · J+${r.j}`,
    `Note${a.provisoire ? ' provisoire' : ''} : ${r.detail}`,
    `→ ${texteAction(r, a, demo)} · ${r.pour} · ${quand(r.dateLimite, aujourdhui)}`,
  ];

  const { dernierEchange: e, derniereReponse: rep, derniereRelance: rel, dernierRdv: rdv } = a;
  const canal = (x) => lien(x.canal, x.lien, demo);
  if (e && !memeEchange(e, rep) && !(rdv && e.date === rdv.date)) {
    lignes.push(`Dernier échange : ${jjmm(e.date)} · ${canal(e)} de ${personne(e.qui, demo)}`);
  }
  if (rep) {
    lignes.push(`Dernière réponse : ${jjmm(rep.date)} · ${canal(rep)} de ${personne(rep.qui, demo)}${rep.citation ? ` : « ${rep.citation} »` : ''}`);
  }
  if (rel) {
    lignes.push(`Dernière relance : ${jjmm(rel.date)} · ${canal(rel)} de ${personne(rel.qui, demo)} · sans réponse`);
  }
  if (rdv) {
    const cr = rdv.compteRendu ? ` · ${lien('compte rendu', rdv.compteRendu, demo)}` : '';
    lignes.push(`Dernier RDV : ${jjmm(rdv.date)} · ${rdv.type}${cr}${rdv.resume ? ` : ${rdv.resume}` : ''}`);
  }
  if (a.pret) {
    lignes.push(`Prêt : ${lien(a.pret.texte, a.pret.lien, demo)}${a.pret.complement ? ` ${a.pret.complement}` : ''}`);
  }
  return lignes.join('\n');
}

export function messageSlack(donnees, aujourdhui) {
  const { clients, aVerifier = [], sourcesNonLues = [], demo = false } = donnees;
  const { jour } = passage(clients, aujourdhui);
  if (!jour.length && !sourcesNonLues.length) return '';

  const affichage = Object.fromEntries(clients.map((c) => [c.id, c.affichage ?? {}]));
  const n = jour.length;
  const parties = [`☀️ Relais · ${jourLong(aujourdhui)} · ${n} client${n > 1 ? 's' : ''} à voir`];
  for (const s of sourcesNonLues) {
    parties.push(`⚠️ Je n'ai pas pu lire ${s.source}. Pour réparer : ${s.reparation}. Notes provisoires, aucune relance fondée sur le silence.`);
  }
  for (const r of jour) parties.push(bloc(r, affichage[r.id], aujourdhui, demo));
  if (aVerifier.length) {
    const liste = aVerifier.map((v) => `${demo ? code(v.id) : lien(v.nom, v.lien, demo)}, ${v.raison}`).join(' · ');
    parties.push(`🔎 À vérifier : ${liste}`);
  }
  return parties.join('\n\n');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [fichier, aujourdhui = new Date().toISOString().slice(0, 10)] = process.argv.slice(2);
  const message = messageSlack(JSON.parse(readFileSync(fichier, 'utf8')), aujourdhui);
  console.log(message || '(jour calme : pas de message)');
}
