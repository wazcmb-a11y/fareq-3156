import type { VisaInfo } from "./visa";
// Quote model, GDS (Amadeus / Galileo / Sabre) parser, timing helpers and local storage.
import { AIRLINES, AIRPORTS } from "./airports";

export * from "./airports";

export type Status = "Draft" | "Sent" | "Accepted" | "Expired";
export const STATUSES: Status[] = ["Draft", "Sent", "Accepted", "Expired"];
/** Class of service choices, as printed on the quotation. */
export const CLASS_OPTIONS = ["Economy Class", "Premium Economy", "Business Class", "First Class", "Suites"];
export const CABINS = CLASS_OPTIONS;

/** "Economy", "business class", "Suites Class" etc. to the label in CLASS_OPTIONS; anything else is kept as typed. */
export function classLabel(c: string | undefined): string {
  const t = (c ?? "").trim();
  if (!t) return "Economy Class";
  const base = t.replace(/\s+class$/i, "").toLowerCase();
  return CLASS_OPTIONS.find((o) => o.replace(/\s+class$/i, "").toLowerCase() === base) ?? t;
}

export type Seg = {
  leg: number;
  airline: string;
  flight: string;
  cls: string; // booking class letter, e.g. D
  cabin: string; // class of service, e.g. Economy
  status: string; // e.g. Confirmed
  depCode: string;
  depCity: string;
  depDate: string; // YYYY-MM-DD
  dep: string; // HH:MM local
  arrCode: string;
  arrCity: string;
  arrDate: string; // YYYY-MM-DD
  arr: string; // HH:MM local
  vias?: Via[]; // intermediate stops on the same flight number
  stopover?: boolean; // passenger stops over at the arrival airport
  durationOverride?: string; // manual flight duration, replaces the calculated one
  transitOverride?: string; // manual transit time before this flight
};

export type Via = { code: string; city: string; arr: string; dep: string };

export type Fare = {
  pax: string;
  count: number;
  price: string;
  cabin: string; // cabin baggage
  depBag: string; // departure check-in
  retBag: string; // return check-in (used when the option has different return baggage)
  seat: string;
  remarks: string;
};

export type FareOption = {
  id: string;
  name: string;
  cabin: string; // class label on the quotation, e.g. "Economy Class"
  differentReturn: boolean;
  showTotal: boolean;
  fares: Fare[];
  ownItinerary?: boolean; // options 2+: print a different itinerary for this option
  /** How an option with its own itinerary prints: a full page like page 1 (default) or a compact card. */
  printAs?: "page" | "card";
  excessBaggage?: { enabled: boolean; rate: string };
  segments?: Seg[];
  notes?: Record<string, string>;
  /** Options 2+: own penalties & fare conditions, printed with this option. Unset = the main ones apply. */
  penalties?: Penalty[];
  otherConditions?: string;
};

export const usesOwnItinerary = (o: FareOption) => o.ownItinerary ?? !!o.segments?.length;

export type Penalty = { label: string; text: string };
export type ImportantItem = { text: string; on: boolean };

export type FareConditions = {
  show: boolean;
  validity: string;
  advance: string;
  minStay: string;
  maxStay: string;
  stopovers: string;
};

export type Ticketing = {
  show: boolean;
  deadline: string;
  pnr: string;
  carrier: string;
  remark: string;
  note: string;
};

export const FARE_CONDITION_FIELDS: [Exclude<keyof FareConditions, "show">, string][] = [
  ["validity", "Ticket validity"],
  ["advance", "Advance res / ticketing"],
  ["minStay", "Minimum stay"],
  ["maxStay", "Maximum stay"],
  ["stopovers", "Stopovers"],
];

export const TICKETING_FIELDS: [Exclude<keyof Ticketing, "show">, string][] = [
  ["deadline", "Ticketing deadline"],
  ["pnr", "PNR / record locator"],
  ["carrier", "Validating carrier"],
  ["remark", "Remark"],
  ["note", "Note"],
];

export type ShowFlags = {
  preparedFor: boolean;
  passengers: boolean;
  handledBy: boolean;
  validity: boolean;
  greeting: boolean;
};

