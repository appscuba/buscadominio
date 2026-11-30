"use client";

import { useState } from "react";
import type { CheckResult } from "@/lib/rdap";
import {
  POSITIONING_TIPS,
  TLD_LABELS,
  scoreDomain,
} from "@/lib/domains";

interface IdeaResult extends CheckResult {
  score: number;
  reasons: string[];
}

function StatusBadge({ status }: { status: CheckResult["status"] }) {
  if (status === "available") {
    return (
      <span className="inline-flex items-center rounded-full bg-green-100 px-3 py-1 text-sm font-bold text-green-800">
        ✅ Disponible
      </span>
    );
  }
  if (status === "registered") {
    return (
      <span className="inline-flex items-center rounded-full bg-red-100 px-3 py-1 text-sm font-bold text-red-800">
        ❌ Registrado
      </span>
    );
  }
  return (
    <span className="inline-flex items-center rounded-full bg-amber-100 px-3 py-1 text-sm font-bold text-amber-800">
      ? No verificado
    </span>
  );
}

function ScoreBar({ score }: { score: number }) {
  const color =
    score >= 80 ? "bg-brand-green" : score >= 60 ? "bg-amber-500" : "bg-red-400";
  return (
    <div className="flex items-center gap-2">
      <div className="h-2 w-24 overflow-hidden rounded-full bg-slate-200">
        <div className={`h-full ${color}`} style={{ width: `${score}%` }} />
      </div>
      <span className="text-sm font-bold">{score}/100</span>
    </div>
  );
}

