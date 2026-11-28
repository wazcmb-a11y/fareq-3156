import { useLayoutEffect, useRef, useState } from "react";

// Session storage is per tab. Changing tabs, following a link, or refreshing never
// commits an unfinished quotation to the ledger or replaces another tab's draft.
export function useQuoteDraft<T>(key: string, initial: () => T) {
  const [value, setValue] = useState<T>(() => {
    try {
      const draft = sessionStorage.getItem(key);
      if (draft) return JSON.parse(draft) as T;
    } catch { /* Fall back to the saved quote if storage is unavailable. */ }
    return initial();
  });
  const baseline = useRef(value);
  useLayoutEffect(() => {
    if (baseline.current === value) return;
    try { sessionStorage.setItem(key, JSON.stringify(value)); } catch { /* Editor keeps its in-memory state. */ }
  }, [key, value]);

  function acceptSaved(saved: T) {
    baseline.current = saved;
    try { sessionStorage.removeItem(key); } catch { /* Storage is optional. */ }
    setValue(saved);
  }
  return [value, setValue, acceptSaved] as const;
}
