import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  classLabel,
  COMPANY,
  connectionMinutes,
  FARE_CONDITION_FIELDS,
  TICKETING_FIELDS,
  transitText,
  segDurationText,
  fmtDay,
  legsOf,
  paxSummary,
  optionTotal,
  totalLabel,
  usesOwnItinerary,
  fmtMoney,
  parseNum,
  type Fare,
  type FareOption,
  type Penalty,
  type Quote,
  type Seg,
} from "../lib/quote";
import { blankVisaInfo, fareVisaPax, visaCount, visaPax, visaRates } from "../lib/visa";
import { FareVisaTotal } from "./fare-visa-total";

export const NAVY = "#27386E";
export const BLUE = "#2A77A6";
export const GREEN = "#2F8F5B";
export const MUTED = "#7A8294";
export const LINE = "#D8E1EA";
export const PANEL = "#F3F7FA";
export const WARN_BG = "#FFF8EC";
export const WARN_TX = "#7A4A08";
export const BODY = "#3B4456";
export const SANS = "'Quote Poppins', 'Quote Symbols', sans-serif";
export const MONO = "'Quote Mono', 'Quote Symbols', monospace";

/**
 * Print layout. Each sheet (532 x 752 CSS px) sits in an exact A4 page box and is scaled with a
 * transform (vector, so it stays sharp) by 210mm / 532px = 793.7 / 532 = 1.49192.
 */
export const SHEET_SCALE_A4 = 793.7008 / 532;
export const SHEET_PRINT_CSS = `
  @page { size: A4 portrait; margin: 0; }
  @media print {
    html, body, #root { background: #fff !important; margin: 0 !important; padding: 0 !important; min-height: 0 !important; height: auto !important; }
    .print-plain { background: #fff !important; padding: 0 !important; margin: 0 !important; min-height: 0 !important; }
    .no-print, [data-runable-badge] { display: none !important; }
    .sheet-wrap { display: block !important; padding: 0 !important; margin: 0 !important; gap: 0 !important; background: #fff !important; }
    .sheet-page {
      display: block !important; position: relative; width: 210mm; height: 296.9mm; margin: 0 !important; padding: 0;
      overflow: hidden; break-after: page; page-break-after: always; break-inside: avoid; page-break-inside: avoid;
    }
    .sheet-page:last-child { break-after: auto; page-break-after: auto; }
    .sheet {
      box-shadow: none !important; margin: 0 !important; zoom: 1 !important;
      transform: scale(${SHEET_SCALE_A4.toFixed(5)}); transform-origin: 0 0;
    }
    .sheet, .sheet * { -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; color-adjust: exact !important; }
  }
`;

function Header({ q, page, of }: { q: Quote; page: number; of: number }) {
  return (
    <div
      className="flex items-start justify-between rounded-[11.2px] px-[12.8px] py-[11.2px] text-white"
      style={{ background: "linear-gradient(90deg,#3DA5C4 0%,#2A77A6 60%,#2A6A9A 100%)", width: "100%" }}
    >
      <div>
        <div className="flex items-center gap-[8px]">
          <div
            className="flex h-[25.6px] w-[25.6px] items-center justify-center rounded-[6.4px] text-[8px] font-bold"
            style={{ background: "rgba(255,255,255,0.18)" }}
          >
            AT
          </div>
          <div className="leading-none">
            <div className="text-[10.4px] font-semibold">Aeronaut</div>
            <div className="mt-[1.6px] text-[5.6px] tracking-[0.35em] text-white/80">TRAVELS</div>
          </div>
        </div>
        <div className="mt-[8px] text-[5.6px] text-white/85">{COMPANY.contact}</div>
      </div>
      <div className="text-right">
        <div className="text-[5.6px] tracking-[0.3em] text-white/80">FARE QUOTATION</div>
        <div className="mt-[3.2px] text-[12px] font-semibold">{q.quoteNo || "FQ-TBC"}</div>
        <div className="mt-[3.2px] text-[5.6px] text-white/85">
          Issued {q.issued || "TBC"}{q.show.validity ? ` · Valid until ${q.validUntil || "TBC"}` : ""} · Page {page} of {of}
        </div>
      </div>
    </div>
  );
}

function Meta({ q }: { q: Quote }) {
  const items: [string, string][] = [];
  if (q.show.preparedFor) items.push(["Prepared for", (q.preparedFor || "Customer") + (q.contact ? ` · ${q.contact}` : "")]);
  if (q.show.passengers) items.push(["Passengers", paxSummary(q.options[0]?.fares ?? [])]);
  if (q.show.handledBy) items.push(["Handled by", q.handledBy || "Travel Desk"]);
  if (!items.length) return null;
  return (
    <div className="mt-2 grid grid-cols-3 gap-3">
      {items.map(([k, v]) => (
        <div key={k}>
          <div className="text-[6.5px] uppercase tracking-[0.15em]" style={{ color: MUTED }}>{k}</div>
          <div className="mt-0.5 text-[9.5px] font-semibold" style={{ color: NAVY }}>{v}</div>
        </div>
      ))}
    </div>
  );
}

function SectionHead({ num, title, sub, tag, tight }: { num: string; title: string; sub?: string; tag?: string; tight?: boolean }) {
  const heading = <div className="flex min-w-0 items-center gap-2 text-[8px] font-semibold uppercase tracking-[0.12em]" style={{ color: BLUE }}>
    {num && <span>{num}</span>}
    <span>{title}</span>
    {tag && <span className="rounded-full px-2 py-px text-[6.5px] tracking-[0.12em] [overflow-wrap:anywhere]" style={{ background: BLUE, color: "#FFFFFF" }}>{tag}</span>}
  </div>;
  if (tight && sub) return <div className="mt-[5px] flex flex-wrap items-baseline gap-x-2 border-b pb-0.5" style={{ borderColor: LINE }}>
    {heading}<div className="min-w-0 text-[11.5px] font-semibold leading-snug [overflow-wrap:anywhere]" style={{ color: NAVY }}>{sub}</div>
  </div>;
  return <div className={tight ? "mt-[5px]" : "mt-2"}>
    {heading}
    {sub && <div className="mt-1 border-b pb-0.5 text-[11.5px] font-semibold [overflow-wrap:anywhere]" style={{ color: NAVY, borderColor: LINE }}>{sub}</div>}
  </div>;
}

/** Renders "**bold** rest" as bold lead-in plus plain text. */
export function Note({ text }: { text: string }) {
  if (!text.trim()) return null;
  const parts = text.split(/(\*\*[^*]+\*\*)/g).filter(Boolean);
  return (
    <div className="mt-1 whitespace-pre-line rounded-md px-3 py-1 text-[7.5px] leading-snug [overflow-wrap:anywhere]" style={{ background: WARN_BG, color: WARN_TX }}>
      {parts.map((p, i) =>
        p.startsWith("**") ? (
          <span key={i} className="font-semibold">{p.slice(2, -2)}</span>
        ) : (
          <span key={i}>{p}</span>
        ),
      )}
    </div>
  );
}

