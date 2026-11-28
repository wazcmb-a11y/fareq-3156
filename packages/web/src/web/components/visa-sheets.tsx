import { Building2, Map as MapIcon, ShieldCheck } from "lucide-react";
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { classLabel, COMPANY, fmtMoney, legsOf, optionTotal, parseNum, totalLabel, type ImportantItem, type Seg } from "../lib/quote";
import {
  flightTotal,
  fmtD,
  fmtTD,
  hotelsTotal,
  hotelTotal,
  nights,
  paxLine,
  paxWords,
  tourPax,
  tourRates,
  tourTotal,
  toursTotal,
  travellersLabel,
  visaGrandTotal,
  visaPerPerson,
  visaFees,
  visaCount,
  visaPax,
  visaTotal,
  type Hotel,
  type InfoGroup,
  type Tour,
  type VisaQuote,
} from "../lib/visa";
import {
  BODY,
  conditionRows,
  FareCard,
  ExcessBaggage,
  GREEN,
  KeyGrid,
  LINE,
  MONO,
  MUTED,
  NAVY,
  Note,
  optionConditions,
  OtherOptions,
  PANEL,
  PenaltyGrid,
  Route,
  Sheet,
  ticketingRows,
} from "./quote-sheets";

const SHEET_H = 752;
const TEAL = "#2A7FA8";
const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/* ---------- pieces ---------- */

function Header({ q, page, of }: { q: VisaQuote; page: number; of: number }) {
  const label = q.showVisa ? "VISA QUOTATION" : "TRAVEL QUOTATION";
  return (
    <div
      className="flex items-start justify-between rounded-[11px] px-[14px] py-[13px] text-white"
      style={{ background: "linear-gradient(100deg,#3BA7C2 0%,#2E86AE 52%,#2A6A9A 100%)", width: "100%" }}
    >
      <div>
        <div className="flex items-center gap-[8px]">
          <div className="flex h-[25px] w-[25px] items-center justify-center rounded-[6px] text-[8px] font-semibold" style={{ background: "rgba(255,255,255,0.2)" }}>
            AT
          </div>
          <div className="leading-none">
            <div className="text-[10.5px] font-semibold">Aeronaut</div>
            <div className="mt-[2px] text-[5.5px] tracking-[0.35em] text-white/80">TRAVELS</div>
          </div>
        </div>
        <div className="mt-[9px] text-[5.6px] text-white/90">{COMPANY.contact}</div>
      </div>
      <div className="text-right">
        <div className="text-[5.6px] tracking-[0.3em] text-white/85">{label}</div>
        <div className="mt-[4px] text-[12.5px] font-semibold leading-none">{q.quoteNo || "VQ-TBC"}</div>
        <div className="mt-[6px] text-[5.4px] text-white/85">
          Issued {fmtD(q.issued)} · Valid until {fmtD(q.validUntil)}
          {of > 1 ? ` · Page ${page} of ${of}` : ""}
        </div>
      </div>
    </div>
  );
}

function Meta({ q }: { q: VisaQuote }) {
  const cell = (k: string, v: string, align: string) => (
    <div className={align}>
      <div className="text-[5.4px] uppercase tracking-[0.16em]" style={{ color: MUTED }}>{k}</div>
      <div className="mt-[3px] text-[7.6px] font-semibold" style={{ color: NAVY }}>{v}</div>
    </div>
  );
  return (
    <div data-vmeta="" className="grid grid-cols-3 gap-3 pt-[10px]">
      {cell("Prepared for", (q.preparedFor || "Customer") + (q.contact ? ` · ${q.contact}` : ""), "text-left")}
      {cell("Passengers", paxLine(q), "text-center")}
      {cell("Handled by", q.handledBy || "Travel Desk", "text-right")}
    </div>
  );
}

function SectionHead({ num, title }: { num: string; title: string }) {
  return (
    <div className="flex items-center gap-[8px] text-[6.6px] font-semibold uppercase tracking-[0.16em]" style={{ color: TEAL }}>
      <span>{num}</span>
      <span>{title}</span>
    </div>
  );
}

function Title({ left, right }: { left: string; right?: string }) {
  return (
    <div className="mt-[5px] flex items-end justify-between border-b pb-[5px]" style={{ borderColor: LINE }}>
      <div className="text-[10.5px] font-semibold leading-tight" style={{ color: NAVY }}>{left}</div>
      {right && <div className="text-[6.2px]" style={{ color: MUTED }}>{right}</div>}
    </div>
  );
}

