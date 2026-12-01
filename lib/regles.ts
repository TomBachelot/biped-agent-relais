export type Couleur = "rouge" | "orange" | "vert" | "gris" | "reconquete";
export type TypeAction = "prise_de_contact" | "rdv_bilan" | "relance" | "reconquete";

export type ClientRegles = {
  dernier_debut: string;
  echange_60j: boolean | null;
  rdv_120j: boolean | null;
  rdv_confirme: boolean;
  prochain_prevu: string | null;
};

export type Evaluation = {
  couleur: Couleur;
  type: TypeAction | null;
  raison: string;
  jours: number;
};

const JOUR = 86_400_000;
const ORDRE: Couleur[] = ["rouge", "orange", "vert", "gris", "reconquete"];
const ECHEANCES = [60, 120, 395];

export function aujourdhuiParis(date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris" }).format(date);
}

function joursEntre(debut: string, fin: string): number {
  return Math.round((Date.parse(fin) - Date.parse(debut)) / JOUR);
}

export function evaluer(client: ClientRegles, aujourdhui: string): Evaluation {
  const jours = joursEntre(client.dernier_debut, aujourdhui);

  if (client.prochain_prevu && client.prochain_prevu >= aujourdhui) {
    return { couleur: "vert", type: null, raison: "Prochain challenge déjà prévu.", jours };
  }
  if (jours > 395) {
    return { couleur: "reconquete", type: "reconquete", raison: "Plus de 13 mois sans retour.", jours };
  }
  if (client.echange_60j === null) {
    return { couleur: "gris", type: null, raison: "Échanges non mesurés.", jours };
  }
  if (client.echange_60j === false) {
    return {
      couleur: "rouge",
      type: jours < 213 ? "prise_de_contact" : "relance",
      raison:
        jours <= 60
          ? `Aucun échange retrouvé pour l'instant, il reste ${60 - jours} jours avant le 60e jour.`
          : "Aucun échange retrouvé dans les 60 jours.",
      jours,
    };
  }
  if (jours > 60 && !(client.rdv_120j === true || client.rdv_confirme)) {
    return {
      couleur: "orange",
      type: jours < 213 ? "rdv_bilan" : "relance",
      raison:
        (jours <= 120
          ? `Pas encore de rendez-vous retrouvé, il reste ${120 - jours} jours avant le 120e.`
          : "Un échange, mais aucun rendez-vous retrouvé dans les 4 mois.") +
        " Hypothèse à confirmer.",
      jours,
    };
  }
  const base = jours <= 60 ? "Échange retrouvé dans les 60 jours" : "Échange et rendez-vous retrouvés";
  if (jours >= 213) {
    return { couleur: "vert", type: "relance", raison: `${base}, plus de 7 mois depuis le dernier challenge : relance conseillée.`, jours };
  }
  return { couleur: "vert", type: null, raison: `${base}, rien à faire pour l'instant.`, jours };
}

export function joursAvantEcheance(jours: number): number {
  const echeance = ECHEANCES.find((e) => e >= jours);
  return echeance === undefined ? Infinity : echeance - jours;
}

export function comparer(a: Evaluation, b: Evaluation): number {
  const ordre = ORDRE.indexOf(a.couleur) - ORDRE.indexOf(b.couleur);
  if (ordre !== 0) return ordre;
  if (a.couleur === "rouge" || a.couleur === "orange") {
    return joursAvantEcheance(a.jours) - joursAvantEcheance(b.jours);
  }
  return 0;
}
