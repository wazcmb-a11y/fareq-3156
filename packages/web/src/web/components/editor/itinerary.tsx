import { Check as CheckIcon, Download, Pencil, Plus, RotateCcw, Trash2 } from "lucide-react";
import { useMemo, useState, type Dispatch, type SetStateAction } from "react";
import { Link } from "wouter";
import {
  AIRPORTS,
  CLASS_OPTIONS,
  classLabel,
  connectionMinutes,
  defaultNote,
  fmtDay,
  legsOf,
  parseGds,
  segDuration,
  transitText,
  viaGround,
  type Quote,
  type Seg,
  type Via,
} from "../../lib/quote";
import { Area, btnPrimary, Field, inputCls, linkBtn, PRIMARY_BG, Select, Text } from "../form";

const MONO = "'JetBrains Mono', ui-monospace, monospace";
const SEG_STATUSES = ["Confirmed", "Waitlisted", "Requested", "On request", "Cancelled"];

type Props = {
  q: Quote;
  setQ: Dispatch<SetStateAction<Quote>>;
  /** Distinguishes a second editor on the page (an option's own itinerary). */
  idPrefix?: string;
  label?: string;
  /** Class of service given to imported flights (an option's own itinerary uses the option's class). */
  defaultCabin?: string;
};

export function ItineraryEditor({ q, setQ, idPrefix = "", label = "GDS itinerary", defaultCabin }: Props) {
  const detailsId = `${idPrefix}flight-details`;
  const [paste, setPaste] = useState("");
  const [year, setYear] = useState(() => String(new Date().getFullYear()));
  const [imported, setImported] = useState("");
  const [hint, setHint] = useState("");
  const [confirmReplace, setConfirmReplace] = useState(false);

  const parsed = useMemo(() => {
    const y = Number(year);
    return paste.trim() ? parseGds(paste, Number.isFinite(y) && y > 2000 ? y : new Date().getFullYear()) : null;
  }, [paste, year]);
  const legs = useMemo(() => legsOf(q.segments), [q.segments]);
  const legChoices = Array.from({ length: Math.max(1, ...q.segments.map((s) => s.leg)) + 1 }, (_, i) => String(i + 1));

  function importFlights() {
    if (!parsed?.segments.length) {
      setImported("");
      setHint(paste.trim() ? "No flight lines recognised. Check the warning on the right." : "Paste the GDS itinerary lines into the box first, then click Import flights.");
      return;
    }
    setHint("");
    if (q.segments.length) {
      setConfirmReplace(true);
      return;
    }
    applyImport();
  }

  function applyImport() {
    setConfirmReplace(false);
    if (!parsed?.segments.length) return;
    const segments = defaultCabin ? parsed.segments.map((s) => ({ ...s, cabin: defaultCabin })) : parsed.segments;
    const notes: Record<string, string> = {};
    for (const leg of legsOf(parsed.segments)) notes[String(leg.num)] = defaultNote(leg.segs);
    setQ((p) => ({ ...p, segments, notes }));
    setImported(`${parsed.segments.length} flights imported into the flight details below.`);
    setTimeout(() => document.getElementById(detailsId)?.scrollIntoView({ behavior: "smooth", block: "start" }), 50);
  }

  // Rebuild leg notes that still match their auto wording, so edits to flights flow through.
  const withNotes = (p: Quote, segments: Seg[]): Quote => {
    const before = new Map(legsOf(p.segments).map((l) => [l.num, defaultNote(l.segs)]));
    const notes = { ...p.notes };
    for (const leg of legsOf(segments)) {
      const key = String(leg.num);
      const cur = notes[key] ?? "";
      if (!cur.trim() || cur === before.get(leg.num)) notes[key] = defaultNote(leg.segs);
    }
    return { ...p, segments, notes };
  };
  const updSeg = (i: number, patch: Partial<Seg>) =>
    setQ((p) => withNotes(p, p.segments.map((s, k) => (k === i ? { ...s, ...patch } : s))));
  const setAirport = (i: number, side: "dep" | "arr", code: string) => {
    const c = code.toUpperCase().slice(0, 3);
    const city = AIRPORTS[c]?.city;
    updSeg(i, side === "dep" ? { depCode: c, ...(city ? { depCity: city } : {}) } : { arrCode: c, ...(city ? { arrCity: city } : {}) });
  };
  function addSeg() {
    const last = q.segments[q.segments.length - 1];
    const seg: Seg = {
      leg: last?.leg ?? 1,
      airline: last?.airline ?? "",
      flight: "",
      cls: "",
      cabin: last?.cabin ?? "Economy Class",
      status: "Confirmed",
      depCode: last?.arrCode ?? "",
      depCity: last?.arrCity ?? "",
      depDate: last?.arrDate ?? "",
      dep: "",
      arrCode: "",
      arrCity: "",
      arrDate: last?.arrDate ?? "",
      arr: "",
    };
    setQ((p) => withNotes(p, [...p.segments, seg]));
  }
  const delSeg = (i: number) => setQ((p) => withNotes(p, p.segments.filter((_, k) => k !== i)));
  const setNote = (leg: number, v: string) => setQ((p) => ({ ...p, notes: { ...p.notes, [String(leg)]: v } }));

  return (
    <div className="space-y-6">
      {/* GDS paste */}
      <div className="grid gap-4 lg:grid-cols-2">
        <div>
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <span className="text-[10.5px] font-semibold uppercase tracking-[0.1em] text-[#6B7385]">GDS itinerary · Amadeus / Sabre / Galileo</span>
            <button
              type="button"
              className={`${btnPrimary} px-3 py-1.5 text-[12.5px]`}
              style={{ background: PRIMARY_BG }}
              onClick={importFlights}
              title="Fill the flight details from the pasted itinerary"
            >
              <Download size={14} />Import flights
            </button>
          </div>
          <textarea
            aria-label={label}
            value={paste}
            onChange={(e) => {
              setPaste(e.target.value);
              setImported("");
              setHint("");
              setConfirmReplace(false);
            }}
            spellCheck={false}
            placeholder={"Paste the itinerary display (RT / *I / *R) here…\n\n1  UL 455 Y 17NOV 2 NRTCMB HK1  1120 1730\n2  UL 101 Y 17NOV 2 CMBMLE HK1  1850 1945"}
            className="h-[220px] w-full rounded-xl border border-[#1E2638] bg-[#141B2B] p-4 text-[12.5px] leading-relaxed text-[#D7E3F4] outline-none placeholder:text-[#6E7A90] focus:ring-2 focus:ring-[#2A77A6]/40"
            style={{ fontFamily: MONO }}
          />
          {hint && <div className="mt-2 rounded-lg bg-[#FFF8EC] px-3 py-2 text-[12px] font-medium text-[#7A4A08]">{hint}</div>}
          {confirmReplace && parsed && (
            <div className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#F1D9A8] bg-[#FFF8EC] px-3 py-2">
              <span className="text-[12px] font-medium text-[#7A4A08]">
                Replace the {q.segments.length} flight{q.segments.length === 1 ? "" : "s"} already entered with {parsed.segments.length} imported flight{parsed.segments.length === 1 ? "" : "s"}?
              </span>
              <span className="flex gap-1.5">
                <button type="button" onClick={() => setConfirmReplace(false)} className="rounded-md px-2.5 py-1 text-[12px] font-semibold text-[#5B6375] hover:bg-white">Cancel</button>
                <button type="button" onClick={applyImport} className="rounded-md px-2.5 py-1 text-[12px] font-semibold text-white" style={{ background: PRIMARY_BG }}>Replace flights</button>
              </span>
            </div>
          )}
          <div className="mt-2 flex items-end justify-between gap-3">
            <p className="text-[11.5px] leading-snug text-[#7A8294]">
              Reads flight, class, date, city pair, status, times, +1 / arrival date. Durations use each airport's time zone from the{" "}
              <Link href="/airports" className="font-semibold text-[#2A5C93] hover:underline">Airports</Link> tab.
            </p>
            <Field label="Year" className="w-20 shrink-0"><Text value={year} onChange={setYear} inputMode="numeric" className="h-8" /></Field>
          </div>
        </div>
        <div className="flex flex-col rounded-xl border border-[#E1E6EE] bg-[#F8FAFC]">
          <div className="flex items-center justify-between border-b border-[#E1E6EE] px-4 py-3">
            <span className="text-[13px] font-semibold text-[#1B2437]">Auto-picked flight details</span>
            {parsed && parsed.segments.length > 0 && <span className="text-[11.5px] font-semibold text-[#2A5C93]">{parsed.segments.length} found</span>}
          </div>
          <div className="max-h-[260px] flex-1 space-y-2 overflow-y-auto p-3">
            {!parsed && <div className="flex h-full min-h-[140px] items-center justify-center text-[12.5px] text-[#9AA1AE]">Parsed segments appear here as you paste.</div>}
            {imported && (
              <div className="flex items-center gap-2 rounded-lg bg-[#E3F4EA] px-3 py-2 text-[12px] font-semibold text-[#1E6B43]"><CheckIcon size={14} />{imported}</div>
            )}
            {parsed?.warnings.map((w, i) => (
              <div key={i} className="rounded-lg bg-[#FFF8EC] px-3 py-2 text-[12px] text-[#7A4A08]">{w}</div>
            ))}
            {parsed?.segments.map((s, i) => (
              <div key={i} className="flex items-center justify-between rounded-lg border border-[#E1E6EE] bg-white px-3 py-2 text-[12.5px]">
                <div>
                  <div className="font-semibold text-[#1B2437]" style={{ fontFamily: MONO }}>{s.depCode} {s.dep} → {s.arrCode} {s.arr}</div>
                  <div className="text-[11.5px] text-[#7A8294]">{s.flight} · {s.cls} · {fmtDay(s.depDate)} · {segDuration(s)} · {s.status}</div>
                </div>
                <span className="rounded-full bg-[#EAF1F8] px-2 py-0.5 text-[11px] font-semibold text-[#2A5C93]">Leg {s.leg}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* flight details */}
      <div id={detailsId} className="scroll-mt-32 space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-[13px] font-bold uppercase tracking-[0.08em] text-[#1B2437]">Flight details</span>
          <span className="text-[11.5px] text-[#9AA1AE]">Duration and transit times are calculated. Click the pencil to edit.</span>
        </div>
        {q.segments.length === 0 && (
          <p className="rounded-xl border border-dashed border-[#C9D3E0] px-4 py-6 text-center text-[12.5px] text-[#7A8294]">
            No flights yet. Paste GDS lines and click Import flights, or add a flight below.
          </p>
        )}
        {q.segments.map((s, i) => {
          const prev = i > 0 ? q.segments[i - 1] : null;
          return (
            <div key={i} className="space-y-3">
              {prev && prev.leg === s.leg && <TransitRow prev={prev} cur={s} onChange={(v) => updSeg(i, { transitOverride: v })} />}
              {prev && prev.leg !== s.leg && (
                <div className="flex items-center gap-2 pt-1 text-[11.5px] font-semibold uppercase tracking-[0.1em] text-[#2A5C93]">
                  <span className="h-px flex-1 bg-[#D3DEEA]" />Leg {s.leg} starts<span className="h-px flex-1 bg-[#D3DEEA]" />
                </div>
              )}
              <FlightCard
                index={i}
                s={s}
                legChoices={legChoices}
                onChange={(patch) => updSeg(i, patch)}
                onAirport={(side, code) => setAirport(i, side, code)}
                onRemove={() => delSeg(i)}
              />
            </div>
          );
        })}
        <button
          type="button"
          onClick={addSeg}
          className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-[#2A5C93]/50 py-3 text-[13px] font-semibold text-[#2A5C93] transition hover:bg-[#EAF1F8]"
        >
          <Plus size={15} />Add another flight
        </button>
      </div>

      {legs.length > 0 && (
        <div className="grid gap-3 md:grid-cols-2">
          <h3 className="text-[13px] font-bold text-[#1B2437] md:col-span-2">Leg notes</h3>
          {legs.map((leg) => (
            <Field key={leg.num} label={`Leg ${leg.num} note · ${leg.segs[0].depCode} to ${leg.segs[leg.segs.length - 1].arrCode}`}>
              <Area aria-label={`Leg ${leg.num} note · ${leg.segs[0].depCode} to ${leg.segs[leg.segs.length - 1].arrCode}`} value={q.notes[String(leg.num)] ?? ""} onChange={(v) => setNote(leg.num, v)} rows={2} placeholder="Add a note for this leg" />
              <span className="mt-1 flex justify-between text-[11px] text-[#8A92A3]">
                <span>Use **text** to bold the lead-in.</span>
                <button type="button" className={linkBtn} onClick={(e) => { e.preventDefault(); setNote(leg.num, defaultNote(leg.segs)); }}>
                  Rebuild from connections
                </button>
              </span>
            </Field>
          ))}
        </div>
      )}
    </div>
  );
}

function TransitRow({ prev, cur, onChange }: { prev: Seg; cur: Seg; onChange: (v: string | undefined) => void }) {
  const mins = connectionMinutes(prev, cur);
  const isStop = !!prev.stopover || (mins ?? 0) >= 24 * 60;
  const auto = transitText({ ...prev }, { ...cur, transitOverride: undefined });
  const manual = cur.transitOverride !== undefined;
  return (
    <div className="flex flex-wrap items-center gap-2 rounded-lg border border-dashed border-[#E3C98C] bg-[#FFF8EC] px-3 py-2 text-[12.5px] text-[#7A4A08]">
      <span className="font-semibold">{isStop ? "Stopover" : "Transit"} in {cur.depCity || cur.depCode || "…"}{cur.depCode ? ` (${cur.depCode})` : ""}</span>
      <span>·</span>
      {manual ? (
        <>
          <input
            aria-label="Transit time"
            className="h-7 w-28 rounded-md border border-[#E3C98C] bg-white px-2 text-[12.5px] text-[#1B2437] outline-none"
            value={cur.transitOverride ?? ""}
            onChange={(e) => onChange(e.target.value)}
            placeholder="1h 20m"
          />
          <button type="button" className="flex items-center gap-1 text-[12px] font-semibold hover:underline" onClick={() => onChange(undefined)}>
            <RotateCcw size={12} />Auto
          </button>
        </>
      ) : (
        <>
          <span style={{ fontFamily: MONO }}>{auto ?? (prev.arrCode !== cur.depCode ? "airports differ" : "add times")}</span>
          <span className="text-[11px] opacity-70">auto</span>
          <button type="button" aria-label="Edit transit time" className="rounded p-1 hover:bg-white" onClick={() => onChange(auto ?? "")}>
            <Pencil size={12} />
          </button>
        </>
      )}
    </div>
  );
}

function FlightCard({
  index,
  s,
  legChoices,
  onChange,
  onAirport,
  onRemove,
}: {
  index: number;
  s: Seg;
  legChoices: string[];
  onChange: (patch: Partial<Seg>) => void;
  onAirport: (side: "dep" | "arr", code: string) => void;
  onRemove: () => void;
}) {
  const auto = segDuration(s);
  const manual = s.durationOverride !== undefined;
  const statusOptions = SEG_STATUSES.includes(s.status) ? SEG_STATUSES : [s.status, ...SEG_STATUSES];
  const cabin = classLabel(s.cabin);
  const cabinOptions = CLASS_OPTIONS.includes(cabin) ? CLASS_OPTIONS : [cabin, ...CLASS_OPTIONS];
  const vias = s.vias ?? [];
  const setVia = (k: number, patch: Partial<Via>) => onChange({ vias: vias.map((v, j) => (j === k ? { ...v, ...patch } : v)) });

  return (
    <div className="rounded-xl border border-[#E1E6EE] bg-[#F8FAFC] p-4">
      <div className="mb-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="text-[12px] font-bold uppercase tracking-[0.1em] text-[#1B2437]">Flight {index + 1}</span>
          <span className="rounded-full bg-[#EAF1F8] px-2 py-0.5 text-[11px] font-semibold text-[#2A5C93]" style={{ fontFamily: MONO }}>
            {[s.depCode || "···", ...vias.map((v) => v.code || "···"), s.arrCode || "···"].join(" → ")}
          </span>
        </div>
        <button type="button" className="flex items-center gap-1 text-[12px] font-semibold text-[#C0392B] hover:underline" onClick={onRemove}>
          <Trash2 size={12} />Remove
        </button>
      </div>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        <Field label="Airline"><Text value={s.airline} onChange={(v) => onChange({ airline: v })} placeholder="EK or Emirates" /></Field>
        <Field label="Flight number"><Text value={s.flight} onChange={(v) => onChange({ flight: v.toUpperCase() })} placeholder="UL 455" /></Field>
        <Field label="Booking class"><Text value={s.cls} onChange={(v) => onChange({ cls: v.toUpperCase().slice(0, 2) })} placeholder="Y" /></Field>
        <Field label="Status"><Select value={s.status} onChange={(v) => onChange({ status: v })} options={statusOptions} /></Field>
        <Field label="From / airport">
          <AirportInput code={s.depCode} city={s.depCity} onCode={(c) => onAirport("dep", c)} onCity={(c) => onChange({ depCity: c })} />
        </Field>
        <Field label="To / airport">
          <AirportInput code={s.arrCode} city={s.arrCity} onCode={(c) => onAirport("arr", c)} onCity={(c) => onChange({ arrCity: c })} />
        </Field>
        <Field label="Travel date">
          <input
            type="date"
            aria-label="Travel date"
            className={inputCls}
            value={s.depDate}
            onChange={(e) => onChange({ depDate: e.target.value, ...(s.arrDate && s.arrDate >= e.target.value ? {} : { arrDate: e.target.value }) })}
          />
        </Field>
        <Field label="Departure"><input type="time" aria-label="Departure" className={inputCls} value={s.dep} onChange={(e) => onChange({ dep: e.target.value })} /></Field>
        <Field label="Arrival"><input type="time" aria-label="Arrival" className={inputCls} value={s.arr} onChange={(e) => onChange({ arr: e.target.value })} /></Field>
        <Field label="Arrival date"><input type="date" aria-label="Arrival date" className={inputCls} value={s.arrDate} onChange={(e) => onChange({ arrDate: e.target.value })} /></Field>
        <div className="min-w-0">
          <span className="mb-1.5 flex items-center justify-between text-[10.5px] font-semibold uppercase tracking-[0.1em] text-[#6B7385]">
            Duration
            {manual ? (
              <button type="button" className="flex items-center gap-1 normal-case tracking-normal text-[#2A5C93] hover:underline" onClick={() => onChange({ durationOverride: undefined })}>
                <RotateCcw size={11} />Auto
              </button>
            ) : (
              <span className="normal-case tracking-normal text-[#9AA1AE]">auto</span>
            )}
          </span>
          <div className="relative">
            <input
              aria-label="Duration"
              className={`${inputCls} pr-9`}
              value={manual ? s.durationOverride ?? "" : auto}
              disabled={!manual}
              onChange={(e) => onChange({ durationOverride: e.target.value })}
              placeholder="9h 40m"
              style={{ fontFamily: MONO }}
            />
            {!manual && (
              <button
                type="button"
                aria-label="Edit duration"
                title="Edit duration"
                className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded-md p-1.5 text-[#2A5C93] hover:bg-[#EAF1F8]"
                onClick={() => onChange({ durationOverride: auto === "TBC" ? "" : auto })}
              >
                <Pencil size={13} />
              </button>
            )}
          </div>
        </div>
        <Field label="Class of service"><Select value={cabin} onChange={(v) => onChange({ cabin: v })} options={cabinOptions} /></Field>
      </div>

      {vias.length > 0 && (
        <div className="mt-3 space-y-2 rounded-lg border border-[#E1E6EE] bg-white p-3">
          <div className="text-[10.5px] font-semibold uppercase tracking-[0.1em] text-[#6B7385]">Via airports on this flight</div>
          {vias.map((v, k) => (
            <div key={k} className="grid grid-cols-2 items-end gap-3 md:grid-cols-[minmax(0,2fr)_1fr_1fr_1fr_auto]">
              <Field label={`Via ${k + 1} airport`}>
                <AirportInput
                  code={v.code}
                  city={v.city}
                  onCode={(c) => {
                    const code = c.toUpperCase().slice(0, 3);
                    setVia(k, { code, ...(AIRPORTS[code] ? { city: AIRPORTS[code].city } : {}) });
                  }}
                  onCity={(c) => setVia(k, { city: c })}
                />
              </Field>
              <Field label="Arrives"><input type="time" aria-label="Via arrival" className={inputCls} value={v.arr} onChange={(e) => setVia(k, { arr: e.target.value })} /></Field>
              <Field label="Departs"><input type="time" aria-label="Via departure" className={inputCls} value={v.dep} onChange={(e) => setVia(k, { dep: e.target.value })} /></Field>
              <Field label="Ground time"><input aria-label="Ground time" className={inputCls} value={viaGround(v) || "—"} disabled style={{ fontFamily: MONO }} /></Field>
              <button
                type="button"
                aria-label="Remove via airport"
                className="mb-1 flex h-8 w-8 items-center justify-center rounded-lg text-[#C0392B] hover:bg-[#FDECEA]"
                onClick={() => onChange({ vias: vias.filter((_, j) => j !== k) })}
              >
                <Trash2 size={14} />
              </button>
            </div>
          ))}
        </div>
      )}

      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-[12.5px] text-[#3B4456]">
        <label className="flex cursor-pointer items-center gap-2">
          <input type="checkbox" aria-label="Add stopover" className="h-4 w-4 accent-[#2A5C93]" checked={!!s.stopover} onChange={(e) => onChange({ stopover: e.target.checked })} />
          Add stopover
          <span className="text-[11.5px] text-[#9AA1AE]">(stay at {s.arrCode || "arrival airport"} before the next flight)</span>
        </label>
        <button
          type="button"
          className="rounded-lg border border-[#D9DFE8] bg-white px-3 py-1.5 text-[12.5px] font-semibold text-[#1B2437] hover:bg-[#F3F6F9]"
          onClick={() => onChange({ vias: [...vias, { code: "", city: "", arr: "", dep: "" }] })}
        >
          + Via / add airport
        </button>
        <span className="ml-auto flex items-center gap-2 text-[12px] text-[#6B7385]">
          Journey leg
          <select
            aria-label="Journey leg"
            className="h-8 rounded-lg border border-[#D9DFE8] bg-white px-2 text-[12.5px] text-[#1B2437]"
            value={String(s.leg)}
            onChange={(e) => onChange({ leg: Number(e.target.value) })}
          >
            {legChoices.map((l) => <option key={l} value={l}>Leg {l}</option>)}
          </select>
        </span>
      </div>
    </div>
  );
}

function AirportInput({ code, city, onCode, onCity }: { code: string; city: string; onCode: (c: string) => void; onCity: (c: string) => void }) {
  return (
    <div className="flex h-10 overflow-hidden rounded-lg border border-[#D9DFE8] bg-white focus-within:border-[#2A77A6] focus-within:ring-2 focus-within:ring-[#2A77A6]/15">
      <input
        aria-label="Airport code"
        className="w-14 shrink-0 border-r border-[#E1E6EE] bg-[#F8FAFC] px-2 text-[13px] font-semibold uppercase text-[#1B2437] outline-none placeholder:font-normal placeholder:normal-case placeholder:text-[#A3AAB8]"
        style={{ fontFamily: MONO }}
        value={code}
        onChange={(e) => onCode(e.target.value)}
        placeholder="CMB"
        maxLength={3}
      />
      <input
        aria-label="City"
        className="min-w-0 flex-1 px-2 text-[13px] text-[#1B2437] outline-none placeholder:text-[#A3AAB8]"
        value={city}
        onChange={(e) => onCity(e.target.value)}
        placeholder="Colombo"
      />
    </div>
  );
}
