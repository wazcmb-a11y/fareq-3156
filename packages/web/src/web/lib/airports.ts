// Airport and airline reference tables. Defaults ship with the app; edits from the
// Airports tab are stored per browser and replace the defaults in place.

export type Airport = { city: string; tz: number };

const DEFAULT_AIRPORTS: Record<string, Airport> = {
  NRT: { city: "Narita", tz: 9 }, HND: { city: "Tokyo Haneda", tz: 9 }, KIX: { city: "Osaka Kansai", tz: 9 },
  ICN: { city: "Seoul Incheon", tz: 9 }, PEK: { city: "Beijing", tz: 8 }, PKX: { city: "Beijing Daxing", tz: 8 },
  PVG: { city: "Shanghai", tz: 8 }, SHA: { city: "Shanghai Hongqiao", tz: 8 }, CTU: { city: "Chengdu", tz: 8 },
  CAN: { city: "Guangzhou", tz: 8 }, SZX: { city: "Shenzhen", tz: 8 }, HKG: { city: "Hong Kong", tz: 8 },
  TPE: { city: "Taipei", tz: 8 }, SIN: { city: "Singapore", tz: 8 }, KUL: { city: "Kuala Lumpur", tz: 8 },
  BKK: { city: "Bangkok", tz: 7 }, CGK: { city: "Jakarta", tz: 7 }, MNL: { city: "Manila", tz: 8 },
  DPS: { city: "Denpasar", tz: 8 }, HAN: { city: "Hanoi", tz: 7 }, SGN: { city: "Ho Chi Minh City", tz: 7 },
  CMB: { city: "Colombo", tz: 5.5 }, MLE: { city: "Male", tz: 5 }, DEL: { city: "Delhi", tz: 5.5 },
  BOM: { city: "Mumbai", tz: 5.5 }, MAA: { city: "Chennai", tz: 5.5 }, BLR: { city: "Bengaluru", tz: 5.5 },
  KTM: { city: "Kathmandu", tz: 5.75 }, DAC: { city: "Dhaka", tz: 6 }, DOH: { city: "Doha", tz: 3 },
  DXB: { city: "Dubai", tz: 4 }, AUH: { city: "Abu Dhabi", tz: 4 }, MCT: { city: "Muscat", tz: 4 },
  BAH: { city: "Bahrain", tz: 3 }, KWI: { city: "Kuwait", tz: 3 }, RUH: { city: "Riyadh", tz: 3 },
  JED: { city: "Jeddah", tz: 3 }, IST: { city: "Istanbul", tz: 3 }, LHR: { city: "London Heathrow", tz: 0 },
  CDG: { city: "Paris", tz: 1 }, FRA: { city: "Frankfurt", tz: 1 }, MXP: { city: "Milan", tz: 1 },
  JFK: { city: "New York", tz: -5 }, LAX: { city: "Los Angeles", tz: -8 }, YVR: { city: "Vancouver", tz: -8 },
  YYZ: { city: "Toronto", tz: -5 }, SYD: { city: "Sydney", tz: 11 }, MEL: { city: "Melbourne", tz: 11 },
  TFU: { city: "Chengdu Tianfu", tz: 8 }, CKG: { city: "Chongqing", tz: 8 }, KMG: { city: "Kunming", tz: 8 },
  XIY: { city: "Xi'an", tz: 8 }, HGH: { city: "Hangzhou", tz: 8 }, XMN: { city: "Xiamen", tz: 8 },
  WUH: { city: "Wuhan", tz: 8 }, CSX: { city: "Changsha", tz: 8 }, NKG: { city: "Nanjing", tz: 8 },
  TAO: { city: "Qingdao", tz: 8 }, SYX: { city: "Sanya", tz: 8 }, HAK: { city: "Haikou", tz: 8 },
  URC: { city: "Urumqi", tz: 8 }, TSN: { city: "Tianjin", tz: 8 }, DLC: { city: "Dalian", tz: 8 },
  SHE: { city: "Shenyang", tz: 8 }, CGO: { city: "Zhengzhou", tz: 8 }, KWL: { city: "Guilin", tz: 8 },
  MFM: { city: "Macau", tz: 8 }, LXA: { city: "Lhasa", tz: 8 },
};

