import { useState, type FormEvent } from "react";
import { useLocation } from "wouter";
import { useQuoteBooks } from "../components/quote-books";
import { Nav, APP_BG, APP_FONT } from "../components/nav";
import { btnGhost, btnPrimary, Field, inputCls, PRIMARY_BG } from "../components/form";
import { authClient } from "../lib/auth";

export default function Account() {
  const [, go] = useLocation();
  const { user, sessionLoading } = useQuoteBooks();
  const [register, setRegister] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const email = String(data.get("email")).trim();
    const password = String(data.get("password"));
    setBusy(true);
    setError("");
    try {
      const result = register
        ? await authClient.signUp.email({ name: String(data.get("name")).trim(), email, password })
        : await authClient.signIn.email({ email, password });
      if (result.error) setError(result.error.message ?? "Couldn’t sign in. Try again.");
      else go("/", { replace: true });
    } catch { setError("Couldn’t connect. Try again."); }
    finally { setBusy(false); }
  }
  async function google() {
    setBusy(true);
    setError("");
    try {
      const result = await authClient.managedAuth.signIn({ provider: "google" });
      if (!result.error) go("/", { replace: true });
      else if (result.error.code !== "POPUP_CLOSED") setError("Google sign-in didn’t finish. Try again or use email and password.");
    } catch { setError("Couldn’t connect. Try again."); }
    finally { setBusy(false); }
  }
  return (
    <div className="min-h-screen" style={{ background: APP_BG, fontFamily: APP_FONT }}>
      <Nav />
      <main className="mx-auto max-w-md px-5 py-8">
        <div className="space-y-4 rounded-2xl bg-white p-6 text-sm shadow-sm">
          <div><h1 className="text-2xl font-bold text-[#1B2437]">{user ? "Your quotation account" : register ? "Create an account" : "Sign in to sync quotations"}</h1>
          <p className="mt-2 text-[#6B7385]">Use the same account on each PC to open both quotation ledgers.</p></div>
          {sessionLoading ? <output>Checking sign-in…</output> : user ? (
            <button className={btnPrimary} style={{ background: PRIMARY_BG }} onClick={() => go("/")}>Open quotation ledger</button>
          ) : <>
            <button type="button" className={`${btnGhost} w-full justify-center`} disabled={busy} onClick={() => void google()}>Continue with Google</button>
            <div className="text-center text-xs text-[#6B7385]">or use email and password</div>
            <form className="space-y-3" onSubmit={(e) => void submit(e)}>
              {register && <Field label="Name"><input aria-label="Name" className={inputCls} name="name" autoComplete="name" required maxLength={100} /></Field>}
              <Field label="Email"><input aria-label="Email" className={inputCls} name="email" type="email" autoComplete="email" required /></Field>
              <Field label="Password" hint={register ? "At least 10 characters." : undefined}><input aria-label="Password" className={inputCls} name="password" type="password" autoComplete={register ? "new-password" : "current-password"} required minLength={10} /></Field>
              <button className={`${btnPrimary} w-full justify-center`} style={{ background: PRIMARY_BG }} disabled={busy}>{busy ? "Please wait…" : register ? "Create account" : "Sign in"}</button>
            </form>
            {error && <p className="text-[#9B2C20]" role="alert">{error}</p>}
            <button type="button" className="text-[#2A5C93] underline" disabled={busy} onClick={() => { setRegister(!register); setError(""); }}>{register ? "Already have an account? Sign in" : "New here? Create an account"}</button>
          </>}
        </div>
      </main>
    </div>
  );
}
