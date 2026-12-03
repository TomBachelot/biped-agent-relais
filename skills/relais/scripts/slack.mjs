import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { passage } from './decision.mjs';
import { estOuvre } from './calendrier.mjs';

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

function de(texte) {
  return texte.startsWith('le ') ? `du ${texte.slice(3)}` : `de ${texte}`;
}

function aQui(texte) {
  return texte.startsWith('le ') ? `au ${texte.slice(3)}` : `à ${texte}`;
}

function couleur(note) {
  if (note == null) return '⚪';
  if (note >= 8) return '🔴';
  if (note >= 5) return '🟠';
  return '🟢';
}

function texteAction(r, a, demo) {
  const qui = a.contact ? personne(a.contact, demo) : '';
  const avec = qui ? ` ${qui}` : '';
  const bilan = r.jalon.startsWith('fin du challenge');
  switch (r.action) {
    case 'Mail': return `Mail ${aQui(qui || 'l\'interlocuteur')}`;
    case 'Appel': return `Appeler ${qui || 'l\'interlocuteur'}`;
    case 'RDV physique': return `RDV ${bilan ? 'bilan ' : ''}sur place${avec ? ` avec${avec}` : ''}`;
    case 'RDV visio': return `RDV ${bilan ? 'bilan ' : ''}visio${avec ? ` avec${avec}` : ''}`;
    case 'Décideur':
      if (demo && a.contact?.role) return `Contacter le décideur (${a.contact.role})`;
      return `Contacter le décideur${avec}`;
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
  const nom = nomClient(r.id, a, demo);
  const note = r.note == null ? 'pas encore de note' : `${a.provisoire ? 'provisoire ' : ''}${r.note}/10`;
  const lignes = [
    `${couleur(r.note)} *${nom}* · ${note} · J+${r.j}`,
    `Note${a.provisoire ? ' provisoire' : ''} : ${r.detail}`,
    r.question
      ? `❓ Comment s'est passé ${lien(r.action === 'Appel' ? 'l\'appel' : 'le rendez-vous', r.enCours.lien, demo)} prévu le ${jjmm(r.enCours.reporteAu ?? r.enCours.creneau)} ? Dis-le-moi ici, je prépare la suite.`
      : `→ ${texteAction(r, a, demo)} · ${r.pour} · ${quand(r.dateLimite, aujourdhui)}`,
  ];

  const { dernierEchange: e, derniereReponse: rep, derniereRelance: rel, dernierRdv: rdv } = a;
  const canal = (x) => lien(x.canal, x.lien, demo);
  if (e && !memeEchange(e, rep) && !(rdv && e.date === rdv.date)) {
    lignes.push(`Dernier échange : ${jjmm(e.date)} · ${canal(e)} ${de(personne(e.qui, demo))}`);
  }
  if (rep) {
    lignes.push(`Dernière réponse : ${jjmm(rep.date)} · ${canal(rep)} ${de(personne(rep.qui, demo))}${rep.citation ? ` : « ${rep.citation} »` : ''}`);
  }
  if (rel) {
    lignes.push(`Dernière relance : ${jjmm(rel.date)} · ${canal(rel)} ${de(personne(rel.qui, demo))} · sans réponse`);
  }
  if (rdv) {
    const cr = rdv.compteRendu ? ` · ${lien('compte rendu', rdv.compteRendu, demo)}` : '';
    lignes.push(`Dernier RDV : ${jjmm(rdv.date)} · ${rdv.type}${cr}${rdv.resume ? ` : ${rdv.resume}` : ''}`);
  }
  if (a.pret && !r.question) {
    lignes.push(`Prêt : ${lien(a.pret.texte, a.pret.lien, demo)}${a.pret.complement ? ` ${a.pret.complement}` : ''}`);
  }
  if (r.enCours && !r.question) {
    lignes.push(`⏳ ${lien('Prêt', r.enCours.lien, demo)} depuis le ${jjmm(r.enCours.reporteAu ?? r.enCours.date)}, pas encore traité${r.oublie ? ' · Hugues, tu peux regarder ?' : ''}`);
  }
  return lignes.join('\n');
}

function nomClient(id, a, demo) {
  return demo ? code(id) : lien(a.nom ?? code(id), a.lien, demo);
}

export function messageSlack(donnees, aujourdhui) {
  const { clients, aVerifier = [], sourcesNonLues = [], nonLus = 0, demo = false } = donnees;
  if (!estOuvre(aujourdhui)) return '';
  const { jour, tous } = passage(clients, aujourdhui);
  const affichage = Object.fromEntries(clients.map((c) => [c.id, c.affichage ?? {}]));
  const obsoletes = tous.filter((r) => r.obsolete);
  if (!jour.length && !sourcesNonLues.length && !obsoletes.length && !nonLus) return '';

  const n = jour.length;
  const compte = n ? `${n} client${n > 1 ? 's' : ''} à voir` : 'aucun client à voir';
  const parties = [`☀️ Relais · ${jourLong(aujourdhui)} · ${compte}`];
  for (const s of sourcesNonLues) {
    const alerte = s.joursDeSuite >= 3 ? ` ${s.joursDeSuite}ᵉ jour de suite : Hugues, tu peux regarder ?` : '';
    parties.push(`⚠️ Je n'ai pas pu lire ${s.source}. Pour réparer : ${s.reparation}. Notes provisoires, aucune relance fondée sur le silence.${alerte}`);
  }
  for (const r of jour) parties.push(bloc(r, affichage[r.id], aujourdhui, demo));
  if (obsoletes.length) {
    const liste = obsoletes.map((r) => `${nomClient(r.id, affichage[r.id], demo)} (${lien(`${r.obsolete.creneau ? 'créneau' : 'brouillon'} ${r.obsolete.action}`, r.obsolete.lien, demo)} du ${jjmm(r.obsolete.date)})`).join(' · ');
    parties.push(`🧹 Plus utile, tu peux supprimer : ${liste}`);
  }
  if (nonLus) {
    parties.push(`📚 ${nonLus} client${nonLus > 1 ? 's' : ''} pas encore lu${nonLus > 1 ? 's' : ''} : je continue au prochain passage.`);
  }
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
