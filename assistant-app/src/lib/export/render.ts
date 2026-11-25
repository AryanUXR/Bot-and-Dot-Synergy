import "server-only";
import path from "node:path";
import { fromMarkdown } from "mdast-util-from-markdown";
import { gfm } from "micromark-extension-gfm";
import { gfmFromMarkdown } from "mdast-util-gfm";
import {
  BorderStyle, Document, HeadingLevel, Packer, Paragraph, ShadingType, Table, TableCell, TableRow, TextRun, WidthType,
} from "docx";
import PDFDocument from "pdfkit";
import writeExcelFile from "write-excel-file/node";
import type { Item } from "./content";
import { tableMarkdown } from "./content";

// Markdown and tables into Word, PDF, CSV and Excel. Indian scripts in PDFs use Noto Sans for each
// script (Word and Excel leave font fallback to the reader's app).

type Run = { text: string; bold?: boolean; italic?: boolean };
type Block =
  | { t: "h"; depth: number; runs: Run[] }
  | { t: "p"; runs: Run[] }
  | { t: "li"; ordered: boolean; n: number; depth: number; runs: Run[] }
  | { t: "quote"; runs: Run[] }
  | { t: "table"; rows: Run[][][] }
  | { t: "hr" };

/* eslint-disable @typescript-eslint/no-explicit-any */
function inline(nodes: any[], mark: { bold?: boolean; italic?: boolean } = {}): Run[] {
  const out: Run[] = [];
  for (const n of nodes ?? []) {
    if (n.type === "text" || n.type === "inlineCode") out.push({ text: n.value, ...mark });
    else if (n.type === "strong") out.push(...inline(n.children, { ...mark, bold: true }));
    else if (n.type === "emphasis") out.push(...inline(n.children, { ...mark, italic: true }));
    else if (n.type === "delete") out.push(...inline(n.children, mark));
    else if (n.type === "link") { out.push(...inline(n.children, mark)); const label = inline(n.children).map((r) => r.text).join(""); if (n.url && n.url !== label) out.push({ text: ` (${n.url})`, ...mark }); }
    else if (n.type === "break") out.push({ text: "\n", ...mark });
    else if (n.children) out.push(...inline(n.children, mark));
  }
  return out;
}

export function parse(md: string): Block[] {
  const tree: any = fromMarkdown(md, { extensions: [gfm()], mdastExtensions: [gfmFromMarkdown()] });
  const out: Block[] = [];
  const walk = (nodes: any[], depth = 0) => {
    for (const n of nodes) {
      if (n.type === "heading") out.push({ t: "h", depth: n.depth, runs: inline(n.children) });
      else if (n.type === "paragraph") out.push({ t: "p", runs: inline(n.children) });
      else if (n.type === "thematicBreak") out.push({ t: "hr" });
      else if (n.type === "code") out.push({ t: "p", runs: [{ text: n.value }] });
      else if (n.type === "blockquote") out.push({ t: "quote", runs: n.children.flatMap((c: any, i: number) => [...(i ? [{ text: "\n" }] : []), ...inline(c.children ?? [c])]) });
      else if (n.type === "table") out.push({ t: "table", rows: n.children.map((r: any) => r.children.map((c: any) => inline(c.children))) });
      else if (n.type === "list") {
        n.children.forEach((item: any, i: number) => {
          const [first, ...rest] = item.children;
          out.push({ t: "li", ordered: !!n.ordered, n: (n.start ?? 1) + i, depth, runs: first?.type === "paragraph" ? inline(first.children) : [] });
          walk(first?.type === "paragraph" ? rest : item.children, depth + 1);
        });
      } else if (n.children) walk(n.children, depth);
    }
  };
  walk(tree.children);
  return out;
}
/* eslint-enable @typescript-eslint/no-explicit-any */

const plain = (runs: Run[]) => runs.map((r) => r.text).join("");

// ---------- Word ----------
const BLUE = "1E3A8A";
const LINE = "D6DCE5";
function wordRuns(runs: Run[], extra: { color?: string; size?: number } = {}) {
  return runs.flatMap((r) => r.text.split("\n").map((part, i) => new TextRun({ text: part, bold: r.bold, italics: r.italic, break: i ? 1 : undefined, ...extra })));
}
function wordTable(rows: Run[][][]) {
  const border = { style: BorderStyle.SINGLE, size: 4, color: LINE };
  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    borders: { top: border, bottom: border, left: border, right: border, insideHorizontal: border, insideVertical: border },
    rows: rows.map((r, i) => new TableRow({
      tableHeader: i === 0,
      children: r.map((c) => new TableCell({
        shading: i === 0 ? { type: ShadingType.CLEAR, fill: "EEF2F7", color: "auto" } : undefined,
        margins: { top: 60, bottom: 60, left: 100, right: 100 },
        children: [new Paragraph({ children: wordRuns(i === 0 ? c.map((x) => ({ ...x, bold: true })) : c, { size: 19 }) })],
      })),
    })),
  });
}