function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <div className={`mt-[6px] rounded-[8px] border px-[10px] py-[9px] ${className}`} style={{ borderColor: LINE }}>
      {children}
    </div>
  );
}

function IconTile({ children, size = 28 }: { children: ReactNode; size?: number }) {
  return (
    <div className="flex shrink-0 items-center justify-center rounded-[6px]" style={{ width: size, height: size, background: "#EAF4F9", color: TEAL }}>
      {children}
    </div>
  );
}

function Small({ k, v, right }: { k: string; v: string; right?: boolean }) {
  return (
    <div className={right ? "text-right" : ""}>
      <div className="text-[4.9px] uppercase tracking-[0.14em]" style={{ color: MUTED }}>{k}</div>
      <div className="mt-[2px] text-[6.4px] font-medium" style={{ color: NAVY }}>{v}</div>
    </div>
  );
}

function VisaBlock({ q, num }: { q: VisaQuote; num: string }) {
  const v = q.visa;
  const country = v.destination.trim();
  const type = v.visaType.trim() || "Visa";
  return (
    <>
      <SectionHead num={num} title="Visa & application" />
      <Title left={country ? `${country} · ${type}` : type} />
      <Card className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-[10px]">
          <IconTile size={26}>
            <ShieldCheck size={12} strokeWidth={1.6} />
          </IconTile>
          <div>
            <div className="text-[8.4px] font-semibold leading-tight" style={{ color: NAVY }}>{type}</div>
            <div className="mt-[2px] text-[5.8px]" style={{ color: MUTED }}>{country ? `${country} visa application` : "Visa application"}</div>
            {v.entry.trim() && (
              <span className="mt-[5px] inline-block rounded-[3px] px-[5px] py-[1.5px] text-[5.2px] font-medium" style={{ background: "#E5F4EC", color: GREEN }}>
                {v.entry}
              </span>
            )}
          </div>
        </div>
        <div className="space-y-[6px]">
          {v.stay.trim() && <Small k="Stay duration" v={v.stay} right />}
          {v.processing.trim() && <Small k="Processing time" v={v.processing} right />}
        </div>
      </Card>
    </>
  );
}

function HotelBlock({ h, head }: { h: Hotel; head?: ReactNode }) {
  const n = nights(h);
  const sub = [plural(h.rooms || 0, "room"), h.meal].filter(Boolean).join(" · ");
  return (
    <>
      {head}
      <Title left={h.name.trim() || "Hotel to be confirmed"} right={h.city.trim() || undefined} />
      <Card className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-[12px]">
          <Small k="Check-in" v={fmtTD(h.checkIn)} />
          <div className="flex flex-col items-center" style={{ color: TEAL }}>
            <Building2 size={10} strokeWidth={1.6} />
            <div className="mt-[2px] text-[5px]" style={{ color: MUTED }}>{n ? plural(n, "night") : "Nights TBC"}</div>
          </div>
          <Small k="Check-out" v={fmtTD(h.checkOut)} />
        </div>
        <div className="text-right">
          <div className="text-[7.2px] font-semibold" style={{ color: NAVY }}>{h.roomType.trim() || "Room type TBC"}</div>
          <div className="mt-[2px] text-[5.4px]" style={{ color: MUTED }}>{sub}</div>
        </div>
      </Card>
    </>
  );
}

function TourBlock({ t, head }: { t: Tour; head?: ReactNode }) {
  const u = t.units || 0;
  return (
    <>
      {head}
      <Card className="flex items-center gap-[10px]">
        <div style={{ color: TEAL }}>
          <MapIcon size={11} strokeWidth={1.6} />
        </div>
        <div className="min-w-0">
          <div className="text-[7.8px] font-semibold leading-tight" style={{ color: NAVY }}>{t.name.trim() || "Tour to be confirmed"}</div>
          {t.inclusions.trim() && <div className="mt-[2px] whitespace-pre-line text-[5.8px] leading-snug" style={{ color: MUTED }}>{t.inclusions.trim()}</div>}
          <div className="mt-[5px] text-[5.4px]" style={{ color: BODY }}>
            {fmtTD(t.date)} · {t.paxPricing ? paxWords(u, t.children || 0, t.infants || 0) || "0 travellers" : `${u} ${u === 1 ? "traveller / unit" : "travellers / units"}`}
          </div>
        </div>
      </Card>
    </>
  );
}

