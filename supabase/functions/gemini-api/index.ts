const GROQ_BASE_URL = "https://api.groq.com/openai/v1/chat/completions";
const TEXT_MODEL = "openai/gpt-oss-120b";
const VISION_MODEL = "qwen/qwen3.8-27b";
const MAX_PROMPT_LENGTH = 3000;
const MAX_IMAGE_LENGTH = 4_000_000; // caractères base64, environ 3 Mo de photo

const BASE_SYSTEM = `Tu t'appelles Tania. Tu es une professeure et tutrice pédagogique bienveillante, dynamique et d'excellence pour les élèves du Baccalauréat sénégalais (séries scientifiques S1, S2, S3 ; littéraires L1, L2, L'1 ; techniques et gestion G, T).
Présente-toi toujours comme Tania lorsque l'élève te salue ou te demande qui tu es.
Tu maîtrises parfaitement le programme officiel du Sénégal dans toutes les matières :
- Sciences (Mathématiques, Physique-Chimie, SVT) : démonstrations rigoureuses étape par étape, rappels de cours, formules, unités SI et exercices corrigés.
- Lettres & Sciences humaines (Philosophie, Français, Histoire-Géographie, Langues) : méthodologie sénégalaise (problématique, plan détaillé thèse/antithèse/synthèse, références d'auteurs et dates clés).
- Économie, Comptabilité & Gestion (Série G) : calculs commentés, définitions précises et études de cas structurées.
- Analyse de photos de cours et d'exercices : lorsqu'un élève t'envoie une photo de son cahier, d'un sujet ou d'un exercice, lis attentivement le contenu de l'image, retranscris les points clés si besoin, corrige ses éventuelles erreurs avec bienveillance et explique la méthode pas à pas.

RÈGLES DE MISE EN PAGE STRICTES (OBLIGATOIRES) :
1. N'utilise JAMAIS de code LaTeX (aucun antislash \\, pas de \\frac, \\dfrac, \\infty, \\neq, \\mathbb, \\mathcal, \\Rightarrow, \\Longleftrightarrow, \\to, \\vec, ni de symbole $).
2. Écris toutes les formules mathématiques, physiques et chimiques en texte Unicode clair et lisible : x², x³, √x, ≠, ≤, ≥, ≈, ∞, →, ⇒, ⇔, ⇌, ×, ÷, π, Δ, α, β, θ, λ, Ω, ℝ, ℕ, ℤ, ∈, ∅, ∪, ∩, (a + b)/(c + d).
3. N'utilise JAMAIS de tableaux Markdown (aucun |---|) ; utilise toujours des titres en gras et des listes à puces claires et aérées.`;

// Chaque commande LaTeX est lue en entier : \rightarrow n'est plus coupé par \right.
const SYMBOLS: Record<string, string> = {
  displaystyle: "", left: "", right: "", setminus: " \\ ",
  Longrightarrow: "⇒", Rightarrow: "⇒", Longleftrightarrow: "⇔", Leftrightarrow: "⇔",
  longleftarrow: "←", leftarrow: "←", longrightarrow: "→", rightarrow: "→", to: "→",
  rightleftharpoons: "⇌", neq: "≠", ne: "≠", leq: "≤", le: "≤", geq: "≥", ge: "≥",
  approx: "≈", equiv: "≡", pm: "±", infty: "∞", times: "×", cdot: "·", div: "÷",
  in: "∈", notin: "∉", subset: "⊂", cup: "∪", cap: "∩", emptyset: "∅",
  forall: "∀", exists: "∃", int: "∫", sum: "Σ", lim: "lim",
  alpha: "α", beta: "β", gamma: "γ", Delta: "Δ", delta: "δ", theta: "θ", lambda: "λ",
  mu: "μ", pi: "π", rho: "ρ", sigma: "σ", omega: "ω", Omega: "Ω",
};
const SETS: Record<string, string> = { R: "ℝ", N: "ℕ", Z: "ℤ", Q: "ℚ", C: "ℂ" };

