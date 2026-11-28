import type { Quote } from "./quote";
import { snapshot, type Snapshot } from "./quote-schema";
export type { Snapshot } from "./quote-schema";

const MAX_LINK = 12000;
const MAX_DATA = 384000;
const LINK_ERROR = "This quotation is too large for a share link. Download and send the PDF instead.";

function visibleFlight(q: Quote): Quote {
  return {
    ...q,
    contact: q.show.preparedFor ? q.contact : "",
    preparedFor: q.show.preparedFor ? q.preparedFor : "",
    handledBy: q.show.handledBy ? q.handledBy : "",
    greeting: q.show.greeting ? q.greeting : "",
    ticketing: q.ticketing.show ? q.ticketing : { show: false, deadline: "", pnr: "", carrier: "", remark: "", note: "" },
  };
}

export async function shareUrl(data: Snapshot) {
  const clean = data.kind === "fare" ? { ...data, q: visibleFlight(data.q) } : {
    ...data, q: { ...data.q, flight: visibleFlight({ ...data.q.flight, contact: "", preparedFor: "", handledBy: "", greeting: "" }) },
  };
  const json = JSON.stringify(snapshot.parse(clean));
  const blob = new Blob([json]);
  if (blob.size > MAX_DATA) throw new Error(LINK_ERROR);
  const bytes = new Uint8Array(await new Response(blob.stream().pipeThrough(new CompressionStream("gzip"))).arrayBuffer());
  const url = new URL("/share", window.location.origin);
  if (bytes.length > MAX_LINK) throw new Error(LINK_ERROR);
  url.hash = `v1.${btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "")}`;
  if (url.href.length > MAX_LINK) throw new Error(LINK_ERROR);
  return url.href;
}

export async function readShare(hash: string): Promise<Snapshot> {
  const token = hash.slice(4);
  if (!hash.startsWith("#v1.") || token.length > MAX_LINK || !/^[\w-]+$/.test(token)) throw new Error("Invalid quotation link");
  const raw = Uint8Array.from(atob(token.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
  const reader = new Blob([raw]).stream().pipeThrough(new DecompressionStream("gzip")).getReader();
  let length = 0;
  let text = "";
  const decoder = new TextDecoder();
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    length += value.length;
    if (length > MAX_DATA) {
      await reader.cancel();
      throw new Error("Quotation too large");
    }
    text += decoder.decode(value, { stream: true });
  }
  return snapshot.parse(JSON.parse(text + decoder.decode()));
}
