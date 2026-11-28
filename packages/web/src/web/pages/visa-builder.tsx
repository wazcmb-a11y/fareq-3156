import { useQuoteDraft } from "../lib/quote-draft";
import { useQuoteBooks } from "../components/quote-books";
import { ArrowLeft, BedDouble, Eye, FileDown, Loader2, Map as MapIcon, MapPin, Plane, Plus, Printer, RotateCcw, Save, ShieldCheck, Trash2, X } from "lucide-react";
import { useEffect, useLayoutEffect, useRef, useState, type Dispatch, type ReactNode, type SetStateAction } from "react";
import { Link, useLocation, useParams } from "wouter";
import { ConditionsEditor, ImportantList } from "../components/editor/conditions";
import { ShareQuote } from "../components/share-quote";
import { VisaApplicationEditor } from "../components/editor/visa-application";
import { FaresEditor } from "../components/editor/fares";
import { ItineraryEditor } from "../components/editor/itinerary";
import { Area, btnGhost, btnPrimary, Field, inputCls, linkBtn, PRIMARY_BG, Section, Select, StatusPill, Text, Toggle } from "../components/form";
import { APP_BG, APP_FONT, Nav } from "../components/nav";
import { SHEET_PRINT_CSS } from "../components/quote-sheets";
import { VisaSheets } from "../components/visa-sheets";
import { blankFare, DEFAULT_PENALTIES, defaultImportant, fmtMoney, parseNum, STATUSES, totalLabel, uid, type Fare, type ImportantItem, type Quote, type Status } from "../lib/quote";
import {
  applicants,
  blankHotel,
  blankTour,
  blankVisaQuote,
  DEFAULT_VISA_NOTE,
  defaultInfo,
  flightTotal,
  hotelTotal,
  INFO_GROUPS,
  MEAL_OPTIONS,
  nights,
  paxWords,
  sampleVisaQuote,
  tourPax,
  tourTotal,
  visaGrandTotal,
  type Hotel,
  type InfoGroup,
  type Tour,
  type VisaQuote,
} from "../lib/visa";
import { useVisaPdfDownload } from "../lib/visa-pdf";

const MONO = "'JetBrains Mono', ui-monospace, monospace";

const PRINT_EXTRA = `
  @media print {
    .preview-pane { display: block !important; position: static !important; inset: auto !important; background: none !important; padding: 0 !important; overflow: visible !important; }
    .preview-pane > * { position: static !important; max-height: none !important; overflow: visible !important; }
    .preview-zoom { zoom: 1 !important; }
    .editor-shell { display: block !important; padding: 0 !important; }
  }
`;

function Count({ value, onChange, min = 0, label }: { value: number; onChange: (n: number) => void; min?: number; label: string }) {
  return (
    <input
      type="number"
      inputMode="numeric"
      aria-label={label}
      min={min}
      className={inputCls}
      value={Number.isFinite(value) ? value : 0}
      onChange={(e) => {
        const n = parseInt(e.target.value, 10);
        onChange(Number.isFinite(n) ? Math.max(min, n) : min);
      }}
    />
  );
}

function Subtotal({ label, amount }: { label: string; amount: number }) {
  return (
    <div className="mt-4 flex items-center justify-between rounded-lg bg-[#F3F7FA] px-3 py-2.5 text-[12.5px]">
      <span className="text-[#6B7385]">{label}</span>
      <span className="font-semibold text-[#1B2437]" style={{ fontFamily: MONO }}>LKR {fmtMoney(amount)}</span>
    </div>
  );
}

function ItemCard({ icon, title, onRemove, children }: { icon: ReactNode; title: string; onRemove: () => void; children: ReactNode }) {
  return (
    <div className="rounded-xl border border-[#E1E6EE] bg-[#FBFCFD] p-4">
      <div className="mb-4 flex items-center justify-between">
        <div className="flex items-center gap-2 text-[13.5px] font-semibold text-[#1B2437]">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#EAF4F9] text-[#2A7FA8]">{icon}</span>
          {title}
        </div>
        <button type="button" aria-label={`Remove ${title}`} title="Remove" onClick={onRemove} className="rounded-lg p-1.5 text-[#7A8294] hover:bg-[#FDECEA] hover:text-[#C0392B]">
          <X size={16} />
        </button>
      </div>
      {children}
    </div>
  );
}

