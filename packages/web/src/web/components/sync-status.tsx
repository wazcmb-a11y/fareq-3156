import { useState } from "react";
import { Link } from "wouter";
import { authClient } from "../lib/auth";
import { useQuoteBooks } from "./quote-books";
import { btnGhost } from "./form";

export function SyncStatus() {
  const books = useQuoteBooks();
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  if (books.sessionLoading) return null;
  async function run(action: "import" | "signout") {
    setBusy(true);
    setFailed(false);
    setMessage("");
    try {
      if (action === "import") {
        const added = await books.importLocal();
        setMessage(added ? `${added} ${added === 1 ? "quotation" : "quotations"} imported.` : "No new quotations to import.");
      } else {
        const result = await authClient.signOut();
        if (result.error) throw new Error(result.error.message);
      }
    } catch {
      setFailed(true);
      setMessage(action === "import" ? "Import didn’t finish. The original quotes are still in this browser. Try again." : "Couldn’t sign out. Try again.");
    } finally { setBusy(false); }
  }
  return (
    <div className="mx-auto flex max-w-[1180px] flex-wrap items-center gap-2 px-5 pb-2 text-[12px] text-[#42546D]">
      {books.user ? <>
        <span className="break-all font-medium">Sync on · {books.user.email}</span>
        <button className={`${btnGhost} ml-auto`} disabled={busy} onClick={() => void run("signout")}>Sign out</button>
        {books.pending > 0 && <button className={btnGhost} disabled={busy} onClick={() => void run("import")}>{busy ? "Working…" : `Import saved quotes from this browser (${books.pending})`}</button>}
      </> : <>
        <span>This browser only. Sign in to see your saved quotes on another PC.</span>
        <Link className={`${btnGhost} ml-auto`} href="/account">Sign in to sync</Link>
      </>}
      {message && <span role={failed ? "alert" : "status"} className={failed ? "text-[#9B2C20]" : "text-[#2F8F5B]"}>{message}</span>}
    </div>
  );
}
