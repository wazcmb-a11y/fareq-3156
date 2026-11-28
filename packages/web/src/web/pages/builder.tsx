import { useQuoteDraft } from "../lib/quote-draft";
import { useQuoteBooks } from "../components/quote-books";
import { ArrowLeft, Eye, FileDown, Loader2, MapPin, Printer, RotateCcw, Save, X } from "lucide-react";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Link, useLocation, useParams } from "wouter";
import { ConditionsEditor } from "../components/editor/conditions";
import { ShareQuote } from "../components/share-quote";
import { VisaApplicationEditor } from "../components/editor/visa-application";
import { FareVisaTotal } from "../components/fare-visa-total";
import { blankVisaInfo, fareVisaPax } from "../lib/visa";
import { FaresEditor } from "../components/editor/fares";
import { ItineraryEditor } from "../components/editor/itinerary";
import { Area, btnGhost, btnPrimary, Field, linkBtn, PRIMARY_BG, Section, Select, StatusPill, Text, Toggle } from "../components/form";
import { APP_BG, APP_FONT, Nav } from "../components/nav";
import { QuoteSheets, SHEET_PRINT_CSS } from "../components/quote-sheets";
import {
  blankQuote,
  DEFAULT_PENALTIES,
  defaultImportant,
  sampleQuote,
  STATUSES,
  type Quote,
  type ShowFlags,
  type Status,
} from "../lib/quote";
import { usePdfDownload } from "../lib/quote-pdf";

const MONO = "'JetBrains Mono', ui-monospace, monospace";

const PRINT_EXTRA = `
  @media print {
    .preview-pane { display: block !important; position: static !important; inset: auto !important; background: none !important; padding: 0 !important; overflow: visible !important; visibility: visible !important; width: auto !important; height: auto !important; }
    .preview-pane > * { position: static !important; max-height: none !important; overflow: visible !important; }
    .preview-zoom { zoom: 1 !important; }
    .editor-shell { display: block !important; padding: 0 !important; }
  }
`;

