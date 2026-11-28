import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { authClient } from "../lib/auth";
import { loadQuotes, saveQuote, deleteQuote, type Quote } from "../lib/quote";
import { loadVisaQuotes, saveVisaQuote, deleteVisaQuote, type VisaQuote } from "../lib/visa";
import type { Snapshot } from "../lib/quote-schema";
import { quoteDeleteOptions, quoteImportOptions, quoteListOptions, quoteSaveOptions } from "../queries/synced-quotes";
import { btnGhost } from "./form";

const Books = createContext<ReturnType<typeof useBooksState> | null>(null);
const finishSignIn = authClient.managedAuth.handleRedirect().catch(() => undefined);

export function useQuoteBooks() {
  const value = useContext(Books);
  if (!value) throw new Error("Quotation workspace missing");
  return value;
}

function useBooksState() {
  const session = authClient.useSession();
  const [ready, setReady] = useState(false);
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    let active = true;
    void finishSignIn.then(() => { if (active) setReady(true); });
    return () => { active = false; };
  }, []);
  const user = session.data?.user;
  const account = user?.id ?? "";
  const qc = useQueryClient();
  const options = quoteListOptions(account);
  const cloud = useQuery(options);
  const save = useMutation(quoteSaveOptions).mutateAsync;
  const remove = useMutation(quoteDeleteOptions).mutateAsync;
  const importOne = useMutation(quoteImportOptions).mutateAsync;
  const items = cloud.data ?? [];
  const fares = account ? items.flatMap((x) => x.kind === "fare" ? [x.q] : []) : loadQuotes();
  const visas = account ? items.flatMap((x) => x.kind === "visa" ? [x.q] : []) : loadVisaQuotes();
  const changed = () => setRevision((n) => n + 1);
  const same = (a: Snapshot, b: Snapshot) => a.kind === b.kind && a.q.id === b.q.id;
  const refresh = () => qc.invalidateQueries({ queryKey: options.queryKey, exact: true });
  async function saveItem(item: Snapshot): Promise<Snapshot> {
    if (!account) {
      const saved = item.kind === "fare" ? { kind: item.kind, q: saveQuote(item.q) } : { kind: item.kind, q: saveVisaQuote(item.q) };
      changed();
      return saved;
    }
    await qc.cancelQueries({ queryKey: options.queryKey, exact: true });
    const saved = await save({ account, item });
    qc.setQueryData<Snapshot[]>(options.queryKey, (list = []) => [saved, ...list.filter((x) => !same(x, saved))]);
    void refresh();
    return saved;
  }
  async function removeItem(kind: Snapshot["kind"], id: string) {
    if (!account) {
      if (kind === "fare") deleteQuote(id); else deleteVisaQuote(id);
      changed();
      return;
    }
    await qc.cancelQueries({ queryKey: options.queryKey, exact: true });
    await remove({ account, kind, id });
    qc.setQueryData<Snapshot[]>(options.queryKey, (list = []) => list.filter((x) => x.kind !== kind || x.q.id !== id));
    void refresh();
  }
  const local: Snapshot[] = account ? [...loadQuotes().map((q) => ({ kind: "fare" as const, q })), ...loadVisaQuotes().map((q) => ({ kind: "visa" as const, q }))] : [];
  const importKey = `fq.imported.v1.${account}`;
  const already = new Set<string>();
  try { for (const id of JSON.parse(localStorage.getItem(importKey) ?? "[]") as string[]) already.add(id); } catch { /* browser storage may be unavailable */ }
  const keyOf = (x: Snapshot) => `${x.kind}:${x.q.id}`;
  const pending = local.filter((x) => x.q.id && !already.has(keyOf(x)));
  async function importLocal() {
    let added = 0;
    try {
      for (const item of pending) {
        if (await importOne({ account, item })) added++;
        already.add(keyOf(item));
        try { localStorage.setItem(importKey, JSON.stringify([...already])); } catch { /* server still deduplicates */ }
      }
      return added;
    } finally {
      changed();
      await refresh();
    }
  }
  return {
    user, revision, fares, visas, pending: pending.length, importLocal,
    sessionLoading: !ready || (session.isPending && !user),
    loading: !!account && cloud.isPending, failed: !!account && cloud.isError && !cloud.data,
    refresh,
    saveFare: async (q: Quote) => (await saveItem({ kind: "fare", q })).q as Quote,
    saveVisa: async (q: VisaQuote) => (await saveItem({ kind: "visa", q })).q as VisaQuote,
    removeItem,
  };
}

export function QuoteBooksProvider({ children }: { children: ReactNode }) {
  const state = useBooksState();
  return <Books.Provider value={state}>{children}</Books.Provider>;
}

export function WorkspaceGate({ children }: { children: ReactNode }) {
  const books = useQuoteBooks();
  if (books.sessionLoading || books.loading) return <output className="block p-10 text-center text-sm">Loading quotations…</output>;
  if (books.failed) return <main className="p-10 text-center text-sm" role="alert">Couldn’t load saved quotations. <button className={btnGhost} onClick={() => void books.refresh()}>Try again</button></main>;
  return <div key={books.user?.id ?? "browser"}>{children}</div>;
}