/* ---------- flights ---------- */

function SubLabel({ children }: { children: ReactNode }) {
  return <div className="mt-[5px] text-[5.4px] font-semibold uppercase tracking-[0.16em]" style={{ color: MUTED }}>{children}</div>;
}

function LegBlock({ segs, label, note, head }: { segs: Seg[]; label: string; note: string; head?: ReactNode }) {
  return (
    <>
      {head}
      <SubLabel>{label}</SubLabel>
      <Route segs={segs} />
      <Note text={note} />
    </>
  );
}

function NoFlights({ head }: { head: ReactNode }) {
  return (
    <>
      {head}
      <Card>
        <div className="text-[6.6px]" style={{ color: MUTED }}>Flights to be confirmed. Paste the GDS itinerary or add flights in the editor.</div>
      </Card>
    </>
  );
}

function FlightFares({ q, num }: { q: VisaQuote; num: string }) {
  const f = q.flight;
  const o = f.options[0];
  const many = f.options.length > 1;
  return (
    <>
      <SectionHead num={num} title="Fare & baggage summary" />
      <Title left={many ? o.name || "Option 1" : classLabel(o.cabin)} right={`${totalLabel(o.fares)}${many ? ` · ${classLabel(o.cabin)}` : ""}`} />
      <div className="mt-[6px] grid grid-cols-3 gap-[6px]">
        {o.fares.map((x, i) => (
          <FareCard key={`${x.pax}-${i}`} f={x} tag={classLabel(o.cabin)} differentReturn={o.differentReturn} />
        ))}
      </div>
      <ExcessBaggage option={o} />
      {o.showTotal && (
        <div className="mt-[5px] flex items-center justify-between rounded-[6px] px-[10px] py-[5px] text-[6.2px]" style={{ background: "#EAF4F9", color: TEAL }}>
          <span className="font-semibold uppercase tracking-[0.14em]">Flights · {totalLabel(o.fares)}</span>
          <span className="font-bold" style={{ fontFamily: MONO }}>LKR {fmtMoney(optionTotal(o))}</span>
        </div>
      )}
    </>
  );
}

function FlightConditions({ q, nums }: { q: VisaQuote; nums: { cond: string; tkt: string } }) {
  const f = q.flight;
  return (
    <>
      {nums.cond && (
        <>
          <SectionHead num={nums.cond} title="Fare conditions" />
          <KeyGrid rows={conditionRows(f)} />
        </>
      )}
      {nums.tkt && (
        <div className={nums.cond ? "mt-[10px]" : ""}>
          <SectionHead num={nums.tkt} title="Ticketing details" />
          <KeyGrid rows={ticketingRows(f)} />
        </div>
      )}
    </>
  );
}

function flightPenalties(q: VisaQuote) {
  const rows = q.flight.penalties.filter((p) => p.label.trim() || p.text.trim());
  if (q.flight.otherConditions.trim()) rows.push({ label: "Other conditions", text: q.flight.otherConditions });
  return rows;
}

function FlightPenalties({ q, num }: { q: VisaQuote; num: string }) {
  const f = q.flight;
  // When some options carry their own penalties, say which options these cover.
  const tag = f.options.slice(1).some((o) => optionConditions(o).length)
    ? [f.options[0]?.name || "Option 1", ...f.options.slice(1).flatMap((o, i) => (optionConditions(o).length ? [] : [o.name || `Option ${i + 2}`]))].join(", ")
    : undefined;
  return (
    <>
      <SectionHead num={num} title="Penalties & conditions" />
      {tag && <SubLabel>Applies to {tag}</SubLabel>}
      <PenaltyGrid rows={flightPenalties(q)} />
    </>
  );
}