export type Quote = {
  id: string;
  updatedAt: string;
  status: Status;
  quoteNo: string;
  issued: string;
  validUntil: string;
  preparedFor: string;
  contact: string;
  handledBy: string;
  greeting: string;
  show: ShowFlags;
  segments: Seg[];
  notes: Record<string, string>; // keyed by leg number, "**bold** rest" syntax
  options: FareOption[];
  penalties: Penalty[];
  fareConditions: FareConditions;
  ticketing: Ticketing;
  important: ImportantItem[];
  otherConditions: string;
  extraNote: string;
  visaApplication?: VisaInfo;
  includeVisaApplication?: boolean;
};

export const COMPANY = {
  name: "Aeronaut Travels",
  contact: "T 9477 34 34 340 · info@aeronauttravels.com · www.aeronautt.com",
};

export const DEFAULT_GREETING = "Dear Customer,\n\nThank you for your enquiry. Please find below our best available fare options for your journey.";

export const DEFAULT_PENALTIES: Penalty[] = [
  { label: "Itinerary change", text: "Fee and fare difference: to be confirmed with airline fare rules." },
  { label: "No-show", text: "Fee: to be confirmed with airline fare rules." },
  { label: "Cancellation / refund", text: "Fee: to be confirmed with airline fare rules." },
  { label: "After departure", text: "Non-refundable after departure." },
];

export const DEFAULT_IMPORTANT = [
  "All fares are quoted per person in LKR and include applicable taxes.",
  "Fares are based on the rates available at the time of quotation and may change due to airline fare adjustments, currency fluctuations, or changes in applicable taxes until the ticket is issued.",
  "No reservations or bookings have been made at this stage. All flights, fares, and services are subject to availability at the time of confirmation and ticket issuance.",
  "Full payment and booking confirmation are required before ticket issuance. Fares can only be guaranteed once the ticket has been issued.",
  "Any changes, cancellations, or refunds will be subject to the applicable airline fare rules and may involve additional charges.",
  "Passengers are responsible for ensuring they hold a valid passport, required visas, and all necessary travel documents, including any applicable health or vaccination requirements.",
  "Travel document and visa requirements may change. Passengers are advised to verify the latest requirements with the relevant authorities before travelling.",
  "Flight schedules are subject to change by the airline. Aeronaut Travels cannot be held responsible for schedule changes, cancellations, or operational disruptions caused by the airline.",
];

export const defaultImportant = (): ImportantItem[] => DEFAULT_IMPORTANT.map((text) => ({ text, on: true }));

const MONTHS: Record<string, number> = {
  JAN: 1, FEB: 2, MAR: 3, APR: 4, MAY: 5, JUN: 6, JUL: 7, AUG: 8, SEP: 9, OCT: 10, NOV: 11, DEC: 12,
};
const MONTH_NAMES = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);

export function fmtDate(iso: string): string {
  const [y, m, d] = (iso || "").split("-").map(Number);
  if (!y || !m || !d) return iso || "";
  return `${String(d).padStart(2, "0")} ${MONTH_NAMES[m - 1]} ${y}`;
}

const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

/** Travel date with its weekday, e.g. "Fri - 18 Dec 2026". */
export function fmtDay(iso: string): string {
  const [y, m, d] = (iso || "").split("-").map(Number);
  if (!y || !m || !d) return iso || "";
  return `${DAY_NAMES[new Date(Date.UTC(y, m - 1, d)).getUTCDay()]} - ${fmtDate(iso)}`;
}

export function addDays(iso: string, n: number): string {
  const [y, m, d] = iso.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + n));
  return dt.toISOString().slice(0, 10);
}

function utcMs(date: string, time: string, code: string): number {
  const a = AIRPORTS[code];
  const [y, m, d] = (date || "").split("-").map(Number);
  const [h, mi] = (time || "").split(":").map(Number);
  if (!a || !y || Number.isNaN(h) || Number.isNaN(mi)) return NaN;
  return Date.UTC(y, m - 1, d, h, mi) - a.tz * 3600000;
}