const INFO_ICON: Record<InfoGroup, ReactNode> = {
  visa: <ShieldCheck size={14} />,
  hotel: <BedDouble size={14} />,
  tour: <MapIcon size={14} />,
};
const INFO_WHEN: Record<InfoGroup, string> = { visa: "a visa", hotel: "a hotel", tour: "a tour" };

function GroupHead({ icon, title, note }: { icon: ReactNode; title: string; note?: string }) {
  return (
    <div className="mb-3 flex flex-wrap items-center gap-2 border-b border-[#EEF1F5] pb-2">
      <span className="flex h-6 w-6 items-center justify-center rounded-md bg-[#EAF4F9] text-[#2A7FA8]">{icon}</span>
      <span className="text-[13.5px] font-semibold text-[#1B2437]">{title}</span>
      {note && <span className="text-[11.5px] text-[#8A92A3]">· {note}</span>}
    </div>
  );
}

type PaxRow = { key: string; label: string; count: number; value: string; onChange: (v: string) => void };
/** Optional child / infant prices. Empty means "same as adult", 0 means free. */
function PaxPrices({ on, onToggle, toggleLabel, offText, rows, where = "quotation" }: { on: boolean; onToggle: (v: boolean) => void; toggleLabel: string; offText: string; rows: PaxRow[]; where?: string }) {
  const noun = (r: PaxRow) => (r.key === "child" ? (r.count === 1 ? "child" : "children") : r.count === 1 ? "infant" : "infants");
  return (
    <div className="mt-4 rounded-lg border border-dashed border-[#D3DAE4] px-3 py-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Toggle on={on} onChange={onToggle} label={toggleLabel} />
        {!on && <span className="text-[12px] text-[#7A8294]">{offText}</span>}
      </div>
      {on && (
        <div className="mt-3 grid grid-cols-1 gap-4 md:grid-cols-2">
          {rows.map((r) => (
            <Field key={r.key} label={r.label} hint={`${r.count} ${noun(r)} on this ${where}. Empty = same as adult, 0 = free.`}>
              <Text inputMode="decimal" value={r.value} onChange={r.onChange} placeholder="Same as adult" style={{ fontFamily: MONO }} />
            </Field>
          ))}
        </div>
      )}
    </div>
  );
}

