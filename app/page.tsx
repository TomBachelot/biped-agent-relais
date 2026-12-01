import Link from "next/link";
import { exigerUtilisateur } from "@/lib/supabase";
import { aujourdhuiParis, comparer, evaluer, type Couleur } from "@/lib/regles";
import { LIBELLE_ACTION, LIBELLE_COULEUR } from "@/lib/modeles";
import { Badge } from "./badge";
import { Entete, Erreur } from "./entete";

export const instant = false;

const COULEURS: Couleur[] = ["rouge", "orange", "vert", "gris", "reconquete"];

export default async function Home({ searchParams }: PageProps<"/">) {
  const { supabase } = await exigerUtilisateur();
  const { couleur } = await searchParams;
  const filtre = COULEURS.find((c) => c === couleur);

  const { data, error } = await supabase.from("clients").select("*");
  const aujourdhui = aujourdhuiParis();
  const lignes = (data ?? [])
    .map((client) => ({ client, e: evaluer(client, aujourdhui) }))
    .sort((a, b) => comparer(a.e, b.e) || String(a.client.code).localeCompare(String(b.client.code), "fr", { numeric: true }));
  const affichees = filtre ? lignes.filter((l) => l.e.couleur === filtre) : lignes;

  return (
    <>
      <Entete />
      <main className="mx-auto max-w-4xl px-4 py-6">
        <h1 className="mb-4 text-xl font-semibold">Clients à suivre</h1>
        <Erreur message={error ? "Impossible de charger les clients. Réessayez plus tard." : undefined} />

        <nav className="mb-6 flex flex-wrap gap-2 text-sm">
          <Link href="/" className={`rounded border px-3 py-1 ${!filtre ? "border-gray-900 font-medium" : "border-gray-300"}`}>
            Tous ({lignes.length})
          </Link>
          {COULEURS.map((c) => (
            <Link
              key={c}
              href={`/?couleur=${c}`}
              className={`rounded border px-3 py-1 ${filtre === c ? "border-gray-900 font-medium" : "border-gray-300"}`}
            >
              {LIBELLE_COULEUR[c]} ({lignes.filter((l) => l.e.couleur === c).length})
            </Link>
          ))}
        </nav>

        {!error && affichees.length === 0 && (
          <p className="rounded border border-gray-200 px-4 py-6 text-center text-gray-600">
            {lignes.length === 0 ? "Aucun client chargé" : "Aucun client dans cette catégorie"}
          </p>
        )}

        <ul className="divide-y divide-gray-200 border-y border-gray-200">
          {affichees.map(({ client, e }) => (
            <li key={client.id}>
              <Link href={`/clients/${client.id}`} className="block px-2 py-3 hover:bg-gray-50">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-medium">{client.code}</span>
                  <Badge couleur={e.couleur} />
                  <span className="ml-auto text-sm text-gray-600">
                    {e.type ? LIBELLE_ACTION[e.type] : "Aucune action"}
                  </span>
                </div>
                <p className="mt-1 text-sm text-gray-700">{e.raison}</p>
              </Link>
            </li>
          ))}
        </ul>
      </main>
    </>
  );
}
