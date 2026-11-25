"use client";
// Share a prototype the way people present it: a readable link on our own domain, the preview card
// WhatsApp, email and Slides will show, and two clear actions: open it or copy it.
import { useEffect, useRef, useState } from "react";
import { Check, Copy, ExternalLink, Loader2, X } from "lucide-react";

export default function ShareDialog({ projectId, onClose, onToast }: { projectId: string; onClose: () => void; onToast: (t: string) => void }) {
  const [slug, setSlug] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [copied, setCopied] = useState(false);
  const [cardKey, setCardKey] = useState(0);
  const box = useRef<HTMLDivElement>(null);
  const origin = typeof window !== "undefined" ? window.location.origin : "";
  const host = origin.replace(/^https?:\/\//, "");
  const url = slug ? `${origin}/p/${slug}` : "";

  const save = async (wanted?: string) => {
    setSaving(true); setErr(null);
    const r = await fetch(`/api/projects/${projectId}/share`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(wanted === undefined ? {} : { slug: wanted }) });
    const j = await r.json().catch(() => ({}));
    setSaving(false);
    if (!r.ok) { setErr(j.error ?? "Couldn't save the link. Try again."); return; }
    setSlug(j.slug); setDraft(j.slug); setCardKey((k) => k + 1);
  };

  useEffect(() => { save(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [onClose]);

  const copy = async () => {
    if (!url) return;
    await navigator.clipboard.writeText(url);
    setCopied(true); setTimeout(() => setCopied(false), 1600);
    onToast("Link copied. Anyone with it can call the bot and see the map.");
  };
  const rename = () => { const d = draft.trim().toLowerCase(); if (d && d !== slug) save(d); else setDraft(slug ?? ""); };

  return (
    <div className="fixed inset-0 z-[2500] grid place-items-center bg-black/60 p-4" onClick={onClose} role="dialog" aria-modal="true" aria-labelledby="share-title">
      <div ref={box} onClick={(e) => e.stopPropagation()} className="relative w-full max-w-[460px] rounded-[12px] border border-line-2 bg-panel p-6 shadow-pop">
        <button type="button" onClick={onClose} aria-label="Close" className="absolute right-3 top-3 grid h-8 w-8 place-items-center rounded-[6px] text-muted hover:bg-hover hover:text-ink">
          <X className="h-4 w-4" />
        </button>
        <h2 id="share-title" className="text-[18px] font-semibold text-ink">Share this prototype</h2>
        <p className="mt-1.5 text-[14px] leading-relaxed text-muted">Anyone with the link can call the bot and explore the map. Your chat stays private.</p>

        <div className="mt-5 overflow-hidden rounded-[10px] border border-line-2 bg-wash" style={{ aspectRatio: "1200 / 630" }}>
          {slug ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={cardKey} src={`/p/${slug}/opengraph-image?v=${cardKey}`} alt="Preview card shown when the link is pasted into WhatsApp, email or slides" className="h-full w-full object-cover" />
          ) : <div className="skeleton h-full w-full" />}
        </div>
        <p className="mt-1.5 text-[12.5px] text-faint">How the link looks in WhatsApp, email and slides.</p>

        <label htmlFor="share-name" className="mt-5 block text-[13px] font-medium text-ink-2">Link</label>
        <div className="mt-1.5 flex">
          <div className="flex h-10 min-w-0 flex-1 items-center rounded-[8px] border border-line-2 bg-wash text-[14px] transition-colors focus-within:border-brand-2 focus-within:bg-panel focus-within:shadow-[0_0_0_3px_rgba(37,99,235,0.18)]">
            <span className="shrink-0 pl-3 text-faint">{host}/p/</span>
            <input id="share-name" value={draft} disabled={!slug} spellCheck={false} autoComplete="off"
              onChange={(e) => setDraft(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-"))}
              onBlur={rename} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); rename(); } }}
              aria-describedby="share-hint" aria-invalid={!!err}
              className="h-full min-w-0 flex-1 bg-transparent pr-3 text-ink outline-none" />
            {saving && <Loader2 className="mr-3 h-4 w-4 shrink-0 animate-spin text-muted" aria-label="Saving" />}
          </div>
        </div>
        <p id="share-hint" role={err ? "alert" : undefined} className={err ? "mt-1.5 text-[12.5px] text-bad" : "mt-1.5 text-[12.5px] text-faint"}>
          {err ?? "You can rename it. Letters, numbers and dashes."}
        </p>

        <div className="mt-6 grid grid-cols-2 gap-2">
          <a href={url || undefined} target="_blank" rel="noopener noreferrer" aria-disabled={!url || saving}
            className={"flex h-10 items-center justify-center gap-1.5 rounded-[8px] border border-line-2 text-[14px] font-medium text-ink-2 transition-colors hover:border-brand-line hover:bg-wash hover:text-ink" + (!url || saving ? " pointer-events-none opacity-50" : "")}>
            <ExternalLink className="h-4 w-4" /> Open in new tab
          </a>
          <button type="button" onClick={copy} disabled={!slug || saving}
            className="btn-primary flex h-10 items-center justify-center gap-1.5 rounded-[8px] text-[14px] font-medium disabled:opacity-50">
            {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}{copied ? "Copied" : "Copy link"}
          </button>
        </div>
      </div>
    </div>
  );
}
