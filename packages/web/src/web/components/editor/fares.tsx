import { Copy, FileText, Plus, Route as RouteIcon, Trash2, X } from "lucide-react";
import { useState, type Dispatch, type SetStateAction } from "react";
import { NumericFormat } from "react-number-format";
import {
  blankFare,
  blankOption,
  CLASS_OPTIONS,
  classLabel,
  fmtMoney,
  legsOf,
  usesOwnItinerary,
  optionTotal,
  parseNum,
  uid,
  type Fare,
  type FareOption,
  type Quote,
} from "../../lib/quote";
import { Area, Check, Field, inputCls, linkBtn, PRIMARY_BG, Select, Text, Toggle } from "../form";
import { ItineraryEditor } from "./itinerary";

const MONO = "'JetBrains Mono', ui-monospace, monospace";
const ORDER = ["ADULT", "CHILD", "INFANT"];
const GRID = "grid grid-cols-2 gap-3 md:grid-cols-4";

type Props = {
  q: Quote;
  setQ: Dispatch<SetStateAction<Quote>>;
  opt: number;
  setOpt: Dispatch<SetStateAction<number>>;
  /** Every other option prints as a card (the visa, hotel & tour quotation has no option pages). */
  cardsOnly?: boolean;
};

const digits = (v: string) => Math.max(0, Number(v.replace(/\D/g, "")) || 0);

