import { Plus, RotateCcw, Save, Search, Trash2 } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { btnGhost, btnPrimary, PRIMARY_BG } from "../components/form";
import { APP_BG, APP_FONT, Nav } from "../components/nav";
import {
  airlineRows,
  airportRows,
  resetAirlines,
  resetAirports,
  saveAirlines,
  saveAirports,
  type AirlineRow,
  type AirportRow,
} from "../lib/quote";

const MONO = "'JetBrains Mono', ui-monospace, monospace";
const cell =
  "h-9 w-full rounded-md border border-transparent bg-transparent px-2 text-[13px] text-[#1B2437] outline-none hover:border-[#E1E6EE] focus:border-[#2A77A6] focus:bg-white focus:ring-2 focus:ring-[#2A77A6]/15";

type Tab = "airports" | "airlines";

export default function Airports() {
  const [tab, setTab] = useState<Tab>("airports");
  const [ports, setPorts] = useState<AirportRow[]>(() => airportRows());
  const [lines, setLines] = useState<AirlineRow[]>(() => airlineRows());
  const [query, setQuery] = useState("");
  const [dirty, setDirty] = useState(false);
  const [msg, setMsg] = useState("");

  useEffect(() => {
    if (!msg) return;
    const t = setTimeout(() => setMsg(""), 2400);
    return () => clearTimeout(t);
  }, [msg]);

  const needle = query.trim().toLowerCase();
  const portIdx = useMemo(
    () => ports.map((r, i) => [r, i] as const).filter(([r]) => !needle || r.code.toLowerCase().includes(needle) || r.city.toLowerCase().includes(needle)),
    [ports, needle],
  );
  const lineIdx = useMemo(
    () => lines.map((r, i) => [r, i] as const).filter(([r]) => !needle || r.code.toLowerCase().includes(needle) || r.name.toLowerCase().includes(needle)),
    [lines, needle],
  );

  const codeLen = tab === "airports" ? 3 : 2;
  const rows: { code: string }[] = tab === "airports" ? ports : lines;
  const counts = rows.reduce<Record<string, number>>((m, r) => ((m[r.code.toUpperCase()] = (m[r.code.toUpperCase()] ?? 0) + 1), m), {});
  const bad = rows.filter((r) => r.code.trim().length !== codeLen || counts[r.code.toUpperCase()] > 1).length;

  const updPort = (i: number, patch: Partial<AirportRow>) => {
    setPorts((p) => p.map((r, k) => (k === i ? { ...r, ...patch } : r)));
    setDirty(true);
  };
  const updLine = (i: number, patch: Partial<AirlineRow>) => {
    setLines((p) => p.map((r, k) => (k === i ? { ...r, ...patch } : r)));
    setDirty(true);
  };

  function add() {
    setQuery("");
    if (tab === "airports") setPorts((p) => [{ code: "", city: "", tz: 0 }, ...p]);
    else setLines((p) => [{ code: "", name: "" }, ...p]);
    setDirty(true);
    setTimeout(() => document.querySelector<HTMLInputElement>("[data-first-code]")?.focus(), 30);
  }
  function save() {
    saveAirports(ports);
    saveAirlines(lines);
    setPorts(airportRows());
    setLines(airlineRows());
    setDirty(false);
    setMsg("Saved. New quotes and GDS imports use these codes.");
  }
  function reset() {
    const what = tab === "airports" ? "airport" : "airline";
    if (!window.confirm(`Reset the ${what} list to the built-in defaults? Your ${what} edits are removed.`)) return;
    if (tab === "airports") {
      resetAirports();
      setPorts(airportRows());
    } else {
      resetAirlines();
      setLines(airlineRows());
    }
    setMsg("Defaults restored.");
  }

  const tabBtn = (t: Tab, label: string, n: number) => (
    <button
      onClick={() => setTab(t)}
      className={`rounded-lg px-4 py-1.5 text-[13px] font-semibold transition ${tab === t ? "text-white shadow" : "text-[#3B4456]"}`}
      style={tab === t ? { background: PRIMARY_BG } : undefined}
    >
      {label} <span className={`ml-1 text-[11px] ${tab === t ? "text-white/75" : "text-[#9AA1AE]"}`}>{n}</span>
    </button>
  );

  return (
    <div className="min-h-screen pb-20" style={{ background: APP_BG, fontFamily: APP_FONT }}>
      <Nav />
      <div className="mx-auto max-w-[1180px] space-y-5 px-5 pt-4">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-[26px] font-bold leading-none tracking-tight text-[#1B2437]">Airport & Airline Codes</h1>
            <p className="mt-2 text-[13px] text-[#7A8294]">
              Used to fill city names, airline names and time zones when you import a GDS itinerary or type a code. Saved in this browser.
            </p>
          </div>
          <div className="flex items-center gap-2">
            {msg && <span className="text-[12.5px] font-semibold text-[#2F8F5B]">{msg}</span>}
            {dirty && !msg && <span className="text-[12.5px] font-semibold text-[#9A5B00]">Unsaved changes</span>}
            <button className={btnGhost} onClick={reset}><RotateCcw size={14} />Reset to defaults</button>
            <button className={btnPrimary} style={{ background: PRIMARY_BG }} onClick={save}><Save size={15} />Save codes</button>
          </div>
        </div>

        <div className="rounded-2xl border border-[#E1E6EE] bg-white shadow-[0_1px_2px_rgba(20,40,80,0.04)]">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EEF1F5] p-4">
            <div className="flex rounded-xl bg-[#EEF2F6] p-1">
              {tabBtn("airports", "Airports", ports.length)}
              {tabBtn("airlines", "Airlines", lines.length)}
            </div>
            <div className="flex items-center gap-2">
              <div className="flex h-9 items-center gap-2 rounded-lg border border-[#D9DFE8] bg-white px-3">
                <Search size={14} className="text-[#9AA1AE]" />
                <input
                  aria-label="Search codes"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={tab === "airports" ? "Search code or city" : "Search code or airline"}
                  className="w-48 text-[13px] outline-none placeholder:text-[#A3AAB8]"
                />
              </div>
              <button className={btnGhost} onClick={add}><Plus size={14} />{tab === "airports" ? "Add airport" : "Add airline"}</button>
            </div>
          </div>

          {bad > 0 && (
            <div className="mx-4 mt-4 rounded-lg bg-[#FFF8EC] px-3 py-2 text-[12px] text-[#7A4A08]">
              {bad} row{bad > 1 ? "s have" : " has"} a code that is not {codeLen} letters or is a duplicate. Those rows are skipped on save.
            </div>
          )}

          <div className="overflow-x-auto p-4">
            {tab === "airports" ? (
              <table className="w-full text-left">
                <thead>
                  <tr className="text-[10.5px] font-semibold uppercase tracking-[0.1em] text-[#7A8294]">
                    <th className="w-28 px-2 pb-2">Code</th>
                    <th className="px-2 pb-2">City / airport name</th>
                    <th className="w-40 px-2 pb-2">UTC offset (hours)</th>
                    <th className="w-12 px-2 pb-2"><span className="sr-only">Remove</span></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F0F3F7]">
                  {portIdx.map(([r, i], n) => {
                    const invalid = r.code.trim().length !== 3 || counts[r.code.toUpperCase()] > 1;
                    return (
                      <tr key={i}>
                        <td className="px-1 py-1">
                          <input
                            aria-label="Airport code"
                            data-first-code={n === 0 ? "" : undefined}
                            className={`${cell} font-semibold uppercase ${invalid ? "border-[#E8B4AC] bg-[#FDF3F1]" : ""}`}
                            style={{ fontFamily: MONO }}
                            value={r.code}
                            maxLength={3}
                            placeholder="ABC"
                            onChange={(e) => updPort(i, { code: e.target.value.toUpperCase().replace(/[^A-Z]/g, "") })}
                          />
                        </td>
                        <td className="px-1 py-1">
                          <input aria-label="City" className={cell} value={r.city} placeholder="City name" onChange={(e) => updPort(i, { city: e.target.value })} />
                        </td>
                        <td className="px-1 py-1">
                          <input
                            aria-label="UTC offset"
                            className={cell}
                            style={{ fontFamily: MONO }}
                            type="number"
                            step="0.25"
                            min={-12}
                            max={14}
                            value={Number.isFinite(r.tz) ? r.tz : 0}
                            onChange={(e) => updPort(i, { tz: Number(e.target.value) })}
                          />
                        </td>
                        <td className="px-1 py-1 text-center">
                          <button
                            aria-label={`Remove ${r.code || "row"}`}
                            className="rounded p-1.5 text-[#9AA1AE] hover:bg-[#FBECEA] hover:text-[#C0392B]"
                            onClick={() => { setPorts((p) => p.filter((_, k) => k !== i)); setDirty(true); }}
                          >
                            <Trash2 size={14} />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            ) : (
              <table className="w-full text-left">
                <thead>
                  <tr className="text-[10.5px] font-semibold uppercase tracking-[0.1em] text-[#7A8294]">
                    <th className="w-28 px-2 pb-2">Code</th>
                    <th className="px-2 pb-2">Airline name</th>
                    <th className="w-12 px-2 pb-2"><span className="sr-only">Remove</span></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F0F3F7]">
                  {lineIdx.map(([r, i], n) => {
                    const invalid = r.code.trim().length !== 2 || counts[r.code.toUpperCase()] > 1;
                    return (
                      <tr key={i}>
                        <td className="px-1 py-1">
                          <input
                            aria-label="Airline code"
                            data-first-code={n === 0 ? "" : undefined}
                            className={`${cell} font-semibold uppercase ${invalid ? "border-[#E8B4AC] bg-[#FDF3F1]" : ""}`}
                            style={{ fontFamily: MONO }}
                            value={r.code}
                            maxLength={2}
                            placeholder="XX"
                            onChange={(e) => updLine(i, { code: e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "") })}
                          />
                        </td>
                        <td className="px-1 py-1">
                          <input aria-label="Airline name" className={cell} value={r.name} placeholder="Airline name" onChange={(e) => updLine(i, { name: e.target.value })} />
                        </td>
                        <td className="px-1 py-1 text-center">
                          <button
                            aria-label={`Remove ${r.code || "row"}`}
                            className="rounded p-1.5 text-[#9AA1AE] hover:bg-[#FBECEA] hover:text-[#C0392B]"
                            onClick={() => { setLines((p) => p.filter((_, k) => k !== i)); setDirty(true); }}
                          >
                            <Trash2 size={14} />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
            {(tab === "airports" ? portIdx : lineIdx).length === 0 && (
              <div className="py-10 text-center text-[13px] text-[#9AA1AE]">No codes match “{query}”.</div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