export function fmtMinutes(total: number): string {
  const h = Math.floor(total / 60);
  const m = total % 60;
  return h && !m ? `${h}h` : `${h}h ${m}m`;
}

export function segDuration(s: Seg): string {
  const diff = utcMs(s.arrDate, s.arr, s.arrCode) - utcMs(s.depDate, s.dep, s.depCode);
  if (!Number.isFinite(diff) || diff <= 0) return "TBC";
  return fmtMinutes(Math.round(diff / 60000));
}

/** Flight duration as printed: the manual value when set, otherwise calculated. */
export function segDurationText(s: Seg): string {
  return s.durationOverride?.trim() || segDuration(s);
}

/** Transit time before `cur` as printed: manual when set, otherwise calculated. */
export function transitText(prev: Seg, cur: Seg): string | null {
  if (cur.transitOverride?.trim()) return cur.transitOverride.trim();
  const mins = connectionMinutes(prev, cur);
  return mins === null ? null : fmtMinutes(mins);
}

/** Ground time at a via point on the same flight. */
export function viaGround(v: Via): string {
  const [ah, am] = (v.arr || "").split(":").map(Number);
  const [dh, dm] = (v.dep || "").split(":").map(Number);
  if ([ah, am, dh, dm].some((x) => Number.isNaN(x)) || !v.arr || !v.dep) return "";
  let diff = dh * 60 + dm - (ah * 60 + am);
  if (diff < 0) diff += 24 * 60;
  return fmtMinutes(diff);
}

/** Minutes between two segments that connect at the same airport, or null. */
export function connectionMinutes(prev: Seg, cur: Seg): number | null {
  if (prev.arrCode !== cur.depCode) return null;
  const diff = utcMs(cur.depDate, cur.dep, cur.depCode) - utcMs(prev.arrDate, prev.arr, prev.arrCode);
  if (!Number.isFinite(diff) || diff < 0) return null;
  return Math.round(diff / 60000);
}

export function parseNum(s: string): number {
  const n = Number(String(s).replace(/[,\s]/g, ""));
  return Number.isFinite(n) ? n : 0;
}