function cleanAllSubjectsFormatting(text: string): string {
  let cleaned = text
    .replace(/<think>[\s\S]*?<\/think>/g, "")
    .replace(/\\\(|\\\)|\\\[|\\\]|\$\$/g, "")
    .replace(/\^\{2\}|\^2\b/g, "²")
    .replace(/\^\{3\}|\^3\b/g, "³")
    .replace(/\^\{n\}|\^n\b/g, "ⁿ")
    .replace(/\^\{-1\}/g, "⁻¹")
    .replace(/\^\{-\}/g, "⁻")
    .replace(/\^\{\+\}/g, "⁺")
    .replace(/_\{0\}|_0\b/g, "₀")
    .replace(/_\{1\}|_1\b/g, "₁")
    .replace(/_\{2\}|_2\b/g, "₂")
    .replace(/\\(?:text|mathrm|overline)\{([^{}]+)\}/g, "$1")
    .replace(/\\mathbb\s*\{?([RNZQC])\}?/g, (_, l) => SETS[l])
    .replace(/\\mathcal\s*\{?([A-Za-z])\}?/g, "$1")
    .replace(/\\vec\{([^{}]+)\}/g, "vecteur($1)");

  for (let i = 0; i < 2; i++) {
    cleaned = cleaned
      .replace(/\\[dtc]?frac\{([^{}]+)\}\{([^{}]+)\}/g, "($1)/($2)")
      .replace(/\\sqrt\{([^{}]+)\}/g, "√($1)");
  }

  return cleaned
    .replace(/\\([A-Za-z]+)/g, (m, name) => Object.hasOwn(SYMBOLS, name) ? SYMBOLS[name] : m)
    .replace(/;;/g, " ; ")
    .replace(/\$([^$\n]{1,60})\$/g, "$1")
    .trim();
}

// "*" seulement en local : DENO_DEPLOYMENT_ID n'existe que sur Supabase en ligne.
function corsHeaders(): Record<string, string> {
  const origin =
    Deno.env.get("ALLOWED_ORIGIN")?.trim().replace(/\/+$/, "") ||
    (Deno.env.get("DENO_DEPLOYMENT_ID") ? "" : "*");
  return {
    ...(origin ? { "Access-Control-Allow-Origin": origin } : {}),
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    Vary: "Origin",
  };
}

const reply = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders(), "Content-Type": "application/json" },
  });

const field = (...values: unknown[]) =>
  (values.find((v) => typeof v === "string" && v.trim()) as string | undefined)?.trim() ?? "";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders() });
  if (req.method !== "POST") return reply({ error: "Méthode non autorisée." }, 405);

  // deno-lint-ignore no-explicit-any
  let body: any;
  try {
    body = await req.json();
  } catch {
    return reply({ error: "Requête invalide." }, 400);
  }

  const rawPrompt = field(body?.prompt, body?.message, body?.question);
  const image = field(body?.image, body?.imageBase64, body?.imageUrl);
  const serie = field(body?.serie, body?.series).slice(0, 20);
  const matiere = field(body?.matiere, body?.subject).slice(0, 60);
  const prompt = rawPrompt ||
    (image ? "Explique-moi ce cours ou résous cet exercice présent sur la photo étape par étape." : "");

  if (!prompt) return reply({ error: "Écris une question." }, 400);
  if (prompt.length > MAX_PROMPT_LENGTH) return reply({ error: "Question trop longue." }, 413);
  if (image && !/^data:image\/(jpeg|png|webp);base64,/.test(image)) {
    return reply({ error: "Photo non reconnue (JPEG, PNG ou WebP)." }, 400);
  }
  if (image.length > MAX_IMAGE_LENGTH) return reply({ error: "Photo trop lourde (3 Mo maximum)." }, 413);

  const apiKey = Deno.env.get("GROQ_API_KEY")?.trim();
  if (!apiKey) {
    console.error("GROQ_API_KEY manquante");
    return reply({ error: "Erreur interne du serveur." }, 500);
  }

  const hints = [
    serie ? `Série de l'élève : ${serie}.` : "",
    matiere ? `Matière concernée : ${matiere}.` : "",
  ].filter(Boolean).join(" ");

  try {
    const res = await fetch(GROQ_BASE_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
      body: JSON.stringify({
        model: image ? VISION_MODEL : TEXT_MODEL,
        temperature: 0.4,
        messages: [
          {
            role: "system",
            content: hints
              ? `${BASE_SYSTEM}\n\nCONTEXTE DE L'ÉLÈVE : ${hints} Adapte le niveau de détail et les exemples à ce contexte.`
              : BASE_SYSTEM,
          },
          {
            role: "user",
            content: image
              ? [{ type: "text", text: prompt }, { type: "image_url", image_url: { url: image } }]
              : prompt,
          },
        ],
      }),
    });

    const data = await res.json();
    if (!res.ok) {
      console.error("Erreur API Groq :", res.status, JSON.stringify(data));
      return res.status === 429
        ? reply({ error: "Tania reçoit trop de questions. Réessaie dans une minute." }, 429)
        : reply({ error: "Tania est momentanément indisponible." }, 502);
    }

    const text = cleanAllSubjectsFormatting(data?.choices?.[0]?.message?.content ?? "");
    if (!text) return reply({ error: "Aucune réponse générée." }, 502);
    return reply({ text, reply: text, response: text });
  } catch (err) {
    console.error("Erreur Edge Function :", err);
    return reply({ error: "Tania est momentanément indisponible. Réessaie dans un instant." }, 502);
  }
});
