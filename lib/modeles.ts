import type { Couleur, TypeAction } from "./regles.ts";

export const LIBELLE_COULEUR: Record<Couleur, string> = {
  rouge: "Rouge",
  orange: "Orange",
  vert: "Vert",
  gris: "Gris",
  reconquete: "Reconquête",
};

export const STYLE_COULEUR: Record<Couleur, string> = {
  rouge: "bg-red-50 text-red-800 border-red-200",
  orange: "bg-orange-50 text-orange-800 border-orange-200",
  vert: "bg-green-50 text-green-800 border-green-200",
  gris: "bg-gray-100 text-gray-700 border-gray-300",
  reconquete: "bg-violet-50 text-violet-800 border-violet-200",
};

export const LIBELLE_ACTION: Record<TypeAction, string> = {
  prise_de_contact: "Prise de contact",
  rdv_bilan: "Rendez-vous bilan",
  relance: "Relance",
  reconquete: "Reconquête",
};

export const LIBELLE_STATUT: Record<string, string> = {
  a_valider: "À valider",
  valide: "Validé",
  refuse: "Refusé",
};

export const MODELES: Record<TypeAction, string> = {
  prise_de_contact: `Bonjour [Prénom],

J'espère que vos équipes gardent un bon souvenir de votre dernier challenge Biped.
Auriez-vous 15 minutes cette semaine ou la suivante pour un court échange ? J'aimerais recueillir vos retours et voir ce qui pourrait être utile pour la suite.

Bien cordialement,
[Votre nom]`,
  rdv_bilan: `Bonjour [Prénom],

Merci encore pour notre dernier échange.
Je vous propose un rendez-vous bilan de 30 minutes pour faire le point sur votre challenge : participation, retours des équipes et pistes pour la prochaine édition.
Quels créneaux vous conviendraient dans les deux prochaines semaines ?

Bien cordialement,
[Votre nom]`,
  relance: `Bonjour [Prénom],

Je reviens vers vous au sujet de votre prochain challenge Biped.
Si vous le souhaitez, je peux vous proposer quelques dates et un format adapté à vos équipes. Un appel de 15 minutes suffirait pour en parler.

Bien cordialement,
[Votre nom]`,
  reconquete: `Bonjour [Prénom],

Cela fait un moment que nous n'avons pas organisé de challenge ensemble.
Nous avons fait évoluer nos formats et j'aimerais vous les présenter en 20 minutes, sans engagement.
Seriez-vous disponible dans les prochaines semaines ?

Bien cordialement,
[Votre nom]`,
};
