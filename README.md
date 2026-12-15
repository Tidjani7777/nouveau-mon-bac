# monbac

React + Vite, Supabase Edge Function (tutrice Tania, API Groq), Vercel.

Groq : titulaire du compte majeur ; le respect des lois sur les mineurs et leurs données est à ta charge.

1. Clé : https://console.groq.com/keys
2. Supabase : ajouter le secret `GROQ_API_KEY`.
3. Déployer `supabase/functions/gemini-api/index.ts` sous le nom `gemini-api` (vérification JWT activée).
4. Vercel : importer le dépôt et ajouter les variables listées dans `.env.example` (clé « anon », jamais « service_role »).
5. Après Vercel : ajouter le secret Supabase `ALLOWED_ORIGIN` avec l’adresse exacte du site (sans lui, le navigateur bloque les réponses).

En local : copier `.env.example` en `.env`, le remplir, puis `npm install` et `npm run dev`.