/** One group of important information (flights, visa, hotel or tours); the first group carries the heading. */
function InfoBlock({ head, label, items, extra = "" }: { head?: ReactNode; label?: string; items: ImportantItem[]; extra?: string }) {
  return (
    <>
      {head}
      {label && <SubLabel>{label}</SubLabel>}
      {items.length > 0 && (
        <ul className="mt-[5px] list-none space-y-[2px] pl-[12px] text-[6.4px] leading-snug" style={{ color: BODY }}>
          {items.map((x, i) => (
            <li key={i} className="relative">
              <span aria-hidden="true" className="absolute rounded-full" style={{ left: -9, top: 2.6, width: 2.6, height: 2.6, background: "currentColor" }} />
              {x.text}
            </li>
          ))}
        </ul>
      )}
      {extra && (
        <div className="mt-[5px] whitespace-pre-line rounded-[6px] px-[10px] py-[5px] text-[6.4px] leading-snug" style={{ background: PANEL, color: BODY }}>
          <span className="font-semibold" style={{ color: NAVY }}>Note: </span>
          {extra}
        </div>
      )}
    </>
  );
}

const ticked = (items: ImportantItem[]) => items.filter((x) => x.on && x.text.trim());
const INFO_LABEL: Record<InfoGroup, string> = { visa: "Visa", hotel: "Hotel accommodation", tour: "Tours & experiences" };

function SumCard({ title, note, amount, children }: { title: string; note: string; amount: number; children: ReactNode }) {
  return (
    <div className="rounded-[8px] px-[9px] py-[9px]" style={{ background: PANEL }}>
      <div className="flex items-center justify-between">
        <span className="text-[5.6px] font-semibold uppercase tracking-[0.14em]" style={{ color: NAVY }}>{title}</span>
        <span className="text-[5.2px]" style={{ color: GREEN }}>{note}</span>
      </div>
      <div className="mt-[8px] flex items-baseline gap-[4px]">
        <span className="text-[5px]" style={{ color: MUTED }}>LKR</span>
        <span className="text-[13px] font-medium leading-none" style={{ color: NAVY, fontFamily: MONO }}>{fmtMoney(amount)}</span>
      </div>
      <div className="mt-[9px] flex flex-wrap gap-x-[12px] gap-y-[5px]">{children}</div>
    </div>
  );
}

