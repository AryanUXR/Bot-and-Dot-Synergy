"use client";
// The Files tab and the Download menu: every document and table in a prototype, downloadable as
// Word, PDF, Markdown, CSV or Excel, plus everything as one zip. Files the assistant wrote in chat
// (concept notes, letters, lists) are listed here too, with a preview; corrections are asked for in chat.
import { useEffect, useRef, useState } from "react";
import clsx from "clsx";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { ChevronDown, Download, FileText, FolderDown, Loader2, Sheet } from "lucide-react";
import type { AssetKind, Assets, GenFile } from "@/lib/types";

type Format = "docx" | "pdf" | "md" | "csv" | "xlsx" | "zip";
const LABEL: Record<Format, string> = { docx: "Word", pdf: "PDF", md: "Markdown", csv: "CSV", xlsx: "Excel", zip: "Zip" };
const SHORT: Record<Format, string> = { ...LABEL, md: "MD" };
const DOC: Format[] = ["docx", "pdf", "md"];
const TABLE: Format[] = ["csv", "xlsx"];
type Entry = { id: string; title: string; kind: "doc" | "table"; note: string; file?: GenFile };

// The prototype's own items (ids match lib/export/content.ts).
function prototypeEntries(a: Assets): Entry[] {
  const out: Entry[] = [];
  if (a.fit) out.push({ id: "fit", title: "Fit check", kind: "doc", note: "Verdict and criteria" });
  if (a.brief) out.push({ id: "brief", title: "Use-case brief", kind: "doc", note: a.brief.title });
  if (a.personas?.length) {
    out.push({ id: "personas", title: "Personas", kind: "doc", note: `${a.personas.length} people, with stories and questions` });
    out.push({ id: "personas-table", title: "Personas", kind: "table", note: `${a.personas.length} rows` });
  }
  if (a.schema) {
    out.push({ id: "schema", title: "Schema", kind: "doc", note: `${a.schema.sectors.length} sectors and the fields each side fills in` });
    out.push({ id: "schema-fields", title: "Schema fields", kind: "table", note: `${a.schema.seeker_fields.length + a.schema.provider_fields.length} rows` });
  }
  if (a.map?.dots.length) out.push({ id: "map-dots", title: "Providers and requests", kind: "table", note: `${a.map.dots.length} rows, with map coordinates` });
  return out;
}
const chatEntries = (a: Assets): Entry[] => (a.files ?? []).slice().sort((x, y) => y.updated_at - x.updated_at).map((f) => ({
  id: `file:${f.id}`, title: f.title, kind: f.type, file: f,
  note: `${f.type === "table" ? `${f.rows?.length ?? 0} rows` : `${wordCount(f.markdown ?? "")} words`} · updated ${ago(f.updated_at)}`,
}));
const wordCount = (s: string) => s.split(/\s+/).filter(Boolean).length.toLocaleString("en-IN");
function ago(t: number) {
  const m = Math.round((Date.now() - t) / 60000);
  if (m < 1) return "just now";
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  return h < 24 ? `${h} h ago` : new Date(t).toLocaleDateString("en-IN", { day: "numeric", month: "short" });
}

// Which downloads each canvas tab offers in its header menu.
export function tabDownloads(kind: AssetKind, a: Assets): Entry[] {
  const want: Record<string, string[]> = { fit: ["fit"], brief: ["brief"], personas: ["personas", "personas-table"], schema: ["schema", "schema-fields"], map: ["map-dots"] };
  return prototypeEntries(a).filter((e) => want[kind]?.includes(e.id));
}

export function useDownload(projectId: string, onToast: (t: string) => void) {
  const [busy, setBusy] = useState<string | null>(null);
  const run = async (item: string, format: Format) => {
    const key = `${item}.${format}`;
    if (busy) return;
    setBusy(key);
    try {
      const r = await fetch(`/api/projects/${projectId}/export?item=${encodeURIComponent(item)}&format=${format}`);
      if (!r.ok) { onToast((await r.json().catch(() => ({}))).error ?? "The download didn't work. Try again."); return; }
      const name = decodeURIComponent(r.headers.get("content-disposition")?.match(/filename\*=UTF-8''([^;]+)/)?.[1] ?? `download.${format}`);
      const url = URL.createObjectURL(await r.blob());
      const a = Object.assign(document.createElement("a"), { href: url, download: name });
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
    } catch { onToast("The download didn't work. Check your connection and try again."); }
    finally { setBusy(null); }
  };
  return { busy, run };
}

