/**
 * Vector PDF export for quotation sheets.
 *
 * The sheets are laid out by the browser exactly as they appear in the preview, then every box,
 * border, gradient and word is re-drawn into an A4 jsPDF document at the same position. Text stays
 * real text (selectable, searchable) set in the same bundled fonts, which jsPDF embeds as subsets.
 */
import type { GState as GStateT, jsPDF as JsPDF } from "jspdf";
import type { ReactElement } from "react";
import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";

const A4_W = 595.28;
const A4_H = 841.89;

type FontKey = "P300" | "P400" | "P500" | "P600" | "M400" | "M500" | "M600" | "M700" | "SYM";
const FONT_FILES: Record<FontKey, string> = {
  P300: "Poppins-Light.ttf",
  P400: "Poppins-Regular.ttf",
  P500: "Poppins-Medium.ttf",
  P600: "Poppins-SemiBold.ttf",
  M400: "JetBrainsMono-Regular.ttf",
  M500: "JetBrainsMono-Medium.ttf",
  M600: "JetBrainsMono-SemiBold.ttf",
  M700: "JetBrainsMono-Bold.ttf",
  SYM: "QuoteSymbols.ttf",
};
/** PDF font names carry a subset tag (the embedded programs only hold the glyphs used). */
const PDF_NAME: Record<FontKey, string> = {
  P300: "AQPLGT+Poppins-Light",
  P400: "AQPREG+Poppins-Regular",
  P500: "AQPMED+Poppins-Medium",
  P600: "AQPSEM+Poppins-SemiBold",
  M400: "AQMREG+JetBrainsMono-Regular",
  M500: "AQMMED+JetBrainsMono-Medium",
  M600: "AQMSEM+JetBrainsMono-SemiBold",
  M700: "AQMBLD+JetBrainsMono-Bold",
  SYM: "AQSYMB+DejaVuSans",
};
/** CSS faces to wait for before measuring, so layout uses the bundled fonts and not a fallback. */
const CSS_FACES = [
  '300 10px "Quote Poppins"',
  '400 10px "Quote Poppins"',
  '500 10px "Quote Poppins"',
  '600 10px "Quote Poppins"',
  '400 10px "Quote Mono"',
  '500 10px "Quote Mono"',
  '600 10px "Quote Mono"',
  '700 10px "Quote Mono"',
  '400 10px "Quote Symbols"',
];
const SYMBOL_CHARS = /[✈]/;

let fontData: Promise<Record<FontKey, string>> | null = null;

function toBase64(buf: ArrayBuffer): string {
  const bytes = new Uint8Array(buf);
  let bin = "";
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin);
}

function loadFontData() {
  fontData ??= Promise.all(
    (Object.keys(FONT_FILES) as FontKey[]).map(async (k) => {
      const res = await fetch(`/fonts/${FONT_FILES[k]}`);
      if (!res.ok) throw new Error(`Could not load font ${FONT_FILES[k]}`);
      return [k, toBase64(await res.arrayBuffer())] as const;
    }),
  ).then((pairs) => Object.fromEntries(pairs) as Record<FontKey, string>);
  fontData.catch(() => (fontData = null));
  return fontData;
}

/* ---------- colours ---------- */

type RGBA = [number, number, number, number];
const colorCache = new Map<string, RGBA | null>();
let colorCtx: CanvasRenderingContext2D | null = null;