export function fmtMoney(n: number): string {
  return n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export function optionTotal(o: FareOption): number {
  return o.fares.reduce((sum, f) => sum + parseNum(f.price) * (f.count || 0), 0);
}

export function lowestTotal(q: Quote): number {
  const totals = q.options.map(optionTotal);
  return totals.length ? Math.min(...totals) : 0;
}

export function totalLabel(fares: Fare[]): string {
  const plural: Record<string, string> = { adult: "adults", child: "children", infant: "infants" };
  const parts = fares.filter((f) => f.count > 0).map((f) => {
    const pax = f.pax.toLowerCase();
    return `${f.count} ${f.count > 1 ? (plural[pax] ?? pax) : pax}`;
  });
  return parts.length ? parts.join(" + ") : "no passengers";
}

export function paxSummary(fares: Fare[]): string {
  const count = (re: RegExp) => fares.find((f) => re.test(f.pax))?.count ?? 0;
  return `${count(/adult/i)} ADT · ${count(/child/i)} CHD · ${count(/infant/i)} INF`;
}

export function routeCodes(q: Quote): string {
  if (!q.segments.length) return "No segments";
  return [q.segments[0].depCode, ...q.segments.map((s) => s.arrCode)].join("-");
}

/** Legs in order, each with its segments. */
export function legsOf(segments: Seg[]): { num: number; segs: Seg[] }[] {
  const nums = Array.from(new Set(segments.map((s) => s.leg))).sort((a, b) => a - b);
  return nums.map((num) => ({ num, segs: segments.filter((s) => s.leg === num) }));
}

/** Default note for a leg, built from its connections and long stops. */
export function defaultNote(segs: Seg[]): string {
  const lines: string[] = [];
  for (let i = 1; i < segs.length; i++) {
    const mins = connectionMinutes(segs[i - 1], segs[i]);
    if (mins === null && !segs[i].transitOverride?.trim()) continue;
    const time = transitText(segs[i - 1], segs[i]) ?? "";
    const city = segs[i].depCity;
    const date = fmtDate(segs[i].depDate).slice(0, 6);
    if (!segs[i - 1].stopover && (mins ?? 0) < 24 * 60) {
      lines.push(`**Connection in ${city}, ${date}: ${time}.** Check the terminal and minimum connection time before issue.`);
    } else {
      lines.push(`**Stopover in ${city}, ${fmtDate(segs[i - 1].arrDate).slice(0, 6)} to ${fmtDate(segs[i].depDate).slice(0, 6)}: about ${time}.** Hotel and transfer arrangements are not booked.`);
    }
  }
  return lines.join(" ");
}

export type ParseResult = { segments: Seg[]; warnings: string[] };

// One flight line from Amadeus, Galileo or Sabre text. Examples it reads:
//   Amadeus  "1  UL 455 D 17NOV 2 NRTCMB HK1  1120 1730  17NOV  E  UL/ABC123"
//   Galileo  "1. UL  455 D  17NOV NRTCMB HK1  1120  1730  O*"
//   Sabre    "1 UL 455D 17NOV T NRTCMB*SS1  1120A  530P /DCUL*ABC123 /E"
//   Also: "+1" / "#1" day change, "#0610" (next-day marker before the arrival time),
//   a trailing arrival date, and "NRT CMB" with a space.
const LINE_RE = new RegExp(
  [
    String.raw`(?:^|[\s.])`,
    String.raw`([A-Z0-9]{2})\s?\*?\s?(\d{1,4})\s?([A-Z])\s+`, // carrier, number, class
    String.raw`(\d{1,2})([A-Z]{3})(?:\d{2})?\s+`, // date
    String.raw`(?:(?:\d|[A-Z]{1,2})\s+)?`, // day of week
    String.raw`([A-Z]{3})\s?([A-Z]{3})`, // city pair
    String.raw`[\s*]+([A-Z]{2})\d{0,2}\s+`, // status
    String.raw`(\d{3,4})([APNM])?\s+([+#*])?(\d{3,4})([APNM])?`, // times; "#0610" = arrives next day
    String.raw`(?:\s*[+#]\s?(\d))?`, // day change
    String.raw`(?:\s+(\d{1,2})([A-Z]{3}))?`, // arrival date
  ].join(""),
  "g",
);

const STATUS_NAMES: Record<string, string> = {
  HK: "Confirmed", SS: "Confirmed", KK: "Confirmed", TK: "Confirmed", RR: "Confirmed", OK: "Confirmed", GK: "Confirmed",
  HL: "Waitlisted", LL: "Waitlisted", KL: "Waitlisted",
  NN: "Requested", RQ: "Requested", PN: "Requested", HN: "Requested",
  UN: "Cancelled", UC: "Cancelled", NO: "Cancelled", HX: "Cancelled", XX: "Cancelled",
};

/** "1120" / "530P" / "1200N" to "HH:MM" 24h. */
function toTime(raw: string, ap?: string): string {
  const t = raw.padStart(4, "0");
  let h = Number(t.slice(0, 2));
  const m = t.slice(2);
  if (ap === "P" && h < 12) h += 12;
  if (ap === "A" && h === 12) h = 0;
  if (ap === "M") h = 0;
  if (ap === "N") h = 12;
  return `${String(h).padStart(2, "0")}:${m}`;
}

export function parseGds(text: string, year: number): ParseResult {
  const segments: Seg[] = [];
  const warnings: string[] = [];
  const unknown = new Set<string>();
  const clean = text.toUpperCase().replace(/ /g, " ").replace(/\t/g, " ");

  const skipped: string[] = [];
  for (const line of clean.split(/\r?\n/)) {
    if (/ARNK/.test(line)) continue;
    const before = segments.length;
    for (const m of line.matchAll(LINE_RE)) {
      const [, carrier, num, cls, day, mon, from, to, status, depRaw, depAp, nextMark, arrRaw, arrAp, dayChange, arrDay, arrMon] = m;
      const plusDay = dayChange ?? (nextMark ? "1" : undefined);
      const month = MONTHS[mon];
      if (!month || !/[A-Z]/.test(carrier + from + to)) continue;
      const dep = toTime(depRaw, depAp);
      const arr = toTime(arrRaw, arrAp);
      const depDate = `${year}-${String(month).padStart(2, "0")}-${String(Number(day)).padStart(2, "0")}`;
      let arrDate = depDate;
      if (arrDay && arrMon && MONTHS[arrMon]) {
        const ay = MONTHS[arrMon] < month ? year + 1 : year;
        arrDate = `${ay}-${String(MONTHS[arrMon]).padStart(2, "0")}-${String(Number(arrDay)).padStart(2, "0")}`;
      } else if (plusDay) {
        arrDate = addDays(depDate, Number(plusDay));
      } else if (arr < dep) {
        arrDate = addDays(depDate, 1);
      }
      [from, to].forEach((c) => {
        if (!AIRPORTS[c]) unknown.add(c);
      });
      segments.push({
        leg: 1,
        airline: AIRLINES[carrier] ?? carrier,
        flight: `${carrier} ${num}`,
        cls,
        cabin: "Economy Class",
        status: STATUS_NAMES[status] ?? status,
        depCode: from,
        depCity: AIRPORTS[from]?.city ?? from,
        depDate,
        dep,
        arrCode: to,
        arrCity: AIRPORTS[to]?.city ?? to,
        arrDate,
        arr,
      });
    }
    // A numbered line that looks like a flight but could not be read: say so instead of dropping it.
    if (segments.length === before && /^\s*\d{1,2}\s*\.?\s+[A-Z0-9]{2}\s*\d{1,4}/.test(line)) skipped.push(line.trim().replace(/\s+/g, " "));
  }

  // Dates earlier than the previous flight roll into the next year (e.g. DEC then JAN).
  for (let i = 1; i < segments.length; i++) {
    if (segments[i].depDate < segments[i - 1].depDate) {
      const shift = (d: string) => `${Number(d.slice(0, 4)) + 1}${d.slice(4)}`;
      segments[i].depDate = shift(segments[i].depDate);
      segments[i].arrDate = shift(segments[i].arrDate);
    }
  }

  if (segments.length === 0) {
    warnings.push("No flight lines found. Paste the segment lines from the GDS (for example: UL 455 D 17NOV 2 NRTCMB HK1 1120 1730).");
    return { segments, warnings };
  }

  // Legs: a new leg starts where the chain breaks (open jaw), or once at the turnaround,
  // i.e. the first flight that goes back to an airport already visited on the way out
  // (for example NRT-CMB-MLE then MLE-CMB-NRT). Long stops stay inside the leg. Adjust in the editor.
  let turned = false;
  for (let i = 1; i < segments.length; i++) {
    const prev = segments[i - 1];
    const cur = segments[i];
    const visited = new Set<string>();
    segments.slice(0, i).forEach((s) => { visited.add(s.depCode); visited.add(s.arrCode); });
    const seenBeforePrev = new Set<string>();
    segments.slice(0, i - 1).forEach((s) => { seenBeforePrev.add(s.depCode); seenBeforePrev.add(s.arrCode); });
    seenBeforePrev.add(prev.depCode);
    // Only a change of airport breaks the chain; an unknown time zone or a date problem does not.
    const brokenChain = prev.arrCode !== cur.depCode;
    const turnaround = !turned && visited.has(cur.arrCode) && !seenBeforePrev.has(prev.arrCode);
    if (brokenChain || turnaround) {
      segments[i].leg = prev.leg + 1;
      if (turnaround) turned = true;
    } else {
      segments[i].leg = prev.leg;
    }
  }

  for (let i = 1; i < segments.length; i++) {
    const prev = segments[i - 1];
    const cur = segments[i];
    if (prev.arrCode !== cur.depCode) continue;
    const early = `${cur.depDate} ${cur.dep}` < `${prev.arrDate} ${prev.arr}`;
    const bad = AIRPORTS[cur.depCode] ? connectionMinutes(prev, cur) === null : early;
    if (bad) {
      warnings.push(`${cur.flight} leaves ${cur.depCode} (${fmtDate(cur.depDate).slice(0, 6)} ${cur.dep}) before ${prev.flight} arrives (${fmtDate(prev.arrDate).slice(0, 6)} ${prev.arr}). Check the date of ${cur.flight}.`);
    }
  }
  if (skipped.length) {
    warnings.push(`Could not read ${skipped.length === 1 ? "this line" : "these lines"}: ${skipped.map((l) => `"${l}"`).join(", ")}. Add ${skipped.length === 1 ? "it" : "them"} by hand below.`);
  }
  if (unknown.size) {
    warnings.push(`No city or time zone for ${Array.from(unknown).join(", ")}. Add them in the Airports tab; durations show TBC until then.`);
  }
  return { segments, warnings };
}

// ---- factories ----

export function blankFare(pax: string, count: number): Fare {
  return { pax, count, price: "", cabin: "1 piece, up to 7kg", depBag: "", retBag: "", seat: "Available for a fee", remarks: "" };
}

export function blankOption(name: string): FareOption {
  return { id: uid(), name, cabin: "Economy Class", differentReturn: false, showTotal: true, fares: [blankFare("ADULT", 1)] };
}

export function blankQuote(): Quote {
  return {
    id: "",
    updatedAt: new Date().toISOString(),
    status: "Draft",
    quoteNo: "FQ-TBC",
    issued: "TBC",
    validUntil: "TBC",
    preparedFor: "Customer",
    contact: "",
    handledBy: "Travel Desk",
    greeting: DEFAULT_GREETING,
    show: { preparedFor: true, passengers: true, handledBy: true, validity: true, greeting: false },
    segments: [],
    notes: {},
    options: [blankOption("Option 1")],
    penalties: DEFAULT_PENALTIES.map((p) => ({ ...p })),
    fareConditions: { show: false, validity: "", advance: "", minStay: "", maxStay: "", stopovers: "" },
    ticketing: { show: false, deadline: "", pnr: "", carrier: "", remark: "", note: "" },
    important: defaultImportant(),
    otherConditions: "",
    extraNote: "",
  };
}

/** The China / Sri Lanka booking as currently quoted. */
export function sampleQuote(): Quote {
  const q = blankQuote();
  const seg = (s: Omit<Seg, "airline" | "cabin" | "status"> & Partial<Pick<Seg, "airline">>): Seg => ({
    airline: "SriLankan Airlines", cabin: "Economy", status: "Confirmed", ...s,
  });
  return {
    ...q,
    segments: [
      seg({ leg: 1, flight: "UL 455", cls: "D", depCode: "NRT", depCity: "Narita", depDate: "2026-11-17", dep: "11:20", arrCode: "CMB", arrCity: "Colombo", arrDate: "2026-11-17", arr: "17:30" }),
      seg({ leg: 1, flight: "UL 103", cls: "D", depCode: "CMB", depCity: "Colombo", depDate: "2026-11-17", dep: "18:50", arrCode: "MLE", arrCity: "Male", arrDate: "2026-11-17", arr: "19:45" }),
      seg({ leg: 2, flight: "UL 104", cls: "C", depCode: "MLE", depCity: "Male", depDate: "2026-11-18", dep: "20:55", arrCode: "CMB", arrCity: "Colombo", arrDate: "2026-11-18", arr: "22:50" }),
      seg({ leg: 2, flight: "UL 454", cls: "C", depCode: "CMB", depCity: "Colombo", depDate: "2026-11-20", dep: "20:30", arrCode: "NRT", arrCity: "Narita", arrDate: "2026-11-21", arr: "08:10" }),
    ],
    notes: {
      "1": "**Connection in Colombo, 17 Nov: 1h 20m.** Terminal at CMB is not stated on the booking. Confirm before issue.",
      "2": "**Stop in Colombo, 18 to 20 Nov: about 45h 40m.** Hotel and transfer arrangements are not booked.",
    },
    issued: "TBC",
    options: [
      {
        id: "opt-1",
        name: "Option 1",
        cabin: "Economy Class",
        differentReturn: true,
        showTotal: true,
        fares: [
          { pax: "ADULT", count: 1, price: "311,900.00", cabin: "1 piece, up to 7kg", depBag: "1 PC · 23KG each", retBag: "2 PC · 23KG each", seat: "Available for a fee", remarks: "No Meals" },
          { pax: "CHILD", count: 0, price: "271,800.00", cabin: "1 piece, up to 7kg", depBag: "1 PC · 23KG each", retBag: "1 PC · 23KG each", seat: "Available for a fee", remarks: "Child Meal Added" },
          { pax: "INFANT", count: 0, price: "100,000.00", cabin: "1 piece, up to 7kg", depBag: "10KG", retBag: "10KG", seat: "Subject to airline policy", remarks: "Infant Meal Added" },
        ],
      },
    ],
  };
}

// ---- local storage (saved quotations, per browser) ----

const KEY = "fq.quotes.v1";

const OLD_DEFAULT_START = "Fares may change until the ticket is issued.";

function normalizeImportant(raw: unknown): ImportantItem[] {
  if (!Array.isArray(raw)) return defaultImportant();
  if (raw.length && typeof raw[0] === "string") {
    const lines = (raw as string[]).filter((x) => x.trim());
    // quotes saved with the earlier standard wording move to the new standard wording
    if (lines.some((x) => x.startsWith(OLD_DEFAULT_START))) return defaultImportant();
    return lines.map((text) => ({ text, on: true }));
  }
  return raw as ImportantItem[];
}

/** Brings quotes saved by earlier versions up to the current shape. */
function normalize(raw: any): Quote {
  const base = blankQuote();
  const legacyFares: Fare[] | undefined = raw.fares;
  const options: FareOption[] = Array.isArray(raw.options)
    ? raw.options
    : [{
        id: "opt-1",
        name: raw.fareOption || "Option 1",
        cabin: "Economy Class",
        differentReturn: true,
        showTotal: true,
        fares: legacyFares ?? base.options[0].fares,
      }];
  return {
    ...base,
    ...raw,
    status: raw.status ?? "Draft",
    show: { ...base.show, ...raw.show },
    segments: (raw.segments ?? []).map((s: Partial<Seg>) => ({ cabin: "Economy", status: "Confirmed", ...s })),
    options,
    penalties: raw.penalties ?? base.penalties,
    fareConditions: { ...base.fareConditions, ...raw.fareConditions },
    ticketing: { ...base.ticketing, ...raw.ticketing },
    important: normalizeImportant(raw.important),
    notes: raw.notes ?? {},
    otherConditions: raw.otherConditions ?? "",
    extraNote: raw.extraNote ?? "",
  } as Quote;
}

export function loadQuotes(): Quote[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = JSON.parse(window.localStorage.getItem(KEY) ?? "[]") as any[];
    return raw.map(normalize);
  } catch {
    return [];
  }
}

export function getQuote(id: string): Quote | undefined {
  return loadQuotes().find((q) => q.id === id);
}

export function saveQuote(q: Quote): Quote {
  const id = q.id || uid();
  const saved = { ...q, id, updatedAt: new Date().toISOString() };
  const rest = loadQuotes().filter((x) => x.id !== id);
  window.localStorage.setItem(KEY, JSON.stringify([saved, ...rest]));
  return saved;
}

export function deleteQuote(id: string): void {
  window.localStorage.setItem(KEY, JSON.stringify(loadQuotes().filter((x) => x.id !== id)));
}

export function copyQuote(q: Quote): Quote {
  return {
    ...q,
    id: "",
    status: "Draft",
    quoteNo: "FQ-TBC",
    options: q.options.map((o) => ({ ...o, id: uid(), fares: o.fares.map((f) => ({ ...f })), segments: o.segments?.map((x) => ({ ...x })), penalties: o.penalties?.map((x) => ({ ...x })) })),
  };
}