export async function toDocx(item: Item): Promise<Buffer> {
  const blocks = item.type === "doc" ? parse(item.markdown) : parse(tableMarkdown(item));
  const children: (Paragraph | Table)[] = [];
  for (const b of blocks) {
    if (b.t === "h") children.push(new Paragraph({ heading: [HeadingLevel.TITLE, HeadingLevel.HEADING_1, HeadingLevel.HEADING_2, HeadingLevel.HEADING_3][Math.min(b.depth - 1, 3)], children: wordRuns(b.runs) }));
    else if (b.t === "p") children.push(new Paragraph({ spacing: { after: 140 }, children: wordRuns(b.runs) }));
    else if (b.t === "li") children.push(b.ordered
      ? new Paragraph({ indent: { left: 360 * (b.depth + 1), hanging: 280 }, spacing: { after: 60 }, children: [new TextRun(`${b.n}. `), ...wordRuns(b.runs)] })
      : new Paragraph({ bullet: { level: Math.min(b.depth, 3) }, spacing: { after: 60 }, children: wordRuns(b.runs) }));
    else if (b.t === "quote") children.push(new Paragraph({ indent: { left: 360 }, border: { left: { style: BorderStyle.SINGLE, size: 12, color: "93A4BF", space: 8 } }, spacing: { after: 140 }, children: wordRuns(b.runs.map((r) => ({ ...r, italic: true }))) }));
    else if (b.t === "table") { children.push(wordTable(b.rows)); children.push(new Paragraph({ text: "" })); }
    else if (b.t === "hr") children.push(new Paragraph({ border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: LINE, space: 4 } } }));
  }
  const doc = new Document({
    creator: "Blue Dots Assistant",
    title: item.title,
    styles: {
      default: { document: { run: { font: "Calibri", size: 22, color: "1F2937" } } },
      paragraphStyles: [
        { id: "Title", name: "Title", basedOn: "Normal", next: "Normal", run: { size: 40, bold: true, color: BLUE }, paragraph: { spacing: { after: 200 } } },
        { id: "Heading1", name: "Heading 1", basedOn: "Normal", next: "Normal", run: { size: 30, bold: true, color: BLUE }, paragraph: { spacing: { before: 280, after: 120 } } },
        { id: "Heading2", name: "Heading 2", basedOn: "Normal", next: "Normal", run: { size: 25, bold: true, color: "111827" }, paragraph: { spacing: { before: 220, after: 100 } } },
        { id: "Heading3", name: "Heading 3", basedOn: "Normal", next: "Normal", run: { size: 22, bold: true, color: "111827" }, paragraph: { spacing: { before: 160, after: 80 } } },
      ],
    },
    sections: [{ properties: { page: { margin: { top: 1134, bottom: 1134, left: 1134, right: 1134 } } }, children }],
  });
  return Packer.toBuffer(doc);
}