/** Resolves any CSS colour (rgb, oklab, color-mix…) to sRGB + alpha by painting one pixel. */
function parseColor(css: string): RGBA | null {
  if (!css || css === "transparent" || css === "none") return null;
  const hit = colorCache.get(css);
  if (hit !== undefined) return hit;
  let out: RGBA | null = null;
  const m = css.match(/^rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:\s*[,/]\s*([\d.]+%?))?\s*\)$/);
  if (m) {
    const a = m[4] === undefined ? 1 : m[4].endsWith("%") ? parseFloat(m[4]) / 100 : parseFloat(m[4]);
    out = [+m[1], +m[2], +m[3], a];
  } else {
    if (!colorCtx) {
      const c = document.createElement("canvas");
      c.width = c.height = 1;
      colorCtx = c.getContext("2d", { willReadFrequently: true });
    }
    if (colorCtx) {
      colorCtx.clearRect(0, 0, 1, 1);
      colorCtx.fillStyle = "#000";
      colorCtx.fillStyle = css;
      colorCtx.fillRect(0, 0, 1, 1);
      const d = colorCtx.getImageData(0, 0, 1, 1).data;
      out = [d[0], d[1], d[2], d[3] / 255];
    }
  }
  if (out && out[3] <= 0.003) out = null;
  colorCache.set(css, out);
  return out;
}

/* ---------- gradients ---------- */

type Stop = { offset: number; color: [number, number, number] };

function splitTopLevel(s: string): string[] {
  const parts: string[] = [];
  let depth = 0;
  let cur = "";
  for (const ch of s) {
    if (ch === "(") depth++;
    if (ch === ")") depth--;
    if (ch === "," && depth === 0) {
      parts.push(cur.trim());
      cur = "";
    } else cur += ch;
  }
  if (cur.trim()) parts.push(cur.trim());
  return parts;
}

/** Parses the computed `linear-gradient(...)` the sheets use (angle in deg, colour stops in %). */
function parseLinearGradient(bg: string): { angle: number; stops: Stop[] } | null {
  const m = bg.match(/^linear-gradient\((.*)\)$/);
  if (!m) return null;
  const parts = splitTopLevel(m[1]);
  let angle = 180;
  if (/^-?[\d.]+deg$/.test(parts[0])) angle = parseFloat(parts.shift() as string);
  else if (parts[0].startsWith("to ")) {
    const dir = parts.shift() as string;
    angle = dir.includes("right") ? 90 : dir.includes("left") ? 270 : dir.includes("top") ? 0 : 180;
  }
  const stops: Stop[] = [];
  parts.forEach((p, i) => {
    const pm = p.match(/^(.*?)\s+(-?[\d.]+)%$/);
    const c = parseColor(pm ? pm[1] : p);
    if (!c) return;
    const offset = pm ? parseFloat(pm[2]) / 100 : parts.length > 1 ? i / (parts.length - 1) : 0;
    stops.push({ offset: Math.min(1, Math.max(0, offset)), color: [c[0], c[1], c[2]] });
  });
  return stops.length >= 2 ? { angle, stops } : null;
}

/* ---------- drawing ---------- */

type Box = { x: number; y: number; w: number; h: number };

function px(v: string) {
  const n = parseFloat(v);
  return Number.isFinite(n) ? n : 0;
}

function pdfFontFor(fontFamily: string, weight: number, ch?: string): FontKey {
  if (ch && SYMBOL_CHARS.test(ch)) return "SYM";
  if (/Quote Mono/i.test(fontFamily)) return weight >= 700 ? "M700" : weight >= 600 ? "M600" : weight >= 500 ? "M500" : "M400";
  return weight >= 600 ? "P600" : weight >= 500 ? "P500" : weight >= 400 ? "P400" : "P300";
}

class SheetPainter {
  private gstates = new Map<string, GStateT>();
  private baselineCache = new Map<string, number>();
  private patternId = 0;

  constructor(
    private mod: typeof import("jspdf"),
    private doc: JsPDF,
    private probeHost: HTMLElement,
    private k: number,
    private originX: number,
    private originY: number,
    private icons: Map<Element, string> = new Map(),
  ) {}

  /** Inline SVG icons, pre-rendered to high-resolution PNG by `rasterizeIcons`. */
  private icon(el: Element) {
    const url = this.icons.get(el);
    if (!url) return;
    const r = el.getBoundingClientRect();
    if (r.width <= 0 || r.height <= 0) return;
    this.doc.addImage(url, "PNG", this.X(r.left), this.Y(r.top), r.width * this.k, r.height * this.k, undefined, "FAST");
  }