export function FaresEditor({ q, setQ, opt, setOpt, cardsOnly }: Props) {
  const optIdx = Math.min(opt, q.options.length - 1);
  const option = q.options[optIdx];
  // Remarks fields the user opened with "+ Add remarks" (keyed by option id and passenger type).
  const [openRemarks, setOpenRemarks] = useState<Set<string>>(() => new Set());
  const remarkKey = (pax: string) => `${option.id}:${pax}`;
  const setRemarkOpen = (pax: string, on: boolean) =>
    setOpenRemarks((prev) => {
      const next = new Set(prev);
      if (on) next.add(remarkKey(pax));
      else next.delete(remarkKey(pax));
      return next;
    });
  const cabin = classLabel(option.cabin);
  const cabinChoices = CLASS_OPTIONS.includes(cabin) ? CLASS_OPTIONS : [cabin, ...CLASS_OPTIONS];

  const updOption = (patch: Partial<FareOption>) =>
    setQ((p) => ({ ...p, options: p.options.map((o, k) => (k === optIdx ? { ...o, ...patch } : o)) }));
  // An option's own flights follow its class unless a flight was set to something else.
  const setCabin = (v: string) =>
    updOption({ cabin: v, ...(option.segments ? { segments: option.segments.map((x) => (classLabel(x.cabin) === cabin ? { ...x, cabin: v } : x)) } : {}) });
  const updFare = (i: number, patch: Partial<Fare>) => updOption({ fares: option.fares.map((f, k) => (k === i ? { ...f, ...patch } : f)) });

  function addFare(pax: "CHILD" | "INFANT") {
    if (option.fares.some((f) => f.pax === pax)) return;
    const f = blankFare(pax, 1);
    if (pax === "INFANT") Object.assign(f, { cabin: "Not applicable", seat: "Subject to airline policy", depBag: "10KG", retBag: "10KG" });
    updOption({ fares: [...option.fares, f].sort((a, b) => ORDER.indexOf(a.pax) - ORDER.indexOf(b.pax)) });
  }
  const delFare = (i: number) => updOption({ fares: option.fares.filter((_, k) => k !== i) });
  function addOption() {
    setQ((p) => ({ ...p, options: [...p.options, blankOption(`Option ${p.options.length + 1}`)] }));
    setOpt(q.options.length);
  }
  function duplicateOption() {
    const copy: FareOption = {
      ...option,
      id: uid(),
      name: `Option ${q.options.length + 1}`,
      fares: option.fares.map((f) => ({ ...f })),
      segments: option.segments?.map((x) => ({ ...x })),
      notes: option.notes ? { ...option.notes } : undefined,
      penalties: option.penalties?.map((x) => ({ ...x })),
    };
    setQ((p) => ({ ...p, options: [...p.options, copy] }));
    setOpt(q.options.length);
  }
  function removeOption(i: number) {
    if (q.options.length <= 1) return;
    if (!window.confirm(`Remove ${q.options[i].name || `option ${i + 1}`}?`)) return;
    setQ((p) => ({ ...p, options: p.options.filter((_, k) => k !== i) }));
    setOpt((o) => Math.max(0, o >= i ? o - 1 : o));
  }

  const find = (pax: string) => option.fares.findIndex((f) => f.pax === pax);
  const paxTotal = option.fares.reduce((s, f) => s + (f.count || 0), 0);
  const total = optionTotal(option);
  const fareOf = (pax: string) => option.fares.find((f) => f.pax === pax);

  return (
    <div>
      {/* option tabs */}
      <div className="mb-5 flex flex-wrap items-center gap-2 rounded-xl bg-[#F3F6F9] p-2">
        {q.options.map((o, i) => (
          <div
            key={o.id}
            className={`flex items-center gap-2 rounded-lg py-1.5 pl-3 pr-2 text-[12.5px] font-semibold transition ${i === optIdx ? "text-white shadow" : "bg-white text-[#3B4456]"}`}
            style={i === optIdx ? { background: PRIMARY_BG } : undefined}
          >
            <button type="button" onClick={() => setOpt(i)} className="flex items-center gap-2">
              {o.name || `Option ${i + 1}`}
              <span className={`text-[11px] ${i === optIdx ? "text-white/80" : "text-[#7A8294]"}`} style={{ fontFamily: MONO }}>LKR {fmtMoney(optionTotal(o))}</span>
            </button>
            {q.options.length > 1 && (
              <button type="button" onClick={() => removeOption(i)} title="Remove option" aria-label="Remove option" className="rounded p-0.5 opacity-70 hover:opacity-100">
                <X size={13} />
              </button>
            )}
          </div>
        ))}
        <button type="button" onClick={addOption} className="flex items-center gap-1 rounded-lg border border-[#2A5C93]/30 bg-white px-3 py-1.5 text-[12.5px] font-semibold text-[#2A5C93]">
          <Plus size={13} />Other fare option {q.options.length + 1}
        </button>
        <button type="button" onClick={duplicateOption} className="flex items-center gap-1 px-2 py-1.5 text-[12.5px] font-semibold text-[#3B4456]">
          <Copy size={13} />Duplicate current
        </button>
        <span className="ml-auto pr-2 text-[11px] text-[#9AA1AE]">
          {cardsOnly ? "Option 1 prints in the fare summary; other options print as cards" : "Option 1 prints on page 1; an option with its own itinerary gets its own page"}
        </span>
      </div>

      {/* option header */}
      <div className={GRID}>
        <Field label={`Class of service · pricing option ${optIdx + 1}`} className="col-span-2">
          <Select aria-label="Class of service" value={cabin} onChange={setCabin} options={cabinChoices} />
        </Field>
        <Field label="Option name" className="col-span-2"><Text value={option.name} onChange={(v) => updOption({ name: v })} placeholder="Option 1" /></Field>
      </div>

      {/* passengers */}
      <div className="mt-4 rounded-xl border border-[#E1E6EE] bg-[#F8FAFC] p-4">
        <div className="mb-3 text-[10.5px] font-semibold uppercase tracking-[0.1em] text-[#6B7385]">Passengers</div>
        <div className={`${GRID} items-end`}>
          {ORDER.map((pax) => {
            const i = find(pax);
            const label = pax === "ADULT" ? "Adults" : pax === "CHILD" ? "Children" : "Infants";
            if (i < 0) {
              return (
                <div key={pax}>
                  <span className="mb-1.5 block text-[10.5px] font-semibold uppercase tracking-[0.1em] text-[#6B7385]">{label}</span>
                  <button
                    type="button"
                    onClick={() => addFare(pax as "CHILD" | "INFANT")}
                    className="flex h-10 w-full items-center justify-center gap-1 rounded-lg border border-dashed border-[#2A5C93]/40 text-[12.5px] font-semibold text-[#2A5C93] hover:bg-[#EAF1F8]"
                  >
                    <Plus size={13} />Add {pax === "CHILD" ? "child" : "infant"}
                  </button>
                </div>
              );
            }
            return (
              <Field key={pax} label={label}>
                <Text value={String(option.fares[i].count)} onChange={(v) => updFare(i, { count: digits(v) })} inputMode="numeric" />
              </Field>
            );
          })}
          <div className="flex h-10 flex-col items-end justify-center">
            <span className="text-[10px] font-semibold uppercase tracking-[0.1em] text-[#7A8294]">Selected option total</span>
            <span className="text-[15px] font-bold text-[#1B2437]" style={{ fontFamily: MONO }}>LKR {fmtMoney(total)}</span>
          </div>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2">
        <Check on={option.differentReturn} onChange={(v) => updOption({ differentReturn: v })} label="Different baggage allowance on the return flight" />
        <Check on={option.showTotal} onChange={(v) => updOption({ showTotal: v })} label="Show quotation total on the customer quotation" />
      </div>

      <div className="mt-3 rounded-xl border border-[#E1E6EE] p-3">
        <Toggle on={!!option.excessBaggage?.enabled} onChange={(enabled) => updOption({ excessBaggage: { enabled, rate: option.excessBaggage?.rate ?? "" } })} label="Add excess baggage rate" />
        {option.excessBaggage?.enabled && <div className="mt-3"><Field label="Excess baggage rate" hint="Include the currency and unit, or the price per extra bag.">
          <Text value={option.excessBaggage.rate} onChange={(rate) => updOption({ excessBaggage: { enabled: true, rate } })} placeholder="e.g. LKR 4,500 per kg" />
        </Field></div>}
      </div>

      {optIdx > 0 && <OptionItineraryEditor key={option.id} q={q} setQ={setQ} optIdx={optIdx} cardsOnly={cardsOnly} />}

      {/* pricing */}
      <div className="mt-4 rounded-xl border border-[#E1E6EE] p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="text-[14px] font-bold text-[#1B2437]">Pricing {option.name || `Option ${optIdx + 1}`} · {cabin}</div>
          <div className="flex gap-4">
            {find("CHILD") < 0 && <button type="button" className="text-[12.5px] font-semibold text-[#2A5C93] hover:underline" onClick={() => addFare("CHILD")}>+ Add Child Fare</button>}
            {find("INFANT") < 0 && <button type="button" className="text-[12.5px] font-semibold text-[#2A5C93] hover:underline" onClick={() => addFare("INFANT")}>+ Add Infant Fare</button>}
          </div>
        </div>
        <div className="divide-y divide-[#EEF1F5]">
          {option.fares.map((f, i) => (
            <div key={`${f.pax}-${i}`} className="py-4 first:pt-0 last:pb-2">
              <div className="mb-2 flex items-center justify-between">
                <span className="text-[12.5px] font-bold tracking-[0.06em] text-[#1B2437]">
                  {f.pax}
                  <span className="ml-2 font-medium tracking-normal text-[#7A8294]" style={{ fontFamily: MONO }}>
                    LKR {fmtMoney(parseNum(f.price) * (f.count || 0))}
                  </span>
                </span>
                {option.fares.length > 1 && (
                  <button type="button" className="flex items-center gap-1 text-[12px] font-semibold text-[#C0392B] hover:underline" onClick={() => delFare(i)}>
                    <Trash2 size={12} />Remove
                  </button>
                )}
              </div>
              <div className={GRID}>
                <Field label="Fare per person (LKR)">
                  <NumericFormat
                    key={option.id}
                    value={f.price.replace(/[,\s]/g, "")}
                    valueIsNumericString
                    thousandSeparator=","
                    decimalScale={2}
                    fixedDecimalScale
                    inputMode="decimal"
                    onValueChange={({ value, formattedValue }, { source }) => {
                      if (source === "event") updFare(i, { price: value ? formattedValue : "" });
                    }}
                    placeholder="0.00"
                    className={`${inputCls} font-bold`}
                    style={{ fontFamily: MONO }}
                  />
                </Field>
                <Field label="NOP"><Text value={String(f.count)} onChange={(v) => updFare(i, { count: digits(v) })} inputMode="numeric" /></Field>
                <Field label="Cabin baggage"><Text value={f.cabin} onChange={(v) => updFare(i, { cabin: v })} /></Field>
                <Field label="Seat reservation"><Text value={f.seat} onChange={(v) => updFare(i, { seat: v })} /></Field>
                <Field label={option.differentReturn ? "Departure check-in" : "Check-in baggage"}>
                  <Text value={f.depBag} onChange={(v) => updFare(i, { depBag: v })} placeholder="30kg" />
                </Field>
                <Field label="Return check-in">
                  {option.differentReturn ? (
                    <Text value={f.retBag} onChange={(v) => updFare(i, { retBag: v })} placeholder="30kg" />
                  ) : (
                    <input aria-label="Return check-in" className={inputCls} value="Same as departure" disabled />
                  )}
                </Field>
                {f.remarks.trim() || openRemarks.has(remarkKey(f.pax)) ? (
                  <div className="col-span-2 min-w-0">
                    <span className="mb-1.5 flex items-center justify-between text-[10.5px] font-semibold uppercase tracking-[0.1em] text-[#6B7385]">
                      Remarks (optional)
                      <button
                        type="button"
                        className="flex items-center gap-1 normal-case tracking-normal text-[#C0392B] hover:underline"
                        onClick={() => {
                          updFare(i, { remarks: "" });
                          setRemarkOpen(f.pax, false);
                        }}
                      >
                        <X size={11} />Remove
                      </button>
                    </span>
                    <Text aria-label={`${f.pax} remarks`} value={f.remarks} onChange={(v) => updFare(i, { remarks: v })} placeholder="e.g. Child meal added" />
                  </div>
                ) : (
                  <div className="col-span-2 flex items-end">
                    <button
                      type="button"
                      onClick={() => setRemarkOpen(f.pax, true)}
                      className="flex h-10 items-center gap-1 rounded-lg border border-dashed border-[#2A5C93]/40 px-3 text-[12.5px] font-semibold text-[#2A5C93] hover:bg-[#EAF1F8]"
                    >
                      <Plus size={13} />Add remarks
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
        <div className="mt-1 border-t border-[#EEF1F5] pt-3 text-right">
          <span className="text-[10.5px] font-semibold uppercase tracking-[0.1em] text-[#7A8294]">Pricing option {optIdx + 1} total</span>
          <span className="ml-2 text-[14px] font-bold text-[#1B2437]" style={{ fontFamily: MONO }}>LKR {fmtMoney(total)}</span>
        </div>
      </div>

      {optIdx > 0 && <OptionPenaltiesEditor q={q} setQ={setQ} optIdx={optIdx} />}

      {/* totals band */}
      <div
        className="mt-5 grid grid-cols-2 overflow-hidden rounded-2xl text-white shadow-[0_10px_24px_rgba(42,92,147,0.25)] sm:grid-cols-5"
        style={{ background: "linear-gradient(100deg,#3D93C8 0%,#2D6FAA 55%,#2A5C93 100%)" }}
      >
        {([
          ["Adult fare", fareOf("ADULT") ? `LKR ${fareOf("ADULT")?.price || "0.00"}` : "—"],
          ["Child fare", fareOf("CHILD") ? `LKR ${fareOf("CHILD")?.price || "0.00"}` : "—"],
          ["Infant fare", fareOf("INFANT") ? `LKR ${fareOf("INFANT")?.price || "0.00"}` : "—"],
          ["Passengers", `${paxTotal} PAX`],
        ] as [string, string][]).map(([k, v]) => (
          <div key={k} className="px-4 py-4 text-center">
            <div className="text-[10.5px] font-semibold uppercase tracking-[0.12em] text-white/75">{k}</div>
            <div className="mt-1.5 text-[13.5px] font-bold" style={{ fontFamily: MONO }}>{v}</div>
          </div>
        ))}
        <div className="col-span-2 bg-white/10 px-4 py-4 text-center sm:col-span-1">
          <div className="text-[10.5px] font-semibold uppercase tracking-[0.12em] text-white/75">Grand total</div>
          <div className="mt-1.5 text-[13.5px] font-bold" style={{ fontFamily: MONO }}>LKR {fmtMoney(total)}</div>
        </div>
      </div>
    </div>
  );
}

/** Options 2+ either share the main itinerary or carry their own ("Itinerary option N"). */
function OptionItineraryEditor({ q, setQ, optIdx, cardsOnly }: { q: Quote; setQ: Dispatch<SetStateAction<Quote>>; optIdx: number; cardsOnly?: boolean }) {
  const option = q.options[optIdx];
  const own = usesOwnItinerary(option);
  const n = optIdx + 1;

  function setOwn(on: boolean) {
    setQ((p) => ({
      ...p,
      options: p.options.map((o, k) => {
        if (k !== optIdx) return o;
        // Start from a copy of the main flights so only the differences need editing.
        if (on && !o.segments?.length) {
          return { ...o, ownItinerary: true, segments: p.segments.map((s) => ({ ...s, cabin: classLabel(o.cabin) })), notes: { ...p.notes } };
        }
        return { ...o, ownItinerary: on };
      }),
    }));
  }

  // The itinerary editor works on a quote; hand it this option's flights and write them back.
  const view: Quote = { ...q, segments: option.segments ?? [], notes: option.notes ?? {} };
  const setView: Dispatch<SetStateAction<Quote>> = (action) =>
    setQ((p) => {
      const o = p.options[optIdx];
      const cur: Quote = { ...p, segments: o.segments ?? [], notes: o.notes ?? {} };
      const next = typeof action === "function" ? action(cur) : action;
      return { ...p, options: p.options.map((x, k) => (k === optIdx ? { ...x, segments: next.segments, notes: next.notes } : x)) };
    });

  const legs = legsOf(option.segments ?? []);
  const summary = legs.map((l) => `${l.segs[0].depCode}-${l.segs.map((s) => s.arrCode).join("-")}`).join(" / ");

  return (
    <div className="mt-4 rounded-xl border border-[#E1E6EE] p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-[14px] font-bold text-[#1B2437]">
          <RouteIcon size={15} className="text-[#2A5C93]" />Itinerary for option {n}
        </div>
        <div className="flex rounded-lg bg-[#F3F6F9] p-1 text-[12.5px] font-semibold">
          <button
            type="button"
            aria-pressed={!own}
            onClick={() => setOwn(false)}
            className={`rounded-md px-3 py-1.5 transition ${!own ? "bg-white text-[#1B2437] shadow-sm" : "text-[#6B7385]"}`}
          >
            Itinerary 1
          </button>
          <button
            type="button"
            aria-pressed={own}
            onClick={() => setOwn(true)}
            className={`rounded-md px-3 py-1.5 transition ${own ? "text-white shadow-sm" : "text-[#6B7385]"}`}
            style={own ? { background: PRIMARY_BG } : undefined}
          >
            Itinerary option {n}
          </button>
        </div>
      </div>
      {!own ? (
        <p className="mt-2 text-[12px] text-[#7A8294]">
          Priced on Itinerary 1 ({cardsOnly ? "the flights above" : "the flights in section 02"}). Prints as a card under Other fare options. Choose Itinerary option {n} to quote different flights.
        </p>
      ) : (
        <div className="mt-4">
          {!cardsOnly && <div className="mb-3 flex flex-wrap items-center gap-3">
            <span className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[#6B7385]">Print as</span>
            <div className="flex rounded-lg bg-[#F3F6F9] p-1 text-[12.5px] font-semibold">
              {([["page", "Full page, like page 1"], ["card", "Card under Other fare options"]] as const).map(([v, label]) => {
                const on = (option.printAs ?? "page") === v;
                return (
                  <button
                    key={v}
                    type="button"
                    aria-pressed={on}
                    onClick={() => setQ((p) => ({ ...p, options: p.options.map((o, k) => (k === optIdx ? { ...o, printAs: v } : o)) }))}
                    className={`rounded-md px-3 py-1.5 transition ${on ? "bg-white text-[#1B2437] shadow-sm" : "text-[#6B7385]"}`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>}
          <p className="mb-3 text-[12px] text-[#7A8294]">
            {!cardsOnly && (option.printAs ?? "page") === "page"
              ? "Prints on its own page with this option's flights and fares."
              : "Prints as a card with a short flight table under it."}
            {summary ? ` ${summary}.` : ""} Started from a copy of the main flights; paste another GDS itinerary or edit below.
          </p>
          <ItineraryEditor q={view} setQ={setView} idPrefix={`opt${n}-`} label={`GDS itinerary option ${n}`} defaultCabin={classLabel(option.cabin)} />
        </div>
      )}
    </div>
  );
}

/** Options 2+ can carry their own penalties & fare conditions, printed with that option. */
function OptionPenaltiesEditor({ q, setQ, optIdx }: { q: Quote; setQ: Dispatch<SetStateAction<Quote>>; optIdx: number }) {
  const option = q.options[optIdx];
  const n = optIdx + 1;
  const upd = (patch: Partial<FareOption>) => setQ((p) => ({ ...p, options: p.options.map((o, k) => (k === optIdx ? { ...o, ...patch } : o)) }));
  const pens = option.penalties;

  if (!pens) {
    return (
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-dashed border-[#2A5C93]/40 px-4 py-3">
        <div>
          <div className="flex items-center gap-2 text-[14px] font-bold text-[#1B2437]">
            <FileText size={15} className="text-[#2A5C93]" />Penalties & fare conditions for option {n}
          </div>
          <p className="mt-1 text-[12px] text-[#7A8294]">Uses the main penalties in Fare Conditions. Add them here only if option {n} has different rules.</p>
        </div>
        <button
          type="button"
          onClick={() => upd({ penalties: q.penalties.map((x) => ({ ...x })), otherConditions: "" })}
          className="flex h-10 items-center gap-1 rounded-lg border border-dashed border-[#2A5C93]/40 px-3 text-[12.5px] font-semibold text-[#2A5C93] hover:bg-[#EAF1F8]"
        >
          <Plus size={13} />Add penalties & fare conditions
        </button>
      </div>
    );
  }

  return (
    <div className="mt-4 rounded-xl border border-[#E1E6EE] p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-[14px] font-bold text-[#1B2437]">
          <FileText size={15} className="text-[#2A5C93]" />Penalties & fare conditions for option {n}
        </div>
        <button type="button" className={linkBtn} onClick={() => upd({ penalties: undefined, otherConditions: undefined })}>
          Remove, use the main penalties
        </button>
      </div>
      <p className="mt-1 text-[12px] text-[#7A8294]">Prints with option {n}. Started from a copy of the main penalties.</p>
      <div className="mt-3 grid grid-cols-1 gap-4 md:grid-cols-2">
        {pens.map((p, i) => (
          <Field key={i} label={p.label}>
            <Area
              aria-label={`Option ${n} ${p.label}`}
              value={p.text}
              onChange={(v) => upd({ penalties: pens.map((x, k) => (k === i ? { ...x, text: v } : x)) })}
              rows={2}
              className="min-h-[60px]"
            />
          </Field>
        ))}
      </div>
      <Field label="Other conditions (optional)" className="mt-4">
        <Area
          aria-label={`Option ${n} other conditions`}
          value={option.otherConditions ?? ""}
          onChange={(v) => upd({ otherConditions: v })}
          rows={2}
          placeholder="Optional"
          className="min-h-[60px]"
        />
      </Field>
    </div>
  );
}