// ---------- PDF ----------
type Script = "latin" | "latinx" | "deva" | "beng" | "orya" | "telu" | "knda";
const FONT_DIR = (pkg: string) => path.join(process.cwd(), "node_modules", "@fontsource", pkg, "files");
const FONT_FILE: Record<Script, (w: 400 | 700) => string> = {
  latin: (w) => path.join(FONT_DIR("noto-sans"), `noto-sans-latin-${w}-normal.woff`),
  latinx: (w) => path.join(FONT_DIR("noto-sans"), `noto-sans-latin-ext-${w}-normal.woff`),
  deva: (w) => path.join(FONT_DIR("noto-sans-devanagari"), `noto-sans-devanagari-devanagari-${w}-normal.woff`),
  beng: (w) => path.join(FONT_DIR("noto-sans-bengali"), `noto-sans-bengali-bengali-${w}-normal.woff`),
  orya: (w) => path.join(FONT_DIR("noto-sans-oriya"), `noto-sans-oriya-oriya-${w}-normal.woff`),
  telu: (w) => path.join(FONT_DIR("noto-sans-telugu"), `noto-sans-telugu-telugu-${w}-normal.woff`),
  knda: (w) => path.join(FONT_DIR("noto-sans-kannada"), `noto-sans-kannada-kannada-${w}-normal.woff`),
};
function scriptOf(c: number): Script | null {
  if ((c >= 0x0900 && c <= 0x097f) || c === 0x20b9 || (c >= 0xa8e0 && c <= 0xa8ff)) return "deva";
  if (c >= 0x0980 && c <= 0x09ff) return "beng";
  if (c >= 0x0b00 && c <= 0x0b7f) return "orya";
  if (c >= 0x0c00 && c <= 0x0c7f) return "telu";
  if (c >= 0x0c80 && c <= 0x0cff) return "knda";
  if ((c >= 0x0100 && c <= 0x024f) || (c >= 0x1e00 && c <= 0x1eff)) return "latinx";
  if ((c > 0x20 && c < 0x7f) || (c >= 0xa0 && c <= 0xff) || (c >= 0x2000 && c <= 0x206f)) return "latin"; // letters, digits, punctuation: the Indic subsets lack them
  return null; // spaces stay with the run they are in
}
// Characters no bundled font has (emoji, symbols) are dropped from PDFs.
const clean = (s: string) => s.replace(/[\u{1F000}-\u{1FFFF}\u{2600}-\u{27BF}\u{FE0F}\u{200D}\u{2B00}-\u{2BFF}]/gu, "");
function byScript(text: string): { s: Script; text: string }[] {
  const out: { s: Script; text: string }[] = [];
  let cur: Script = "latin", buf = "";
  for (const ch of clean(text)) {
    const s = scriptOf(ch.codePointAt(0)!);
    if (s && s !== cur && buf) { out.push({ s: cur, text: buf }); buf = ""; }
    if (s) cur = s;
    buf += ch;
  }
  if (buf) out.push({ s: cur, text: buf });
  return out;
}

