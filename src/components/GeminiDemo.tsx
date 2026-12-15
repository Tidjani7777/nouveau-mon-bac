import React, { useEffect, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import { askTania } from "../lib/gemini";
import { compressImage } from "../lib/image";

const MAX = 2500;
const SERIES = ["S1", "S2", "S3", "L1", "L2", "L'1", "G", "T"];
const MATIERES = ["Mathématiques", "Physique-Chimie", "SVT", "Philosophie", "Français", "Histoire-Géographie", "Anglais", "Espagnol", "Arabe", "Économie", "Comptabilité et gestion"];

export function GeminiDemo() {
  const [prompt, setPrompt] = useState("");
  const [response, setResponse] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const [image, setImage] = useState("");
  const [isPreparing, setIsPreparing] = useState(false);
  const [serie, setSerie] = useState("");
  const [matiere, setMatiere] = useState("");
  const fileInput = useRef<HTMLInputElement>(null);
  const field = useRef<HTMLTextAreaElement>(null);
  const timer = useRef<number>();

  useEffect(() => {
    const el = field.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight + 2, 320)}px`;
  }, [prompt]);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const send = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (isLoading || isPreparing || (!prompt.trim() && !image)) return;
    setIsLoading(true);
    setError("");
    setResponse("");
    setCopied(false);
    try {
      setResponse(await askTania({ prompt: prompt.trim(), image: image || undefined, serie: serie || undefined, matiere: matiere || undefined }));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Une erreur est survenue.");
    } finally {
      setIsLoading(false);
    }
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      send();
    }
  };

  const pickPhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setIsPreparing(true);
    setError("");
    try {
      setImage(await compressImage(file));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Photo illisible.");
    } finally {
      setIsPreparing(false);
    }
  };

  const clear = () => {
    setPrompt("");
    setImage("");
    setResponse("");
    setError("");
    setCopied(false);
    field.current?.focus();
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(response);
      setCopied(true);
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setError("Impossible de copier. Sélectionne le texte à la main.");
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 space-y-4">
      <header>
        <h1 className="text-2xl font-bold text-slate-800">Tania</h1>
        <p className="text-sm text-slate-500">Ta tutrice pour le Bac, sur monbac.</p>
      </header>

      <form onSubmit={send} className="space-y-2">
        <div className="grid grid-cols-2 gap-2">
          {([["Série", serie, setSerie, SERIES], ["Matière", matiere, setMatiere, MATIERES]] as const).map(([label, value, set, list]) => (
            <label key={label} className="text-sm text-slate-600">
              {label}
              <select value={value} onChange={(e) => set(e.target.value)} disabled={isLoading} className="mt-1 w-full p-2.5 border border-slate-300 rounded-xl bg-white text-slate-800">
                <option value="">Choisir</option>
                {list.map((v) => <option key={v}>{v}</option>)}
              </select>
            </label>
          ))}
        </div>
        <textarea
          ref={field}
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          onKeyDown={onKeyDown}
          disabled={isLoading}
          maxLength={MAX}
          rows={3}
          aria-label="Ta question"
          placeholder="Écris ta question... (Maj + Entrée pour aller à la ligne)"
          className="w-full resize-none p-3 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-600 disabled:bg-slate-100"
        />
        <p className={`text-xs text-right ${prompt.length > MAX * 0.9 ? "text-amber-600 font-medium" : "text-slate-500"}`}>
          {prompt.length} / {MAX} caractères
        </p>
        <input ref={fileInput} type="file" accept="image/*" onChange={pickPhoto} className="hidden" />
        <button type="button" onClick={() => fileInput.current?.click()} disabled={isLoading || isPreparing} className="w-full py-2.5 border border-dashed border-blue-600 text-blue-700 rounded-xl disabled:opacity-50">
          {isPreparing ? "Préparation de la photo..." : image ? "Changer la photo" : "📷 Ajouter une photo"}
        </button>
        {image && (
          <div className="flex items-center gap-3">
            <img src={image} alt="Photo à envoyer" className="h-24 rounded-lg border border-slate-200" />
            <button type="button" onClick={() => setImage("")} disabled={isLoading} className="text-sm text-red-700 underline">Retirer la photo</button>
          </div>
        )}
        <p className="text-xs text-slate-500">Cache ton nom et les visages avant d'envoyer une photo.</p>
        <div className="flex gap-2">
          <button type="submit" disabled={isLoading || isPreparing || (!prompt.trim() && !image)} className="flex-1 sm:flex-none px-5 py-2.5 bg-blue-600 text-white font-medium rounded-xl hover:bg-blue-700 disabled:opacity-50">
            {isLoading ? "Génération..." : "Envoyer"}
          </button>
          <button type="button" onClick={clear} disabled={isLoading || (!prompt && !image && !response && !error)} className="px-5 py-2.5 border border-slate-300 rounded-xl text-slate-700 disabled:opacity-50">
            Effacer
          </button>
        </div>
      </form>

      {error && (
        <div role="alert" className="p-4 bg-red-50 text-red-700 border border-red-200 rounded-xl text-sm">
          {error}
        </div>
      )}

      {isLoading && (
        <div role="status" aria-label="Chargement de la réponse" className="p-4 bg-white border border-slate-200 rounded-xl space-y-3 animate-pulse">
          <div className="h-4 w-1/3 bg-slate-200 rounded" />
          <div className="h-3 bg-slate-200 rounded" />
          <div className="h-3 w-5/6 bg-slate-200 rounded" />
          <div className="h-3 w-2/3 bg-slate-200 rounded" />
        </div>
      )}

      {response && (
        <article className="bg-white border border-slate-200 rounded-xl">
          <div className="flex justify-end p-2 border-b border-slate-100">
            <button type="button" onClick={copy} className="px-3 py-1 text-sm border border-slate-300 rounded-lg text-slate-700">
              {copied ? "Copié ✓" : "Copier"}
            </button>
          </div>
          <div className="p-4 space-y-3 text-slate-800 leading-relaxed break-words [&_h1]:text-xl [&_h1]:font-bold [&_h2]:text-lg [&_h2]:font-bold [&_h3]:font-semibold [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5 [&_pre]:overflow-x-auto [&_pre]:bg-slate-100 [&_pre]:p-3 [&_pre]:rounded-lg [&_code]:text-sm [&_a]:text-blue-600 [&_a]:underline">
            <ReactMarkdown disallowedElements={["img"]}>{response}</ReactMarkdown>
          </div>
        </article>
      )}
    </div>
  );
}
