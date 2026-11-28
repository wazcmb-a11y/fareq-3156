/* Visa, hotel & tour quotations: data model, maths and browser storage. */
import { blankQuote, fmtDate, fmtDay, legsOf, optionTotal, parseNum, uid, type ImportantItem, type Quote, type Status } from "./quote";

export type VisaInfo = {
  destination: string;
  visaType: string;
  entry: string;
  stay: string;
  processing: string;
  fee: string; // per applicant, LKR
  expressFee: string; // per applicant, LKR (optional)
  /** Price children and infants separately; when off every applicant pays `fee`. */
  paxFees: boolean;
  childFee: string; // per child, LKR; empty = same as adult
  infantFee: string; // per infant, LKR; empty = same as adult
  nop?: { adults: number; children: number; infants: number };
};

export type Hotel = {
  id: string;
  name: string;
  city: string;
  roomType: string;
  checkIn: string; // YYYY-MM-DD
  checkOut: string;
  rooms: number;
  rate: string; // per room per night, LKR
  meal: string;
};

export type Tour = {
  id: string;
  name: string;
  inclusions: string;
  date: string; // YYYY-MM-DD
  units: number; // adults when paxPricing is on
  rate: string; // per unit (or per adult), LKR
  /** Price children and infants separately. */
  paxPricing: boolean;
  children: number;
  infants: number;
  childRate: string; // empty = same as adult
  infantRate: string; // empty = same as adult
};

export type InfoGroup = "visa" | "hotel" | "tour";
/** Important information for the visa, hotel and tour parts; ticked points print. */
export type VisaInfoLists = Record<InfoGroup, ImportantItem[]>;

export type VisaNote = { id: string; text: string };

export type VisaQuote = {
  id: string;
  updatedAt: string;
  status: Status;
  quoteNo: string;
  issued: string; // YYYY-MM-DD
  validUntil: string;
  preparedFor: string;
  contact: string;
  handledBy: string;
  adults: number;
  children: number;
  infants: number;
  showVisa: boolean;
  visa: VisaInfo;
  showFlights: boolean;
  /** Embedded fare quotation: only its flights, fare options, penalties, conditions and important
   *  information are used (the visa quotation keeps its own customer and reference). */
  flight: Quote;
  hotels: Hotel[];
  tours: Tour[];
  discount: string;
  notes: VisaNote[];
  info: VisaInfoLists;
};

const KEY = "vq.quotes.v1";

export const ENTRY_OPTIONS = ["Single entry", "Double entry", "Multiple entry"];
export const MEAL_OPTIONS = ["Room only", "Breakfast included", "Half board", "Full board", "All inclusive"];
export const DEFAULT_VISA_NOTE =
  "Visa approval is at the sole discretion of the embassy. Fees are non-refundable once the application has been submitted. Hotel and tour reservations are subject to availability at the time of confirmation.";

export const DEFAULT_INFO: Record<InfoGroup, string[]> = {
  visa: [
    "Visa approval is at the sole discretion of the embassy or immigration authority. Aeronaut Travels cannot guarantee the outcome of an application.",
    "Visa fees are non-refundable once the application has been submitted, including when a visa is refused.",
    "Passports must be valid for at least six months from the date of arrival and have at least two blank pages.",
    "Processing times are estimates and may be extended by the embassy without notice. Please apply well before the travel date.",
    "Supporting documents (photographs, bank statements, confirmed bookings) must be provided as requested. Incomplete applications may be delayed or refused.",
  ],
  hotel: [
    "Hotel rates are per room per night in LKR and are subject to availability at the time of confirmation.",
    "Check-in and check-out times follow the hotel's policy. Early check-in and late check-out are on request and may be charged.",
    "Cancellation and amendment terms follow the hotel's policy and will be advised at the time of booking.",
    "City taxes, tourism fees or security deposits charged directly by the hotel are not included unless stated.",
  ],
  tour: [
    "Tour rates are in LKR and subject to availability at the time of confirmation.",
    "Tour itineraries and timings may change due to weather, traffic, local conditions or operator requirements.",
    "Entrance fees, meals and personal expenses are not included unless listed in the inclusions.",
    "Child and infant rates apply to the ages set by the tour operator.",
  ],
};
export const INFO_GROUPS: [InfoGroup, string][] = [
  ["visa", "Visa"],
  ["hotel", "Hotel accommodation"],
  ["tour", "Tours & experiences"],
];
export const defaultInfo = (): VisaInfoLists => ({
  visa: DEFAULT_INFO.visa.map((text) => ({ text, on: true })),
  hotel: DEFAULT_INFO.hotel.map((text) => ({ text, on: true })),
  tour: DEFAULT_INFO.tour.map((text) => ({ text, on: true })),
});