  private X(v: number) {
    return (v - this.originX) * this.k;
  }
  private Y(v: number) {
    return (v - this.originY) * this.k;
  }

  private alpha(a: number, stroke = false) {
    const key = `${stroke ? "s" : "f"}${a.toFixed(3)}`;
    let gs = this.gstates.get(key);
    if (!gs) {
      gs = new this.mod.GState(stroke ? { "stroke-opacity": a } : { opacity: a });
      this.gstates.set(key, gs);
    }
    this.doc.setGState(gs);
  }
  private resetAlpha() {
    this.alpha(1);
    this.alpha(1, true);
  }

  private fillShape(b: Box, r: number, c: RGBA) {
    const d = this.doc;
    d.setFillColor(c[0], c[1], c[2]);
    if (c[3] < 1) this.alpha(c[3]);
    if (r > 0.05) d.roundedRect(b.x, b.y, b.w, b.h, r, r, "F");
    else d.rect(b.x, b.y, b.w, b.h, "F");
    if (c[3] < 1) this.resetAlpha();
  }

  private gradient(b: Box, r: number, g: { angle: number; stops: Stop[] }) {
    const d = this.doc;
    const rad = (g.angle * Math.PI) / 180;
    const dx = Math.sin(rad);
    const dy = -Math.cos(rad);
    // CSS gradient line length for this angle, centred on the box.
    const len = Math.abs(b.w * dx) + Math.abs(b.h * dy);
    const cx = b.x + b.w / 2;
    const cy = b.y + b.h / 2;
    const coords = [cx - (dx * len) / 2, cy - (dy * len) / 2, cx + (dx * len) / 2, cy + (dy * len) / 2];
    const key = `grad${this.patternId++}`;
    d.advancedAPI((a) => {
      a.addShadingPattern(key, new this.mod.ShadingPattern("axial", coords, g.stops));
      if (r > 0.05) a.roundedRect(b.x, b.y, b.w, b.h, r, r, null);
      else a.rect(b.x, b.y, b.w, b.h, null);
      a.fill({ key, matrix: a.unitMatrix });
    });
  }

  private box(el: Element, cs: CSSStyleDeclaration) {
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const k = this.k;
    const b: Box = { x: this.X(rect.left), y: this.Y(rect.top), w: rect.width * k, h: rect.height * k };
    const r = Math.min(px(cs.borderTopLeftRadius) * k, b.w / 2, b.h / 2);

    const bg = parseColor(cs.backgroundColor);
    if (bg) this.fillShape(b, r, bg);
    if (cs.backgroundImage && cs.backgroundImage !== "none") {
      const g = parseLinearGradient(cs.backgroundImage);
      if (g) this.gradient(b, r, g);
    }

    const sides = (["Top", "Right", "Bottom", "Left"] as const).map((s) => {
      const style = cs.getPropertyValue(`border-${s.toLowerCase()}-style`);
      const w = style === "none" || style === "hidden" ? 0 : px(cs.getPropertyValue(`border-${s.toLowerCase()}-width`));
      return { w, style, color: parseColor(cs.getPropertyValue(`border-${s.toLowerCase()}-color`)) };
    });
    if (!sides.some((s) => s.w > 0 && s.color)) return;
    const d = this.doc;
    const isRow = cs.display === "table-row";
    const uniform = sides.every((s) => s.w === sides[0].w && s.style === sides[0].style && s.color && sides[0].color && s.color.join() === sides[0].color.join());
    if (uniform && !isRow) {
      const s = sides[0];
      const c = s.color as RGBA;
      const lw = s.w * k;
      d.setDrawColor(c[0], c[1], c[2]);
      d.setLineWidth(lw);
      if (c[3] < 1) this.alpha(c[3], true);
      if (s.style === "dashed") d.setLineDashPattern([lw * 3, lw * 3], 0);
      else if (s.style === "dotted") d.setLineDashPattern([lw, lw], 0);
      const ir = Math.max(0, r - lw / 2);
      const ib = { x: b.x + lw / 2, y: b.y + lw / 2, w: b.w - lw, h: b.h - lw };
      if (ir > 0.05) d.roundedRect(ib.x, ib.y, ib.w, ib.h, ir, ir, "S");
      else d.rect(ib.x, ib.y, ib.w, ib.h, "S");
      if (s.style !== "solid") d.setLineDashPattern([], 0);
      if (c[3] < 1) this.resetAlpha();
      return;
    }
    // Per-side borders (only used on square boxes: dividers, table rows, underlines).
    sides.forEach((s, i) => {
      if (!(s.w > 0) || !s.color) return;
      const w = s.w * k;
      // Collapsed table borders sit centred on the row edge.
      const off = isRow ? w / 2 : 0;
      const strip: Box =
        i === 0 ? { x: b.x, y: b.y - off, w: b.w, h: w }
        : i === 1 ? { x: b.x + b.w - w + off, y: b.y, w, h: b.h }
        : i === 2 ? { x: b.x, y: b.y + b.h - w + off, w: b.w, h: w }
        : { x: b.x - off, y: b.y, w, h: b.h };
      this.fillShape(strip, 0, s.color);
    });
  }