const DEFAULT_AIRLINES: Record<string, string> = {
  UL: "SriLankan Airlines", CA: "Air China", MU: "China Eastern", CZ: "China Southern", SQ: "Singapore Airlines",
  EK: "Emirates", QR: "Qatar Airways", EY: "Etihad", TG: "Thai Airways", MH: "Malaysia Airlines",
  CX: "Cathay Pacific", KE: "Korean Air", OZ: "Asiana Airlines", JL: "Japan Airlines", NH: "ANA",
  AI: "Air India", "6E": "IndiGo", UA: "United", AA: "American Airlines", BA: "British Airways",
  LH: "Lufthansa", TK: "Turkish Airlines", WY: "Oman Air", PR: "Philippine Airlines", VN: "Vietnam Airlines",
  BR: "EVA Air", MM: "Peach", FZ: "flydubai", G9: "Air Arabia", "8D": "FitsAir", GF: "Gulf Air",
};

export const AIRPORTS: Record<string, Airport> = { ...DEFAULT_AIRPORTS };
export const AIRLINES: Record<string, string> = { ...DEFAULT_AIRLINES };

const AIRPORT_KEY = "fq.airports.v1";
const AIRLINE_KEY = "fq.airlines.v1";

function replaceAll<T>(target: Record<string, T>, next: Record<string, T>) {
  for (const k of Object.keys(target)) delete target[k];
  Object.assign(target, next);
}

function readStored() {
  if (typeof window === "undefined") return;
  try {
    const a = window.localStorage.getItem(AIRPORT_KEY);
    // Saved edits win, but airports added to the defaults in later versions still appear.
    if (a) replaceAll(AIRPORTS, { ...DEFAULT_AIRPORTS, ...JSON.parse(a) });
    const l = window.localStorage.getItem(AIRLINE_KEY);
    if (l) replaceAll(AIRLINES, JSON.parse(l));
  } catch {
    // keep defaults
  }
}
readStored();

export type AirportRow = { code: string; city: string; tz: number };
export type AirlineRow = { code: string; name: string };

const byCode = <T extends { code: string }>(a: T, b: T) => a.code.localeCompare(b.code);

export function airportRows(): AirportRow[] {
  return Object.entries(AIRPORTS).map(([code, a]) => ({ code, city: a.city, tz: a.tz })).sort(byCode);
}
export function airlineRows(): AirlineRow[] {
  return Object.entries(AIRLINES).map(([code, name]) => ({ code, name })).sort(byCode);
}

export function saveAirports(rows: AirportRow[]) {
  const next: Record<string, Airport> = {};
  for (const r of rows) {
    const code = r.code.trim().toUpperCase();
    if (code.length === 3) next[code] = { city: r.city.trim() || code, tz: Number(r.tz) || 0 };
  }
  replaceAll(AIRPORTS, next);
  window.localStorage.setItem(AIRPORT_KEY, JSON.stringify(next));
}
export function saveAirlines(rows: AirlineRow[]) {
  const next: Record<string, string> = {};
  for (const r of rows) {
    const code = r.code.trim().toUpperCase();
    if (code.length === 2) next[code] = r.name.trim() || code;
  }
  replaceAll(AIRLINES, next);
  window.localStorage.setItem(AIRLINE_KEY, JSON.stringify(next));
}
export function resetAirports() {
  window.localStorage.removeItem(AIRPORT_KEY);
  replaceAll(AIRPORTS, DEFAULT_AIRPORTS);
}
export function resetAirlines() {
  window.localStorage.removeItem(AIRLINE_KEY);
  replaceAll(AIRLINES, DEFAULT_AIRLINES);
}