function Formats({ entry, dl }: { entry: Entry; dl: ReturnType<typeof useDownload> }) {
  return (
    <div className="ml-12 flex shrink-0 flex-wrap gap-1 sm:ml-0">
      {(entry.kind === "doc" ? DOC : TABLE).map((f) => {
        const on = dl.busy === `${entry.id}.${f}`;
        return (
          <button key={f} type="button" onClick={() => dl.run(entry.id, f)} disabled={!!dl.busy}
            aria-label={`Download ${entry.title} as ${LABEL[f]}`}
            className="flex h-8 min-w-[52px] items-center justify-center gap-1 rounded-[6px] border border-line-2 px-2.5 text-[13px] font-medium text-ink-2 transition-colors hover:border-brand-line hover:bg-wash hover:text-ink disabled:cursor-default disabled:opacity-60">
            {on ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : SHORT[f]}
          </button>
        );
      })}
    </div>
  );
}

function Row({ entry, dl }: { entry: Entry; dl: ReturnType<typeof useDownload> }) {
  const [open, setOpen] = useState(false);
  const Icon = entry.kind === "doc" ? FileText : Sheet;
  const previewId = `preview-${entry.id.replace(/[^a-z0-9-]/gi, "-")}`;
  return (
    <li className="border-b border-line-2 last:border-b-0">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 py-3">
        <span className={clsx("grid h-9 w-9 shrink-0 place-items-center rounded-[8px]", entry.kind === "doc" ? "bg-brand/15 text-brand-2" : "bg-good/15 text-good")}><Icon className="h-4 w-4" /></span>
        <div className="min-w-[180px] flex-1">
          {entry.file ? (
            <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-controls={previewId}
              className="group flex max-w-full items-center gap-1 text-left text-[14.5px] font-medium text-ink hover:underline">
              <span className="truncate">{entry.title}</span>
              <ChevronDown className={clsx("h-4 w-4 shrink-0 text-muted transition-transform", open && "rotate-180")} />
            </button>
          ) : <div className="truncate text-[14.5px] font-medium text-ink">{entry.title}</div>}
          <div className="truncate text-[13px] text-muted">{entry.kind === "doc" ? "Document" : "Table"} · {entry.note}</div>
        </div>
        <Formats entry={entry} dl={dl} />
      </div>
      {entry.file && open && (
        <div id={previewId} className="mb-3 max-h-[420px] overflow-auto rounded-[8px] border border-line-2 bg-wash p-4">
          {entry.file.type === "doc"
            ? <div className="prose-chat text-[14px]"><ReactMarkdown remarkPlugins={[remarkGfm]}>{entry.file.markdown ?? ""}</ReactMarkdown></div>
            : <TablePreview f={entry.file} />}
        </div>
      )}
    </li>
  );
}

function TablePreview({ f }: { f: GenFile }) {
  const rows = f.rows ?? [];
  return (
    <>
      <table className="w-full border-collapse text-left text-[13px]">
        <thead><tr>{(f.columns ?? []).map((c) => <th key={c} scope="col" className="border-b border-line-2 px-2 py-1.5 font-semibold text-ink">{c}</th>)}</tr></thead>
        <tbody>{rows.slice(0, 25).map((r, i) => <tr key={i}>{(f.columns ?? []).map((_, j) => <td key={j} className="border-b border-line-2 px-2 py-1.5 align-top text-ink-2">{r[j]}</td>)}</tr>)}</tbody>
      </table>
      {rows.length > 25 && <p className="mt-2 text-[12.5px] text-muted">Showing 25 of {rows.length} rows. Download for the full table.</p>}
    </>
  );
}

