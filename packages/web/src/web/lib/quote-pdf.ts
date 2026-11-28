import { useState } from "react";
import { createElement } from "react";
import { QuoteSheets } from "../components/quote-sheets";
import { PdfLayoutError, renderSheetsToPdf, safeFileName, saveBlob } from "./pdf";
import type { Quote } from "./quote";

export function quotePdfName(q: Quote) {
  return safeFileName([q.quoteNo || "FQ-TBC", q.preparedFor, "Fare_Quotation"]);
}

/** Builds the vector A4 PDF for a quote from the same sheet layout as the preview. */
export function buildQuotePdf(q: Quote) {
  return renderSheetsToPdf(createElement(QuoteSheets, { q }), {
    title: `Fare Quotation ${q.quoteNo || "FQ-TBC"}${q.preparedFor ? ` · ${q.preparedFor}` : ""}`,
    subject: "Fare quotation",
    fileName: quotePdfName(q),
  });
}

export async function downloadQuotePdf(q: Quote) {
  const blob = await buildQuotePdf(q);
  saveBlob(blob, quotePdfName(q));
}

/** Download state for PDF buttons: `busy` while generating, `error` if it failed. */
export function usePdfDownload() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function run(q: Quote) {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      await downloadQuotePdf(q);
    } catch (e) {
      if (e instanceof PdfLayoutError) setError(e.message);
      else {
        console.error(e);
        setError("PDF could not be created. Please try again.");
      }
    } finally {
      setBusy(false);
    }
  }
  return { busy, error, run };
}
