import { Link2 } from "lucide-react";
import { useState } from "react";
import { shareUrl, type Snapshot } from "../lib/share-quote";
import { btnGhost } from "./form";

export function ShareQuote({ data }: { data: Snapshot }) {
  const [busy, setBusy] = useState(false);
  const [link, setLink] = useState("");
  const [message, setMessage] = useState("");
  async function copy() {
    setBusy(true);
    setLink("");
    setMessage("");
    try {
      const url = await shareUrl(data);
      try {
        await navigator.clipboard.writeText(url);
        setMessage("Copied. Anyone with the link can open this saved snapshot.");
      } catch {
        setLink(url);
        setMessage("Copy this link. Anyone with it can open this saved snapshot.");
      }
    } catch (err) {
      setMessage(err instanceof Error && err.message.startsWith("This quotation") ? err.message : "Couldn’t create a link. Download the PDF instead.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="relative">
      <button type="button" onClick={() => void copy()} className={btnGhost} disabled={busy} title="Share a read-only copy of the saved quotation">
        <Link2 size={15} />{busy ? "Creating link…" : "Copy share link"}
      </button>
      {message && <div className="absolute right-0 top-full z-20 mt-1 w-64 rounded-lg border border-[#D9DFE8] bg-white p-3 text-xs text-[#3B4456] shadow-lg">
        <output>{message}</output>
        {link && <input readOnly aria-label="Share link" value={link} onFocus={(e) => e.currentTarget.select()} className="mt-2 w-full rounded border p-1" />}
        <button type="button" onClick={() => setMessage("")} className="mt-2 block text-[#2A77A6] underline">Dismiss</button>
      </div>}
    </div>
  );
}
