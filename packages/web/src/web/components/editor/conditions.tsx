import { ChevronDown, Plus, Trash2 } from "lucide-react";
import { useState, type Dispatch, type ReactNode, type SetStateAction } from "react";
import { FARE_CONDITION_FIELDS, TICKETING_FIELDS, type FareConditions, type ImportantItem, type Quote, type Ticketing } from "../../lib/quote";
import { Area, Field, linkBtn, Text, Toggle } from "../form";

type Props = { q: Quote; setQ: Dispatch<SetStateAction<Quote>> };

const SUB = "mb-2 text-[10.5px] font-semibold uppercase tracking-[0.1em] text-[#6B7385]";

export function ConditionsEditor({ q, setQ }: Props) {
  const set = <K extends keyof Quote>(key: K, value: Quote[K]) => setQ((p) => ({ ...p, [key]: value }));
  const setFc = (patch: Partial<FareConditions>) => setQ((p) => ({ ...p, fareConditions: { ...p.fareConditions, ...patch } }));
  const setTk = (patch: Partial<Ticketing>) => setQ((p) => ({ ...p, ticketing: { ...p.ticketing, ...patch } }));
  const fcFilled = FARE_CONDITION_FIELDS.filter(([k]) => q.fareConditions[k].trim()).length;
  const tkFilled = TICKETING_FIELDS.filter(([k]) => q.ticketing[k].trim()).length;

  return (
    <div className="space-y-5">
      {/* optional panels, collapsed on every load */}
      <div className="space-y-3">
        <Collapsible
          title="Optional fare conditions"
          summary={`${fcFilled} of ${FARE_CONDITION_FIELDS.length} filled`}
          shown={q.fareConditions.show}
          onShown={(v) => setFc({ show: v })}
        >
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {FARE_CONDITION_FIELDS.map(([k, label]) => (
              <Field key={k} label={label} className={k === "stopovers" ? "md:col-span-2" : ""}>
                <Text value={q.fareConditions[k]} onChange={(v) => setFc({ [k]: v })} placeholder={PLACEHOLDER[k]} />
              </Field>
            ))}
          </div>
        </Collapsible>
        <Collapsible
          title="Optional ticketing details"
          summary={`${tkFilled} of ${TICKETING_FIELDS.length} filled`}
          shown={q.ticketing.show}
          onShown={(v) => setTk({ show: v })}
        >
          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            {TICKETING_FIELDS.map(([k, label]) => (
              <Field key={k} label={label} className={k === "remark" || k === "note" ? "md:col-span-3" : ""}>
                {k === "note" ? (
                  <Area value={q.ticketing[k]} onChange={(v) => setTk({ [k]: v })} rows={2} className="min-h-[60px]" placeholder={PLACEHOLDER[k]} />
                ) : (
                  <Text value={q.ticketing[k]} onChange={(v) => setTk({ [k]: v })} placeholder={PLACEHOLDER[k]} />
                )}
              </Field>
            ))}
          </div>
        </Collapsible>
      </div>

      {/* penalties */}
      <div>
        <div className={SUB}>Penalties</div>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {q.penalties.map((p, i) => (
            <Field key={i} label={p.label}>
              <Area
                value={p.text}
                onChange={(v) => set("penalties", q.penalties.map((x, k) => (k === i ? { ...x, text: v } : x)))}
                rows={2}
                className="min-h-[60px]"
              />
            </Field>
          ))}
        </div>
        <Field label="Other conditions (optional)" className="mt-4">
          <Area value={q.otherConditions} onChange={(v) => set("otherConditions", v)} rows={2} placeholder="Optional" className="min-h-[60px]" />
        </Field>
      </div>

      <ImportantList items={q.important} onChange={(v) => set("important", v)} />

      <Field label="Additional note (optional)">
        <Area value={q.extraNote} onChange={(v) => set("extraNote", v)} rows={3} placeholder="e.g. Visa assistance can be arranged on request." />
      </Field>
    </div>
  );
}

const PLACEHOLDER: Record<string, string> = {
  validity: "e.g. 1 year from date of issue",
  advance: "e.g. Ticket within 72 hours of booking",
  minStay: "e.g. No minimum stay",
  maxStay: "e.g. 3 months",
  stopovers: "e.g. 1 free stopover permitted in Colombo",
  deadline: "e.g. 16 Nov 2026, 17:00",
  pnr: "e.g. 6XK2QP",
  carrier: "e.g. UL · SriLankan Airlines",
  remark: "Optional",
  note: "Optional",
};