export default function Home() {
  const [domainInput, setDomainInput] = useState("");
  const [checkResults, setCheckResults] = useState<CheckResult[] | null>(null);
  const [checkQuery, setCheckQuery] = useState("");
  const [checking, setChecking] = useState(false);
  const [checkError, setCheckError] = useState("");

  const [nicheInput, setNicheInput] = useState("");
  const [ideas, setIdeas] = useState<IdeaResult[] | null>(null);
  const [nicheKeyword, setNicheKeyword] = useState("");
  const [suggesting, setSuggesting] = useState(false);
  const [suggestError, setSuggestError] = useState("");

  async function handleCheck(e: React.FormEvent) {
    e.preventDefault();
    const value = domainInput.trim();
    if (!value) return;
    setChecking(true);
    setCheckError("");
    setCheckResults(null);
    try {
      const res = await fetch(`/api/check?domain=${encodeURIComponent(value)}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "No se pudo comprobar el dominio.");
      setCheckQuery(data.query);
      setCheckResults(data.results);
    } catch (err) {
      setCheckError(err instanceof Error ? err.message : "Error al comprobar el dominio.");
    } finally {
      setChecking(false);
    }
  }

  async function handleSuggest(e: React.FormEvent) {
    e.preventDefault();
    const value = nicheInput.trim();
    if (!value) return;
    setSuggesting(true);
    setSuggestError("");
    setIdeas(null);
    try {
      const res = await fetch("/api/suggest", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ keyword: value }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "No se pudieron generar ideas.");
      setNicheKeyword(data.keyword);
      setIdeas(data.ideas);
    } catch (err) {
      setSuggestError(err instanceof Error ? err.message : "Error al generar ideas.");
    } finally {
      setSuggesting(false);
    }
  }

  return (
    <div>
      {/* Hero */}
      <section className="bg-brand-navy text-white">
        <div className="mx-auto max-w-5xl px-4 py-12 text-center">
          <h1 className="text-3xl font-extrabold sm:text-4xl">
            ¿Está libre tu dominio?
          </h1>
          <p className="mx-auto mt-3 max-w-2xl text-slate-300">
            Comprueba si un dominio está disponible y se puede registrar, descubre
            ideas para tu nicho y aprende cómo posicionarlo correctamente.
          </p>

          <form onSubmit={handleCheck} className="mx-auto mt-8 flex max-w-xl flex-col gap-3 sm:flex-row">
            <input
              type="text"
              value={domainInput}
              onChange={(e) => setDomainInput(e.target.value)}
              placeholder="midominio.com o solo midominio"
              className="flex-1 rounded-lg border border-slate-600 bg-brand-navyLight px-4 py-3 text-white placeholder:text-slate-400 focus:border-brand-green focus:outline-none"
            />
            <button
              type="submit"
              disabled={checking}
              className="rounded-lg bg-brand-green px-6 py-3 font-bold text-white hover:bg-brand-greenDark disabled:opacity-50"
            >
              {checking ? "Comprobando…" : "Comprobar"}
            </button>
          </form>
          <p className="mt-3 text-xs text-slate-400">
            Puedes escribir el dominio con o sin TLD. Revisamos .com, .net, .org,
            .io, .co, .app, .dev, .online, .shop y .cu.
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-5xl px-4 py-8">
        {checkError && (
          <p className="mb-6 rounded-lg bg-red-50 px-4 py-3 font-medium text-red-700">{checkError}</p>
        )}

        {/* Resultados del chequeo */}
        {checkResults && (
          <section className="mb-10">
            <h2 className="text-xl font-bold">
              Resultados para «{checkQuery}»
            </h2>
            <div className="mt-4 space-y-3">
              {checkResults.map((r) => {
                const score = r.status === "available" ? scoreDomain(r.domain).score : null;
                return (
                  <div
                    key={r.domain}
                    className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <span className="text-lg font-bold">{r.domain}</span>
                      <StatusBadge status={r.status} />
                    </div>
                    {r.status === "registered" && (
                      <p className="mt-2 text-sm text-slate-600">
                        {r.registrar ? `Registrador: ${r.registrar}. ` : ""}
                        {r.expiresAt
                          ? `Vence: ${new Date(r.expiresAt).toLocaleDateString("es-ES", {
                              day: "numeric",
                              month: "long",
                              year: "numeric",
                            })}.`
                          : "Ya está registrado por otra persona."}
                      </p>
                    )}
                    {r.status === "available" && score !== null && (
                      <div className="mt-2">
                        <p className="text-sm font-medium text-slate-600">
                          Puntuación de posicionamiento:
                        </p>
                        <div className="mt-1">
                          <ScoreBar score={score} />
                        </div>
                      </div>
                    )}
                    {r.note && (
                      <p className="mt-2 rounded bg-amber-50 px-3 py-2 text-sm text-amber-800">
                        {r.note}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
            <p className="mt-4 text-sm text-slate-500">
              Nota: el .cu se registra por un proceso distinto (NIC Cuba); el chequeo
              del .cu aquí es solo orientativo.
            </p>
          </section>
        )}

        {/* Sugerencias por nicho */}
        <section className="mb-10 rounded-xl bg-white p-6 shadow-sm">
          <h2 className="text-xl font-bold">Ideas de dominios para tu nicho</h2>
          <p className="mt-1 text-slate-600">
            Escribe tu nicho o palabra clave y te generamos ideas de dominios con su
            disponibilidad y puntuación.
          </p>
          <form onSubmit={handleSuggest} className="mt-4 flex max-w-xl flex-col gap-3 sm:flex-row">
            <input
              type="text"
              value={nicheInput}
              onChange={(e) => setNicheInput(e.target.value)}
              placeholder="café, hosting, ropa, gimnasio…"
              className="flex-1 rounded-lg border border-slate-300 px-4 py-3 focus:border-brand-green focus:outline-none"
            />
            <button
              type="submit"
              disabled={suggesting}
              className="rounded-lg bg-brand-navy px-6 py-3 font-bold text-white hover:bg-brand-navyLight disabled:opacity-50"
            >
              {suggesting ? "Buscando ideas…" : "Generar ideas"}
            </button>
          </form>
          {suggestError && (
            <p className="mt-4 rounded-lg bg-red-50 px-4 py-3 font-medium text-red-700">
              {suggestError}
            </p>
          )}
          {suggesting && (
            <p className="mt-4 text-slate-600">
              Comprobando la disponibilidad de las ideas, un momento…
            </p>
          )}
          {ideas && (
            <div className="mt-6">
              <h3 className="font-bold">
                Ideas para «{nicheKeyword}» ({ideas.filter((i) => i.status === "available").length} disponibles)
              </h3>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                {ideas.map((idea) => (
                  <div
                    key={idea.domain}
                    className="rounded-xl border border-slate-200 p-4"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold">{idea.domain}</span>
                      <StatusBadge status={idea.status} />
                    </div>
                    {idea.status === "available" && (
                      <>
                        <div className="mt-2">
                          <ScoreBar score={idea.score} />
                        </div>
                        <ul className="mt-2 list-disc pl-5 text-sm text-slate-600">
                          {idea.reasons.slice(0, 3).map((reason) => (
                            <li key={reason}>{reason}</li>
                          ))}
                        </ul>
                      </>
                    )}
                    {idea.status === "registered" && (
                      <p className="mt-2 text-sm text-slate-500">
                        Ya registrado
                        {idea.registrar ? ` (${idea.registrar})` : ""}.
                      </p>
                    )}
                    {idea.note && (
                      <p className="mt-2 text-sm text-amber-700">{idea.note}</p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* Guía de posicionamiento */}
        <section className="mb-10">
          <h2 className="text-xl font-bold">Cómo posicionar tu dominio correctamente</h2>
          <p className="mt-1 text-slate-600">
            Un buen dominio es solo el primer paso. Esto es lo que hace que un
            dominio posicione bien:
          </p>
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            {POSITIONING_TIPS.map((tip) => (
              <div key={tip.title} className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                <h3 className="font-bold text-brand-navy">{tip.title}</h3>
                <p className="mt-1 text-sm text-slate-600">{tip.text}</p>
              </div>
            ))}
          </div>
          <div className="mt-4 rounded-xl bg-brand-navy p-5 text-white">
            <h3 className="font-bold">¿Qué significa la puntuación (0–100)?</h3>
            <p className="mt-1 text-sm text-slate-300">
              La puntuación valora el TLD (.com suma más), lo corto que es el nombre,
              si contiene tu palabra clave, y penaliza los guiones y los números.
              Es una guía práctica, no una medida oficial de Google: un dominio con
              70 puntos y una buena web posiciona mejor que uno con 95 y una web
              vacía.
            </p>
          </div>
        </section>

        {/* Qué significa cada TLD */}
        <section className="mb-4">
          <h2 className="text-xl font-bold">Los TLD que revisamos</h2>
          <ul className="mt-3 space-y-2 text-sm text-slate-600">
            {Object.entries(TLD_LABELS).map(([tld, label]) => (
              <li key={tld} className="rounded-lg bg-white px-4 py-2 shadow-sm">
                <strong className="text-brand-navy">.{tld}</strong> — {label.replace(/^\.[a-z]+ — /, "")}
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