const cabinLabel = classLabel;

/** A compact flight table saves vertical space on Page 1 without dropping itinerary details. */
function CompactRoute({ segs, previous }: { segs: Seg[]; previous?: Seg }) {
  return (
    <div className="mt-1 rounded-lg border px-2 py-1" style={{ borderColor: LINE }}>
      <table className="w-full table-fixed text-left text-[7.2px] leading-snug [overflow-wrap:anywhere] [&_td]:py-0.5 [&_td]:pr-1 [&_td]:align-top" style={{ color: BODY }}>
        <colgroup>{[20, 15, 19, 19, 12, 15].map((w, i) => <col key={i} style={{ width: `${w}%` }} />)}</colgroup>
        <thead><tr className="text-[6.5px]" style={{ color: MUTED }}>{["Flight", "Date", "Departs", "Arrives", "Duration", "Class"].map((label) => <th key={label} scope="col" className="pb-0.5 pr-1 font-medium">{label}</th>)}</tr></thead>
        {segs.map((s, i) => {
          const prev = segs[i - 1] ?? previous;
          const mins = prev ? connectionMinutes(prev, s) : null;
          const stop = prev && (prev.stopover || (mins ?? 0) >= 24 * 60);
          const transit = prev && (!stop || s.transitOverride?.trim()) ? transitText(prev, s) : null;
          const via = s.vias?.filter((v) => v.code.trim());
          return <tbody key={i}>
            {prev && <tr className="border-t" style={{ borderColor: LINE, color: MUTED }}><td colSpan={6}>{stop ? "Stopover" : "Transit"} in {s.depCity} ({s.depCode}){transit ? ` · ${transit}` : ""}</td></tr>}
            <tr className="border-t" style={{ borderColor: LINE }}>
              <td><strong style={{ fontFamily: MONO, color: NAVY }}>{s.flight || "TBC"}</strong> {s.cls}<br />{s.airline}<br /><span style={{ color: MUTED }}>{s.status || "Confirmed"}</span></td>
              <td>{fmtDay(s.depDate)}{s.arrDate && s.arrDate !== s.depDate && <><br /><span style={{ color: MUTED }}>{fmtDay(s.arrDate)}</span></>}</td>
              <td><strong className="text-[9px]" style={{ fontFamily: MONO, color: NAVY }}>{s.depCode} {s.dep}</strong><br />{s.depCity}</td>
              <td><strong className="text-[9px]" style={{ fontFamily: MONO, color: NAVY }}>{s.arrCode} {s.arr}</strong><br />{s.arrCity}</td>
              <td>{segDurationText(s)}<br /><span className="text-[6.3px]" style={{ color: MUTED }}>{via?.length ? `Via ${via.map((v) => v.code.toUpperCase()).join(", ")}` : "Non-stop"}</span></td>
              <td className="font-semibold" style={{ color: GREEN }}>{classLabel(s.cabin)}</td>
            </tr>
          </tbody>;
        })}
      </table>
    </div>
  );
}