export default function VisaBuilder() {
  const params = useParams<{ id?: string }>();
  const [, setLocation] = useLocation();
  const books = useQuoteBooks();
  const existing = params.id ? books.visas.find((x) => x.id === params.id) : undefined;
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [q, setQ, acceptSaved] = useQuoteDraft<VisaQuote>(`quote-draft.v1.visa.${books.user?.id ?? "browser"}.${params.id ?? "new"}`, () => existing ?? blankVisaQuote());
  const [savedMsg, setSavedMsg] = useState(() => {
    const flag = window.sessionStorage.getItem("vq.justSaved");
    window.sessionStorage.removeItem("vq.justSaved");
    return flag ? "Saved" : "";
  });
  const [showPreview, setShowPreview] = useState(false);
  const [opt, setOpt] = useState(0);
  const savedForShare = q.id ? books.visas.find((x) => x.id === q.id) : undefined;
  const pdfDl = useVisaPdfDownload();

  // Pages whose content runs past the bottom of the sheet (it would be cut off).
  const previewRef = useRef<HTMLDivElement>(null);
  const [cutPages, setCutPages] = useState<number[]>([]);
  useLayoutEffect(() => {
    const root = previewRef.current;
    if (!root) return;
    const check = () => {
      const pages: number[] = [];
      root.querySelectorAll<HTMLElement>("[data-vbody]").forEach((body, i) => {
        const r = body.getBoundingClientRect();
        const last = body.lastElementChild?.getBoundingClientRect();
        if (r.height && last && last.bottom > r.bottom + 0.5) pages.push(i + 1);
      });
      setCutPages((prev) => (prev.join() === pages.join() ? prev : pages));
    };
    check();
    const ro = new ResizeObserver(check);
    ro.observe(root);
    return () => ro.disconnect();
  });
  const cutMsg = cutPages.length
    ? `Page ${cutPages.join(" and ")} is too full and the bottom will be cut off. Shorten the inclusions or notes on that page.`
    : "";

  useEffect(() => {
    if (!savedMsg) return;
    const t = setTimeout(() => setSavedMsg(""), 2200);
    return () => clearTimeout(t);
  }, [savedMsg]);

  const set = <K extends keyof VisaQuote>(key: K, value: VisaQuote[K]) => setQ((p) => ({ ...p, [key]: value }));
  const setHotel = (id: string, patch: Partial<Hotel>) => setQ((p) => ({ ...p, hotels: p.hotels.map((h) => (h.id === id ? { ...h, ...patch } : h)) }));
  const setTour = (id: string, patch: Partial<Tour>) => setQ((p) => ({ ...p, tours: p.tours.map((t) => (t.id === id ? { ...t, ...patch } : t)) }));
  // The fare editors work on a fare quote; hand them the embedded one and write it back.
  const setFlight: Dispatch<SetStateAction<Quote>> = (u) => setQ((p) => ({ ...p, flight: typeof u === "function" ? u(p.flight) : u }));
  function toggleFlights(on: boolean) {
    setQ((p) => {
      if (!on) return { ...p, showFlights: false };
      const o = p.flight.options[0];
      // First time on: price option 1 for the travellers in section 01.
      const untouched = p.flight.options.length === 1 && o.fares.every((f) => !parseNum(f.price));
      if (!untouched) return { ...p, showFlights: true };
      const fares: Fare[] = [{ ...(o.fares.find((f) => f.pax === "ADULT") ?? blankFare("ADULT", 1)), count: Math.max(1, p.adults || 0) }];
      if (p.children > 0) fares.push({ ...blankFare("CHILD", p.children) });
      if (p.infants > 0) fares.push({ ...blankFare("INFANT", p.infants), cabin: "Not applicable", seat: "Subject to airline policy", depBag: "10KG", retBag: "10KG" });
      return { ...p, showFlights: true, flight: { ...p.flight, options: [{ ...o, fares }] } };
    });
  }
  function restoreWording() {
    if (!window.confirm("Replace the flight penalties and the important information for flights, visa, hotel and tours with the standard wording?")) return;
    setFlight((p) => ({ ...p, penalties: DEFAULT_PENALTIES.map((x) => ({ ...x })), important: defaultImportant() }));
    setQ((p) => ({ ...p, info: defaultInfo() }));
  }
  const setInfo = (g: InfoGroup, v: ImportantItem[]) => setQ((p) => ({ ...p, info: { ...p.info, [g]: v } }));
  const infoUsed = (g: InfoGroup) => (g === "visa" ? q.showVisa : g === "hotel" ? q.hotels.length > 0 : q.tours.length > 0);
  const setNote = (id: string, text: string) => setQ((p) => ({ ...p, notes: p.notes.map((n) => (n.id === id ? { ...n, text } : n)) }));

  function addHotel() {
    setQ((p) => {
      const prev = p.hotels[p.hotels.length - 1];
      // A second stay usually starts where the previous one ended.
      const h = { ...blankHotel(), checkIn: prev?.checkOut ?? "", city: prev?.city ?? "" };
      return { ...p, hotels: [...p.hotels, h] };
    });
  }
  function addTour() {
    setQ((p) => ({ ...p, tours: [...p.tours, { ...blankTour(), units: applicants(p) || 1 }] }));
  }

  async function save(download = false) {
    if (saving) return;
    setSaving(true);
    setSaveError("");
    try {
      const saved = await books.saveVisa(q);
      acceptSaved(saved);
      setSavedMsg(books.user ? "Saved to your account" : "Saved in this browser");
      if (params.id !== saved.id) {
        window.sessionStorage.setItem("vq.justSaved", "1");
        setLocation(`/visa/edit/${saved.id}`, { replace: true });
      }
      if (download) await pdfDl.run(saved);
    } catch {
      setSaveError("Couldn’t save this quotation. Your edits are still here; try again.");
    } finally { setSaving(false); }
  }
  function pdf() {
    void save(true);
  }

  let secN = 0;
  const sec = () => String(++secN).padStart(2, "0");
  const flightOpt = q.flight.options[0];

  if (params.id && !existing && !q.id) return (
    <div className="min-h-screen" style={{ background: APP_BG, fontFamily: APP_FONT }}>
      <Nav />
      <div className="p-10 text-center text-sm" role="alert">Quotation not found in this workspace. <Link href="/visa" className="text-[#2A77A6] underline">Back to the ledger</Link></div>
    </div>
  );
  return (
    <div className="print-plain min-h-screen pb-20" style={{ background: APP_BG, fontFamily: APP_FONT }}>
      <style>{SHEET_PRINT_CSS + PRINT_EXTRA}</style>
      <Nav />

      <div className="editor-shell mx-auto grid max-w-[1180px] gap-6 px-5 2xl:max-w-[1760px] 2xl:grid-cols-[minmax(0,1fr)_600px]">
        <div className="no-print min-w-0 space-y-5" inert={saving}>
          {saveError && <p role="alert" className="rounded-lg bg-[#FDECEA] p-3 text-sm text-[#9B2C20]">{saveError}</p>}
          <div className="sticky top-[107px] z-10 -mx-1 flex flex-wrap items-center justify-between gap-3 rounded-2xl px-1 py-3 backdrop-blur" style={{ background: "rgba(233,237,242,0.9)" }}>
            <div className="flex items-center gap-3">
              <Link href="/visa" className="flex h-9 w-9 items-center justify-center rounded-lg text-[#5B6375] hover:bg-white" title="Back to visa quotations">
                <ArrowLeft size={18} />
              </Link>
              <div>
                <h1 className="text-[26px] font-bold leading-none tracking-tight text-[#1B2437]">{q.id ? "Edit Visa Quotation" : "New Visa Quotation"}</h1>
                <div className="mt-1 text-[12px] text-[#7A8294]" style={{ fontFamily: MONO }}>{q.quoteNo || "VQ-TBC"} · Visa, hotel & tour</div>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {pdfDl.error && <span role="alert" className="text-[12.5px] font-semibold text-[#C0392B]">{pdfDl.error}</span>}
              {savedMsg && <span className="text-[12.5px] font-semibold text-[#2F8F5B]">{savedMsg}</span>}
              <StatusPill status={q.status} />
              {savedForShare && <ShareQuote data={{ kind: "visa", q: savedForShare }} />}
              <button className={`${btnGhost} 2xl:hidden`} onClick={() => setShowPreview(true)}><Eye size={15} />Preview</button>
              <button className={btnGhost} onClick={() => window.print()}><Printer size={15} />Print</button>
              <button className={`${btnGhost} disabled:opacity-70`} onClick={pdf} disabled={pdfDl.busy || saving}>
                {pdfDl.busy ? <Loader2 size={15} className="animate-spin" /> : <FileDown size={15} />}
                {pdfDl.busy ? "Creating PDF…" : "Download PDF"}
              </button>
              <button className={btnPrimary} style={{ background: PRIMARY_BG }} onClick={() => void save()} disabled={saving}><Save size={15} />{saving ? "Saving…" : "Save quotation"}</button>
            </div>
          </div>

          {/* 01 customer */}
          <Section num={sec()} title="Customer & quotation" sub="Who it is for, the reference, validity and the number of travellers">
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                <Field label="Prepared for"><Text value={q.preparedFor} onChange={(v) => set("preparedFor", v)} placeholder="Customer name" /></Field>
                <Field label="Customer contact"><Text value={q.contact} onChange={(v) => set("contact", v)} placeholder="Phone or email (optional)" /></Field>
                <Field label="Handled by"><Text value={q.handledBy} onChange={(v) => set("handledBy", v)} /></Field>
              </div>
              <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
                <Field label="Quotation number"><Text value={q.quoteNo} onChange={(v) => set("quoteNo", v)} style={{ fontFamily: MONO }} /></Field>
                <Field label="Issue date"><Text type="date" value={q.issued} onChange={(v) => set("issued", v)} /></Field>
                <Field label="Valid until"><Text type="date" value={q.validUntil} onChange={(v) => set("validUntil", v)} /></Field>
                <Field label="Status"><Select value={q.status} onChange={(v) => set("status", v as Status)} options={STATUSES} /></Field>
              </div>
              <div className="grid grid-cols-3 gap-4 md:max-w-[480px]">
                <Field label="Adults"><Count label="Adults" value={q.adults} onChange={(v) => set("adults", v)} /></Field>
                <Field label="Children"><Count label="Children" value={q.children} onChange={(v) => set("children", v)} /></Field>
                <Field label="Infants"><Count label="Infants" value={q.infants} onChange={(v) => set("infants", v)} /></Field>
              </div>
            </div>
          </Section>

          {/* flights */}
          <Section
            num={sec()}
            title="Flight itinerary"
            sub="Paste a GDS itinerary and import it, or build flights by hand"
            action={
              <div className="flex items-center gap-3">
                {q.showFlights && <Link href="/airports" className={`${linkBtn} flex items-center gap-1`}><MapPin size={13} />Airport codes</Link>}
                <Toggle on={q.showFlights} onChange={toggleFlights} label="Include flights" />
              </div>
            }
          >
            {q.showFlights ? (
              <ItineraryEditor q={q.flight} setQ={setFlight} idPrefix="vq-" />
            ) : (
              <p className="text-[13px] text-[#7A8294]">
                <Plane size={14} className="mr-1.5 inline-block align-[-2px]" />
                No flights on this quotation. Turn on “Include flights” to add the itinerary, fares, baggage and fare conditions.
              </p>
            )}
          </Section>

          {/* fares */}
          <Section num={sec()} title="Fare & baggage summary" sub="Class of service, passengers (adults, children, infants), pricing and other fare options">
            {q.showFlights ? (
              <>
                <FaresEditor q={q.flight} setQ={setFlight} opt={opt} setOpt={setOpt} cardsOnly />
                {flightOpt && <Subtotal label={`Flights subtotal · ${flightOpt.name || "Option 1"} · ${totalLabel(flightOpt.fares)}`} amount={flightTotal(q)} />}
              </>
            ) : (
              <p className="text-[13px] text-[#7A8294]">Fares and baggage are added with the flights. Turn on “Include flights” in section 02.</p>
            )}
          </Section>

          {/* visa */}
          <Section
            num={sec()}
            title="Visa details"
            sub="Destination, visa type, stay and processing time, and the fee per applicant"
            action={<Toggle on={q.showVisa} onChange={(v) => set("showVisa", v)} label="Include visa" />}
          >
            {q.showVisa ? (
              <VisaApplicationEditor value={q.visa} fallback={q} onChange={(visa) => set("visa", visa)} express />
            ) : (
              <p className="text-[13px] text-[#7A8294]">The visa is left out of this quotation. Turn on “Include visa” to add it.</p>
            )}
          </Section>

          {/* trip */}
          <Section num={sec()} title="Make it a complete trip" sub="Add stays, experiences, or both. Each one prints with its own card and in the fare summary.">
            <div className="space-y-4">
              {q.hotels.map((h, i) => (
                <ItemCard
                  key={h.id}
                  icon={<BedDouble size={15} />}
                  title={q.hotels.length > 1 ? `Hotel accommodation ${i + 1}` : "Hotel accommodation"}
                  onRemove={() => set("hotels", q.hotels.filter((x) => x.id !== h.id))}
                >
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    <Field label="Hotel name" className="md:col-span-2"><Text value={h.name} onChange={(v) => setHotel(h.id, { name: v })} placeholder="The Residency" /></Field>
                    <Field label="City / destination"><Text value={h.city} onChange={(v) => setHotel(h.id, { city: v })} placeholder="Chennai, India" /></Field>
                    <Field label="Room type"><Text value={h.roomType} onChange={(v) => setHotel(h.id, { roomType: v })} placeholder="Deluxe double room" /></Field>
                    <Field label="Check-in"><Text type="date" value={h.checkIn} onChange={(v) => setHotel(h.id, { checkIn: v })} /></Field>
                    <Field label="Check-out" hint={h.checkIn && h.checkOut && !nights(h) ? "Check-out must be after check-in." : undefined}>
                      <Text type="date" value={h.checkOut} min={h.checkIn || undefined} onChange={(v) => setHotel(h.id, { checkOut: v })} />
                    </Field>
                    <Field label="Rooms"><Count label="Rooms" min={1} value={h.rooms} onChange={(v) => setHotel(h.id, { rooms: v })} /></Field>
                    <Field label="Rate / room / night (LKR)"><Text inputMode="decimal" value={h.rate} onChange={(v) => setHotel(h.id, { rate: v })} placeholder="18000" style={{ fontFamily: MONO }} /></Field>
                    <Field label="Meal plan"><Select value={h.meal} onChange={(v) => setHotel(h.id, { meal: v })} options={MEAL_OPTIONS} /></Field>
                  </div>
                  <Subtotal label={`${nights(h)} night${nights(h) === 1 ? "" : "s"} × ${h.rooms || 0} room${h.rooms === 1 ? "" : "s"}`} amount={hotelTotal(h)} />
                </ItemCard>
              ))}

              {q.tours.map((t, i) => (
                <ItemCard
                  key={t.id}
                  icon={<MapIcon size={15} />}
                  title={q.tours.length > 1 ? `Tour & experience ${i + 1}` : "Tour & experience"}
                  onRemove={() => set("tours", q.tours.filter((x) => x.id !== t.id))}
                >
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    <Field label="Tour / package name" className="md:col-span-2"><Text value={t.name} onChange={(v) => setTour(t.id, { name: v })} placeholder="Chennai city discovery" /></Field>
                    <Field label="Inclusions" className="md:col-span-2">
                      <Text value={t.inclusions} onChange={(v) => setTour(t.id, { inclusions: v })} placeholder="Private city tour with an English-speaking guide" />
                    </Field>
                    <Field label="Tour date"><Text type="date" value={t.date} onChange={(v) => setTour(t.id, { date: v })} /></Field>
                    {t.paxPricing ? (
                      <div className="grid grid-cols-3 gap-3">
                        <Field label="Adults"><Count label="Tour adults" min={0} value={t.units} onChange={(v) => setTour(t.id, { units: v })} /></Field>
                        <Field label="Children"><Count label="Tour children" value={t.children} onChange={(v) => setTour(t.id, { children: v })} /></Field>
                        <Field label="Infants"><Count label="Tour infants" value={t.infants} onChange={(v) => setTour(t.id, { infants: v })} /></Field>
                      </div>
                    ) : (
                      <Field label="Travellers / units"><Count label="Travellers / units" min={1} value={t.units} onChange={(v) => setTour(t.id, { units: v })} /></Field>
                    )}
                    <Field label={t.paxPricing ? "Adult rate (LKR)" : "Fare / unit (LKR)"}>
                      <Text inputMode="decimal" value={t.rate} onChange={(v) => setTour(t.id, { rate: v })} placeholder="8500" style={{ fontFamily: MONO }} />
                    </Field>
                  </div>
                  <PaxPrices
                    on={t.paxPricing}
                    onToggle={(v) => setTour(t.id, v ? { paxPricing: true, units: q.adults || 1, children: q.children, infants: q.infants } : { paxPricing: false, units: tourPax(t) || 1 })}
                    toggleLabel="Child & infant rates"
                    where="tour"
                    offText="One fare per traveller or unit. Turn on to quote child and infant rates."
                    rows={[
                      { key: "child", label: "Child rate (LKR)", count: t.children, value: t.childRate, onChange: (v) => setTour(t.id, { childRate: v }) },
                      { key: "infant", label: "Infant rate (LKR)", count: t.infants, value: t.infantRate, onChange: (v) => setTour(t.id, { infantRate: v }) },
                    ]}
                  />
                  <Subtotal label={t.paxPricing ? `Tour subtotal · ${paxWords(t.units, t.children, t.infants) || "nobody"}` : "Tour subtotal"} amount={tourTotal(t)} />
                </ItemCard>
              ))}

              {!q.hotels.length && !q.tours.length && (
                <p className="rounded-xl border border-dashed border-[#D3DAE4] px-4 py-5 text-center text-[13px] text-[#7A8294]">
                  No hotel or tour yet. Add one below, or quote the visa on its own.
                </p>
              )}

              <div className="flex flex-wrap gap-2">
                <button type="button" className={btnGhost} onClick={addHotel}><Plus size={15} />Hotel accommodation</button>
                <button type="button" className={btnGhost} onClick={addTour}><Plus size={15} />Tour & experience</button>
              </div>
            </div>
          </Section>

          {/* discount & notes */}
          <Section num={sec()} title="Discount & notes" sub="An optional discount off the total, and the notes printed under “Please note”">
            <div className="grid gap-4 md:grid-cols-[220px_minmax(0,1fr)]">
              <Field label="Discount (LKR)"><Text inputMode="decimal" value={q.discount} onChange={(v) => set("discount", v)} placeholder="0" style={{ fontFamily: MONO }} /></Field>
              <div className="flex items-end">
                <div className="w-full rounded-lg bg-[#1B2437] px-4 py-2.5 text-white">
                  <div className="flex items-center justify-between text-[13px]">
                    <span className="font-semibold uppercase tracking-[0.12em] text-white/80">Quotation total</span>
                    <span className="text-[16px] font-bold" style={{ fontFamily: MONO }}>LKR {fmtMoney(visaGrandTotal(q))}</span>
                  </div>
                </div>
              </div>
            </div>
            <div className="mt-6">
              <div className="mb-2 flex items-center justify-between">
                <span className="text-[10.5px] font-semibold uppercase tracking-[0.1em] text-[#6B7385]">Notes</span>
                {!q.notes.some((x) => x.text === DEFAULT_VISA_NOTE) && (
                  <button type="button" className={linkBtn} onClick={() => set("notes", [...q.notes, { id: uid(), text: DEFAULT_VISA_NOTE }])}>
                    Add standard note
                  </button>
                )}
              </div>
              <div className="space-y-3">
                {q.notes.map((note, i) => (
                  <div key={note.id} className="flex items-start gap-2">
                    <Area aria-label={`Note ${i + 1}`} value={note.text} onChange={(v) => setNote(note.id, v)} rows={2} className="min-h-[60px]" />
                    <button
                      type="button"
                      aria-label={`Remove note ${i + 1}`}
                      title="Remove note"
                      onClick={() => set("notes", q.notes.filter((x) => x.id !== note.id))}
                      className="mt-1.5 rounded-lg p-2 text-[#7A8294] hover:bg-[#FDECEA] hover:text-[#C0392B]"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                ))}
                <button type="button" className={btnGhost} onClick={() => set("notes", [...q.notes, { id: uid(), text: "" }])}><Plus size={15} />Add note</button>
              </div>
            </div>
          </Section>

          {/* penalties, conditions & important information */}
          <Section
            num={sec()}
            title="Penalties & conditions"
            sub="Flight penalties and conditions, other conditions (optional), and the important information for flights, visa, hotel and tours"
            action={<button type="button" className={`${linkBtn} flex items-center gap-1`} onClick={restoreWording}><RotateCcw size={13} />Restore standard wording</button>}
          >
            <div className="space-y-6">
              <div>
                <GroupHead icon={<Plane size={14} />} title="Flights" />
                {q.showFlights ? (
                  <ConditionsEditor q={q.flight} setQ={setFlight} />
                ) : (
                  <p className="text-[13px] text-[#7A8294]">Flight penalties, fare conditions and flight information appear here when “Include flights” is on.</p>
                )}
              </div>
              {INFO_GROUPS.map(([g, label]) => {
                const used = infoUsed(g);
                return (
                  <div key={g}>
                    <GroupHead icon={INFO_ICON[g]} title={label} note={used ? undefined : `Prints once ${INFO_WHEN[g]} is on the quotation`} />
                    <ImportantList
                      items={q.info[g]}
                      onChange={(v) => setInfo(g, v)}
                      name={`${g} point`}
                      title={`Important information · ${label.toLowerCase()}`}
                      empty="No points. Add one, or restore the standard wording."
                    />
                  </div>
                );
              })}
            </div>
          </Section>

          <div className="flex justify-end gap-2">
            {!q.id && (
              <button className={btnGhost} onClick={() => { setQ(sampleVisaQuote()); setOpt(0); }}>Load India sample</button>
            )}
            <button className={btnPrimary} style={{ background: PRIMARY_BG }} onClick={() => void save()} disabled={saving}><Save size={15} />{saving ? "Saving…" : "Save quotation"}</button>
          </div>
        </div>

        {/* preview */}
        <aside className={`preview-pane ${showPreview ? "fixed inset-0 z-40 overflow-auto bg-[#1B2437]/50 p-6" : "hidden"} 2xl:static 2xl:block 2xl:bg-transparent 2xl:p-0`}>
          <div className="mx-auto w-fit 2xl:sticky 2xl:top-[115px] 2xl:max-h-[calc(100vh-131px)] 2xl:overflow-y-auto 2xl:pb-6">
            <div className="no-print mb-3 flex items-center justify-between">
              <span className={`flex items-center gap-1.5 text-[13px] font-semibold ${showPreview ? "text-white" : "text-[#1B2437]"} 2xl:text-[#1B2437]`}>
                <ShieldCheck size={14} />Live preview · A4
              </span>
              <button aria-label="Close preview" className="rounded-lg bg-white p-1.5 text-[#3B4456] 2xl:hidden" onClick={() => setShowPreview(false)}><X size={16} /></button>
            </div>
            {cutMsg && <div className="no-print mb-3 max-w-[560px] rounded-lg bg-[#FDECEA] px-3 py-2 text-[12px] font-semibold text-[#9B2C20]">{cutMsg}</div>}
            <div ref={previewRef} className="preview-zoom" style={{ zoom: 1.05 }}>
              <VisaSheets q={q} />
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
