import { pathToFileURL } from 'node:url';

const JOUR = 86400000;
const FERIES_FIXES = ['01-01', '05-01', '05-08', '07-14', '08-15', '11-01', '11-11', '12-25'];
const iso = (t) => new Date(t).toISOString().slice(0, 10);

function paques(annee) {
  const a = annee % 19;
  const b = Math.floor(annee / 100);
  const c = annee % 100;
  const h = (19 * a + b - Math.floor(b / 4) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30;
  const l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - (c % 4)) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const n = h + l - 7 * m + 114;
  return Date.UTC(annee, Math.floor(n / 31) - 1, (n % 31) + 1);
}

export function estFerie(date) {
  if (FERIES_FIXES.includes(date.slice(5))) return true;
  const p = paques(Number(date.slice(0, 4)));
  return [1, 39, 50].some((n) => iso(p + n * JOUR) === date);
}

export function estOuvre(date) {
  const jour = new Date(`${date}T00:00:00Z`).getUTCDay();
  return jour !== 0 && jour !== 6 && !estFerie(date);
}

export function joursOuvres(de, a) {
  let n = 0;
  for (let t = Date.parse(`${de}T00:00:00Z`) + JOUR; t <= Date.parse(`${a}T00:00:00Z`); t += JOUR) {
    if (estOuvre(iso(t))) n += 1;
  }
  return n;
}

export function premierOuvreDuMois(date) {
  if (!estOuvre(date)) return false;
  for (let t = Date.parse(`${date.slice(0, 8)}01T00:00:00Z`); iso(t) < date; t += JOUR) {
    if (estOuvre(iso(t))) return false;
  }
  return true;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const date = process.argv[2] ?? new Date().toISOString().slice(0, 10);
  console.log(JSON.stringify({ date, ouvre: estOuvre(date), premierOuvreDuMois: premierOuvreDuMois(date) }));
}
