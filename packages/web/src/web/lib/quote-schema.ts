import type { Quote } from "./quote";
import type { VisaQuote } from "./visa";
import { z } from "zod";

const s = z.string();
const n = z.number();
const b = z.boolean();
const person = { adults: n, children: n, infants: n };
const visa = z.object({ destination: s, visaType: s, entry: s, stay: s, processing: s, fee: s, expressFee: s, paxFees: b, childFee: s, infantFee: s, nop: z.object(person).optional() });
const noteMap = z.record(s, s);
const items = z.array(z.object({ text: s, on: b }));
const penalties = z.array(z.object({ label: s, text: s }));
const segment = z.object({
  leg: n, airline: s, flight: s, cls: s, cabin: s, status: s, depCode: s, depCity: s, depDate: s, dep: s, arrCode: s, arrCity: s, arrDate: s, arr: s,
  vias: z.array(z.object({ code: s, city: s, arr: s, dep: s })).optional(), stopover: b.optional(), durationOverride: s.optional(), transitOverride: s.optional(),
});
const option = z.object({
  id: s, name: s, cabin: s, differentReturn: b, showTotal: b,
  fares: z.array(z.object({ pax: s, count: n, price: s, cabin: s, depBag: s, retBag: s, seat: s, remarks: s })),
  ownItinerary: b.optional(), printAs: z.enum(["page", "card"]).optional(), excessBaggage: z.object({ enabled: b, rate: s }).optional(),
  segments: z.array(segment).optional(), notes: noteMap.optional(), penalties: penalties.optional(), otherConditions: s.optional(),
});
const meta = { id: s, updatedAt: s, status: z.enum(["Draft", "Sent", "Accepted", "Expired"]), quoteNo: s, issued: s, validUntil: s, preparedFor: s, contact: s, handledBy: s };
const flight = z.object({
  ...meta, greeting: s, show: z.object({ preparedFor: b, passengers: b, handledBy: b, validity: b, greeting: b }),
  segments: z.array(segment), notes: noteMap, options: z.array(option), penalties,
  fareConditions: z.object({ show: b, validity: s, advance: s, minStay: s, maxStay: s, stopovers: s }),
  ticketing: z.object({ show: b, deadline: s, pnr: s, carrier: s, remark: s, note: s }),
  important: items, otherConditions: s, extraNote: s, visaApplication: visa.optional(), includeVisaApplication: b.optional(),
});
const trip = z.object({
  ...meta, ...person, showVisa: b, visa, showFlights: b, flight,
  hotels: z.array(z.object({ id: s, name: s, city: s, roomType: s, checkIn: s, checkOut: s, rooms: n, rate: s, meal: s })),
  tours: z.array(z.object({ id: s, name: s, inclusions: s, date: s, units: n, rate: s, paxPricing: b, children: n, infants: n, childRate: s, infantRate: s })),
  discount: s, notes: z.array(z.object({ id: s, text: s })), info: z.object({ visa: items, hotel: items, tour: items }),
});
export const snapshot = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("fare"), q: flight }), z.object({ kind: z.literal("visa"), q: trip }),
]);
export type Snapshot = { kind: "fare"; q: Quote } | { kind: "visa"; q: VisaQuote };