  /** Distance from the top of a word span's box to its alphabetic baseline, in CSS px. */
  private baselineOffset(cs: CSSStyleDeclaration, fontFamily: string): number {
    const key = `${fontFamily}|${cs.fontWeight}|${cs.fontSize}`;
    const hit = this.baselineCache.get(key);
    if (hit !== undefined) return hit;
    const line = document.createElement("div");
    line.style.cssText = "position:absolute;left:0;top:0;white-space:pre;line-height:normal;";
    const word = document.createElement("span");
    word.style.cssText = `font-family:${fontFamily};font-weight:${cs.fontWeight};font-size:${cs.fontSize};font-kerning:none;`;
    word.textContent = "Hxg";
    const mark = document.createElement("span");
    mark.style.cssText = "display:inline-block;width:0;height:0;vertical-align:baseline;";
    line.append(word, mark);
    this.probeHost.append(line);
    const off = mark.getBoundingClientRect().top - word.getBoundingClientRect().top;
    line.remove();
    this.baselineCache.set(key, off);
    return off;
  }

  private drawToken(str: string, rect: DOMRect, cs: CSSStyleDeclaration, color: RGBA, trailingSpace = false) {
    const d = this.doc;
    const weight = parseInt(cs.fontWeight, 10) || 400;
    const fontKey = pdfFontFor(cs.fontFamily, weight, str);
    const family = fontKey === "SYM" ? "'Quote Symbols'" : cs.fontFamily;
    const sizePt = px(cs.fontSize) * this.k;
    d.setFont(PDF_NAME[fontKey], "normal");
    d.setFontSize(sizePt);
    if (cs.textTransform === "uppercase") str = str.toUpperCase();
    else if (cs.textTransform === "lowercase") str = str.toLowerCase();
    const n = [...str].length;
    // Match the browser's advance for the whole word (this also carries letter-spacing).
    const natural = d.getTextWidth(str);
    const target = rect.width * this.k;
    const declared = (px(cs.letterSpacing) || 0) * this.k;
    let cspace = n > 0 ? (target - natural) / n : 0;
    if (!Number.isFinite(cspace) || Math.abs(cspace - declared) > sizePt * 0.08) cspace = declared;
    const baseline = rect.top + this.baselineOffset(cs, family);
    if (color[3] < 1) this.alpha(color[3]);
    d.setTextColor(color[0], color[1], color[2]);
    // A trailing (invisible) space keeps words separated when text is copied out of the PDF.
    d.text(trailingSpace ? `${str} ` : str, this.X(rect.left), this.Y(baseline), {
      baseline: "alphabetic",
      charSpace: Math.abs(cspace) < 0.0005 ? 0.0001 : cspace,
    });
    if (color[3] < 1) this.resetAlpha();
  }

