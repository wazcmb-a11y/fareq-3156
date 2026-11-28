import { useQuoteBooks } from "../components/quote-books";
import { ArrowLeft, FileDown, Loader2, Pencil, Printer } from "lucide-react";
import { useEffect } from "react";
import { Link, useParams, useSearch } from "wouter";
import { ShareQuote } from "../components/share-quote";
import { btnGhost, btnPrimary, PRIMARY_BG, StatusPill } from "../components/form";
import { APP_BG, APP_FONT, Nav } from "../components/nav";
import { SHEET_PRINT_CSS } from "../components/quote-sheets";
import { VisaSheets } from "../components/visa-sheets";
import { useVisaPdfDownload } from "../lib/visa-pdf";

export default function VisaView() {
  const { id = "" } = useParams<{ id: string }>();
  const search = useSearch();
  const q = useQuoteBooks().visas.find((x) => x.id === id);
  const autoPrint = new URLSearchParams(search).get("print") === "1";
  const pdf = useVisaPdfDownload();

  useEffect(() => {
    if (!q || !autoPrint) return;
    let cancelled = false;
    const t = setTimeout(() => {
      void document.fonts.ready.then(() => !cancelled && window.print());
    }, 400);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [q, autoPrint]);

  if (!q) {
    return (
      <div className="min-h-screen" style={{ background: APP_BG, fontFamily: APP_FONT }}>
        <Nav />
        <div className="p-10 text-center text-sm text-[#7A8294]">
          Quotation not found in this workspace. Ask the sender to use “Copy share link”. <Link href="/visa" className="text-[#2A77A6] underline">Back to visa quotations</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="print-plain min-h-screen pb-10" style={{ background: APP_BG, fontFamily: APP_FONT }}>
      <style>{SHEET_PRINT_CSS}</style>
      <div className="no-print">
        <Nav />
        <div className="mx-auto mb-5 flex max-w-[640px] flex-wrap items-center justify-between gap-3 px-1 pt-2">
          <Link href="/visa" className="flex items-center gap-1.5 text-[13px] font-semibold text-[#2A5C93] hover:underline">
            <ArrowLeft size={15} />Visa · Hotel · Tour
          </Link>
          <div className="flex items-center gap-2">
            <StatusPill status={q.status} />
            <ShareQuote data={{ kind: "visa", q }} />
            <Link href={`/visa/edit/${q.id}`} className={btnGhost}><Pencil size={14} />Edit</Link>
            <button onClick={() => window.print()} className={btnGhost}>
              <Printer size={15} />Print
            </button>
            <button onClick={() => pdf.run(q)} disabled={pdf.busy} className={`${btnPrimary} disabled:opacity-70`} style={{ background: PRIMARY_BG }}>
              {pdf.busy ? <Loader2 size={15} className="animate-spin" /> : <FileDown size={15} />}
              {pdf.busy ? "Creating PDF…" : "Download PDF"}
            </button>
          </div>
        </div>
        {pdf.error && <div role="alert" className="mx-auto mb-4 max-w-[640px] rounded-lg bg-[#FDECEA] px-3 py-2 text-[12.5px] text-[#9B2C20]">{pdf.error}</div>}
      </div>
      <div className="print-plain flex justify-center">
        <VisaSheets q={q} />
      </div>
    </div>
  );
}
