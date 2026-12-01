import type { Couleur } from "@/lib/regles";
import { LIBELLE_COULEUR, STYLE_COULEUR } from "@/lib/modeles";

export function Badge({ couleur }: { couleur: Couleur }) {
  return (
    <span className={`inline-block rounded border px-2 py-0.5 text-xs font-medium ${STYLE_COULEUR[couleur]}`}>
      {LIBELLE_COULEUR[couleur]}
    </span>
  );
}