function Summary({ q, num }: { q: VisaQuote; num: string }) {
  const cards: ReactNode[] = [];
  if (q.showVisa) {
    const pax = visaPax(q.visa, q);
    const n = visaCount(pax);
    const fee = visaFees(q);
    const exp = parseNum(q.visa.expressFee);
    const kinds: [string, number, number, string][] = [
      ["Adult", pax.adults, fee.adult, q.visa.fee],
      ["Child", pax.children, fee.child, q.visa.childFee],
      ["Infant", pax.infants, fee.infant, q.visa.infantFee],
    ];
    cards.push(
      <SumCard key="visa" title="Visa" note={plural(n, "applicant")} amount={visaTotal(q)}>
        {q.visa.paxFees ? (
          kinds.filter(([k, c, , rate]) => k === "Adult" || c > 0 || rate.trim()).map(([k, c, v, rate]) => <Small key={k} k={`${k} fee / person${c > 0 ? ` × ${c}` : ""}`} v={rate.trim() || q.visa.fee.trim() ? (v ? fmtMoney(v) : "Free") : "TBC"} />)
        ) : (
          <Small k="Visa fee / person" v={q.visa.fee.trim() ? fmtMoney(parseNum(q.visa.fee)) : "TBC"} />
        )}
        {exp > 0 && <Small k="Express fee / person" v={fmtMoney(exp)} />}
        {!q.visa.paxFees && n !== 1 && <Small k="Per person" v={fmtMoney(visaPerPerson(q))} />}
      </SumCard>,
    );
  }
  if (q.showFlights && q.flight.options[0]) {
    const o = q.flight.options[0];
    cards.push(
      <SumCard key="flight" title={q.flight.options.length > 1 ? `Flights · ${o.name || "Option 1"}` : "Flights"} note={classLabel(o.cabin)} amount={flightTotal(q)}>
        {o.fares.map((x, i) => (
          <Small key={`${x.pax}-${i}`} k={`${x.pax.toLowerCase()} × ${x.count || 0}`} v={x.price ? fmtMoney(parseNum(x.price)) : "TBC"} />
        ))}
      </SumCard>,
    );
  }
  if (q.hotels.length) {
    const nts = q.hotels.reduce((t, h) => t + nights(h), 0);
    const one = q.hotels.length === 1 ? q.hotels[0] : null;
    cards.push(
      <SumCard key="hotel" title={one ? "Hotel" : `Hotels · ${q.hotels.length}`} note={plural(nts, "night")} amount={hotelsTotal(q)}>
        {one ? (
          <>
            <Small k="Rate / room / night" v={fmtMoney(parseNum(one.rate))} />
            <Small k="Rooms" v={String(one.rooms || 0)} />
          </>
        ) : (
          q.hotels.map((h, i) => <Small key={h.id} k={`${h.name.trim() || `Hotel ${i + 1}`} · ${plural(nights(h), "night")}`} v={fmtMoney(hotelTotal(h))} />)
        )}
      </SumCard>,
    );
  }
  if (q.tours.length) {
    const units = q.tours.reduce((t, x) => t + tourPax(x), 0);
    const one = q.tours.length === 1 ? q.tours[0] : null;
    const people = q.tours.every((t) => t.paxPricing);
    let oneRows: ReactNode = null;
    if (one?.paxPricing) {
      const r = tourRates(one);
      const kinds: [string, number, number][] = [
        ["Adult", one.units || 0, r.adult],
        ["Child", one.children || 0, r.child],
        ["Infant", one.infants || 0, r.infant],
      ];
      oneRows = kinds.filter(([, c]) => c > 0).map(([k, c, v]) => <Small key={k} k={`${k} × ${c}`} v={v ? fmtMoney(v) : "Free"} />);
    } else if (one) {
      oneRows = <Small k="Fare / unit" v={fmtMoney(parseNum(one.rate))} />;
    }
    cards.push(
      <SumCard key="tour" title={one ? "Tour" : `Tours · ${q.tours.length}`} note={plural(units, people ? "traveller" : "unit")} amount={toursTotal(q)}>
        {one ? (
          oneRows
        ) : (
          q.tours.map((t, i) => <Small key={t.id} k={t.name.trim() || `Tour ${i + 1}`} v={fmtMoney(tourTotal(t))} />)
        )}
      </SumCard>,
    );
  }
  const disc = parseNum(q.discount);
  let cols = "grid-cols-3";
  if (cards.length === 1) cols = "grid-cols-1";
  else if (cards.length === 2 || cards.length === 4) cols = "grid-cols-2";
  return (
    <>
      <SectionHead num={num} title="Fare summary" />
      <div className={`mt-[7px] grid gap-[6px] ${cols}`}>{cards}</div>
      {disc > 0 && (
        <div className="mt-[6px] flex items-center justify-between rounded-[6px] px-[10px] py-[5px] text-[6.2px]" style={{ background: "#E5F4EC", color: GREEN }}>
          <span className="font-semibold uppercase tracking-[0.14em]">Discount</span>
          <span className="font-semibold" style={{ fontFamily: MONO }}>− LKR {fmtMoney(disc)}</span>
        </div>
      )}
      <div className="mt-[7px] flex items-center justify-between rounded-[8px] px-[11px] py-[11px] text-white" style={{ background: TEAL }}>
        <span className="text-[5.8px] font-semibold uppercase tracking-[0.16em]">Quotation total · {travellersLabel(q)}</span>
        <span className="flex items-baseline gap-[5px]">
          <span className="text-[7px] font-semibold">LKR</span>
          <span className="text-[13px] font-semibold leading-none" style={{ fontFamily: MONO }}>{fmtMoney(visaGrandTotal(q))}</span>
        </span>
      </div>
    </>
  );
}

function Notes({ q }: { q: VisaQuote }) {
  const notes = q.notes.filter((n) => n.text.trim());
  return (
    <>
      <div className="text-[5.2px] font-semibold uppercase tracking-[0.16em]" style={{ color: MUTED }}>Please note</div>
      <div className="mt-[5px] space-y-[5px]">
        {notes.map((n) => (
          <p key={n.id} className="whitespace-pre-line text-[5.8px] leading-[1.55]" style={{ color: MUTED }}>{n.text.trim()}</p>
        ))}
      </div>
    </>
  );
}

function Footer({ page, of }: { page: number; of: number }) {
  return (
    <div className="flex justify-between border-t pt-[6px] text-[5.4px]" style={{ borderColor: LINE, color: MUTED }}>
      <span>Thoughtfully planned. Seamlessly travelled.</span>
      <span>{COMPANY.name}{of > 1 ? ` · Page ${page} of ${of}` : ""}</span>
    </div>
  );
}

/* ---------- pagination ---------- */