export async function toPdf(item: Item): Promise<Buffer> {
  const blocks = item.type === "doc" ? parse(item.markdown) : parse(tableMarkdown(item));
  const wide = item.type === "table" && item.columns.length > 5;
  const doc = new PDFDocument({ font: FONT_FILE.latin(400), size: "A4", layout: wide ? "landscape" : "portrait", margin: 56, bufferPages: true, info: { Title: item.title, Creator: "Blue Dots Assistant" } });
  const used = new Set<string>();
  const font = (s: Script, bold?: boolean) => {
    const key = `${s}-${bold ? 700 : 400}`;
    if (!used.has(key)) { doc.registerFont(key, FONT_FILE[s](bold ? 700 : 400)); used.add(key); }
    doc.font(key);
  };
  font("latin");
  const chunks: Buffer[] = [];
  doc.on("data", (c: Buffer) => chunks.push(c));
  const done = new Promise<void>((res) => doc.on("end", () => res()));
  const W = doc.page.width - 112;
  const left = 56;

  const write = (runs: Run[], opts: { size: number; color?: string; x?: number; width?: number; gap?: number; italicColor?: string }) => {
    const parts = runs.flatMap((r) => byScript(r.text).map((p) => ({ ...p, bold: r.bold })));
    if (!parts.length) parts.push({ s: "latin", text: " ", bold: false });
    doc.fontSize(opts.size).fillColor(opts.color ?? "#1F2937");
    parts.forEach((p, i) => {
      font(p.s, p.bold);
      const last = i === parts.length - 1;
      const o = { width: opts.width ?? W, continued: !last, lineGap: 2.5, paragraphGap: last ? opts.gap ?? 8 : 0 };
      if (i === 0) doc.text(p.text, opts.x ?? left, doc.y, o); else doc.text(p.text, o);
    });
    doc.x = left;
  };

  const height = (runs: Run[], size: number, width: number, bold?: boolean) => {
    const parts = runs.flatMap((r) => byScript(r.text).map((p) => ({ ...p, bold: bold || r.bold })));
    const main = parts.find((p) => p.s !== "latin")?.s ?? "latin";
    font(main, bold); doc.fontSize(size);
    return doc.heightOfString(plain(runs) || " ", { width, lineGap: 2.5 });
  };

  const table = (rows: Run[][][]) => {
    const n = Math.max(...rows.map((r) => r.length));
    const size = n > 6 ? 8 : 9.5, pad = 5;
    // Each column is at least as wide as its longest word; the rest of the width goes to the wordier columns.
    font("latin", true); doc.fontSize(size);
    const minW = Array.from({ length: n }, (_, c) => Math.max(28, ...rows.flatMap((r) => plain(r[c] ?? []).split(/\s+/)).map((w) => doc.widthOfString(w) + pad * 2 + 2)));
    const want = Array.from({ length: n }, (_, c) => Math.min(60, Math.max(4, ...rows.map((r) => plain(r[c] ?? []).length))));
    const spare = Math.max(0, W - minW.reduce((x, y) => x + y, 0));
    const wantSum = want.reduce((x, y) => x + y, 0);
    let widths = minW.map((m, c) => m + (spare * want[c]) / wantSum);
    const sum = widths.reduce((x, y) => x + y, 0);
    if (sum > W) widths = widths.map((w) => (w * W) / sum);
    const drawRow = (r: Run[][], head: boolean) => {
      const h = Math.max(...widths.map((w, c) => height(r[c] ?? [], size, w - pad * 2, head))) + pad * 2;
      if (doc.y + h > doc.page.height - 56) { doc.addPage(); if (!head) drawRow(rows[0], true); }
      const y = doc.y;
      let x = left;
      widths.forEach((w, c) => {
        if (head) doc.rect(x, y, w, h).fill("#EEF2F7");
        doc.rect(x, y, w, h).lineWidth(0.5).strokeColor("#D6DCE5").stroke();
        doc.y = y + pad;
        write((r[c] ?? []).map((t) => (head ? { ...t, bold: true } : t)), { size, x: x + pad, width: w - pad * 2, gap: 0 });
        x += w;
      });
      doc.y = y + h;
    };
    rows.forEach((r, i) => drawRow(r, i === 0));
    doc.moveDown(0.8);
  };

  for (const b of blocks) {
    if (doc.y > doc.page.height - 90 && b.t !== "table") doc.addPage();
    if (b.t === "h") {
      if (b.depth > 1) doc.moveDown(0.5);
      write(b.runs.map((r) => ({ ...r, bold: true })), { size: [22, 16, 13, 11.5][Math.min(b.depth - 1, 3)], color: b.depth <= 2 ? "#1E3A8A" : "#111827", gap: 6 });
    } else if (b.t === "p") write(b.runs, { size: 11 });
    else if (b.t === "li") {
      const indent = 14 + b.depth * 14;
      const y = doc.y;
      font("latin"); doc.fontSize(11).fillColor("#1F2937").text(b.ordered ? `${b.n}.` : "•", left + indent - 12, y, { width: 14, lineBreak: false });
      doc.y = y;
      write(b.runs, { size: 11, x: left + indent + 4, width: W - indent - 4, gap: 4 });
    } else if (b.t === "quote") {
      const y = doc.y;
      write(b.runs, { size: 11, color: "#374151", x: left + 14, width: W - 14 });
      doc.moveTo(left + 3, y).lineTo(left + 3, doc.y - 8).lineWidth(2).strokeColor("#93A4BF").stroke();
    } else if (b.t === "table") { doc.moveDown(0.4); table(b.rows); }
    else if (b.t === "hr") { doc.moveTo(left, doc.y).lineTo(left + W, doc.y).lineWidth(0.5).strokeColor("#D6DCE5").stroke(); doc.moveDown(0.6); }
  }
  const pages = doc.bufferedPageRange();
  for (let i = 0; i < pages.count; i++) {
    doc.switchToPage(i);
    font("latin"); doc.fontSize(8).fillColor("#6B7280");
    doc.text(`${clean(item.title).slice(0, 80)}  ·  Blue Dots Assistant  ·  ${i + 1} of ${pages.count}`, left, doc.page.height - 36, { width: W, align: "center", lineBreak: false });
  }
  doc.end();
  await done;
  return Buffer.concat(chunks);
}

// ---------- CSV and Excel ----------
type TableItem = Extract<Item, { type: "table" }>;
export function toCsv(t: TableItem): Buffer {
  const cell = (v: string) => (/[",\n\r]/.test(v) || /^[=+\-@]/.test(v) ? `"${(/^[=+\-@]/.test(v) ? "'" : "") + v.replace(/"/g, '""')}"` : v);
  const text = [t.columns, ...t.rows].map((r) => r.map((c) => cell(c ?? "")).join(",")).join("\r\n");
  return Buffer.from("﻿" + text, "utf8"); // BOM so Excel reads Hindi and other scripts correctly
}

export async function toXlsx(t: TableItem): Promise<Buffer> {
  const data = [
    t.columns.map((c) => ({ value: c, fontWeight: "bold" as const })),
    ...t.rows.map((r) => t.columns.map((_, i) => ({ value: r[i] ?? "", wrap: true }))),
  ];
  const columns = t.columns.map((_, i) => ({ width: Math.min(50, Math.max(10, ...[t.columns[i], ...t.rows.map((r) => r[i] ?? "")].map((v) => v.length + 2))) }));
  return Buffer.from(await writeExcelFile(data, { columns, sheet: t.title.replace(/[\\/?*[\]:]/g, " ").slice(0, 31) || "Sheet1" }).toBuffer());
}

export function docMarkdown(item: Item): string {
  return item.type === "doc" ? item.markdown : tableMarkdown(item);
}