export default function Builder() {
  const params = useParams<{ id?: string }>();
  const [, setLocation] = useLocation();
  const books = useQuoteBooks();
  const existing = params.id ? books.fares.find((x) => x.id === params.id) : undefined;
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [q, setQ, acceptSaved] = useQuoteDraft<Quote>(`quote-draft.v1.fare.${books.user?.id ?? "browser"}.${params.id ?? "new"}`, () => existing ?? blankQuote());
  const [opt, setOpt] = useState(0);
  const savedForShare = q.id ? books.fares.find((x) => x.id === q.id) : undefined;
  const [savedMsg, setSavedMsg] = useState(() => {
    const flag = window.sessionStorage.getItem("fq.justSaved");
    window.sessionStorage.removeItem("fq.justSaved");
    return flag ? "Saved" : "";
  });
  const [showPreview, setShowPreview] = useState(false);
  const pdfDl = usePdfDownload();
  // Pages whose content runs past the bottom of the A4 sheet (it would be cut off).
  const previewRef = useRef<HTMLDivElement>(null);
  const [cutPages, setCutPages] = useState<number[]>([]);
  useLayoutEffect(() => {
    const root = previewRef.current;
    if (!root) return;
    const check = () => {
      const pages: number[] = [];
      root.querySelectorAll<HTMLElement>(".sheet").forEach((sh, i) => {
        const r = sh.getBoundingClientRect();
        const last = sh.lastElementChild?.getBoundingClientRect();
        if (r.height && last && last.bottom > r.bottom + 0.5) pages.push(i + 1);
      });
      setCutPages((prev) => (prev.join() === pages.join() ? prev : pages));
    };
    check();
    const ro = new ResizeObserver(check);
    ro.observe(root);
    return () => ro.disconnect();
  }, [q]);
  const cutMsg = cutPages.length
    ? `Page ${cutPages.join(" and ")} is too full and the bottom will be cut off. Shorten the flights, notes or conditions on that page.`
    : "";

  useEffect(() => {
    if (!savedMsg) return;
    const t = setTimeout(() => setSavedMsg(""), 2200);
    return () => clearTimeout(t);
  }, [savedMsg]);

  const set = <K extends keyof Quote>(key: K, value: Quote[K]) => setQ((p) => ({ ...p, [key]: value }));
  const setShow = (k: keyof ShowFlags, v: boolean) => setQ((p) => ({ ...p, show: { ...p.show, [k]: v } }));

  function restoreWording() {
    if (!window.confirm("Replace penalties and important information with the standard wording?")) return;
    setQ((p) => ({ ...p, penalties: DEFAULT_PENALTIES.map((x) => ({ ...x })), important: defaultImportant() }));
  }

  async function save(download = false) {
    if (saving) return;
    setSaving(true);
    setSaveError("");
    try {
      const saved = await books.saveFare(q);
      acceptSaved(saved);
      setSavedMsg(books.user ? "Saved to your account" : "Saved in this browser");
      if (params.id !== saved.id) {
        window.sessionStorage.setItem("fq.justSaved", "1");
        setLocation(`/edit/${saved.id}`, { replace: true });
      }
      if (download) await pdfDl.run(saved);
    } catch {
      setSaveError("Couldn’t save this quotation. Your edits are still here; try again.");
    } finally { setSaving(false); }
  }
  function pdf() {
    void save(true);
  }

  if (params.id && !existing && !q.id) return (
    <div className="min-h-screen" style={{ background: APP_BG, fontFamily: APP_FONT }}>
      <Nav />
      <div className="p-10 text-center text-sm" role="alert">Quotation not found in this workspace. <Link href="/" className="text-[#2A77A6] underline">Back to the ledger</Link></div>
    </div>
  );
  return (
    <div className="print-plain min-h-screen pb-20" style={{ background: APP_BG, fontFamily: APP_FONT }}>
      <style>{SHEET_PRINT_CSS + PRINT_EXTRA}</style>
      <Nav />

      <div className="editor-shell mx-auto grid max-w-[1180px] gap-6 px-5 2xl:max-w-[1760px] 2xl:grid-cols-[minmax(0,1fr)_600px]">
        <div className="no-print min-w-0 space-y-5" inert={saving}>
          {saveError && <p role="alert" className="rounded-lg bg-[#FDECEA] p-3 text-sm text-[#9B2C20]">{saveError}</p>}
          {/* header */}
          <div className="sticky top-[107px] z-10 -mx-1 flex flex-wrap items-center justify-between gap-3 rounded-2xl px-1 py-3 backdrop-blur" style={{ background: "rgba(233,237,242,0.9)" }}>
            <div className="flex items-center gap-3">
              <Link href="/" className="flex h-9 w-9 items-center justify-center rounded-lg text-[#5B6375] hover:bg-white" title="Back to ledger">
                <ArrowLeft size={18} />
              </Link>
              <div>
                <h1 className="text-[26px] font-bold leading-none tracking-tight text-[#1B2437]">{q.id ? "Edit Fare Quotation" : "New Fare Quotation"}</h1>
                <div className="mt-1 text-[12px] text-[#7A8294]" style={{ fontFamily: MONO }}>{q.quoteNo || "FQ-TBC"}</div>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {pdfDl.error && <span role="alert" className="text-[12.5px] font-semibold text-[#C0392B]">{pdfDl.error}</span>}
              {savedMsg && <span className="text-[12.5px] font-semibold text-[#2F8F5B]">{savedMsg}</span>}
              <StatusPill status={q.status} />
              {savedForShare && <ShareQuote data={{ kind: "fare", q: savedForShare }} />}
              <button className={`${btnGhost} 2xl:hidden`} onClick={() => setShowPreview(true)}><Eye size={15} />Preview</button>
              <button className={btnGhost} onClick={() => window.print()}><Printer size={15} />Print</button>
              <button className={`${btnGhost} disabled:opacity-70`} onClick={pdf} disabled={pdfDl.busy || saving}>
                {pdfDl.busy ? <Loader2 size={15} className="animate-spin" /> : <FileDown size={15} />}
                {pdfDl.busy ? "Creating PDF…" : "Download PDF"}
              </button>
              <button className={btnPrimary} style={{ background: PRIMARY_BG }} onClick={() => void save()} disabled={saving}><Save size={15} />{saving ? "Saving…" : "Save quotation"}</button>
            </div>
          </div>

          {/* 01 details */}
          <Section num="01" title="Quotation Details" sub="Reference, customer, consultant, validity and what shows on the letterhead">
            <div className="grid gap-6 lg:grid-cols-[220px_minmax(0,1fr)]">
              <div className="h-fit rounded-xl border border-[#E1E6EE] bg-[#F8FAFC] p-4">
                <div className="mb-3 text-[11px] font-semibold text-[#6B7385]">Show on quotation header</div>
                <div className="flex flex-wrap gap-2">
                  <Toggle on={q.show.preparedFor} onChange={(v) => setShow("preparedFor", v)} label="Prepared for" />
                  <Toggle on={q.show.passengers} onChange={(v) => setShow("passengers", v)} label="Passengers" />
                  <Toggle on={q.show.handledBy} onChange={(v) => setShow("handledBy", v)} label="Handled by" />
                  <Toggle on={q.show.validity} onChange={(v) => setShow("validity", v)} label="Validity" />
                  <Toggle on={q.show.greeting} onChange={(v) => setShow("greeting", v)} label="Greeting" />
                </div>
              </div>
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
                  <Field label="Quotation ref"><Text value={q.quoteNo} onChange={(v) => set("quoteNo", v)} style={{ fontFamily: MONO }} /></Field>
                  <Field label="Quotation date"><Text value={q.issued} onChange={(v) => set("issued", v)} placeholder="14 Nov 2026" /></Field>
                  <Field label="Valid until"><Text value={q.validUntil} onChange={(v) => set("validUntil", v)} placeholder="17 Nov 2026" /></Field>
                  <Field label="Status"><Select value={q.status} onChange={(v) => set("status", v as Status)} options={STATUSES} /></Field>
                </div>
                <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                  <Field label="Customer / prepared for"><Text value={q.preparedFor} onChange={(v) => set("preparedFor", v)} placeholder="Client or corporate name" /></Field>
                  <Field label="Customer contact"><Text value={q.contact} onChange={(v) => set("contact", v)} placeholder="Phone or email" /></Field>
                  <Field label="Handled by"><Text value={q.handledBy} onChange={(v) => set("handledBy", v)} /></Field>
                </div>
                <Field label="Greeting message" hint={q.show.greeting ? "Printed under the header on page 1." : "Hidden. Turn on Greeting to print it."}>
                  <Area value={q.greeting} onChange={(v) => set("greeting", v)} rows={3} />
                </Field>
              </div>
            </div>
          </Section>

          {/* 02 itinerary */}
          <Section
            num="02"
            title="Itinerary"
            sub="Paste a GDS itinerary and import it, or build flights by hand. Shared by all fare options."
            action={<Link href="/airports" className={`${linkBtn} flex items-center gap-1`}><MapPin size={13} />Airport codes</Link>}
          >
            <ItineraryEditor q={q} setQ={setQ} />
          </Section>

          {/* 03 fare */}
          <Section num="03" title="Fare & Baggage" sub="Per-passenger fare, baggage allowance, seat and remarks for each pricing option">
            {cutMsg && <div className="mb-4 rounded-lg bg-[#FDECEA] px-3 py-2 text-[12.5px] font-semibold text-[#9B2C20]">{cutMsg}</div>}
            <FaresEditor q={q} setQ={setQ} opt={opt} setOpt={setOpt} />
            <div className="mt-5 rounded-xl border border-[#E1E6EE] p-4">
              <Toggle on={!!q.includeVisaApplication} onChange={(include) => set("includeVisaApplication", include)} label="Add Visa & application" />
              {q.includeVisaApplication && (
                <div className="mt-4">
                  <VisaApplicationEditor value={q.visaApplication ?? blankVisaInfo()} fallback={fareVisaPax(q)} onChange={(v) => set("visaApplication", v)} hideSubtotal />
                  <FareVisaTotal q={q} />
                </div>
              )}
            </div>
          </Section>

          {/* 04 conditions */}
          <Section
            num="04"
            title="Penalties & Conditions"
            sub="Optional fare and ticketing details, change and refund rules, and the important information on page 2"
            action={<button className={`${linkBtn} flex items-center gap-1`} onClick={restoreWording}><RotateCcw size={13} />Restore standard wording</button>}
          >
            <ConditionsEditor q={q} setQ={setQ} />
          </Section>

          <div className="flex justify-end gap-2">
            {!q.id && (
              <button className={btnGhost} onClick={() => { setQ(sampleQuote()); setOpt(0); }}>
                Load China sample
              </button>
            )}
            <button className={btnPrimary} style={{ background: PRIMARY_BG }} onClick={() => void save()} disabled={saving}><Save size={15} />{saving ? "Saving…" : "Save quotation"}</button>
          </div>
        </div>

        {/* preview */}
        <aside
          className={`preview-pane ${showPreview ? "fixed inset-0 z-40 overflow-auto bg-[#1B2437]/50 p-6" : "invisible pointer-events-none absolute top-0 left-0 h-0 w-[560px] overflow-hidden 2xl:visible 2xl:pointer-events-auto 2xl:h-auto 2xl:w-auto 2xl:overflow-visible"} 2xl:static 2xl:block 2xl:bg-transparent 2xl:p-0`}
        >
          <div className="mx-auto w-fit 2xl:sticky 2xl:top-[115px] 2xl:max-h-[calc(100vh-131px)] 2xl:overflow-y-auto 2xl:pb-6">
            <div className="no-print mb-3 flex items-center justify-between">
              <span className={`text-[13px] font-semibold ${showPreview ? "text-white" : "text-[#1B2437]"} 2xl:text-[#1B2437]`}>Live preview · A4</span>
              <button aria-label="Close preview" className="rounded-lg bg-white p-1.5 text-[#3B4456] 2xl:hidden" onClick={() => setShowPreview(false)}><X size={16} /></button>
            </div>
            {cutMsg && <div className="no-print mb-3 max-w-[560px] rounded-lg bg-[#FDECEA] px-3 py-2 text-[12px] font-semibold text-[#9B2C20]">{cutMsg}</div>}
            <div ref={previewRef} className="preview-zoom" style={{ zoom: 1.05 }}>
              <QuoteSheets q={q} />
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