export function Route({ segs, previous }: { segs: Seg[]; previous?: Seg }) {
  const vias = segs.slice(0, -1).map((s) => s.arrCity);
  return (
    <div className="mt-[5.4px] rounded-[9px] border px-[12.6px] py-[5.4px]" style={{ borderColor: LINE }}>
      <div className="flex items-center justify-between">
        <div className="text-[9px] font-semibold" style={{ color: NAVY }}>
          {segs[0].depCity} to {segs[segs.length - 1].arrCity}
          {vias.length ? ` via ${vias.join(", ")}` : ""}
        </div>
        <div className="text-[7.2px]" style={{ color: MUTED }}>{fmtDay(segs[0].depDate)}</div>
      </div>
      {segs.map((s, i) => {
        const prev = i > 0 ? segs[i - 1] : previous;
        const mins = prev ? connectionMinutes(prev, s) : null;
        const isStop = !!prev && (!!prev.stopover || (mins ?? 0) >= 24 * 60);
        const layover = prev && (!isStop || s.transitOverride?.trim()) ? transitText(prev, s) ?? undefined : undefined;
        const vias = (s.vias ?? []).filter((v) => v.code.trim());
        return (
          <div key={`${s.flight}-${i}`}>
            {prev && (
              <div className="my-[3.6px] flex items-center gap-[7.2px] text-[6.75px]" style={{ color: MUTED }}>
                <div className="h-px flex-1" style={{ background: LINE }} />
                {layover && <span className="font-semibold" style={{ color: NAVY }}>{layover}</span>}
                <span>{isStop ? "Stopover" : "Transit"} in {s.depCity} ({s.depCode})</span>
              </div>
            )}
            <div className="mt-[5.4px] grid grid-cols-[1fr_auto_1fr_auto] items-center gap-[7.2px]">
              <div>
                <div className="text-[15.3px] font-medium leading-none" style={{ color: NAVY, fontFamily: MONO }}>
                  {s.depCode} {s.dep}
                </div>
                <div className="mt-[3.6px] text-[7.2px]" style={{ color: NAVY }}>{s.depCity}</div>
                <div className="text-[6.3px]" style={{ color: MUTED }}>{fmtDay(s.depDate)}</div>
              </div>
              <div className="flex w-[57.6px] flex-col items-center justify-center">
                <div className="text-[7.2px]" style={{ color: BLUE }}>✈</div>
                <div className="text-[6.75px]" style={{ color: MUTED }}>{segDurationText(s)}</div>
                <div className="text-center text-[6.3px] leading-tight" style={{ color: MUTED }}>
                  {vias.length ? `${vias.length} stop · via ${vias.map((v) => v.code.toUpperCase()).join(", ")}` : "Non-stop"}
                </div>
              </div>
              <div>
                <div className="text-[15.3px] font-medium leading-none" style={{ color: NAVY, fontFamily: MONO }}>
                  {s.arrCode} {s.arr}
                </div>
                <div className="mt-[3.6px] text-[7.2px]" style={{ color: NAVY }}>{s.arrCity}</div>
                <div className="text-[6.3px]" style={{ color: MUTED }}>{fmtDay(s.arrDate)}</div>
              </div>
              <div className="text-right">
                <div className="text-[6.75px] font-semibold" style={{ color: GREEN }}>{cabinLabel(s.cabin)}</div>
                <div className="text-[5.4px] uppercase tracking-[0.15em]" style={{ color: MUTED }}>{s.status || "Confirmed"}</div>
                <div className="mt-[1.8px] text-[7.2px] font-semibold" style={{ color: NAVY }}>{s.airline}</div>
                <div className="text-[6.3px]" style={{ color: MUTED, fontFamily: MONO }}>
                  {s.flight} · {s.cls}
                </div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

const SHEET_W = 532;
const SHEET_H = 752;
const SHEET_STYLE = { width: SHEET_W, fontFamily: SANS, color: NAVY, fontKerning: "none", fontVariantLigatures: "none", WebkitTextSizeAdjust: "100%" } as const;

export function Sheet({ children }: { children: ReactNode }) {
  return (
    <div className="sheet-page">
      <div
        className="sheet relative flex flex-col bg-white px-6 py-4 shadow-[0_6px_28px_rgba(15,26,43,0.12)]"
        style={{ ...SHEET_STYLE, height: SHEET_H, overflow: "hidden" }}
      >
        {children}
      </div>
    </div>
  );
}

function Footer({ q, page, of }: { q: Quote; page: number; of: number }) {
  return (
    <div className="flex justify-between border-t pt-1.5 text-[6.5px]" style={{ borderColor: LINE, color: MUTED }}>
      <span>{COMPANY.name} · Fare quotation · {q.quoteNo || "FQ-TBC"}</span>
      <span>Page {page} of {of}</span>
    </div>
  );
}

/** compact: Cabin and Seat share a row (page 1 tight mode); remarks keep the full width. */
export function FareCard({ f, tag, differentReturn, compact }: { f: Fare; tag: string; differentReturn: boolean; compact?: boolean }) {
  const wide = (k: string) => k === "Remarks" || (!compact && k === "Seat");
  const rows: [string, string][] = [
    ...(differentReturn
      ? ([["Departure check-in", f.depBag], ["Return check-in", f.retBag]] as [string, string][])
      : ([["Check-in baggage", f.depBag]] as [string, string][])),
    ["Cabin baggage", f.cabin],
    ["Seat", f.seat],
    ...(f.remarks.trim() ? ([["Remarks", f.remarks]] as [string, string][]) : []),
  ];
  return (
    <div className={`min-w-0 rounded-lg [overflow-wrap:anywhere] ${compact ? "px-2 py-1.5" : "p-2"}`} style={{ background: PANEL }}>
      <div className="flex items-center justify-between">
        <div className="text-[8px] font-semibold uppercase tracking-[0.12em]" style={{ color: NAVY }}>{f.pax}</div>
        <div className="text-[7px] font-semibold tracking-[0.02em]" style={{ color: GREEN }}>{tag}</div>
      </div>
      <div className="mt-1 flex items-baseline gap-1">
        <strong data-fare-amount="" className="text-[12.48px] font-extrabold" style={{ color: NAVY, fontFamily: MONO }}>
          {f.price.trim() ? <><span className="text-[7.28px]">LKR</span> {fmtMoney(parseNum(f.price))}</> : "TBC"}
        </strong>
        {f.count > 0 && <span className="ml-auto text-[6.5px]" style={{ color: MUTED }}>× {f.count}</span>}
      </div>
      <div className={`mt-1 grid grid-cols-2 gap-x-2 ${compact ? "gap-y-0.5" : "gap-y-1"}`}>
        {rows.map(([k, v]) => (
          <div key={k} className={wide(k) ? "col-span-2" : ""}>
            <div className={`text-[6.5px] ${compact ? "leading-snug" : ""}`} style={{ color: MUTED }}>{k}</div>
            <div className="text-[7.5px] font-bold leading-tight" style={{ color: BODY }}>{v || "—"}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

/** Short flight table for an option with its own itinerary that prints as a card. */
function OptionItinerary({ o, label }: { o: FareOption; label: string }) {
  const segs = o.segments ?? [];
  return (
    <div className="mt-1">
      <div className="text-[6.5px] font-semibold uppercase tracking-[0.12em]" style={{ color: BLUE }}>{label}</div>
      <table className="mt-0.5 w-full table-fixed text-left text-[7px] [overflow-wrap:anywhere] [&_td]:align-top [&_td]:pr-1" style={{ color: BODY }}>
        <colgroup>{[22, 18, 18, 18, 10, 14].map((w, i) => <col key={i} style={{ width: `${w}%` }} />)}</colgroup>
        <thead>
          <tr style={{ color: MUTED }} className="text-[6px] uppercase tracking-[0.1em]">
            <th className="py-0.5 font-medium">Flight</th>
            <th className="py-0.5 font-medium">Date</th>
            <th className="py-0.5 font-medium">Departs</th>
            <th className="py-0.5 font-medium">Arrives</th>
            <th className="py-0.5 font-medium">Duration</th>
            <th className="py-0.5 font-medium">Class</th>
          </tr>
        </thead>
        <tbody>
          {segs.map((s, i) => {
            const days = s.arrDate && s.depDate && s.arrDate > s.depDate ? Math.round((Date.parse(s.arrDate) - Date.parse(s.depDate)) / 86400000) : 0;
            const newLeg = i > 0 && segs[i - 1].leg !== s.leg;
            return (
              <tr key={i} className="border-t" style={{ borderColor: newLeg ? NAVY : LINE }}>
                <td className="py-0.5">
                  <span className="font-semibold" style={{ color: NAVY, fontFamily: MONO }}>{s.flight || "TBC"}</span>
                  {s.airline && <span style={{ color: MUTED }}> {s.airline}</span>}
                </td>
                <td className="py-0.5 pr-1">{fmtDay(s.depDate)}{s.arrDate && s.arrDate !== s.depDate && <div style={{ color: MUTED }}>{fmtDay(s.arrDate)}</div>}</td>
                <td className="py-0.5"><span style={{ fontFamily: MONO, color: NAVY }}>{s.depCode} {s.dep}</span> {s.depCity}</td>
                <td className="py-0.5"><span style={{ fontFamily: MONO, color: NAVY }}>{s.arrCode} {s.arr}</span>{days > 0 ? ` +${days}` : ""} {s.arrCity}</td>
                <td className="py-0.5">{segDurationText(s)}</td>
                <td className="py-0.5" style={{ color: GREEN }}>{classLabel(s.cabin)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      {legsOf(segs).map(({ num, segs: leg }) => {
        const note = o.notes?.[String(num)];
        return note?.trim() ? <Note key={num} text={`**Leg ${num} · ${leg[0].depCode} to ${leg[leg.length - 1].arrCode}:** ${note}`} /> : null;
      })}
    </div>
  );
}

/** An option's own penalties & fare conditions as a compact two-column panel. */
export function optionConditions(o: FareOption): Penalty[] {
  const rows = (o.penalties ?? []).filter((p) => p.label.trim() || p.text.trim());
  if (o.otherConditions?.trim()) rows.push({ label: "Other conditions", text: o.otherConditions });
  return rows;
}

export function PenaltyGrid({ rows, compact }: { rows: Penalty[]; compact?: boolean }) {
  return (
    <div className={`grid gap-x-3 gap-y-1 rounded-md [overflow-wrap:anywhere] ${compact ? "mt-1 grid-cols-2 px-2 py-1" : "mt-1 grid-cols-3 px-3 py-1.5"}`} style={{ background: PANEL }}>
      {rows.map((p, i) => (
        <div key={i} className={p.text.length > 90 ? (compact ? "col-span-2" : "col-span-3") : ""}>
          <div className="text-[6.5px] font-semibold uppercase tracking-[0.08em]" style={{ color: NAVY }}>{p.label}</div>
          <div className={`whitespace-pre-line leading-snug ${compact ? "text-[7px]" : "text-[7.5px]"}`} style={{ color: BODY }}>{p.text || "—"}</div>
        </div>
      ))}
    </div>
  );
}

export function ExcessBaggage({ option, label }: { option: FareOption; label?: string }) {
  const rate = option.excessBaggage?.enabled ? option.excessBaggage.rate.trim() : "";
  return rate ? (
    <div className="mt-1 rounded-md px-2 py-1 text-[7.5px] break-words" style={{ color: BODY, background: PANEL }}>
      <strong>{label && `${label} · `}Excess baggage rate:</strong> {rate}
    </div>
  ) : null;
}

/** Compact cards for fare options that share the main itinerary. `nums` are the option numbers (2, 3, ...). */
export function OtherOptions({ options, nums, compact }: { options: FareOption[]; nums: number[]; compact?: boolean }) {
  return (
    <div className="mt-1 space-y-1.5">
      {options.map((o, k) => {
        const total = optionTotal(o);
        const hasRemarks = o.fares.some((f) => f.remarks.trim());
        return (
          <div key={o.id || k} data-opt-card={nums[k]} className={`rounded-lg border px-2.5 [overflow-wrap:anywhere] ${compact ? "py-1" : "py-1.5"}`} style={{ borderColor: LINE }}>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="rounded-full px-2 py-px text-[6.5px] font-semibold uppercase tracking-[0.12em] text-white" style={{ background: BLUE }}>
                  {o.name || `Option ${nums[k]}`}
                </span>
                <span className="text-[7.5px] font-semibold" style={{ color: GREEN }}>{classLabel(o.cabin)}</span>
              </div>
              {o.showTotal && (
                <span className="shrink-0 text-[8.84px] font-bold" style={{ color: NAVY, fontFamily: MONO }}>
                  LKR {fmtMoney(total)} <span className="text-[6.5px] font-normal" style={{ color: MUTED, fontFamily: SANS }}>· {totalLabel(o.fares)}</span>
                </span>
              )}
            </div>
            <table className="mt-1 w-full table-fixed text-left text-[7px] [&_td]:align-top [&_td]:pr-1.5 [&_th]:pr-1.5" style={{ color: BODY }}>
              <colgroup>
                {(hasRemarks ? ["17%", "20%", "24%", "20%", "19%"] : ["17%", "20%", "34%", "29%"]).map((w, i) => (
                  <col key={i} style={{ width: w }} />
                ))}
              </colgroup>
              <thead>
                <tr style={{ color: MUTED }} className="text-[6px] uppercase tracking-[0.1em]">
                  <th scope="col" className="py-0.5 font-semibold">Passenger</th>
                  <th scope="col" className="py-0.5 text-right font-semibold">Fare (LKR)</th>
                  <th scope="col" className="py-0.5 pl-1 font-semibold">{o.differentReturn ? "Check-in · dep. / return" : "Check-in baggage"}</th>
                  <th scope="col" className="py-0.5 font-semibold">Cabin baggage</th>
                  {hasRemarks && <th scope="col" className="py-0.5 font-semibold">Remarks</th>}
                </tr>
              </thead>
              <tbody>
                {o.fares.map((f, i) => (
                  <tr key={i} className="border-t" style={{ borderColor: LINE }}>
                    <td className="py-0.5 font-semibold" style={{ color: NAVY }}>{f.pax}{f.count ? ` × ${f.count}` : ""}</td>
                    <td className="py-0.5 text-right" style={{ fontFamily: MONO, color: NAVY }}><strong data-fare-amount="" className="text-[7.28px] font-bold">{f.price.trim() ? (parseNum(f.price) ? fmtMoney(parseNum(f.price)) : f.price) : "TBC"}</strong></td>
                    <td className="py-0.5 pl-1">{o.differentReturn ? `${f.depBag || "—"} / ${f.retBag || "—"}` : f.depBag || "—"}</td>
                    <td className="py-0.5">{f.cabin || "—"}</td>
                    {hasRemarks && <td className="py-0.5">{f.remarks || "—"}</td>}
                  </tr>
                ))}
              </tbody>
            </table>
            <ExcessBaggage option={o} />
            {hasOwnItinerary(o) && <OptionItinerary o={o} label={`Itinerary option ${nums[k]}`} />}
            {optionConditions(o).length > 0 && (
              <div className="mt-1">
                <div className="text-[6.5px] font-semibold uppercase tracking-[0.12em]" style={{ color: BLUE }}>Penalties & fare conditions</div>
                <PenaltyGrid rows={optionConditions(o)} compact />
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

export const conditionRows = (q: Quote): [string, string][] =>
  FARE_CONDITION_FIELDS.map(([k, label]) => [label, q.fareConditions[k]] as [string, string]).filter(([, v]) => v.trim());
export const ticketingRows = (q: Quote): [string, string][] =>
  TICKETING_FIELDS.map(([k, label]) => [label, q.ticketing[k]] as [string, string]).filter(([, v]) => v.trim());

export function KeyGrid({ rows, tight }: { rows: [string, string][]; tight?: boolean }) {
  return (
    <div className={`mt-1 grid grid-cols-3 gap-x-3 rounded-lg px-3 [overflow-wrap:anywhere] ${tight ? "gap-y-0.5 py-1" : "gap-y-1 py-1.5"}`} style={{ background: PANEL }}>
      {rows.map(([k, v]) => (
        <div key={k} className={v.length > 60 ? "col-span-3" : ""}>
          <div className="text-[6.5px] uppercase tracking-[0.1em]" style={{ color: MUTED }}>{k}</div>
          <div className="whitespace-pre-line text-[7.5px] font-semibold leading-snug" style={{ color: BODY }}>{v}</div>
        </div>
      ))}
    </div>
  );
}

function FareVisaApplication({ q, num, tight }: { q: Quote; num: string; tight?: boolean }) {
  const v = q.visaApplication ?? blankVisaInfo();
  const fallback = fareVisaPax(q);
  const pax = visaPax(v, fallback);
  const prices = visaRates(v);
  const fee = (amount: number) => `LKR ${fmtMoney(amount)}`;
  const rows: [string, string][] = [
    ["Destination", v.destination], ["Visa type", v.visaType], ["Entry type", v.entry],
    ["Stay duration", v.stay], ["Processing time", v.processing], ["NOP · Visa applicants", String(visaCount(pax))],
  ];
  if (v.paxFees) {
    rows.push([`Adult visa fee / person · × ${pax.adults}`, v.fee.trim() ? fee(prices.adult) : "TBC"]);
    if (pax.children || v.childFee.trim()) rows.push([`Child visa fee / person · × ${pax.children}`, v.childFee.trim() || v.fee.trim() ? fee(prices.child) : "TBC"]);
    if (pax.infants || v.infantFee.trim()) rows.push([`Infant visa fee / person · × ${pax.infants}`, v.infantFee.trim() || v.fee.trim() ? fee(prices.infant) : "TBC"]);
  } else rows.push(["Visa fee / person", v.fee.trim() ? fee(prices.adult) : "TBC"]);
  return <><SectionHead num={num} title="Visa & application" tight={tight} /><KeyGrid tight={tight} rows={rows.filter(([, val]) => val.trim())} /><FareVisaTotal q={q} sheet compact={tight} /></>;
}

function FareSummary({ o, num, tag, tight, includesVisa, withinVisaTotals }: { o: FareOption; num: string; tag?: string; tight?: boolean; includesVisa?: boolean; withinVisaTotals?: boolean }) {
  return (
    <>
      <SectionHead num={num} title="Fare & baggage summary" tag={tag} tight={tight} />
      <div className="mt-1.5 grid shrink-0 grid-cols-3 gap-2">
        {o.fares.map((f, i) => (
          <FareCard key={`${f.pax}-${i}`} f={f} tag={classLabel(o.cabin)} differentReturn={o.differentReturn} compact={tight} />
        ))}
      </div>
      <ExcessBaggage option={o} />
      {o.showTotal && !withinVisaTotals && (
        <div className="mt-1 flex shrink-0 items-center justify-between rounded-lg px-4 py-1.5 text-white" style={{ background: BLUE }}>
          <span className="text-[8px] font-semibold uppercase tracking-[0.12em]">{includesVisa ? "Fare subtotal" : "Quotation total"} · {totalLabel(o.fares)}</span>
          <span className="text-[12.48px] font-bold" style={{ fontFamily: MONO }}>LKR {fmtMoney(optionTotal(o))}</span>
        </div>
      )}
    </>
  );
}

const hasOwnItinerary = (o: FareOption) => usesOwnItinerary(o) && !!o.segments?.length;
/** Options with their own itinerary print on a page of their own unless set to print as a card. */
const isFullPage = (o: FareOption) => hasOwnItinerary(o) && o.printAs !== "card";


type VisaOrder = "first" | "last" | "after-notes";
type Piece = { key: string; node: (tight: boolean, order: VisaOrder) => ReactNode; card?: boolean; bottom?: boolean };
type Section = Piece & { split?: Piece[] };
type FarePage = { pieces: Piece[]; tight?: boolean };
type FareLayout = { pages: FarePage[]; order: VisaOrder };

const piece = (key: string, node: Piece["node"]): Section => ({ key, node });
const pad = (n: number) => String(n).padStart(2, "0");

function groupsOf<T>(items: T[], size: number): T[][] {
  return Array.from({ length: Math.ceil(items.length / size) }, (_, i) => items.slice(i * size, (i + 1) * size));
}

/** Keep handwritten line breaks, and only split free text when it is unusually long. */
function textPieces(text: string, max = 1100): string[] {
  const lines = text.trim().split(/\r?\n/);
  const out: string[] = [];
  let buf = "";
  let count = 0;
  for (const line of lines) {
    let rest = line;
    while (rest.length > max) {
      const at = rest.lastIndexOf(" ", max);
      if (buf) out.push(buf);
      out.push(rest.slice(0, at > 0 ? at : max));
      rest = rest.slice(at > 0 ? at + 1 : max);
      buf = "";
      count = 0;
    }
    if (buf && (buf.length + rest.length > max || count >= 18)) {
      out.push(buf);
      buf = "";
      count = 0;
    }
    buf = count ? `${buf}\n${rest}` : rest;
    count++;
  }
  if (buf.trim()) out.push(buf);
  return out;
}

function splitPenalties(rows: Penalty[]): Penalty[] {
  return rows.flatMap((row) => {
    const parts = textPieces(row.text);
    return parts.length ? parts.map((text) => ({ ...row, text })) : [row];
  });
}

function legSections(segs: Seg[], notes: Record<string, string>, prefix: string, firstTitle = "Itinerary", tag?: string): Section[] {
  const legs = legsOf(segs);
  return legs.map((leg, i) => {
    const title = i === 0 ? firstTitle : i === 1 ? "Return" : `Leg ${i + 1}`;
    const msg = notes[String(leg.num)] ?? "";
    const renderLeg = (flights: Seg[], text: string, tight: boolean, previous?: Seg) => {
      const vias = flights.slice(0, -1).map((s) => s.arrCity);
      return <><SectionHead num={pad(i + 1)} title={previous ? `${title} (continued)` : title} tag={i === 0 ? tag : undefined} tight={tight}
        sub={`${i + 1}. ${flights[0].depCity} to ${flights[flights.length - 1].arrCity}${vias.length ? ` (via ${vias.join(", ")})` : ""}`} />
        {tight ? <CompactRoute segs={flights} previous={previous} /> : <Route segs={flights} previous={previous} />}<Note text={text} /></>;
    };
    const key = `${prefix}-leg-${i}`;
    const parts = textPieces(msg);
    const section = piece(key, (tight) => renderLeg(leg.segs, msg, tight));
    section.split = [
      ...groupsOf(leg.segs, 3).map((flights, j) => piece(`${key}-${j}`, (tight) => renderLeg(flights, "", tight, leg.segs[j * 3 - 1]))),
      ...parts.map((part, j) => piece(`${key}-note-${j}`, (tight) => <><SectionHead num={pad(i + 1)} title={`${title} · notes`} tag={tag} tight={tight} /><Note text={part} /></>)),
    ];
    return section;
  });
}

function optionCard(o: FareOption, n: number): Section {
  const name = o.name || `Option ${n}`;
  const key = `card-${n}`;
  const penalties = optionConditions(o);
  const plain = { ...o, excessBaggage: undefined, segments: [], notes: {}, penalties: [], otherConditions: "" };
  const cards = groupsOf(o.fares, 3);
  const split: Piece[] = (cards.length ? cards : [[]]).map((fares, i) => ({
    ...piece(`${key}-fare-${i}`, (tight) => <OtherOptions options={[{ ...plain, fares, name: i ? `${name} (continued)` : name, showTotal: false }]} nums={[n]} compact={tight} />), card: true,
  }));
  if (o.showTotal) split.push(piece(`${key}-total`, (tight) => <><SectionHead num="" title={`${name} · fare total`} tight={tight} /><div className="text-[8.84px] font-bold" style={{ fontFamily: MONO }}>LKR {fmtMoney(optionTotal(o))} · {totalLabel(o.fares)}</div></>));
  if (o.excessBaggage?.enabled) {
    textPieces(o.excessBaggage.rate).forEach((rate, i) => split.push(piece(`${key}-rate-${i}`, () => <ExcessBaggage option={{ ...o, excessBaggage: { enabled: true, rate } }} label={name} />)));
  }
  if (hasOwnItinerary(o)) {
    groupsOf(o.segments ?? [], 12).forEach((segments, i) => split.push(piece(`${key}-flights-${i}`, (tight) => <><SectionHead num="" title={i ? `Itinerary option ${n} (continued)` : `Itinerary option ${n}`} tag={name} tight={tight} /><OptionItinerary o={{ ...o, segments, notes: {} }} label="Flight details" /></>)));
    for (const leg of legsOf(o.segments ?? [])) {
      textPieces(o.notes?.[String(leg.num)] ?? "").forEach((text, i) => split.push(piece(`${key}-leg-${leg.num}-note-${i}`, () => <Note text={`**${name} · Leg ${leg.num}:** ${text}`} />)));
    }
  }
  splitPenalties(penalties).forEach((row, i) => {
    split.push(piece(`${key}-pen-${i}`, (tight) => <><SectionHead num="" title="Penalties & fare conditions" tag={name} tight={tight} /><PenaltyGrid rows={[row]} /></>));
  });
  return { ...piece(key, (tight) => <OtherOptions options={[o]} nums={[n]} compact={tight} />), card: true, split };
}

function Signature() {
  return (
    <div className="grid grid-cols-2 gap-6 pt-4 pb-2">
      <div>
        <div className="text-[7px] font-semibold uppercase tracking-[0.1em]">Customer acceptance & date</div>
        <div className="mt-0.5 text-[6.5px]" style={{ color: MUTED }}>Signature confirms the selected itinerary and fare</div>
        <div className="mt-5 border-b" style={{ borderColor: NAVY }} />
      </div>
      <div>
        <div className="text-[7px] font-semibold uppercase tracking-[0.1em]">For {COMPANY.name}</div>
        <div className="mt-0.5 text-[6.5px]" style={{ color: MUTED }}>Authorised signature & company stamp</div>
        <div className="mt-5 border-b" style={{ borderColor: NAVY }} />
      </div>
    </div>
  );
}

function buildFareSections(q: Quote) {
  const main = q.options[0];
  const legs = legSections(q.segments, q.notes, "main");
  const legCount = legs.length;
  let n = legCount;
  const num = () => pad(++n);
  const fareNum = num();
  const shift = (number: string, by: number) => number ? pad(Number(number) + by) : "";
  const beforeVisa = (number: string, order: VisaOrder) => shift(number, q.includeVisaApplication && order !== "first" ? -1 : 0);
  const earlyVisaNum = q.includeVisaApplication ? num() : "";
  const otherNum = q.options.slice(1).some((o) => !isFullPage(o)) ? num() : "";
  const intro = [piece("meta", () => <Meta q={q} />)];
  if (q.show.greeting && q.greeting.trim()) {
    const display = (text: string, tight: boolean) => <div className={`${tight ? "mt-1" : "mt-1.5"} whitespace-pre-line text-[7.5px] leading-snug [overflow-wrap:anywhere]`} style={{ color: BODY }}>{text}</div>;
    intro.push({ ...piece("greeting", (tight) => display(q.greeting.trim().replace(/\n{2,}/g, "\n"), tight)), split: textPieces(q.greeting).map((text, i) => piece(`greeting-${i}`, (tight) => display(text, tight))) });
  }
  if (!legs.length) legs.push(piece("missing-itinerary", () => <div className="mt-3 rounded-lg border border-dashed px-4 py-6 text-center text-[8px]" style={{ borderColor: LINE, color: MUTED }}>Itinerary not added yet. Paste GDS lines or add flights in the editor.</div>));
  const pinned: Section[] = [];
  let fareBesideVisa: Section | undefined;
  if (main) {
    const tag = q.options.length > 1 || main.name ? main.name || "Option 1" : undefined;
    const summary = (tight: boolean, besideVisa = false) => <FareSummary o={{ ...main, excessBaggage: undefined }} num={fareNum} tag={tag} tight={tight} includesVisa={q.includeVisaApplication} withinVisaTotals={tight && besideVisa} />;
    pinned.push(piece("main-fare", (tight) => summary(tight)));
    if (earlyVisaNum) fareBesideVisa = piece("main-fare-with-visa", (tight) => summary(tight, true));
    if (main.excessBaggage?.enabled) {
      textPieces(main.excessBaggage.rate).forEach((rate, i) => pinned.push(piece(`main-rate-${i}`, () => <ExcessBaggage option={{ ...main, excessBaggage: { enabled: true, rate } }} />)));
    }
  }
  const options = q.options.slice(1).map((o, i) => {
    const no = i + 2;
    const name = o.name || `Option ${no}`;
    if (!isFullPage(o)) return { full: false, sections: [optionCard(o, no)] };
    const itinerary = legSections(o.segments ?? [], o.notes ?? {}, `full-${no}`, `Itinerary option ${no}`, name);
    const sections = [...itinerary, piece(`full-${no}-fare`, (tight) => <FareSummary o={{ ...o, excessBaggage: undefined }} num={pad(itinerary.length + 1)} tag={name} tight={tight} includesVisa={q.includeVisaApplication} />)];
    if (o.excessBaggage?.enabled) textPieces(o.excessBaggage.rate).forEach((rate, j) => sections.push(piece(`full-${no}-rate-${j}`, () => <ExcessBaggage option={{ ...o, excessBaggage: { enabled: true, rate } }} label={name} />)));
    const rows = optionConditions(o);
    groupsOf(splitPenalties(rows), 2).forEach((group, j) => sections.push(piece(`full-${no}-pen-${j}`, (tight) => <><SectionHead num={pad(itinerary.length + 2)} title={`Penalties & fare conditions${j ? " (continued)" : ""}`} tag={name} tight={tight} /><PenaltyGrid rows={group} /></>)));
    return { full: true, sections };
  });
  const details: Section[] = [];
  const policiesTail: Section[] = [];
  const notesTail: Section[] = [];
  const keyRows = (key: string, label: string, rows: [string, string][]) => {
    if (!rows.length) return;
    const number = num();
    const cells: [string, string][] = rows.flatMap(([label, val]) => textPieces(val).map((text) => [label, text]));
    details.push({ ...piece(key, (tight, order) => <><SectionHead num={beforeVisa(number, order)} title={label} tight={tight} /><KeyGrid rows={rows} tight={tight} /></>),
      split: cells.map((row, i) => piece(`${key}-${i}`, (tight, order) => <><SectionHead num={beforeVisa(number, order)} title={i ? `${label} (continued)` : label} tight={tight} /><KeyGrid rows={[row]} tight={tight} /></>)) });
  };
  if (q.fareConditions.show) keyRows("fare-conditions", "Fare conditions", conditionRows(q));
  if (q.ticketing.show) keyRows("ticketing", "Ticketing details", ticketingRows(q));
  const policies = optionConditions({ ...main, penalties: q.penalties, otherConditions: q.otherConditions });
  const mainPenTag = q.options.slice(1).some((o) => optionConditions(o).length) ? q.options.flatMap((o, i) => i > 0 && optionConditions(o).length ? [] : [o.name || `Option ${i + 1}`]).join(", ") : undefined;
  const penRows = splitPenalties(policies);
  const penNum = penRows.length ? num() : "";
  const closingVisaNum = penNum ? shift(penNum, -1) : pad(n);
  const policy = (rows: Penalty[], tight: boolean, order: VisaOrder, cont = false) => <><SectionHead num={shift(penNum, order === "after-notes" && notesTail.length ? 1 : 0)} title={cont ? "Penalties & fare conditions (continued)" : "Penalties & fare conditions"} tag={mainPenTag} tight={tight} />
    <div className="mt-1 space-y-1 text-[7.5px] leading-snug [overflow-wrap:anywhere]" style={{ color: BODY }}>{rows.map((p, i) => <div key={i} className="border-b pb-1" style={{ borderColor: LINE }}><div className="font-semibold uppercase tracking-[0.08em]" style={{ color: NAVY }}>{p.label}</div><div className="mt-0.5 whitespace-pre-line">{p.text}</div></div>)}</div></>;
  if (penRows.length) policiesTail.push({ ...piece("penalties", (tight, order) => policy(penRows, tight, order)), split: penRows.map((row, i) => piece(`penalties-${i}`, (tight, order) => policy([row], tight, order, i > 0))) });
  const important = q.important.filter((x) => x.on && x.text.trim()).flatMap((x) => textPieces(x.text));
  const notes = textPieces(q.extraNote);
  if (important.length || notes.length) {
    const number = num();
    const information = (items: string[], tight: boolean, order: VisaOrder, cont = false) => <><SectionHead num={shift(number, order === "after-notes" ? (penRows.length ? -2 : -1) : 0)} title={cont ? "Important information (continued)" : "Important information"} tight={tight} />
      {!!items.length && <ul className="mt-1 list-none space-y-0.5 pl-4 text-[7.5px] leading-snug [overflow-wrap:anywhere]" style={{ color: BODY }}>{items.map((text, i) => <li key={i} className="relative"><span aria-hidden="true" className="absolute rounded-full" style={{ left: -12, top: 3.14, width: 3, height: 3, background: "currentColor" }} />{text}</li>)}</ul>}</>;
    if (important.length) notesTail.push({ ...piece("important", (tight, order) => information(important, tight, order)), split: groupsOf(important, 2).map((group, i) => piece(`important-${i}`, (tight, order) => information(group, tight, order, i > 0))) });
    notes.forEach((text, i) => notesTail.push(piece(`note-${i}`, (tight, order) => <>{!important.length && i === 0 && information([], tight, order)}<div className="mt-1.5 whitespace-pre-line rounded-md px-3 py-1.5 text-[7.5px] leading-snug [overflow-wrap:anywhere]" style={{ background: PANEL, color: BODY }}><span className="font-semibold" style={{ color: NAVY }}>Note{i ? " (continued)" : ""}: </span>{text}</div></>)));
  }
  const visa = earlyVisaNum ? piece("visa", (tight, order) => <FareVisaApplication q={q}
    num={order === "first" ? earlyVisaNum : shift(closingVisaNum, order === "after-notes" && notesTail.length ? 1 : 0)} tight={tight} />) : undefined;
  const signature = { ...piece("signature", () => <Signature />), bottom: true };
  return { intro, legs, legCount, pinned, fareBesideVisa, visa, options, details, policiesTail, notesTail, signature, otherNumber: (order: VisaOrder) => beforeVisa(otherNum, order) };
}

type Sections = ReturnType<typeof buildFareSections>;
type Measure = { room: number; get: (b: Piece, tight?: boolean) => number; heading: (tight?: boolean) => number };

function paginateFare({ intro, legs, legCount, pinned, fareBesideVisa, visa, options, details, policiesTail, notesTail, signature }: Sections, measure: Measure): FareLayout {
  const { room, get, heading } = measure;
  const flatten = (b: Section): Piece[] => get(b) + (b.card ? heading() : 0) <= room || !b.split?.length ? [b] : b.split;
  const firstFull = options.findIndex((o) => o.full);
  const extras = (firstFull < 0 ? options : options.slice(0, firstFull)).flatMap((o) => o.sections);
  const fillFirst = (tight: boolean, withVisa: boolean) => {
    const basics = [...intro, ...legs].flatMap(flatten);
    const fare = withVisa && fareBesideVisa ? pinned.map((b) => b.key === "main-fare" ? fareBesideVisa : b) : pinned;
    const firstPinned = withVisa && visa ? [...fare, visa] : fare;
    const core = firstPinned.filter((b) => !b.key.startsWith("main-rate")).flatMap(flatten);
    const h = (b: Piece) => get(b, tight);
    const onFirst = new Set<string>();
    let remaining = room;
    // Reserve space for the main fare before laying out the itinerary.
    core.forEach((b) => {
      if (h(b) <= remaining) { onFirst.add(b.key); remaining -= h(b); }
    });
    for (const b of basics) {
      if (h(b) > remaining) break;
      remaining -= h(b);
      onFirst.add(b.key);
    }
    const fixed = [...basics, ...firstPinned.flatMap(flatten)];
    for (const b of fixed.filter((b) => b.key.startsWith("main-rate"))) {
      if (h(b) > remaining) break;
      remaining -= h(b);
      onFirst.add(b.key);
    }
    const moved = fixed.filter((b) => !onFirst.has(b.key));
    const pieces = fixed.filter((b) => onFirst.has(b.key));
    let count = 0;
    if (!moved.length) {
      for (const b of extras) {
        const need = h(b) + (!count ? heading(tight) : 0);
        if (need > remaining) break;
        remaining -= need;
        pieces.push(b);
        count++;
      }
    }
    return { pieces, moved, count, tight };
  };
  const bestFirst = (withVisa: boolean) => {
    const regular = fillFirst(false, withVisa);
    const compact = fillFirst(true, withVisa);
    return compact.moved.length < regular.moved.length || compact.count > regular.count ? compact : regular;
  };
  const candidate = visa && legCount <= 2 ? bestFirst(true) : undefined;
  const keepVisaOnFirst = candidate && !candidate.moved.length && candidate.count === options.length;
  const first = keepVisaOnFirst ? candidate : bestFirst(false);
  let order: VisaOrder = "first";
  const pages: FarePage[] = [{ pieces: first.pieces, tight: first.tight }];
  let current: FarePage = { pieces: [] };
  let used = 0;
  const commit = () => {
    if (current.pieces.length) pages.push(current);
    current = { pieces: [] };
    used = 0;
  };
  const push = (b: Piece) => {
    const lead = () => b.card && !current.pieces[current.pieces.length - 1]?.card ? heading() : 0;
    if (current.pieces.length && used + get(b) + lead() > room) commit();
    used += get(b) + lead();
    current.pieces.push(b);
  };
  first.moved.forEach(push);
  options.slice(first.count).forEach((option) => {
    if (option.full) commit(); // Preserve the explicit “own page” print setting.
    option.sections.flatMap(flatten).forEach(push);
    if (option.full) commit();
  });
  const heightOf = (pieces: Piece[]) => pieces.reduce((sum, b) => sum + get(b), 0);
  const pushTogether = (pieces: Piece[]) => {
    if (used + heightOf(pieces) > room) commit();
    pieces.forEach(push);
  };
  const notes = notesTail.flatMap(flatten);
  const policies = policiesTail.flatMap(flatten);
  details.flatMap(flatten).forEach(push);
  if (visa && !keepVisaOnFirst) {
    order = "last";
    const closing = [visa, ...policies, ...notes, signature];
    if (heightOf(closing) <= room) {
      pushTogether(closing);
    } else {
      // Long notes go before the closing sheet so that they cannot orphan the visa or conditions.
      if (notes.length) order = "after-notes";
      notes.forEach(push);
      let finalRows = policies;
      if (heightOf([visa, ...finalRows, signature]) > room) {
        // Conditions can themselves span pages. Keep the last readable continuation with the visa.
        finalRows = policiesTail.flatMap((section) => section.split?.length ? section.split : [section]);
        while (finalRows.length > 1 && heightOf([visa, ...finalRows, signature]) > room) {
          push(finalRows[0]);
          finalRows = finalRows.slice(1);
        }
      }
      const withSignature = [visa, ...finalRows, signature];
      if (heightOf(withSignature) <= room) pushTogether(withSignature);
      else {
        // When even one very long condition takes most of a page, move the signature ahead
        // of the closing pair rather than making an extra page after the visa.
        push(signature);
        pushTogether([visa, ...finalRows]);
      }
    }
  } else {
    const trailing = [...policies, ...notes];
    trailing.slice(0, -1).forEach(push);
    pushTogether([...trailing.slice(-1), signature]);
  }
  commit();
  return { pages, order };
}

const Frame = ({ children }: { children: ReactNode }) => <div className="flow-root shrink-0">{children}</div>;

/** Preview, print and vector export all use the same measured pagination at sheet width. */
export function QuoteSheets({ q }: { q: Quote }) {
  const probe = useRef<HTMLDivElement>(null);
  const wrap = useRef<HTMLDivElement>(null);
  const [metrics, setMetrics] = useState(0);
  const [plan, setPlan] = useState<{ q: Quote; metrics: number; layout: FareLayout }>();
  const sections = useMemo(() => buildFareSections(q), [q]);
  const { intro, legs, pinned, fareBesideVisa, visa, options, details, policiesTail, notesTail, signature, otherNumber } = sections;
  const stable = plan?.q === q && plan.metrics === metrics;
  useEffect(() => {
    const el = wrap.current;
    let live = true;
    let hidden = !el?.getBoundingClientRect().width;
    const observer = new ResizeObserver(() => {
      const next = !el?.getBoundingClientRect().width;
      if (hidden && !next) setMetrics((m) => m + 1);
      hidden = next;
    });
    if (el) observer.observe(el);
    const update = () => { if (live) setMetrics((m) => m + 1); };
    if (document.fonts?.status === "loading") void document.fonts.ready.then(update);
    document.fonts?.addEventListener("loadingdone", update);
    return () => { live = false; observer.disconnect(); document.fonts?.removeEventListener("loadingdone", update); };
  }, []);

  useLayoutEffect(() => {
    const el = probe.current;
    if (stable || !el) return;
    const scale = el.getBoundingClientRect().width / SHEET_W;
    if (!scale) return;
    const heights = new Map<string, number>();
    for (const b of el.querySelectorAll<HTMLElement>("[data-fare-measure]")) heights.set(b.dataset.fareMeasure!, b.getBoundingClientRect().height / scale);
    const room = SHEET_H - 32 - (heights.get("header") ?? 0) - (heights.get("footer") ?? 0) - 2;
    setPlan({ q, metrics, layout: paginateFare(sections, {
      room,
      get: (b, tight) => heights.get(`${tight ? "c" : "r"}:${b.key}`) ?? 0,
      heading: (tight) => heights.get(tight ? "c:heading" : "r:heading") ?? 0,
    }) });
  }, [q, metrics, sections, stable]);

  const tail = [...details, ...policiesTail, ...notesTail, signature];
  const main = [...intro, ...legs, ...pinned, ...(visa ? [visa] : [])];
  const fallback: FareLayout = { order: "first", pages: [{ pieces: main }, { pieces: [...options.flatMap((o) => o.sections), ...tail] }] };
  const { pages, order } = stable ? plan.layout : fallback;
  const measuredMain = [...main, ...(fareBesideVisa ? [fareBesideVisa] : [])];
  const inventory = !stable ? [...measuredMain, ...options.flatMap((o) => o.sections), ...tail] : [];
  const mainKeys = new Set(measuredMain.map((b) => b.key));
  const otherHeading = (tight?: boolean, continued = false) => <SectionHead num={otherNumber(order)} title={`Other fare options${continued ? " (continued)" : ""}`} tight={tight} />;
  let printedCards = false;
  return (
    <div ref={wrap} className="sheet-wrap relative flex flex-col items-center gap-8">
      {!stable && <div ref={probe} aria-hidden="true" className="no-print invisible pointer-events-none absolute left-0 top-0 h-0 overflow-hidden px-6" style={SHEET_STYLE}>
        <div className="flow-root" data-fare-measure="header"><Header q={q} page={1} of={999} /></div>
        <div className="flow-root pt-1" data-fare-measure="footer"><Footer q={q} page={1} of={999} /></div>
        {[false, true].map((tight) => {
          const prefix = tight ? "c" : "r";
          const parts = tight ? inventory.filter((b) => mainKeys.has(b.key) || b.card) : inventory;
          return <div key={prefix}>
            <div className="flow-root" data-fare-measure={`${prefix}:heading`}>{otherHeading(tight, true)}</div>
            {parts.flatMap((b) => (tight ? [b, ...(mainKeys.has(b.key) ? b.split ?? [] : [])] : [b, ...b.split ?? []])).map((b) => <div key={b.key} className="flow-root" data-fare-measure={`${prefix}:${b.key}`}>{b.node(tight, "first")}</div>)}
          </div>;
        })}
      </div>}
      {pages.map(({ pieces, tight }, index) => (
        <Sheet key={index}>
          <Frame><Header q={q} page={index + 1} of={pages.length} /></Frame>
          {pieces.map((b, i) => {
            const startsCards = b.card && !pieces[i - 1]?.card;
            const heading = startsCards ? otherHeading(tight, printedCards) : null;
            if (b.card) printedCards = true;
            return <div key={b.key} data-fare-block={b.key} className={`flow-root shrink-0${b.bottom ? " mt-auto" : ""}`}>{heading}{b.node(!!tight, order)}</div>;
          })}
          <div className="mt-auto shrink-0 pt-1" data-fare-footer=""><Footer q={q} page={index + 1} of={pages.length} /></div>
        </Sheet>
      ))}
    </div>
  );
}
