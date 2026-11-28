import { applicationTotal, ENTRY_OPTIONS, paxWords, visaCount, visaPax, type VisaInfo, type VisaPax } from "../../lib/visa";
import { fmtMoney } from "../../lib/quote";
import { Field, Select, Text, Toggle } from "../form";

const countOf = (v: string) => Math.min(9999, Math.max(0, Math.trunc(Number(v) || 0)));

export function VisaApplicationEditor({ value, onChange, fallback, express, hideSubtotal }: { value: VisaInfo; onChange: (v: VisaInfo) => void; fallback: VisaPax; express?: boolean; hideSubtotal?: boolean }) {
  const set = <K extends keyof VisaInfo>(k: K, v: VisaInfo[K]) => onChange({ ...value, [k]: v });
  const pax = visaPax(value, fallback);
  const n = visaCount(pax);
  const paxLabel = value.paxFees ? paxWords(pax.adults, pax.children, pax.infants) || "0 applicants" : `${n} applicant${n === 1 ? "" : "s"}`;
  const count = (label: string, key: keyof VisaPax) => (
    <Field label={label}><Text type="number" min={0} max={9999} value={String(pax[key])} onChange={(v) => set("nop", { ...pax, [key]: countOf(v) })} /></Field>
  );
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Field label="Destination"><Text value={value.destination} onChange={(v) => set("destination", v)} placeholder="India" /></Field>
        <Field label="Visa type"><Text value={value.visaType} onChange={(v) => set("visaType", v)} placeholder="Tourist visa" /></Field>
        <Field label="Entry type"><Select value={value.entry} onChange={(v) => set("entry", v)} options={ENTRY_OPTIONS} /></Field>
        <Field label="Stay duration"><Text value={value.stay} onChange={(v) => set("stay", v)} placeholder="30 days" /></Field>
        <Field label="Processing time"><Text value={value.processing} onChange={(v) => set("processing", v)} placeholder="5–7 working days" /></Field>
        <Field label={value.paxFees ? "Adult visa fee / person (LKR)" : "Visa fee / person (LKR)"}>
          <Text inputMode="decimal" value={value.fee} onChange={(v) => set("fee", v)} placeholder="12500" className="font-bold" />
        </Field>
        {express && <Field label="Express fee / person (LKR)" hint="Optional. Leave empty for standard processing."><Text inputMode="decimal" value={value.expressFee} onChange={(v) => set("expressFee", v)} placeholder="0" /></Field>}
      </div>
      <div className="mt-4 rounded-lg border border-dashed border-[#D3DAE4] p-3">
        <div className="flex flex-wrap items-center gap-2">
          <Toggle on={!!value.nop} onChange={(on) => set("nop", on ? { adults: fallback.adults, children: fallback.children, infants: fallback.infants } : undefined)} label="Set visa NOP" />
          <Toggle on={value.paxFees} onChange={(on) => set("paxFees", on)} label="Child & infant visa fees" />
        </div>
        {value.nop && <div className="mt-3 grid gap-3 sm:grid-cols-3">
          {count("Visa adult NOP", "adults")}
          {count("Visa child NOP", "children")}
          {count("Visa infant NOP", "infants")}
        </div>}
        {value.paxFees && <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <Field label="Child visa fee / person (LKR)" hint={`${pax.children} on this application. Empty = adult fee, 0 = no base fee.`}><Text inputMode="decimal" value={value.childFee} onChange={(v) => set("childFee", v)} placeholder="Same as adult" /></Field>
          <Field label="Infant visa fee / person (LKR)" hint={`${pax.infants} on this application. Empty = adult fee, 0 = no base fee.`}><Text inputMode="decimal" value={value.infantFee} onChange={(v) => set("infantFee", v)} placeholder="Same as adult" /></Field>
        </div>}
      </div>
      {!hideSubtotal && <div className="mt-3 flex flex-wrap justify-between gap-2 rounded-lg bg-[#EAF1F8] px-3 py-2 text-[13px] font-semibold text-[#1B2437]">
        <span>Visa subtotal · {paxLabel}</span><strong className="font-mono">LKR {fmtMoney(applicationTotal(value, fallback))}</strong>
      </div>}
    </>
  );
}
