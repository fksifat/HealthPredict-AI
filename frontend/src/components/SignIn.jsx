import React, { useState } from "react";
import { signIn } from "../api";

export default function SignIn({ onSuccess }) {
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setPending(true);
    try {
      onSuccess(await signIn(event.currentTarget.elements.access.value.trim()));
    } catch {
      setError("Unable to sign in. Check your access key and server.");
      setPending(false);
    }
  }

  return (
    <main className="min-h-screen grid place-items-center bg-slate-50 dark:bg-slate-950 px-5">
      <form
        className="max-w-md w-full bg-white dark:bg-slate-900 rounded-2xl shadow-md border border-slate-200 dark:border-slate-700 p-8 space-y-5"
        onSubmit={submit}
      >
        <h1 className="text-2xl font-bold text-brand-700 dark:text-brand-400">
          HealthPredict AI
        </h1>
        <p className="text-sm">
          Use your account key from APP_KEYS in the local .env file. This is
          separate from your Gemini API key.
        </p>
        <label className="block text-sm font-semibold">
          Access key
          <input
            type="password"
            autoComplete="current-password"
            name="access"
            required
            className="mt-2 w-full border rounded-lg p-3 dark:bg-slate-800"
          />
        </label>
        {error && (
          <p role="alert" className="text-rose-600">
            {error}
          </p>
        )}
        <button
          disabled={pending}
          className="w-full bg-brand-700 text-white font-semibold rounded-lg py-3"
        >
          {pending ? "Checking…" : "Sign in"}
        </button>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Educational use only. AI requests send your inputs and selected
          documents to Google Gemini. Use synthetic data.
        </p>
      </form>
    </main>
  );
}
