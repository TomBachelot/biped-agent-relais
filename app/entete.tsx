import Link from "next/link";
import { seDeconnecter } from "./actions";

export function Entete() {
  return (
    <header className="border-b border-gray-200">
      <div className="mx-auto flex max-w-4xl items-center justify-between px-4 py-3">
        <Link href="/" className="font-semibold">Biped Agent</Link>
        <form action={seDeconnecter}>
          <button className="rounded border border-gray-300 px-3 py-1 text-sm hover:bg-gray-50">Se déconnecter</button>
        </form>
      </div>
    </header>
  );
}

export function Erreur({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p role="alert" className="mb-4 rounded border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-800">
      {message}
    </p>
  );
}
