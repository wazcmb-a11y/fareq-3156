import { createElement, useState } from "react";
import { VisaSheets } from "../components/visa-sheets";
import { renderSheetsToPdf, safeFileName, saveBlob } from "./pdf";
import type { VisaQuote } from "./visa";

export function visaPdfName(q: VisaQuote) {
  return safeFileName([q.quoteNo || "VQ-TBC", q.preparedFor, "Visa_Quotation"]);
}

/** Builds the vector A4 PDF for a visa, hotel and tour quotation from the preview layout. */
export function buildVisaPdf(q: VisaQuote) {
  return renderSheetsToPdf(createElement(VisaSheets, { q }), {
    title: `Visa Quotation ${q.quoteNo || "VQ-TBC"}${q.preparedFor ? ` · ${q.preparedFor}` : ""}`,
    subject: "Visa, hotel and tour quotation",
    fileName: visaPdfName(q),
  });
}

export function useVisaPdfDownload() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function run(q: VisaQuote) {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      saveBlob(await buildVisaPdf(q), visaPdfName(q));
    } catch (e) {
      console.error(e);
      setError("PDF could not be created. Please try again.");
    } finally {
      setBusy(false);
    }
  }
  return { busy, error, run };
}