  /** A word span made by `splitWords`. */
  private word(span: HTMLElement) {
    const text = span.textContent ?? "";
    const cs = getComputedStyle(span);
    if (cs.visibility === "hidden") return;
    const color = parseColor(cs.color);
    if (!color) return;
    const rects = [...span.getClientRects()].filter((r) => r.width > 0);
    const next = span.nextSibling;
    const trailing = !!next && next.nodeType === Node.TEXT_NODE && /^\s/.test((next as Text).data);
    if (rects.length === 1) {
      this.drawToken(text, rects[0], cs, color, trailing);
      return;
    }
    // Word broken across lines: place every character on its own.
    const node = span.firstChild;
    if (!node || node.nodeType !== Node.TEXT_NODE) return;
    const range = document.createRange();
    let i = 0;
    for (const ch of text) {
      range.setStart(node, i);
      range.setEnd(node, i + ch.length);
      const r = [...range.getClientRects()].find((x) => x.width > 0);
      if (r) this.drawToken(ch, r, cs, color);
      i += ch.length;
    }
  }

  paint(root: Element) {
    const walk = (el: Element) => {
      if (el instanceof SVGSVGElement) {
        this.icon(el);
        return;
      }
      if (el instanceof HTMLElement && el.dataset.pdfWord !== undefined) {
        this.word(el);
        return;
      }
      const cs = getComputedStyle(el);
      if (cs.display === "none" || cs.visibility === "hidden") return;
      this.box(el, cs);
      for (const child of el.children) walk(child);
    };
    walk(root);
  }
}

/**
 * Wraps every word of the (offscreen copy of the) sheet in its own inline span. Spans report
 * sub-pixel boxes in every engine (WebKit snaps text Range rects to whole pixels), and with
 * kerning and ligatures off this does not move a single glyph.
 */
function splitWords(root: Element) {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const nodes: Text[] = [];
  for (let n = walker.nextNode(); n; n = walker.nextNode()) if ((n as Text).data.trim()) nodes.push(n as Text);
  for (const node of nodes) {
    const parent = node.parentElement;
    if (!parent) continue;
    const frag = document.createDocumentFragment();
    for (const m of node.data.matchAll(/\s+|[✈]|[^\s✈]+/g)) {
      if (/^\s/.test(m[0])) frag.append(m[0]);
      else {
        const span = document.createElement("span");
        span.dataset.pdfWord = "";
        span.textContent = m[0];
        frag.append(span);
      }
    }
    // Text directly inside a flex/grid box is one anonymous item; keep it as one item.
    const display = getComputedStyle(parent).display;
    if (/flex|grid/.test(display)) {
      const holder = document.createElement("span");
      holder.append(frag);
      node.replaceWith(holder);
    } else node.replaceWith(frag);
  }
}

/** Renders every inline SVG (lucide icons) in the sheets to a PNG at 8x its laid-out size,
 *  with `currentColor` resolved, so the painter can place it as an image. */
