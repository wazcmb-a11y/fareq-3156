import { fmtMoney, type Quote } from "../lib/quote";
import { fareVisaBreakdown } from "../lib/visa";

export function FareVisaTotal({ q, sheet = false, compact = false }: { q: Quote; sheet?: boolean; compact?: boolean }) {
  if (!q.includeVisaApplication || !q.options.length) return null;
  const { fare, visa, total } = fareVisaBreakdown(q);
  const option = q.options[0];
  const label = q.options.length > 1 ? ` · ${option.name || "Option 1"}` : "";
  const money = (value: number | null) => value === null ? "TBC" : `LKR ${fmtMoney(value)}`;
  const small = sheet && compact;
  const amountClass = `font-mono [overflow-wrap:anywhere]${sheet ? " text-[8.32px] font-bold" : ""}`;
  const amountFont = sheet ? { fontFamily: "'Quote Mono', monospace" } : undefined;
  return (
    <div className={`shrink-0 rounded-lg bg-[#EAF1F8] text-[#1B2437] ${sheet ? "mt-1.5 px-3 py-1.5 text-[8px]" : "mt-3 px-3 py-2 text-[13px]"}`} data-fare-visa-total="">
      <dl className={small ? "grid grid-cols-[1.15fr_1.1fr_1fr] gap-2" : sheet ? "space-y-0.5" : "space-y-1"}>
        <div className={small ? "min-w-0" : "flex justify-between gap-2"}><dt>Fare &amp; baggage subtotal{label}</dt><dd className={amountClass} style={amountFont}>{money(fare)}</dd></div>
        <div className={small ? "min-w-0" : "flex justify-between gap-2"}><dt>Visa &amp; application subtotal</dt><dd className={amountClass} style={amountFont}>{money(visa)}</dd></div>
        <div className={small ? "border-l border-[#BBD3E8] pl-2 font-bold" : "flex justify-between gap-2 border-t border-[#BBD3E8] pt-0.5 font-bold"}><dt>Quotation total</dt><dd className={amountClass} style={amountFont}>{money(total)}</dd></div>
      </dl>
    </div>
  );
}