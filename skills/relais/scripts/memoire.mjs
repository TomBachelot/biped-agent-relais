export const EVENEMENTS = ['proposé', 'envoyé', 'modifié', 'fait', 'refusé', 'reporté', 'obsolète', 'réponse'];

const MOTIF = /^\[Relais\] (\d{4}-\d{2}-\d{2}) · ([^·]+?) · ([^·]+?)(?: · ([\s\S]*))?$/;
const JOUR = 86400000;

export function lireNote(texte) {
  const m = MOTIF.exec(String(texte).trim());
  if (!m || !EVENEMENTS.includes(m[2])) return null;
  const [, date, evenement, action, reste = ''] = m;
  const e = { date, evenement, action };
  const parties = reste ? reste.split(' · ') : [];
  for (let i = 0; i < parties.length; i += 1) {
    const p = parties[i];
    if (p.startsWith('texte : ')) {
      e.texte = parties.slice(i).join(' · ').slice('texte : '.length);
      break;
    }
    let x;
    if ((x = /^brouillon (\S+)(?: (\S+))?$/.exec(p))) {
      e.brouillon = x[1];
      if (x[2]) e.lien = x[2];
    } else if ((x = /^créneau (\d{4}-\d{2}-\d{2})(?: (\S+))?(?: (\S+))?$/.exec(p))) {
      e.creneau = x[1];
      if (x[2]) e.idAgenda = x[2];
      if (x[3]) e.lien = x[3];
    } else if ((x = /^au (\d{4}-\d{2}-\d{2})$/.exec(p))) e.au = x[1];
  }
  return e;
}

export function lireNotes(textes = []) {
  const evenements = textes.map(lireNote).filter(Boolean).sort((a, b) => a.date.localeCompare(b.date));
  const refusParAction = {};
  let enCours = null;
  for (const e of evenements) {
    if (e.evenement === 'refusé') refusParAction[e.action] = (refusParAction[e.action] ?? 0) + 1;
    if (e.evenement === 'proposé') {
      enCours = { ...e };
    } else if (enCours && e.action === enCours.action) {
      if (e.evenement === 'reporté') enCours.reporteAu = e.au;
      else if (e.evenement !== 'réponse') enCours = null;
    }
  }
  return { evenements, enCours, refusParAction };
}

export function joursOuvres(de, a) {
  let n = 0;
  for (let t = Date.parse(`${de}T00:00:00Z`) + JOUR; t <= Date.parse(`${a}T00:00:00Z`); t += JOUR) {
    const jour = new Date(t).getUTCDay();
    if (jour !== 0 && jour !== 6) n += 1;
  }
  return n;
}