const today = () => new Date().toISOString().slice(0, 10);
const plusDays = (iso: string, n: number) => {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};

export function blankHotel(): Hotel {
  return { id: uid(), name: "", city: "", roomType: "", checkIn: "", checkOut: "", rooms: 1, rate: "", meal: "Breakfast included" };
}
export function blankTour(): Tour {
  return { id: uid(), name: "", inclusions: "", date: "", units: 1, rate: "", paxPricing: false, children: 0, infants: 0, childRate: "", infantRate: "" };
}

export const blankVisaInfo = (): VisaInfo => ({
  destination: "", visaType: "Tourist visa", entry: "Single entry", stay: "", processing: "",
  fee: "", expressFee: "", paxFees: false, childFee: "", infantFee: "",
});

export type VisaPax = { adults: number; children: number; infants: number };
export const visaPax = (v: VisaInfo, fallback: VisaPax): VisaPax => v.nop ?? fallback;
export const visaCount = (p: VisaPax) => p.adults + p.children + p.infants;
export const fareVisaPax = (q: Quote): VisaPax => {
  const fares = q.options[0]?.fares ?? [];
  const count = (pax: string) => fares.filter((f) => f.pax === pax).reduce((n, f) => n + (f.count || 0), 0);
  return { adults: count("ADULT"), children: count("CHILD"), infants: count("INFANT") };
};

export function blankVisaQuote(): VisaQuote {
  const t = today();
  return {
    id: "",
    updatedAt: new Date().toISOString(),
    status: "Draft",
    quoteNo: "VQ-TBC",
    issued: t,
    validUntil: plusDays(t, 7),
    preparedFor: "Customer",
    contact: "",
    handledBy: "Travel Desk",
    adults: 1,
    children: 0,
    infants: 0,
    showVisa: true,
    visa: { destination: "", visaType: "Tourist visa", entry: "Single entry", stay: "30 days", processing: "5–7 working days", fee: "", expressFee: "", paxFees: false, childFee: "", infantFee: "" },
    showFlights: false,
    flight: blankQuote(),
    hotels: [],
    tours: [],
    discount: "",
    notes: [],
    info: defaultInfo(),
  };
}

/** The sample from the design reference: India tourist visa, a Chennai hotel and a city tour. */
export function sampleVisaQuote(): VisaQuote {
  const q = blankVisaQuote();
  return {
    ...q,
    quoteNo: "VQ-2026-001",
    issued: "2026-11-16",
    validUntil: "2026-11-23",
    visa: { destination: "India", visaType: "Tourist visa", entry: "Single entry", stay: "30 days", processing: "5–7 working days", fee: "12,500", expressFee: "23,333", paxFees: false, childFee: "", infantFee: "" },
    hotels: [
      { id: uid(), name: "The Residency", city: "Chennai, India", roomType: "Deluxe double room", checkIn: "2026-11-28", checkOut: "2026-12-01", rooms: 1, rate: "18,000", meal: "Breakfast included" },
    ],
    tours: [{ id: uid(), name: "Chennai city discovery", inclusions: "Private city tour with an English-speaking guide", date: "2026-11-29", units: 1, rate: "8,500", paxPricing: false, children: 0, infants: 0, childRate: "", infantRate: "" }],
  };
}

/* ---------- maths ---------- */

export const applicants = (q: VisaQuote) => (q.adults || 0) + (q.children || 0) + (q.infants || 0);

export function nights(h: Hotel): number {
  if (!h.checkIn || !h.checkOut) return 0;
  const n = Math.round((Date.parse(h.checkOut) - Date.parse(h.checkIn)) / 86400000);
  return Number.isFinite(n) && n > 0 ? n : 0;
}

