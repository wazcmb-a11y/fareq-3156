import { FileDown, Loader2, Printer } from "lucide-react";
import { useEffect, useState } from "react";
import { useHashLocation } from "wouter/use-hash-location";
import { btnGhost, btnPrimary, PRIMARY_BG } from "../components/form";
import { APP_BG, APP_FONT } from "../components/nav";
import { QuoteSheets, SHEET_PRINT_CSS } from "../components/quote-sheets";
import { VisaSheets } from "../components/visa-sheets";
import { usePdfDownload } from "../lib/quote-pdf";
import { readShare, type Snapshot } from "../lib/share-quote";
import { useVisaPdfDownload } from "../lib/visa-pdf";

function SharedSnapshot({ hash }: { hash: string }) {
  const [data, setData] = useState<Snapshot | null | undefined>();
  const fare = usePdfDownload();
  const visa = useVisaPdfDownload();
  useEffect(() => {
    let alive = true;
    void readShare(hash).then((d) => { if (alive) setData(d); }).catch(() => { if (alive) setData(null); });
    return () => { alive = false; };
  }, [hash]);
  function download() {
    if (data?.kind === "fare") void fare.run(data.q);
    if (data?.kind === "visa") void visa.run(data.q);
  }
  const busy = fare.busy || visa.busy;
  const error = fare.error || visa.error;
  return (
    <main className="print-plain min-h-screen px-2 pb-10" style={{ background: APP_BG, fontFamily: APP_FONT }}>
      <meta name="referrer" content="no-referrer" />
      <meta name="robots" content="noindex, nofollow" />
      <style>{SHEET_PRINT_CSS}</style>
      {data === undefined && <output className="block p-8 text-center text-sm">Opening quotation…</output>}
      {data === null && <div role="alert" className="p-8 text-center text-sm">This quotation link is incomplete or invalid. Ask the sender for a fresh link or a PDF.</div>}
      {data && <>
        <div className="no-print mx-auto mb-4 flex max-w-[532px] flex-wrap items-center justify-between gap-2 pt-4">
          <div className="text-sm font-semibold text-[#27386E]">Shared quotation · Read only</div>
          <div className="flex gap-2">
            <button type="button" className={btnGhost} onClick={() => window.print()}><Printer size={15} />Print</button>
            <button type="button" className={btnPrimary} style={{ background: PRIMARY_BG }} disabled={busy} onClick={download}>
              {busy ? <Loader2 size={15} className="animate-spin" /> : <FileDown size={15} />}{busy ? "Creating PDF…" : "Download PDF"}
            </button>
          </div>
          {error && <div role="alert" className="text-sm text-[#9B2C20]">{error}</div>}
        </div>
        <div className="print-plain overflow-x-auto">
          {data.kind === "fare" ? <QuoteSheets q={data.q} /> : <VisaSheets q={data.q} />}
        </div>
      </>}
    </main>
  );
}

export default function SharedQuote() {
  // Subscribe to changes without treating the fragment as a server route.
  const [fragment] = useHashLocation();
  return <SharedSnapshot key={fragment} hash={window.location.hash} />;
}