async function rasterizeIcons(sheets: Element[]): Promise<Map<Element, string>> {
  const out = new Map<Element, string>();
  const cache = new Map<string, Promise<string | null>>();
  const SCALE = 8;
  const jobs = sheets.flatMap((sheet) =>
    [...sheet.querySelectorAll("svg")].map(async (svg) => {
      const r = svg.getBoundingClientRect();
      const cs = getComputedStyle(svg);
      if (r.width <= 0 || r.height <= 0 || cs.display === "none" || cs.visibility === "hidden") return;
      const clone = svg.cloneNode(true) as SVGSVGElement;
      clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
      clone.setAttribute("width", String(r.width * SCALE));
      clone.setAttribute("height", String(r.height * SCALE));
      clone.removeAttribute("class");
      clone.style.color = cs.color;
      const markup = new XMLSerializer().serializeToString(clone).replace(/currentColor/g, cs.color);
      let job = cache.get(markup);
      if (!job) {
        job = new Promise<string | null>((resolve) => {
          const img = new Image();
          img.onload = () => {
            const c = document.createElement("canvas");
            c.width = Math.ceil(r.width * SCALE);
            c.height = Math.ceil(r.height * SCALE);
            const ctx = c.getContext("2d");
            if (!ctx) return resolve(null);
            ctx.drawImage(img, 0, 0, c.width, c.height);
            resolve(c.toDataURL("image/png"));
          };
          img.onerror = () => resolve(null);
          img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(markup)}`;
        });
        cache.set(markup, job);
      }
      const url = await job;
      if (url) out.set(svg, url);
    }),
  );
  await Promise.all(jobs);
  return out;
}

const nextFrame = () => new Promise<void>((r) => requestAnimationFrame(() => r()));

export class PdfLayoutError extends Error {}

export type PdfMeta = { title: string; subject?: string; fileName: string };

/**
 * Lays out `content` (which must render one or more `.sheet` elements) offscreen and returns
 * an A4 vector PDF with one page per sheet.
 */
export async function renderSheetsToPdf(content: ReactElement, meta: PdfMeta): Promise<Blob> {
  const [mod, fonts] = await Promise.all([import("jspdf"), loadFontData()]);
  const { jsPDF } = mod;

  const host = document.createElement("div");
  host.setAttribute("aria-hidden", "true");
  host.style.cssText = "position:absolute;left:-20000px;top:0;width:800px;pointer-events:none;zoom:1;transform:none;";
  document.body.append(host);
  const root = createRoot(host);
  try {
    // Load the faces first so the very first layout (and any measuring it does) uses them.
    await Promise.all(CSS_FACES.map((f) => document.fonts.load(f, "AZaz09✈")));
    await document.fonts.ready;
    flushSync(() => root.render(content));
    await nextFrame();
    await nextFrame();

    const sheets = [...host.querySelectorAll<HTMLElement>(".sheet")];
    if (!sheets.length) throw new Error("Nothing to export");
    sheets.forEach(splitWords);
    await nextFrame();
    for (const sheet of sheets) {
      const footer = sheet.querySelector("[data-fare-footer]");
      if (footer && footer.getBoundingClientRect().bottom > sheet.getBoundingClientRect().bottom - 14) {
        throw new PdfLayoutError("A fare section exceeds the printable area. Shorten unusually long entries before downloading.");
      }
    }
    const icons = await rasterizeIcons(sheets);

    const doc = new jsPDF({ unit: "pt", format: "a4", orientation: "portrait", compress: true, putOnlyUsedFonts: true, floatPrecision: 3 });
    (Object.keys(FONT_FILES) as FontKey[]).forEach((k) => {
      doc.addFileToVFS(FONT_FILES[k], fonts[k]);
      doc.addFont(FONT_FILES[k], PDF_NAME[k], "normal", 400, "Identity-H");
    });
    doc.setDocumentProperties({ title: meta.title, subject: meta.subject ?? "", author: "Aeronaut Travels", creator: "Aeronaut Travels" });
    doc.setLineCap("butt");
    doc.setLineJoin("miter");

    sheets.forEach((sheet, i) => {
      if (i > 0) doc.addPage("a4", "portrait");
      const r = sheet.getBoundingClientRect();
      const k = A4_W / r.width;
      const painter = new SheetPainter(mod, doc, host, k, r.left, r.top, icons);
      // Page background (the sheet itself) also covers the hairline A4 remainder at the bottom.
      doc.setFillColor(255, 255, 255);
      doc.rect(0, 0, A4_W, A4_H, "F");
      painter.paint(sheet);
    });
    return doc.output("blob");
  } finally {
    root.unmount();
    host.remove();
  }
}

export function safeFileName(parts: string[]): string {
  return (
    parts
      .map((p) => p.trim())
      .filter(Boolean)
      .join("_")
      .replace(/[\\/:*?"<>|]+/g, "")
      .replace(/\s+/g, "_")
      .replace(/_+/g, "_")
      .slice(0, 120) || "Fare_Quotation"
  ) + ".pdf";
}

/** Saves a blob through a temporary link; works on desktop browsers, Android and iOS 13+. */
export function saveBlob(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  a.rel = "noopener";
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