export default function FilesPanel({ projectId, assets, onToast }: { projectId: string; assets: Assets; onToast: (t: string) => void }) {
  const dl = useDownload(projectId, onToast);
  const proto = prototypeEntries(assets);
  const chat = chatEntries(assets);
  return (
    <div className="mx-auto max-w-[820px] px-6 pb-16 pt-8 sm:px-10">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-[24px] font-semibold text-ink">Files</h1>
          <p className="mt-1 max-w-[520px] text-[14px] leading-relaxed text-muted">Everything in this prototype, ready to download. Ask in the chat for a concept note, letter or table, or to correct one.</p>
        </div>
        <button type="button" onClick={() => dl.run("all", "zip")} disabled={!!dl.busy || !(proto.length + chat.length)}
          className="btn-primary flex h-10 shrink-0 items-center gap-2 rounded-[8px] px-4 text-[14px] font-medium disabled:opacity-60">
          {dl.busy === "all.zip" ? <Loader2 className="h-4 w-4 animate-spin" /> : <FolderDown className="h-4 w-4" />} Download all (.zip)
        </button>
      </div>

      <h2 className="mb-1 mt-8 text-[13px] font-semibold uppercase tracking-wide text-muted">Written in chat</h2>
      {chat.length ? <ul>{chat.map((e) => <Row key={e.id} entry={e} dl={dl} />)}</ul> : (
        <p className="rounded-[8px] border border-dashed border-line-2 px-4 py-3 text-[14px] text-muted">
          Nothing yet. Try asking: &ldquo;Write a one-page concept note for the District Collector&rdquo; or &ldquo;Make a table of the providers to survey first&rdquo;.
        </p>
      )}

      {proto.length > 0 && <>
        <h2 className="mb-1 mt-8 text-[13px] font-semibold uppercase tracking-wide text-muted">Prototype</h2>
        <ul>{proto.map((e) => <Row key={`${e.id}-${e.kind}`} entry={e} dl={dl} />)}</ul>
      </>}
    </div>
  );
}

// Header menu on the Fit, Brief, Personas, Schema and Map tabs.
export function DownloadMenu({ projectId, kind, assets, onToast }: { projectId: string; kind: AssetKind; assets: Assets; onToast: (t: string) => void }) {
  const entries = tabDownloads(kind, assets);
  const dl = useDownload(projectId, onToast);
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const away = (e: MouseEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") { setOpen(false); box.current?.querySelector("button")?.focus(); } };
    document.addEventListener("mousedown", away); document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("mousedown", away); document.removeEventListener("keydown", esc); };
  }, [open]);
  if (!entries.length) return null;
  const pick = (item: string, f: Format) => { dl.run(item, f); setOpen(false); };
  const Item = ({ item, f, children }: { item: string; f: Format; children: React.ReactNode }) => (
    <button type="button" role="menuitem" onClick={() => pick(item, f)} className="flex h-8 w-full items-center rounded-[4px] px-2.5 text-left text-[14px] text-ink-2 hover:bg-hover hover:text-ink">{children}</button>
  );
  return (
    <div ref={box} className="relative">
      <button type="button" onClick={() => setOpen((o) => !o)} aria-haspopup="menu" aria-expanded={open}
        className="flex h-7 items-center gap-1.5 rounded-[4px] px-2 text-[14px] text-ink-2 hover:bg-hover">
        {dl.busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Download className="h-3.5 w-3.5" />} Download
      </button>
      {open && (
        <div role="menu" className="absolute right-0 top-8 z-[1200] w-[220px] rounded-[8px] border border-line-2 bg-panel p-1 shadow-pop">
          {entries.map((e) => (
            <div key={`${e.id}-${e.kind}`} role="group" aria-label={e.kind === "doc" ? "Document" : "Table"}>
              {entries.length > 1 && <div className="px-2.5 pb-0.5 pt-1.5 text-[12px] font-medium text-faint">{e.kind === "doc" ? "Document" : "Table"}</div>}
              {(e.kind === "doc" ? DOC : TABLE).map((f) => <Item key={f} item={e.id} f={f}>{LABEL[f]} <span className="ml-auto text-[12px] text-faint">.{f}</span></Item>)}
            </div>
          ))}
          <div className="my-1 h-px bg-line-2" />
          <Item item="all" f="zip">Everything <span className="ml-auto text-[12px] text-faint">.zip</span></Item>
        </div>
      )}
    </div>
  );
}
