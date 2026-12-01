import { redirect } from "next/navigation";
import { creerClient } from "@/lib/supabase";
import { seConnecter } from "../actions";
import { Erreur } from "../entete";

export const instant = false;

export default async function Login({ searchParams }: PageProps<"/login">) {
  const supabase = await creerClient();
  const { data } = await supabase.auth.getUser();
  if (data.user) redirect("/");
  const { erreur } = await searchParams;

  return (
    <main className="mx-auto max-w-sm px-4 py-16">
      <h1 className="mb-6 text-2xl font-semibold">Biped Agent</h1>
      <Erreur message={erreur ? "E-mail ou mot de passe incorrect." : undefined} />
      <form action={seConnecter} className="space-y-4">
        <label className="block">
          <span className="text-sm">E-mail</span>
          <input name="email" type="email" required autoComplete="email" className="mt-1 w-full rounded border border-gray-300 px-3 py-2" />
        </label>
        <label className="block">
          <span className="text-sm">Mot de passe</span>
          <input name="password" type="password" required autoComplete="current-password" className="mt-1 w-full rounded border border-gray-300 px-3 py-2" />
        </label>
        <button className="w-full rounded bg-gray-900 px-3 py-2 text-white hover:bg-gray-700">Se connecter</button>
      </form>
    </main>
  );
}