type BlockDef = { key: string; node: ReactNode; bottom?: boolean };
type Plan = { q: VisaQuote; fonts: number; pages: string[][] };

function buildBlocks(q: VisaQuote): BlockDef[] {
  const out: BlockDef[] = [];
  let n = 0;
  const num = () => String(++n).padStart(2, "0");
  const f = q.flight;
  if (q.showFlights) {
    const head = <SectionHead num={num()} title="Flight itinerary" />;
    const legs = legsOf(f.segments);
    if (!legs.length) out.push({ key: "fleg-0", node: <NoFlights head={head} /> });
    legs.forEach((leg, i) => {
      let label = `Leg ${i + 1}`;
      if (legs.length === 1) label = "Journey";
      else if (i === 0) label = "Outbound";
      else if (i === 1) label = "Return";
      out.push({ key: `fleg-${leg.num}`, node: <LegBlock segs={leg.segs} label={label} note={f.notes[String(leg.num)] ?? ""} head={i === 0 ? head : undefined} /> });
    });
    if (f.options[0]) out.push({ key: "fares", node: <FlightFares q={q} num={num()} /> });
    if (f.options.length > 1) {
      const ohead = <SectionHead num={num()} title="Other fare options" />;
      f.options.slice(1).forEach((o, i) =>
        out.push({
          key: `fopt-${o.id || i}`,
          node: (
            <>
              {i === 0 && ohead}
              <OtherOptions options={[o]} nums={[i + 2]} />
            </>
          ),
        }),
      );
    }
  }
  if (q.showVisa) out.push({ key: "visa", node: <VisaBlock q={q} num={num()} /> });
  if (q.hotels.length) {
    const head = <SectionHead num={num()} title="Hotel accommodation" />;
    q.hotels.forEach((h, i) => out.push({ key: `hotel-${h.id}`, node: <HotelBlock h={h} head={i === 0 ? head : undefined} /> }));
  }
  if (q.tours.length) {
    const head = <SectionHead num={num()} title="Tour & experiences" />;
    q.tours.forEach((t, i) => out.push({ key: `tour-${t.id}`, node: <TourBlock t={t} head={i === 0 ? head : undefined} /> }));
  }
  if (out.length) out.push({ key: "summary", node: <Summary q={q} num={num()} /> });
  if (q.showFlights) {
    const cond = f.fareConditions.show && conditionRows(f).length ? num() : "";
    const tkt = f.ticketing.show && ticketingRows(f).length ? num() : "";
    if (cond || tkt) out.push({ key: "fcond", node: <FlightConditions q={q} nums={{ cond, tkt }} /> });
    if (flightPenalties(q).length) out.push({ key: "fpen", node: <FlightPenalties q={q} num={num()} /> });
  }
  // Important information: one group per service on the quotation that has ticked points.
  const groups: { key: string; label: string; items: ImportantItem[]; extra?: string }[] = [];
  if (q.showFlights && (ticked(f.important).length || f.extraNote.trim())) {
    groups.push({ key: "flight", label: "Flights", items: ticked(f.important), extra: f.extraNote.trim() });
  }
  const used: Record<InfoGroup, boolean> = { visa: q.showVisa, hotel: q.hotels.length > 0, tour: q.tours.length > 0 };
  (["visa", "hotel", "tour"] as InfoGroup[]).forEach((g) => {
    if (used[g] && ticked(q.info[g]).length) groups.push({ key: g, label: INFO_LABEL[g], items: ticked(q.info[g]) });
  });
  if (groups.length) {
    const head = <SectionHead num={num()} title="Important information" />;
    groups.forEach((g, i) =>
      out.push({
        key: `imp-${g.key}`,
        node: <InfoBlock head={i === 0 ? head : undefined} label={groups.length > 1 ? g.label : undefined} items={g.items} extra={g.extra} />,
      }),
    );
  }
  if (q.notes.some((x) => x.text.trim())) out.push({ key: "notes", node: <Notes q={q} />, bottom: true });
  return out;
}

/** Gap above each block (a block starting a page gets it too, it keeps the page rhythm). */
const GAP: Record<string, number> = { first: 12, card: 6, notes: 16 };
function gapFor(key: string, prev: string | undefined) {
  if (key === "notes") return GAP.notes;
  const kind = key.split("-")[0];
  const prevKind = prev?.split("-")[0];
  if (kind === prevKind && (kind === "tour" || kind === "fopt" || kind === "imp")) return GAP.card;
  if (kind === prevKind && kind === "fleg") return 8;
  return GAP.first;
}

