import { supabase } from "./supabaseClient";

const FALLBACK = "Impossible de contacter Tania. Vérifie ta connexion et réessaie.";

export type Question = { prompt: string; image?: string; serie?: string; matiere?: string };

export async function askTania(question: Question): Promise<string> {
  const { data, error } = await supabase.functions.invoke("gemini-api", { body: question });

  if (error) {
    // Pour un statut 4xx/5xx, le message du serveur est dans error.context (une Response).
    let message = FALLBACK;
    try {
      const body = await error.context.json();
      if (typeof body?.error === "string") message = body.error;
    } catch {
      /* erreur réseau ou réponse non JSON */
    }
    throw new Error(message);
  }
  if (data?.error) throw new Error(data.error);
  if (typeof data?.text !== "string") throw new Error(FALLBACK);
  return data.text;
}
