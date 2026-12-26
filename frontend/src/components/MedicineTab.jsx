import { useEffect, useState } from "react";
import { Pill, ScanText, Search, ShieldCheck } from "lucide-react";
import { api } from "../api";

const field =
  "mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm dark:bg-slate-950 dark:border-slate-700";
const panel =
  "min-w-0 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-4 shadow-sm";
const button =
  "rounded-xl bg-brand-700 px-4 py-2.5 font-semibold text-white hover:bg-brand-800 disabled:opacity-50";
const link =
  "font-semibold text-brand-700 dark:text-brand-300 underline underline-offset-2";
const note = "text-xs leading-relaxed text-slate-600 dark:text-slate-300";
const conditions = [
  "Pregnancy or breastfeeding",
  "Liver disease",
  "Kidney disease",
  "Ulcer or bleeding history",
  "Asthma",
  "Other condition or uncertainty",
];
const labels = (m) => [
  m.generic,
  ...Object.keys(m.brands),
  ...(m.aliases || []),
];
const split = (value) =>
  value
    .split(/[,;\n]/)
    .map((n) => n.trim())
    .filter(Boolean);

function Reference({ medicine: m, apiKey, add }) {
  const [answer, setAnswer] = useState("");
  const [busy, setBusy] = useState(false);
  async function ask(e) {
    e.preventDefault();
    const question = e.currentTarget.elements.question.value.trim();
    setBusy(true);
    setAnswer("");
    try {
      const headers = { "Content-Type": "application/json" };
      if (apiKey) headers["X-Gemini-Api-Key"] = apiKey;
      const res = await api("/api/medicines/explain", {
        method: "POST",
        headers,
        body: JSON.stringify({ generic: m.generic, question }),
      });
      const { passages } = await res.json();
      setAnswer(
        passages.join(" ") ||
          "This catalog cannot answer that question. Ask a pharmacist.",
      );
    } catch (err) {
      setAnswer(err.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <article className={panel}>
      <div className="flex items-center gap-3">
        <Pill className="text-teal-600 shrink-0" />
        <div>
          <p className={note}>{m.category}</p>
          <h2 className="font-bold text-xl">{m.generic}</h2>
        </div>
      </div>
      {m.aliases && <p>Also known as {m.aliases.join(", ")}</p>}
      <div>
        <h3 className="font-semibold">Brand examples and sources</h3>
        <div className="flex flex-wrap gap-3 mt-1">
          {Object.entries(m.brands).map(([name, url]) => (
            <a
              key={name}
              href={url}
              className={link}
              target="_blank"
              rel="noreferrer"
            >
              {name} · {url.includes("dailymed") ? "US" : "Bangladesh"} ↗
            </a>
          ))}
        </div>
        <p className={note + " mt-2"}>
          Single-ingredient examples only. Verify the strength, release type,
          formulation and local prescription requirements with a pharmacist
          before considering a substitute.
        </p>
      </div>
      <div>
        <h3 className="font-semibold">Common uses</h3>
        <p>{m.uses}</p>
      </div>
      <div>
        <h3 className="font-semibold">Possible side effects</h3>
        <p>{m.effects}</p>
      </div>
      <div className="rounded-xl bg-amber-50 dark:bg-amber-950/50 p-3">
        <h3 className="font-semibold">What to check with a pharmacist</h3>
        <p>{m.caution}</p>
      </div>
      <div className="flex flex-wrap gap-3 items-center justify-between">
        <a className={link} href={m.source} target="_blank" rel="noreferrer">
          NHS guidance ↗
        </a>
        <span className={note}>Sources checked {m.checked}</span>
      </div>
      <button className={button} onClick={() => add(m.generic)}>
        Add to interaction checker
      </button>
      <form
        onSubmit={ask}
        className="border-t dark:border-slate-700 pt-4 space-y-2"
      >
        <label className="font-semibold block">
          Find an answer with Gemini
          <input
            name="question"
            required
            disabled={busy}
            maxLength={400}
            className={field + " font-normal"}
            placeholder="What side effects should I know about?"
            onChange={() => setAnswer("")}
          />
        </label>
        <p className={note}>
          Google receives your question, the ingredient and these reference
          facts. Leave out personal information. Gemini selects passages from
          this card.
        </p>
        <button className={link} disabled={busy}>
          {busy ? "Finding passages…" : "Find answer"}
        </button>
        <p role="status">{answer}</p>
      </form>
    </article>
  );
}

function Scanner({ catalog, select }) {
  const [text, setText] = useState("");
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  async function scan(file) {
    if (!file) return;
    select(null);
    setText("");
    setBusy(true);
    setStatus("Reading locally…");
    try {
      const data = new FormData();
      data.append("file", file);
      const res = await api("/api/reports/preview", {
        method: "POST",
        body: data,
      });
      const preview = await res.json();
      setText(preview.text);
      setStatus(
        preview.text ? "" : "No text found. Try a text PDF or a clearer image.",
      );
    } catch (err) {
      setStatus(err.message);
    } finally {
      setBusy(false);
    }
  }
  const tokens = new Set(text.toLowerCase().match(/[\p{L}\p{N}]+/gu) || []);
  const hits = catalog.filter((m) =>
    labels(m).some((name) => tokens.has(name.toLowerCase())),
  );
  return (
    <section className={panel}>
      <h2 className="text-lg font-bold">Prescription scanner</h2>
      <p>
        Choose a PDF or image for local text extraction. The file is not saved
        or sent to Google.
      </p>
      <input
        aria-label="Prescription file"
        disabled={busy}
        className={field}
        type="file"
        accept=".pdf,.jpg,.jpeg,.png,.webp"
        onChange={(e) => {
          scan(e.target.files[0]);
          e.target.value = "";
        }}
      />
      <p role="status">{status}</p>
      {text && (
        <>
          <p className="font-semibold">Possible mentions · verify each name</p>
          <p className={note}>
            Text matching can miss ingredients or confuse variants and
            abbreviations. These are search links, not confirmed prescriptions.
          </p>
          {!hits.length && <p>No matching names in this catalog.</p>}
          {hits.map((m) => (
            <button
              className={link + " block"}
              key={m.generic}
              onClick={() => select(m)}
            >
              {labels(m)
                .filter((n) => tokens.has(n.toLowerCase()))
                .join(", ")}{" "}
              → {m.generic}
            </button>
          ))}
          <pre className="p-3 bg-slate-100 dark:bg-slate-950 rounded-xl max-h-64 text-xs overflow-auto whitespace-pre-wrap break-words">
            {text}
          </pre>
        </>
      )}
    </section>
  );
}

export default function MedicineTab({ apiKey, context, profile }) {
  const [catalog, setCatalog] = useState([]);
  const [failure, setFailure] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [mode, setMode] = useState(context ? "Check" : "Find");
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState(null);
  const [meds, setMeds] = useState(context?.names?.join(", ") || "");
  useEffect(() => {
    const controller = new AbortController();
    setFailure("");
    api("/api/medicines", { signal: controller.signal })
      .then((res) => res.json())
      .then(setCatalog)
      .catch((e) => {
        if (!controller.signal.aborted) {
          setFailure(
            e.message === "Not Found"
              ? "The running backend is missing the medicine catalog. Restart ./run.sh and try again."
              : e.message,
          );
        }
      });
    return () => controller.abort();
  }, [attempt]);
  const matches = catalog.filter((m) =>
    labels(m).some((n) =>
      n.toLowerCase().startsWith(query.trim().toLowerCase()),
    ),
  );
  function choose(m) {
    setSelected(m);
    if (m)
      requestAnimationFrame(() =>
        document
          .getElementById("reference")
          ?.scrollIntoView({ block: "nearest" }),
      );
  }
  function add(name) {
    setMeds((old) => [old, name].filter(Boolean).join(", "));
    setMode("Check");
  }
  if (failure)
    return (
      <p className="p-6" role="alert">
        {failure}{" "}
        <button className={link} onClick={() => setAttempt((n) => n + 1)}>
          Retry
        </button>
      </p>
    );
  if (!catalog.length)
    return (
      <p className="p-6" role="status">
        Loading medicine catalog…
      </p>
    );
  return (
    <div className="max-w-6xl mx-auto px-4 py-7 space-y-5 text-sm leading-relaxed">
      <div>
        <h1 className="text-2xl font-extrabold">Medicine Assistant</h1>
        <p className="mt-1">
          Explore {catalog.length} ingredients and selected Bangladesh and US
          brands. This educational catalog is incomplete. Never start, stop or
          switch medicine based on these results.
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        {[
          [Search, "Find", "Generic finder"],
          [ScanText, "Scan", "Scan prescription"],
          [ShieldCheck, "Check", "Interaction checker"],
        ].map(([Icon, id, title]) => (
          <button
            key={id}
            aria-pressed={mode === id}
            className={
              mode === id
                ? button
                : "rounded-xl font-semibold px-4 py-2 bg-slate-200 dark:bg-slate-800"
            }
            onClick={() => {
              setMode(id);
              setSelected(null);
            }}
          >
            <Icon className="inline mr-2" size={16} />
            {title}
          </button>
        ))}
      </div>
      <div className="grid lg:grid-cols-2 gap-5 items-start">
        {mode === "Find" && (
          <section className={panel}>
            <label className="font-semibold">
              Brand or generic name
              <input
                type="search"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setSelected(null);
                }}
                placeholder="Try Ace, Alatrol or paracetamol"
                className={field}
              />
            </label>
            {!matches.length && (
              <p>No matching name. Check the packaging with a pharmacist.</p>
            )}
            <div className="divide-y dark:divide-slate-700">
              {matches.map((m) => (
                <button
                  key={m.generic}
                  aria-pressed={selected === m}
                  onClick={() => choose(m)}
                  className={
                    "text-left flex flex-wrap items-center justify-between gap-2 w-full py-3 px-2 rounded-lg hover:bg-brand-50 dark:hover:bg-slate-800 " +
                    (selected === m ? "bg-brand-50 dark:bg-slate-800" : "")
                  }
                >
                  <span className="font-semibold">{m.generic}</span>
                  <span className={note}>{labels(m).slice(1).join(" · ")}</span>
                </button>
              ))}
            </div>
          </section>
        )}
        {mode === "Scan" && <Scanner catalog={catalog} select={choose} />}
        <div hidden={mode !== "Check"} className="min-w-0">
          <Checker {...{ catalog, context, profile, meds, setMeds, choose }} />
        </div>
        <div id="reference" className="scroll-mt-36 min-w-0">
          {selected ? (
            <Reference
              key={selected.generic}
              medicine={selected}
              apiKey={apiKey}
              add={add}
            />
          ) : (
            <div className={panel}>
              <h2 className="font-bold text-lg">Medicine information</h2>
              <p>
                Select an ingredient to see its uses, side effects, warnings and
                product references.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function Checker({ catalog, context, profile, meds, setMeds, choose }) {
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const assessment = context?.assessment;
  const [linked, setLinked] = useState(Boolean(assessment));
  const [topic, setTopic] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  const clear = () => {
    setResult(null);
    setError("");
    setConfirmed(false);
  };
  useEffect(clear, [meds]);
  async function check(e) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const body = {
      medicines: split(meds),
      allergies: split(form.get("allergies")),
      conditions: form.getAll("conditions"),
      confirmed,
      age: form.get("age") ? Number(form.get("age")) : null,
      topic: topic || null,
      assessment_id: linked ? assessment.id : null,
    };
    setBusy(true);
    setError("");
    setResult(null);
    try {
      const res = await api("/api/medicines/review", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      setResult({ ...(await res.json()), submitted: meds });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className={panel}>
      <h2 className="font-bold text-lg">Interaction and allergy check</h2>
      <p className={note}>
        Only selected pairs are covered. Check your full medicine list with a
        pharmacist. The local server checks this form without saving it or
        contacting Google.
      </p>
      {context?.names && (
        <p className="font-semibold">
          Confirm all extracted names and add any missing products before
          checking.
        </p>
      )}
      <form
        onSubmit={check}
        onChange={(e) => {
          if (e.target.name !== "confirmed") clear();
          else setResult(null);
        }}
      >
        <fieldset disabled={busy} className="space-y-4 min-w-0">
          <label className="block">
            Current medicines or products to compare
            <textarea
              className={field}
              placeholder="Ace, Warin"
              rows={2}
              value={meds}
              onChange={(e) => setMeds(e.target.value)}
            />
          </label>
          <label className="block">
            Medicine allergies
            <input
              name="allergies"
              className={field}
              placeholder="Separate names with commas"
            />
          </label>
          <p className={note}>
            Use exact brand or generic names, separated by commas. Combination
            products, strengths and modified-release variants need pharmacist
            review.
          </p>
          {linked ? (
            <div className="rounded-lg bg-brand-50 dark:bg-slate-800 p-3">
              <strong>Linked assessment · age {assessment.age}</strong>
              <p>{assessment.symptoms.map((s) => s.name).join(", ")}</p>
              <button
                type="button"
                className={link}
                onClick={() => {
                  clear();
                  setLinked(false);
                }}
              >
                Remove assessment
              </button>
            </div>
          ) : (
            <div className="grid sm:grid-cols-3 gap-3">
              <label>
                Age
                <input
                  name="age"
                  type="number"
                  min="0"
                  max="125"
                  defaultValue={profile.age}
                  className={field}
                />
              </label>
              <label className="sm:col-span-2">
                Symptom information
                <select
                  className={field}
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                >
                  <option value="">Interaction check only</option>
                  {[...new Set(catalog.flatMap((m) => m.topics || []))].map(
                    (t) => (
                      <option key={t}>{t}</option>
                    ),
                  )}
                </select>
              </label>
            </div>
          )}
          <fieldset className="grid sm:grid-cols-2 gap-2">
            <legend className="font-semibold mb-2">
              Health considerations
            </legend>
            {conditions.map((c) => (
              <label key={c}>
                <input
                  type="checkbox"
                  name="conditions"
                  value={c}
                  className="mr-2"
                />
                {c}
              </label>
            ))}
          </fieldset>
          {(linked || topic) && (
            <label className="block">
              <input
                type="checkbox"
                name="confirmed"
                className="mr-2"
                checked={confirmed}
                onChange={(e) => setConfirmed(e.target.checked)}
              />
              I checked the age, all medicines, allergies and conditions. Blank
              fields mean none known.
            </label>
          )}
          <button className={button} disabled={busy}>
            {busy ? "Checking…" : "Check locally"}
          </button>
        </fieldset>
      </form>
      {error && <p role="alert">{error}</p>}
      {result && result.submitted === meds && (
        <div
          role="status"
          className="space-y-3 border-t pt-4 dark:border-slate-700"
        >
          {[...result.alerts, ...result.blocked].map((msg) => (
            <p
              key={msg}
              className="rounded-lg p-3 bg-amber-50 text-amber-950 dark:bg-amber-950 dark:text-amber-100"
            >
              {msg}
            </p>
          ))}
          {result.unchecked.length > 0 && (
            <p className="break-words">
              No rule available for {result.unchecked.join(", ")}. Safety is
              unknown.
            </p>
          )}
          {result.recognized.length < 2 &&
            !result.options.length &&
            !result.alerts.length &&
            !result.blocked.length && (
              <p>Enter at least two medicines to check a pair.</p>
            )}
          {[
            [result.recognized, "Recognized ingredients"],
            [
              result.options,
              "Related ingredients for discussion with a pharmacist",
            ],
          ].map(
            ([names, title]) =>
              names.length > 0 && (
                <div key={title}>
                  <h3 className="font-bold">{title}</h3>
                  {names.map((n) => (
                    <button
                      className={link + " mr-4 py-2"}
                      key={n}
                      onClick={() =>
                        choose(catalog.find((m) => m.generic === n))
                      }
                    >
                      {n}
                    </button>
                  ))}
                </div>
              ),
          )}
          {result.options.length > 0 && (
            <p>
              These are separate reference entries for this topic. Do not
              combine them or use this list to decide treatment.
            </p>
          )}
          <p className={note}>
            A missing warning does not mean a combination is safe. Ask a
            pharmacist before changing any medicine.
          </p>
        </div>
      )}
    </section>
  );
}