/** An optional child / infant price: empty means "same as adult". */
const orAdult = (s: string, adult: number) => (s.trim() ? parseNum(s) : adult);
export const visaPerPerson = (q: VisaQuote) => parseNum(q.visa.fee) + parseNum(q.visa.expressFee);
/** Visa fee (before the express fee) for each kind of applicant. */
export function visaRates(v: VisaInfo) {
  const adult = parseNum(v.fee);
  return { adult, child: v.paxFees ? orAdult(v.childFee, adult) : adult, infant: v.paxFees ? orAdult(v.infantFee, adult) : adult };
}
export const visaFees = (q: VisaQuote) => visaRates(q.visa);
export function applicationTotal(v: VisaInfo, fallback: VisaPax) {
  const f = visaRates(v);
  const { adults, children, infants } = visaPax(v, fallback);
  const exp = parseNum(v.expressFee);
  return adults * (f.adult + exp) + children * (f.child + exp) + infants * (f.infant + exp);
}

/** Fare option 1 is the quoted itinerary; the other options are alternatives, not additional fares. */
export function fareVisaBreakdown(q: Quote) {
  const option = q.options[0];
  const v = q.visaApplication ?? blankVisaInfo();
  const fallback = fareVisaPax(q);
  const pax = visaPax(v, fallback);
  const hasPrice = (price: string) => price.trim() !== "" && Number.isFinite(Number(price.replace(/[,\s]/g, ""))) && /\d/.test(price);
  const fare = option && option.fares.every((f) => !f.count || hasPrice(f.price)) ? optionTotal(option) : null;
  const visa = [
    [pax.adults, v.fee],
    [pax.children, v.paxFees && v.childFee.trim() ? v.childFee : v.fee],
    [pax.infants, v.paxFees && v.infantFee.trim() ? v.infantFee : v.fee],
  ].every(([count, rate]) => !count || hasPrice(String(rate))) ? applicationTotal(v, fallback) : null;
  return { fare, visa, total: fare === null || visa === null ? null : fare + visa };
}

export const visaTotal = (q: VisaQuote) => q.showVisa ? applicationTotal(q.visa, q) : 0;
export const hotelTotal = (h: Hotel) => nights(h) * (h.rooms || 0) * parseNum(h.rate);
export const hotelsTotal = (q: VisaQuote) => q.hotels.reduce((t, h) => t + hotelTotal(h), 0);
export function tourRates(t: Tour) {
  const adult = parseNum(t.rate);
  return { adult, child: orAdult(t.childRate, adult), infant: orAdult(t.infantRate, adult) };
}
export function tourTotal(t: Tour) {
  if (!t.paxPricing) return (t.units || 0) * parseNum(t.rate);
  const r = tourRates(t);
  return (t.units || 0) * r.adult + (t.children || 0) * r.child + (t.infants || 0) * r.infant;
}
/** People (or units) on a tour. */
export const tourPax = (t: Tour) => (t.units || 0) + (t.paxPricing ? (t.children || 0) + (t.infants || 0) : 0);
/** "2 adults · 1 child · 1 infant", leaving out kinds with nobody. */
export function paxWords(adults: number, children: number, infants: number) {
  const w = (n: number, one: string, many: string) => (n > 0 ? [`${n} ${n === 1 ? one : many}`] : []);
  return [...w(adults, "adult", "adults"), ...w(children, "child", "children"), ...w(infants, "infant", "infants")].join(" · ");
}
export const toursTotal = (q: VisaQuote) => q.tours.reduce((t, x) => t + tourTotal(x), 0);
/** Flights count towards the total with fare option 1 (the other options are alternatives). */
export const flightTotal = (q: VisaQuote) => (q.showFlights && q.flight.options[0] ? optionTotal(q.flight.options[0]) : 0);
export const hasFlights = (q: VisaQuote) => q.showFlights && q.flight.segments.length > 0;
export const visaGrandTotal = (q: VisaQuote) =>
  Math.max(0, visaTotal(q) + flightTotal(q) + hotelsTotal(q) + toursTotal(q) - parseNum(q.discount));

export function paxLine(q: VisaQuote) {
  return `${q.adults || 0} ADT · ${q.children || 0} CHD · ${q.infants || 0} INF`;
}
export function travellersLabel(q: VisaQuote) {
  const n = applicants(q);
  return `${n} traveller${n === 1 ? "" : "s"}`;
}
export const fmtD = (iso: string) => (iso ? fmtDate(iso) : "TBC");
/** Travel dates (check-in/out, tour day) with the weekday: "Fri - 20 Dec 2026". */
export const fmtTD = (iso: string) => (iso ? fmtDay(iso) : "TBC");

