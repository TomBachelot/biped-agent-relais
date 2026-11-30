import { connection } from "next/server";

export const instant = false;

async function checkSupabase(): Promise<string | null> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url) return "variable NEXT_PUBLIC_SUPABASE_URL manquante";
  if (!key) return "variable NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY manquante";

  try {
    const res = await fetch(new URL("/auth/v1/health", url), {
      headers: { apikey: key },
    });
    return res.ok ? null : `HTTP ${res.status}`;
  } catch {
    return "serveur injoignable";
  }
}

export default async function Home() {
  await connection();
  const error = await checkSupabase();

  return (
    <main className="p-8">
      <h1 className="text-2xl font-bold">Biped Agent</h1>
      <p className="mt-4">
        {error ? `Connexion Supabase en échec : ${error}` : "Connexion Supabase OK"}
      </p>
    </main>
  );
}
