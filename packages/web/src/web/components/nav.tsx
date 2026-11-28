import { FilePlus2, List, MapPin, Plane, Stamp } from "lucide-react";
import type { ReactNode } from "react";
import { Link, useLocation } from "wouter";

import { SyncStatus } from "./sync-status";

export const APP_FONT = "'Plus Jakarta Sans', Poppins, sans-serif";
export const APP_BG = "#E9EDF2";

export function Nav() {
  const [loc] = useLocation();
  const onLedger = loc === "/" || loc.startsWith("/quotes") || loc.startsWith("/quote/");
  const onNew = loc === "/new";
  const onCodes = loc.startsWith("/airports");
  const onVisa = loc.startsWith("/visa");
  const item = (to: string, label: string, active: boolean, icon: ReactNode) => (
    <Link
      href={to}
      className={`flex items-center gap-2 rounded-xl px-4 py-2 text-[13.5px] font-medium transition-all ${
        active ? "bg-white text-[#2A5C93] shadow-[0_2px_10px_rgba(20,40,80,0.08)]" : "text-[#3B4456] hover:bg-white/60"
      }`}
    >
      {icon}
      {label}
    </Link>
  );
  return (
    <header className="no-print sticky top-0 z-20 backdrop-blur" style={{ background: "rgba(233,237,242,0.88)" }}>
      <div className="mx-auto flex max-w-[1180px] flex-wrap items-center justify-between gap-2 px-5 py-3">
        <Link href="/" className="flex items-center gap-3">
          <div
            className="flex h-10 w-10 items-center justify-center rounded-xl text-white shadow-[0_4px_12px_rgba(42,92,147,0.35)]"
            style={{ background: "linear-gradient(135deg,#3D8FC4 0%,#2A5C93 100%)" }}
          >
            <Plane size={18} strokeWidth={2.2} />
          </div>
          <div className="leading-tight">
            <div className="text-[15px] font-bold text-[#1B2437]">Aeronaut Travels</div>
            <div className="text-[9.5px] font-medium tracking-[0.22em] text-[#6B7385]">{onVisa ? "VISA · HOTEL · TOUR" : "FARE QUOTATIONS"}</div>
          </div>
        </Link>
        <nav className="flex flex-wrap items-center gap-1.5">
          {item("/", "Quotation Ledger", onLedger, <List size={16} />)}
          {item("/new", "New Quotation", onNew, <FilePlus2 size={16} />)}
          {item("/visa", "Visa · Hotel · Tour", onVisa, <Stamp size={16} />)}
          {item("/airports", "Airport Codes", onCodes, <MapPin size={16} />)}
        </nav>
      </div>
      <SyncStatus />
    </header>
  );
}