/** One-line summary for the ledger. */
export function visaSummary(q: VisaQuote) {
  const parts: string[] = [];
  if (q.showVisa) parts.push(`${q.visa.destination || "Visa"} ${q.visa.visaType ? `· ${q.visa.visaType}` : ""}`.trim());
  if (q.showFlights) {
    const segs = q.flight.segments;
    const ends = legsOf(segs).map((l) => l.segs[l.segs.length - 1].arrCode);
    parts.push(segs.length ? `Flights ${[segs[0].depCode, ...ends].join("–")}` : "Flights");
  }
  if (q.hotels.length) parts.push(`${q.hotels.length} hotel${q.hotels.length > 1 ? "s" : ""}`);
  if (q.tours.length) parts.push(`${q.tours.length} tour${q.tours.length > 1 ? "s" : ""}`);
  return parts.join(" + ") || "—";
}

/* ---------- storage ---------- */

function normalizeFlight(raw: any): Quote {
  const base = blankQuote();
  if (!raw || typeof raw !== "object") return base;
  return {
    ...base,
    ...raw,
    show: { ...base.show, ...raw.show },
    segments: Array.isArray(raw.segments) ? raw.segments : [],
    notes: raw.notes && typeof raw.notes === "object" ? raw.notes : {},
    options: Array.isArray(raw.options) && raw.options.length ? raw.options : base.options,
    penalties: Array.isArray(raw.penalties) ? raw.penalties : base.penalties,
    fareConditions: { ...base.fareConditions, ...raw.fareConditions },
    ticketing: { ...base.ticketing, ...raw.ticketing },
    important: Array.isArray(raw.important) ? raw.important : base.important,
  };
}

function normalizeInfo(raw: any): VisaInfoLists {
  const base = defaultInfo();
  if (!raw || typeof raw !== "object") return base;
  const pick = (g: InfoGroup) => (Array.isArray(raw[g]) ? raw[g] : base[g]);
  return { visa: pick("visa"), hotel: pick("hotel"), tour: pick("tour") };
}

function normalize(raw: any): VisaQuote {
  const base = blankVisaQuote();
  return {
    ...base,
    ...raw,
    visa: { ...base.visa, ...raw.visa },
    showFlights: !!raw.showFlights,
    flight: normalizeFlight(raw.flight),
    hotels: Array.isArray(raw.hotels) ? raw.hotels.map((h: Partial<Hotel>) => ({ ...blankHotel(), ...h })) : [],
    tours: Array.isArray(raw.tours) ? raw.tours.map((t: Partial<Tour>) => ({ ...blankTour(), ...t })) : [],
    notes: Array.isArray(raw.notes) ? raw.notes : base.notes,
    info: normalizeInfo(raw.info),
  };
}

export function loadVisaQuotes(): VisaQuote[] {
  if (typeof window === "undefined") return [];
  try {
    return (JSON.parse(window.localStorage.getItem(KEY) ?? "[]") as any[]).map(normalize);
  } catch {
    return [];
  }
}
export function getVisaQuote(id: string) {
  return loadVisaQuotes().find((q) => q.id === id);
}
export function saveVisaQuote(q: VisaQuote): VisaQuote {
  const id = q.id || uid();
  const saved = { ...q, id, updatedAt: new Date().toISOString() };
  const rest = loadVisaQuotes().filter((x) => x.id !== id);
  window.localStorage.setItem(KEY, JSON.stringify([saved, ...rest]));
  return saved;
}
export function deleteVisaQuote(id: string) {
  window.localStorage.setItem(KEY, JSON.stringify(loadVisaQuotes().filter((x) => x.id !== id)));
}
export function copyVisaQuote(q: VisaQuote): VisaQuote {
  return {
    ...q,
    id: "",
    status: "Draft",
    quoteNo: "VQ-TBC",
    hotels: q.hotels.map((h) => ({ ...h, id: uid() })),
    tours: q.tours.map((t) => ({ ...t, id: uid() })),
    notes: q.notes.map((n) => ({ ...n, id: uid() })),
    flight: structuredClone(q.flight),
    info: structuredClone(q.info),
  };
}