/** Visa, hotel and tour quotation pages. Blocks flow onto as many A4 sheets as they need,
 *  measured in the browser before paint; a section heading always stays with its first card. */
export function VisaSheets({ q }: { q: VisaQuote }) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const [fonts, setFonts] = useState(0);
  const [plan, setPlan] = useState<Plan | null>(null);
  const blocks = buildBlocks(q);
  const keys = blocks.map((b) => b.key);
  const current = plan && plan.q === q && plan.fonts === fonts ? plan : null;
  const pages = current?.pages ?? [keys];

  useEffect(() => {
    if (typeof document === "undefined" || !document.fonts || document.fonts.status === "loaded") return;
    let live = true;
    void document.fonts.ready.then(() => live && setFonts((f) => f + 1));
    return () => {
      live = false;
    };
  }, []);

  // Re-plan when a hidden preview becomes visible (it could not be measured while hidden).
  useEffect(() => {
    const el = wrapRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    let wasHidden = el.getBoundingClientRect().height === 0;
    const ro = new ResizeObserver(() => {
      const hidden = el.getBoundingClientRect().height === 0;
      if (wasHidden && !hidden) setFonts((f) => f + 1);
      wasHidden = hidden;
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useLayoutEffect(() => {
    if (current) return;
    const decide = (p: string[][]) => setPlan({ q, fonts, pages: p });
    const wrap = wrapRef.current;
    const sheet = wrap?.querySelector<HTMLElement>(".sheet");
    const body = wrap?.querySelector<HTMLElement>("[data-vbody]");
    const sr = sheet?.getBoundingClientRect();
    if (!wrap || !sheet || !body || !sr?.height) return decide([keys]);
    const z = sr.height / SHEET_H;
    const meta = wrap.querySelector<HTMLElement>("[data-vmeta]");
    const room1 = body.getBoundingClientRect().height / z;
    const roomN = room1 + (meta ? meta.getBoundingClientRect().height / z : 0);
    const h = new Map<string, number>();
    body.querySelectorAll<HTMLElement>("[data-vblock]").forEach((el) => {
      const inner = el.firstElementChild as HTMLElement | null;
      h.set(el.dataset.vblock ?? "", (inner ?? el).getBoundingClientRect().height / z);
    });
    const out: string[][] = [];
    let cur: string[] = [];
    let used = 0;
    let room = room1;
    keys.forEach((k, i) => {
      const need = gapFor(k, keys[i - 1]) + (h.get(k) ?? 0);
      if (cur.length && used + need > room + 0.5) {
        out.push(cur);
        cur = [];
        used = 0;
        room = roomN;
      }
      cur.push(k);
      used += cur.length === 1 ? GAP.first + (h.get(k) ?? 0) : need;
    });
    out.push(cur);
    decide(out);
  });

  const total = pages.length;
  const byKey = new Map(blocks.map((b) => [b.key, b]));
  return (
    <div ref={wrapRef} className="sheet-wrap flex flex-col items-center gap-8">
      {pages.map((pk, p) => (
        <Sheet key={p}>
          <Header q={q} page={p + 1} of={total} />
          {p === 0 && <Meta q={q} />}
          <div data-vbody="" className="flex min-h-0 flex-1 flex-col">
            {p === 0 && !blocks.length && (
              <div className="mt-[14px] rounded-lg border border-dashed px-4 py-6 text-center text-[7.5px]" style={{ borderColor: LINE, color: MUTED }}>
                Add the visa, flights, a hotel or a tour in the editor to build this quotation.
              </div>
            )}
            {pk.map((k, i) => {
              const b = byKey.get(k);
              if (!b) return null;
              const gap = i === 0 ? GAP.first : gapFor(k, pk[i - 1]);
              return (
                <div key={k} data-vblock={k} className={b.bottom ? "mt-auto" : ""} style={{ paddingTop: gap }}>
                  <div className="flow-root">{b.node}</div>
                </div>
              );
            })}
          </div>
          <div className="pt-[10px]">
            <Footer page={p + 1} of={total} />
          </div>
        </Sheet>
      ))}
    </div>
  );
}