function Collapsible({
  title,
  summary,
  shown,
  onShown,
  children,
}: {
  title: string;
  summary: string;
  shown: boolean;
  onShown: (v: boolean) => void;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  return (
    <div className="rounded-xl border border-[#E1E6EE] bg-[#F8FAFC]">
      <div className="flex items-center justify-between gap-3 px-4 py-3">
        <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} className="flex min-w-0 flex-1 items-center gap-2 text-left">
          <ChevronDown size={16} className={`shrink-0 text-[#6B7385] transition-transform ${open ? "" : "-rotate-90"}`} />
          <span className="text-[13.5px] font-semibold text-[#1B2437]">{title}</span>
          <span className="truncate text-[11.5px] text-[#9AA1AE]">{summary}</span>
        </button>
        <Toggle on={shown} onChange={onShown} label={shown ? "Printed" : "Not printed"} />
      </div>
      {open && <div className="border-t border-[#E1E6EE] p-4">{children}</div>}
    </div>
  );
}

export function ImportantList({
  items,
  onChange,
  title = "Important information · ticked points print with the conditions",
  name = "point",
  empty = "No points. Add one, or restore the standard wording.",
}: {
  items: ImportantItem[];
  onChange: (v: ImportantItem[]) => void;
  title?: ReactNode;
  /** Used in the accessible names, e.g. "Include visa point 2". */
  name?: string;
  empty?: string;
}) {
  const on = items.filter((x) => x.on).length;
  const upd = (i: number, patch: Partial<ImportantItem>) => onChange(items.map((x, k) => (k === i ? { ...x, ...patch } : x)));
  return (
    <div>
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <div className={`${SUB} mb-0`}>{title}</div>
        <div className="flex items-center gap-3 text-[12px]">
          <span className="text-[#7A8294]">{on} of {items.length} selected</span>
          <button className={linkBtn} onClick={() => onChange(items.map((x) => ({ ...x, on: true })))}>Select all</button>
          <button className={linkBtn} onClick={() => onChange(items.map((x) => ({ ...x, on: false })))}>Clear all</button>
        </div>
      </div>
      <div className="divide-y divide-[#EEF1F5] rounded-xl border border-[#E1E6EE]">
        {items.map((it, i) => (
          <div key={i} className={`flex items-start gap-3 px-3 py-2 ${it.on ? "" : "bg-[#F8FAFC]"}`}>
            <input
              type="checkbox"
              aria-label={`Include ${name} ${i + 1}`}
              checked={it.on}
              onChange={(e) => upd(i, { on: e.target.checked })}
              className="mt-2 h-4 w-4 shrink-0 accent-[#2A5C93]"
            />
            <textarea
              aria-label={`Important ${name} ${i + 1}`}
              value={it.text}
              onChange={(e) => upd(i, { text: e.target.value })}
              rows={Math.max(1, Math.ceil(it.text.length / 110))}
              className={`min-w-0 flex-1 resize-none rounded-md border border-transparent bg-transparent px-1.5 py-1 text-[13px] leading-snug outline-none focus:border-[#D9DFE8] focus:bg-white ${
                it.on ? "text-[#1B2437]" : "text-[#9AA1AE] line-through decoration-[#C9D0DB]"
              }`}
            />
            <button
              aria-label={`Remove ${name} ${i + 1}`}
              title="Remove point"
              onClick={() => onChange(items.filter((_, k) => k !== i))}
              className="mt-1 rounded p-1 text-[#9AA1AE] hover:bg-[#FBECEA] hover:text-[#C0392B]"
            >
              <Trash2 size={14} />
            </button>
          </div>
        ))}
        {items.length === 0 && <div className="px-3 py-4 text-center text-[12.5px] text-[#9AA1AE]">{empty}</div>}
      </div>
      <button className={`${linkBtn} mt-2 flex items-center gap-1`} onClick={() => onChange([...items, { text: "", on: true }])}>
        <Plus size={13} />Add point
      </button>
    </div>
  );
}
