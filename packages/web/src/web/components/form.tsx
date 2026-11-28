import type { InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from "react";
import type { Status } from "../lib/quote";

export const inputCls =
  "h-10 w-full rounded-lg border border-[#D9DFE8] bg-white px-3 text-[13.5px] text-[#1B2437] outline-none transition placeholder:text-[#A3AAB8] focus:border-[#2A77A6] focus:ring-2 focus:ring-[#2A77A6]/15 disabled:bg-[#F3F5F8] disabled:text-[#6B7385]";
export const labelCls = "mb-1.5 block text-[10.5px] font-semibold uppercase tracking-[0.1em] text-[#6B7385]";

export function Field({ label, children, className = "", hint }: { label: string; children: ReactNode; className?: string; hint?: string }) {
  return (
    <label className={`block min-w-0 ${className}`}>
      <span className={labelCls}>{label}</span>
      {children}
      {hint && <span className="mt-1 block text-[11px] text-[#8A92A3]">{hint}</span>}
    </label>
  );
}

type TextProps = { value: string; onChange: (v: string) => void } & Omit<InputHTMLAttributes<HTMLInputElement>, "onChange" | "value">;
export function Text({ value, onChange, className = "", ...rest }: TextProps) {
  return <input className={`${inputCls} ${className}`} value={value} onChange={(e) => onChange(e.target.value)} {...rest} />;
}

type AreaProps = { value: string; onChange: (v: string) => void } & Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, "onChange" | "value">;
export function Area({ value, onChange, className = "", ...rest }: AreaProps) {
  return (
    <textarea
      className={`${inputCls} h-auto min-h-[72px] py-2 leading-relaxed ${className}`}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      {...rest}
    />
  );
}

type SelectProps = { value: string; onChange: (v: string) => void; options: string[] } & Omit<SelectHTMLAttributes<HTMLSelectElement>, "onChange" | "value">;
export function Select({ value, onChange, options, className = "", ...rest }: SelectProps) {
  return (
    <select className={`${inputCls} pr-8 ${className}`} value={value} onChange={(e) => onChange(e.target.value)} {...rest}>
      {options.map((o) => (
        <option key={o} value={o}>{o}</option>
      ))}
    </select>
  );
}

export function Toggle({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button
      type="button"
      onClick={() => onChange(!on)}
      className={`flex items-center gap-2 rounded-full border px-2 py-1 text-[12px] font-medium transition ${
        on ? "border-[#BBD3E8] bg-[#EAF3FA] text-[#1F4E7A]" : "border-[#D9DFE8] bg-white text-[#6B7385]"
      }`}
      aria-pressed={on}
    >
      <span className={`relative h-4 w-7 rounded-full transition ${on ? "bg-[#2A77A6]" : "bg-[#C9D0DB]"}`}>
        <span className={`absolute top-0.5 h-3 w-3 rounded-full bg-white shadow transition-all ${on ? "left-3.5" : "left-0.5"}`} />
      </span>
      {label}
    </button>
  );
}

export function Check({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <label className="flex cursor-pointer items-center gap-2 text-[13px] text-[#3B4456]">
      <input type="checkbox" aria-label={label} checked={on} onChange={(e) => onChange(e.target.checked)} className="h-4 w-4 accent-[#2A5C93]" />
      {label}
    </label>
  );
}

export function Section({ num, title, sub, action, children, id }: { num: string; title: string; sub: string; action?: ReactNode; children: ReactNode; id?: string }) {
  return (
    <section id={id} className="rounded-2xl border border-[#E1E6EE] bg-white p-6 shadow-[0_1px_2px_rgba(20,40,80,0.04)]">
      <div className="mb-5 flex items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <span className="mt-0.5 flex h-8 w-8 items-center justify-center rounded-lg bg-[#EAF1F8] font-mono text-[11px] font-semibold text-[#2A5C93]">{num}</span>
          <div>
            <h2 className="text-[18px] font-bold leading-tight text-[#1B2437]">{title}</h2>
            <p className="mt-0.5 text-[12.5px] text-[#7A8294]">{sub}</p>
          </div>
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

const STATUS_STYLE: Record<Status, { bg: string; fg: string; dot: string }> = {
  Draft: { bg: "#FFF4DE", fg: "#9A5B00", dot: "#D88A10" },
  Sent: { bg: "#E6F0FB", fg: "#1F4E7A", dot: "#2A77A6" },
  Accepted: { bg: "#E3F4EA", fg: "#1E6B43", dot: "#2F8F5B" },
  Expired: { bg: "#EEF0F3", fg: "#5B6375", dot: "#9AA1AE" },
};

export function StatusPill({ status }: { status: Status }) {
  const st = STATUS_STYLE[status] ?? STATUS_STYLE.Draft;
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11.5px] font-semibold" style={{ background: st.bg, color: st.fg }}>
      <span className="h-1.5 w-1.5 rounded-full" style={{ background: st.dot }} />
      {status}
    </span>
  );
}

export const btnGhost =
  "inline-flex items-center gap-1.5 rounded-lg border border-[#D9DFE8] bg-white px-3 py-1.5 text-[13px] font-medium text-[#1B2437] transition hover:border-[#B9C3D2] hover:bg-[#F7F9FB] disabled:opacity-50";
export const btnPrimary =
  "inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-[13.5px] font-semibold text-white shadow-[0_6px_16px_rgba(42,92,147,0.3)] transition hover:brightness-110 disabled:opacity-50";
export const PRIMARY_BG = "linear-gradient(135deg,#3D8FC4 0%,#2A5C93 100%)";
export const linkBtn = "text-[12.5px] font-semibold text-[#2A5C93] underline-offset-2 hover:underline";
