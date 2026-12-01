"use server";

import { redirect } from "next/navigation";
import { creerClient, exigerUtilisateur } from "@/lib/supabase";
import { aujourdhuiParis, evaluer } from "@/lib/regles";
import { MODELES } from "@/lib/modeles";

function retour(id: string, erreur?: string): never {
  redirect(`/clients/${encodeURIComponent(id)}${erreur ? `?erreur=${encodeURIComponent(erreur)}` : ""}`);
}

export async function seConnecter(formData: FormData) {
  const supabase = await creerClient();
  const { error } = await supabase.auth.signInWithPassword({
    email: String(formData.get("email") ?? ""),
    password: String(formData.get("password") ?? ""),
  });
  if (error) redirect("/login?erreur=1");
  redirect("/");
}

export async function seDeconnecter() {
  const supabase = await creerClient();
  await supabase.auth.signOut();
  redirect("/login");
}

export async function preparerBrouillon(formData: FormData) {
  const { supabase } = await exigerUtilisateur();
  const id = String(formData.get("client_id"));

  const { data: client, error } = await supabase.from("clients").select("*").eq("id", id).single();
  if (error || !client) retour(id, "Client introuvable.");

  const { type } = evaluer(client, aujourdhuiParis());
  if (!type) retour(id, "Aucune action proposée pour ce client.");

  const { data: existante, error: errLecture } = await supabase
    .from("actions")
    .select("id")
    .eq("client_id", id)
    .eq("type", type)
    .eq("statut", "a_valider")
    .limit(1);
  if (errLecture) retour(id, "Impossible de lire les actions.");

  if (existante.length === 0) {
    const { error: errInsert } = await supabase
      .from("actions")
      .insert({ client_id: id, type, brouillon: MODELES[type] });
    if (errInsert) retour(id, "Impossible de créer le brouillon.");
  }
  retour(id);
}

export async function decider(formData: FormData) {
  const { supabase, user } = await exigerUtilisateur();
  const id = String(formData.get("client_id"));
  const decision = String(formData.get("decision"));
  if (decision !== "valide" && decision !== "refuse") retour(id, "Décision inconnue.");

  const { data, error } = await supabase
    .from("actions")
    .update({
      brouillon: String(formData.get("brouillon") ?? ""),
      statut: decision,
      decide_le: new Date().toISOString(),
      decide_par: user.id,
    })
    .eq("id", String(formData.get("action_id")))
    .eq("client_id", id)
    .eq("statut", "a_valider")
    .select("id");
  if (error || !data?.length) retour(id, "Impossible d'enregistrer la décision.");
  retour(id);
}

export async function confirmerRdv(formData: FormData) {
  const { supabase } = await exigerUtilisateur();
  const id = String(formData.get("client_id"));
  const { data, error } = await supabase
    .from("clients")
    .update({ rdv_confirme: true })
    .eq("id", id)
    .select("id");
  if (error || !data?.length) retour(id, "Impossible d'enregistrer le rendez-vous.");
  retour(id);
}
