import Link from "next/link";
import { exigerUtilisateur } from "@/lib/supabase";
import { aujourdhuiParis, evaluer, type TypeAction } from "@/lib/regles";
import { LIBELLE_ACTION, LIBELLE_STATUT } from "@/lib/modeles";
import { confirmerRdv, decider, preparerBrouillon } from "../../actions";
import { Badge } from "../../badge";
import { Entete, Erreur } from "../../entete";

export const instant = false;

type Action = {
  id: string;
  type: TypeAction;
  brouillon: string;
  statut: string;
  cree_le: string;
  decide_le: string | null;
};

function date(valeur: string | null) {
  if (!valeur) return "—";
  return new Intl.DateTimeFormat("fr-FR", { timeZone: "Europe/Paris", dateStyle: "short" }).format(new Date(valeur));
}

function signal(valeur: boolean | null) {
  if (valeur === null) return "non mesuré";
  return valeur ? "trouvé" : "non retrouvé";
}

export default async function Client({ params, searchParams }: PageProps<"/clients/[id]">) {
  const { supabase } = await exigerUtilisateur();
  const { id } = await params;
  const { erreur } = await searchParams;

  const [{ data: client, error }, { data: actions, error: errActions }] = await Promise.all([
    supabase.from("clients").select("*").eq("id", id).maybeSingle(),
    supabase.from("actions").select("*").eq("client_id", id).order("cree_le", { ascending: false }),
  ]);

  if (error || !client) {
    return (
      <>
        <Entete />
        <main className="mx-auto max-w-4xl px-4 py-6">
          <Erreur message={error ? "Impossible de charger ce client." : "Client introuvable."} />
          <Link href="/" className="text-sm underline">Retour à la liste</Link>
        </main>
      </>
    );
  }

  const e = evaluer(client, aujourdhuiParis());
  const liste = (actions ?? []) as Action[];
  const enAttente = liste.filter((a) => a.statut === "a_valider");
  const historique = liste.filter((a) => a.statut !== "a_valider");
  const dejaPrepare = enAttente.some((a) => a.type === e.type);

  return (
    <>
      <Entete />
      <main className="mx-auto max-w-4xl space-y-8 px-4 py-6">
        <div>
          <Link href="/" className="text-sm text-gray-600 underline">← Retour à la liste</Link>
          <h1 className="mt-2 flex items-center gap-3 text-xl font-semibold">
            {client.code} <Badge couleur={e.couleur} />
          </h1>
        </div>

        <Erreur message={typeof erreur === "string" ? erreur : undefined} />
        <Erreur message={errActions ? "Impossible de charger les actions." : undefined} />

        <section>
          <dl className="grid grid-cols-1 gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
            <div><dt className="text-gray-600">Dernier début de challenge</dt><dd>{date(client.dernier_debut)} (il y a {e.jours} jours)</dd></div>
            <div><dt className="text-gray-600">Prochain challenge prévu</dt><dd>{date(client.prochain_prevu)}</dd></div>
            <div><dt className="text-gray-600">Nombre de challenges</dt><dd>{client.nb_challenges}</dd></div>
            <div><dt className="text-gray-600">Échange dans les 60 jours</dt><dd>{signal(client.echange_60j)}</dd></div>
            <div>
              <dt className="text-gray-600">Rendez-vous dans les 120 jours</dt>
              <dd>{signal(client.rdv_120j)}{client.rdv_confirme && " (rendez-vous confirmé manuellement)"}</dd>
            </div>
          </dl>
        </section>

        <section className="rounded border border-gray-200 p-4">
          <h2 className="font-semibold">Raison</h2>
          <p className="mt-1 text-sm">{e.raison}</p>
          <h2 className="mt-4 font-semibold">Action proposée</h2>
          <p className="mt-1 text-sm">{e.type ? LIBELLE_ACTION[e.type] : "Aucune action"}</p>
          <div className="mt-4 flex flex-wrap gap-2">
            {e.type && !dejaPrepare && (
              <form action={preparerBrouillon}>
                <input type="hidden" name="client_id" value={client.id} />
                <button className="rounded bg-gray-900 px-3 py-2 text-sm text-white hover:bg-gray-700">Préparer le brouillon</button>
              </form>
            )}
            {e.couleur === "orange" && (
              <form action={confirmerRdv}>
                <input type="hidden" name="client_id" value={client.id} />
                <button className="rounded border border-gray-300 px-3 py-2 text-sm hover:bg-gray-50">Rendez-vous déjà fait</button>
              </form>
            )}
          </div>
        </section>

        {enAttente.map((a) => (
          <section key={a.id} className="rounded border border-gray-200 p-4">
            <h2 className="font-semibold">Brouillon : {LIBELLE_ACTION[a.type]}</h2>
            <p className="mt-1 text-sm text-gray-600">Préparé le {date(a.cree_le)}</p>
            <form action={decider} className="mt-3 space-y-3">
              <input type="hidden" name="client_id" value={client.id} />
              <input type="hidden" name="action_id" value={a.id} />
              <textarea
                name="brouillon"
                defaultValue={a.brouillon}
                rows={12}
                className="w-full rounded border border-gray-300 p-3 font-mono text-sm"
              />
              <p className="text-sm font-medium">Rien n&apos;est envoyé. La validation enregistre seulement votre décision.</p>
              <div className="flex gap-2">
                <button name="decision" value="valide" className="rounded bg-gray-900 px-3 py-2 text-sm text-white hover:bg-gray-700">Valider</button>
                <button name="decision" value="refuse" className="rounded border border-gray-300 px-3 py-2 text-sm hover:bg-gray-50">Refuser</button>
              </div>
            </form>
          </section>
        ))}

        <section>
          <h2 className="mb-2 font-semibold">Historique des actions</h2>
          {historique.length === 0 ? (
            <p className="text-sm text-gray-600">Aucune action décidée pour ce client.</p>
          ) : (
            <ul className="divide-y divide-gray-200 border-y border-gray-200">
              {historique.map((a) => (
                <li key={a.id} className="py-3 text-sm">
                  <div className="flex flex-wrap gap-2">
                    <span className="font-medium">{LIBELLE_ACTION[a.type]}</span>
                    <span>{LIBELLE_STATUT[a.statut] ?? a.statut}</span>
                    <span className="text-gray-600">le {date(a.decide_le)}</span>
                  </div>
                  <details className="mt-1">
                    <summary className="cursor-pointer text-gray-600">Voir le texte</summary>
                    <pre className="mt-2 whitespace-pre-wrap font-sans">{a.brouillon}</pre>
                  </details>
                </li>
              ))}
            </ul>
          )}
        </section>
      </main>
    </>
  );
}
