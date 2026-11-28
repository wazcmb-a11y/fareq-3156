import { useQuoteBooks } from "../components/quote-books";
import { Copy, Download, Eye, FilePlus2, Pencil, Search, Trash2 } from "lucide-react";
import { useMemo, useState, type ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { btnGhost, btnPrimary, PRIMARY_BG, StatusPill } from "../components/form";
import { APP_BG, APP_FONT, Nav } from "../components/nav";
import { fmtMoney, STATUSES, type Status } from "../lib/quote";
import {
  copyVisaQuote,
  fmtD,
  fmtTD,
  paxLine,
  sampleVisaQuote,
  visaGrandTotal,
  visaSummary,
  type VisaQuote,
} from "../lib/visa";
import { useVisaPdfDownload } from "../lib/visa-pdf";

const MONO = "'JetBrains Mono', ui-monospace, monospace";
type Filter = "All" | Status;

export default function VisaLedger() {
  const [, setLocation] = useLocation();
  const books = useQuoteBooks();
  const items = books.visas;
  const [actionError, setActionError] = useState("");
  const [working, setWorking] = useState(false);
  const [filter, setFilter] = useState<Filter>("All");
  const [query, setQuery] = useState("");
  const pdf = useVisaPdfDownload();

  const stats = useMemo(() => {
    const count = (s: Status) => items.filter((q) => q.status === s).length;
    const pipeline = items.filter((q) => q.status === "Draft" || q.status === "Sent").reduce((sum, q) => sum + visaGrandTotal(q), 0);
    return { total: items.length, draft: count("Draft"), sent: count("Sent"), accepted: count("Accepted"), pipeline };
  }, [items]);

  const rows = useMemo(() => {
    const term = query.trim().toLowerCase();
    return items.filter((q) => {
      if (filter !== "All" && q.status !== filter) return false;
      if (!term) return true;
      return [q.quoteNo, q.preparedFor, q.contact, q.handledBy, visaSummary(q), ...q.hotels.map((h) => `${h.name} ${h.city}`), ...q.tours.map((t) => t.name)]
        .join(" ")
        .toLowerCase()
        .includes(term);
    });
  }, [items, filter, query]);

  async function apply(action: () => Promise<unknown>) {
    if (working) return;
    setWorking(true);
    setActionError("");
    try { await action(); } catch { setActionError("Couldn’t update the ledger. Try again."); }
    finally { setWorking(false); }
  }
  function remove(q: VisaQuote) {
    if (!window.confirm(`Delete quotation ${q.quoteNo}? This cannot be undone.`)) return;
    void apply(() => books.removeItem("visa", q.id));
  }
  function duplicate(q: VisaQuote) {
    void apply(() => books.saveVisa(copyVisaQuote(q)));
  }
  function addSample() {
    void apply(() => books.saveVisa(sampleVisaQuote()));
  }

  const firstDate = (q: VisaQuote) => {
    const d = [...q.hotels.map((h) => h.checkIn), ...q.tours.map((t) => t.date)].filter(Boolean).sort()[0];
    return fmtTD(d);
  };

  const statCells: [string, string][] = [
    ["Quotations", String(stats.total)],
    ["Draft", String(stats.draft)],
    ["Sent", String(stats.sent)],
    ["Accepted", String(stats.accepted)],
  ];

  return (
    <div className="min-h-screen pb-16" style={{ background: APP_BG, fontFamily: APP_FONT }}>
      <Nav />
      {(pdf.busy || pdf.error) && (
        <output className={`fixed bottom-5 left-1/2 z-50 -translate-x-1/2 rounded-xl px-4 py-2.5 text-[13px] font-semibold shadow-lg ${pdf.error ? "bg-[#FDECEA] text-[#9B2C20]" : "bg-[#1B2437] text-white"}`}>
          {pdf.error || "Creating PDF…"}
        </output>
      )}
      <main className="mx-auto max-w-[1180px] px-5 pt-2">
        {actionError && <p role="alert" className="mb-2 rounded-lg bg-[#FDECEA] p-3 text-sm text-[#9B2C20]">{actionError}</p>}
        <div className="rounded-[28px] bg-[#F5F7FA] p-8 shadow-[0_10px_40px_rgba(20,40,80,0.08)]">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <div className="text-[11px] font-medium tracking-[0.2em] text-[#7A8294]" style={{ fontFamily: MONO }}>
                VISA · HOTEL · TOUR
              </div>
              <h1 className="mt-2 text-[30px] font-bold leading-none tracking-tight text-[#1B2437]">Visa Quotations</h1>
            </div>
            <div className="flex gap-2">
              <button className={btnGhost} onClick={addSample}>Add sample</button>
              <Link href="/visa/new" className={btnPrimary} style={{ background: PRIMARY_BG }}>
                <FilePlus2 size={16} />
                New visa quotation
              </Link>
            </div>
          </div>

          <div
            className="relative mt-7 grid grid-cols-2 overflow-hidden rounded-2xl text-white shadow-[0_14px_30px_rgba(42,92,147,0.28)] sm:grid-cols-5"
            style={{ background: "linear-gradient(100deg,#3BA7C2 0%,#2E86AE 55%,#2A6A9A 100%)" }}
          >
            {statCells.map(([k, v]) => (
              <div key={k} className="px-4 py-6 text-center">
                <div className="text-[11px] font-semibold uppercase tracking-[0.14em] text-white/80">{k}</div>
                <div className="mt-2 text-[17px] font-bold" style={{ fontFamily: MONO }}>{v}</div>
              </div>
            ))}
            <div className="col-span-2 bg-white/10 px-4 py-6 text-center sm:col-span-1 sm:rounded-l-[60px]">
              <div className="text-[11px] font-semibold uppercase tracking-[0.14em] text-white/80">Open pipeline</div>
              <div className="mt-2 text-[17px] font-bold" style={{ fontFamily: MONO }}>LKR {fmtMoney(stats.pipeline)}</div>
            </div>
          </div>

          <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap gap-2">
              {(["All", ...STATUSES] as Filter[]).map((f) => (
                <button
                  key={f}
                  onClick={() => setFilter(f)}
                  className={`rounded-full px-4 py-1.5 text-[13px] font-semibold transition ${filter === f ? "bg-[#1B2437] text-white" : "bg-white text-[#3B4456] hover:bg-[#EEF2F6]"}`}
                >
                  {f}
                </button>
              ))}
            </div>
            <label className="flex w-full max-w-[260px] items-center gap-2 border-b border-[#D3DAE4] pb-1.5 text-[#7A8294]">
              <Search size={15} />
              <input
                aria-label="Search visa quotations"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search ref, customer, hotel…"
                className="w-full bg-transparent text-[13.5px] text-[#1B2437] outline-none placeholder:text-[#9AA1AE]"
              />
            </label>
          </div>

          <div className="mt-4 overflow-x-auto rounded-2xl border border-[#E1E6EE] bg-white">
            <table className="w-full min-w-[860px] text-left">
              <thead>
                <tr className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[#7A8294]">
                  <th className="px-4 py-3.5">Ref</th>
                  <th className="px-4 py-3.5">Customer</th>
                  <th className="px-4 py-3.5">Includes</th>
                  <th className="px-4 py-3.5">Travel</th>
                  <th className="px-4 py-3.5">Pax</th>
                  <th className="px-4 py-3.5 text-right">Total</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-4 py-3.5">Valid until</th>
                  <th className="px-4 py-3.5"><span className="sr-only">Actions</span></th>
                </tr>
              </thead>
              <tbody>
                {rows.map((q) => (
                  <tr key={q.id} className="border-t border-[#EEF1F5] text-[13.5px] transition hover:bg-[#F8FAFC]">
                    <td className="px-4 py-4">
                      <Link href={`/visa/view/${q.id}`} className="font-semibold text-[#2A5C93] hover:underline" style={{ fontFamily: MONO }}>
                        {q.quoteNo || "VQ-TBC"}
                      </Link>
                    </td>
                    <td className="px-4 py-4">
                      <div className="font-semibold text-[#1B2437]">{q.preparedFor || "Customer"}</div>
                      <div className="text-[12px] text-[#7A8294]">{q.handledBy}</div>
                    </td>
                    <td className="px-4 py-4 text-[12.5px] text-[#1B2437]">{visaSummary(q)}</td>
                    <td className="px-4 py-4 text-[#3B4456]">{firstDate(q)}</td>
                    <td className="px-4 py-4 text-[12px] text-[#3B4456]" style={{ fontFamily: MONO }}>{paxLine(q)}</td>
                    <td className="px-4 py-4 text-right font-semibold text-[#1B2437]" style={{ fontFamily: MONO }}>LKR {fmtMoney(visaGrandTotal(q))}</td>
                    <td className="px-4 py-4"><StatusPill status={q.status} /></td>
                    <td className="px-4 py-4 text-[#3B4456]">{fmtD(q.validUntil)}</td>
                    <td className="px-4 py-4" aria-label="Actions">
                      <div className="flex justify-end gap-1 text-[#5B6375]">
                        <IconBtn label="View" onClick={() => setLocation(`/visa/view/${q.id}`)}><Eye size={15} /></IconBtn>
                        <IconBtn label="Edit" onClick={() => setLocation(`/visa/edit/${q.id}`)}><Pencil size={15} /></IconBtn>
                        <IconBtn label="Download PDF" onClick={() => void pdf.run(q)}><Download size={15} /></IconBtn>
                        <IconBtn label="Duplicate" onClick={() => duplicate(q)}><Copy size={15} /></IconBtn>
                        <IconBtn label="Delete" onClick={() => remove(q)} danger><Trash2 size={15} /></IconBtn>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {rows.length === 0 && (
              <div className="border-t border-[#EEF1F5] px-6 py-12 text-center">
                <div className="text-[14px] font-semibold text-[#1B2437]">{items.length === 0 ? "No visa quotations yet" : "No quotations match this filter"}</div>
                <p className="mt-1 text-[12.5px] text-[#7A8294]">{items.length === 0 ? "Quotations are saved in this browser." : "Try another status or search term."}</p>
                {items.length === 0 && (
                  <div className="mt-4 flex justify-center gap-2">
                    <Link href="/visa/new" className={btnPrimary} style={{ background: PRIMARY_BG }}>New visa quotation</Link>
                    <button className={btnGhost} onClick={addSample}>Add India sample</button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}

function IconBtn({ label, onClick, children, danger }: { label: string; onClick: () => void; children: ReactNode; danger?: boolean }) {
  return (
    <button
      title={label}
      aria-label={label}
      onClick={onClick}
      className={`flex h-8 w-8 items-center justify-center rounded-lg transition hover:bg-[#EEF2F6] ${danger ? "hover:text-[#C0392B]" : "hover:text-[#2A5C93]"}`}
    >
      {children}
    </button>
  );
}
