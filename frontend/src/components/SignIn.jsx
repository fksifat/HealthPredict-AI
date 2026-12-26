import { useState } from "react";
import { ArrowRight, MapPin } from "lucide-react";
import { authenticate, signInWithKey } from "../api";
import { Logo } from "./Navbar";

export default function SignIn({ onSuccess, onHospitals }) {
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const [mode, setMode] = useState("signin");
  const signup = mode === "signup";
  const key = mode === "key";
  function changeMode(next) {
    setError("");
    setMode(next);
  }
  async function submit(e) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    if (signup && form.get("password") !== form.get("confirm")) {
      setError("The passwords don’t match. Please try again.");
      return;
    }
    setError("");
    setPending(true);
    try {
      const owner = key
        ? await signInWithKey(form.get("access").trim())
        : await authenticate(
            mode,
            form.get("username").trim(),
            form.get("password"),
          );
      onSuccess(owner);
    } catch (err) {
      setError(
        err instanceof TypeError || err instanceof SyntaxError
          ? "Cannot reach the server. Try again."
          : err.message,
      );
      setPending(false);
    }
  }
  return (
    <main className="guest">
      <div className="surface entry">
        <form key={mode} onSubmit={submit}>
          <Logo />
          <h1>
            {signup
              ? "Create an account"
              : key
                ? "Access key sign-in"
                : "Sign in"}
          </h1>
          <p className="subtitle">
            {signup
              ? "Already have an account? "
              : key
                ? "Use the account key from APP_KEYS in .env. "
                : "New to HealthPredict? "}
            <button
              type="button"
              className="action"
              disabled={pending}
              onClick={() => changeMode(signup || key ? "signin" : "signup")}
            >
              {signup ? "Sign in" : key ? "Use a password" : "Sign up"}
            </button>
          </p>
          <fieldset
            disabled={pending}
            className="mt-5 space-y-4 text-sm font-semibold min-w-0"
          >
            {key ? (
              <label className="block">
                Access key
                <input
                  name="access"
                  type="password"
                  className="control w-full mt-2"
                  autoComplete="current-password"
                  required
                />
              </label>
            ) : (
              <>
                <label className="block">
                  Username
                  <input
                    name="username"
                    className="control w-full mt-2"
                    autoComplete="username"
                    autoCapitalize="none"
                    spellCheck={false}
                    maxLength={32}
                    required
                  />
                  {signup && (
                    <span className="caption block mt-1 font-normal">
                      3–32 letters, numbers or underscores.
                    </span>
                  )}
                </label>
                <label className="block">
                  Password
                  <input
                    name="password"
                    className="control w-full mt-2"
                    type="password"
                    autoComplete={signup ? "new-password" : "current-password"}
                    minLength={signup ? 12 : undefined}
                    maxLength={128}
                    required
                  />
                  {signup && (
                    <span className="caption block mt-1 font-normal">
                      Use at least 12 characters.
                    </span>
                  )}
                </label>
                {signup && (
                  <label className="block">
                    Confirm password
                    <input
                      name="confirm"
                      className="control w-full mt-2"
                      type="password"
                      autoComplete="new-password"
                      maxLength={128}
                      required
                    />
                  </label>
                )}
              </>
            )}
          </fieldset>
          {error && (
            <p role="alert" className="mt-4">
              {error}
            </p>
          )}
          <button className="primary mt-5 w-full" disabled={pending}>
            {pending ? "Please wait…" : signup ? "Create account" : "Sign in"}
            <ArrowRight size={17} />
          </button>
          {mode === "signin" && (
            <button
              type="button"
              className="action mt-4"
              disabled={pending}
              onClick={() => changeMode("key")}
            >
              Sign in with an access key
            </button>
          )}
          <p className="caption mt-5">
            Educational use only. Use sample data. AI features send submitted
            content to Google Gemini.
          </p>
        </form>
        <section className="entry-map">
          <img src="/neighborhood.svg" alt="" />
          <div>
            <h2>Find a hospital</h2>
            <p className="subtitle">
              Search by area or use your location. No sign-in needed.
            </p>
            <button
              className="action mt-5"
              disabled={pending}
              onClick={onHospitals}
            >
              <MapPin size={17} />
              Nearby hospitals <ArrowRight size={16} />
            </button>
          </div>
        </section>
      </div>
    </main>
  );
}
