"use client";
// The public bot page in the Dots library standard: a faithful port of starter/library/
// (PersonasSection, PersonaCard, PersonaModal, CallForm, Nav, Footer from saathi-seva-bot-pune).
// Change the library first, then this file. Don't redesign it here.
import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { X, Map as MapIcon } from "lucide-react";
import type { Assets } from "@/lib/types";
import { COLOURS } from "@/lib/types";
import { libraryPersona, type LibraryPersona } from "@/lib/libraryPersona";

// Library tokens (starter/library/src/index.css)
const INK = "#1F2937"; // teal-dark
const SLATE = "#334155"; // slate-grey
const RULE = "#94A3B8"; // electric-blue
const LINE = "#E2E8F0"; // bright-grey
const FORM = "linear-gradient(135deg, #1F2937, #374151)"; // gradient-teal-dark
const HEAD = { fontFamily: "var(--font-heading), 'Titillium Web', sans-serif" } as const;
const BODY = { fontFamily: "var(--font-body), 'Public Sans', sans-serif" } as const;

const COUNTRY_CODES = [
  { code: "91", flag: "🇮🇳", label: "India" },
  { code: "27", flag: "🇿🇦", label: "South Africa" },
  { code: "1", flag: "🇺🇸", label: "USA" },
];

export default function LibraryBotPage({ projectId, assets, onMap }: { projectId: string; assets: Assets; onMap?: () => void }) {
  const b = assets.brief!;
  const personas = (assets.personas ?? []).map((p, i) => libraryPersona(p, i, b.bot_name));
  const [open, setOpen] = useState<string | null>(null);
  const current = personas.find((p) => p.id === open) ?? null;
  const photo = (id: string) => (assets.photos?.[id] ? `/api/photo/${projectId}/${id}` : null);
  const city = b.place.split(",")[0].trim();

  return (
    <div className="min-h-screen bg-white" style={{ ...BODY, color: SLATE }}>
      {/* Nav */}
      <nav className="fixed top-0 left-0 right-0 z-[1000] bg-gradient-to-r from-[#0B63CE] to-[#0A3D8F] border-b border-white/10 shadow-sm">
        <div className="max-w-[1400px] mx-auto flex items-center justify-between px-6 md:px-10 lg:px-[60px] h-20 gap-4">
          <div className="flex items-center gap-3 sm:gap-4 min-w-0">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/blue-dots-logo.png" alt="Blue Dots AI — Seeded by EkStep" className="h-9 sm:h-12 w-auto shrink-0" width={899} height={290} />
            <span className="h-7 sm:h-9 w-px bg-white/25 shrink-0" aria-hidden="true" />
            <div className="min-w-0">
              <span className="block font-bold text-lg sm:text-2xl text-white truncate" style={HEAD}>{b.bot_name}</span>
              <p className="text-xs text-white/80 -mt-0.5 truncate">{b.tagline}</p>
            </div>
          </div>
          {onMap && (
            <button type="button" onClick={onMap} aria-label="See the map" className="shrink-0 inline-flex items-center gap-2 rounded-full bg-white/15 hover:bg-white/25 p-2.5 sm:px-4 sm:py-2 text-sm font-semibold text-white transition-colors">
              <MapIcon className="h-4 w-4" /><span className="hidden sm:inline">See the map</span>
            </button>
          )}
        </div>
      </nav>

      {/* PersonasSection */}
      <section className="relative overflow-x-clip pt-28 md:pt-32 pb-20 md:pb-24 px-5 md:px-10 lg:px-[60px] min-h-screen">
        <div className="max-w-[1400px] mx-auto relative z-10">
          <motion.h1 initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7 }}
            className="font-bold text-3xl md:text-4xl lg:text-5xl tracking-normal" style={{ ...HEAD, color: INK }}>
            {b.heading ?? `Pick someone to be, and ${b.bot_name} will call you.`}
          </motion.h1>
          <motion.p initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, delay: 0.2 }}
            className="text-lg md:text-xl leading-relaxed max-w-[700px] mt-4" style={{ color: SLATE }}>
            {b.subheading ?? `Each persona is a fictional person in ${b.place}. Call ${b.bot_name} as any of them.`}
          </motion.p>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-8 mt-8">
            {personas.map((p, i) => <PersonaCard key={p.id} persona={p} image={photo(p.id)} index={i} onClick={() => setOpen(p.id)} />)}
          </div>
        </div>
        <PersonaModal persona={current} personas={personas} image={current ? photo(current.id) : null} onClose={() => setOpen(null)}
          projectId={projectId} botName={b.bot_name} language={b.language} />
      </section>

      {/* Footer */}
      <footer className="border-t bg-white" style={{ borderColor: LINE }}>
        <div className="max-w-[1400px] mx-auto flex flex-col sm:flex-row items-center justify-between px-6 md:px-10 lg:px-[60px] py-4 gap-3 sm:gap-0">
          <p className="text-sm" style={{ color: SLATE }}>{COLOURS[b.colour]?.label ?? "Blue Dots"} {city} · {b.title}</p>
          <p className="text-sm" style={{ color: SLATE }}>Voice AI Powered by <span className="font-semibold" style={{ color: INK }}>Raya</span></p>
        </div>
      </footer>
    </div>
  );
}

function Photo({ persona, image, className, style }: { persona: LibraryPersona; image: string | null; className: string; style?: React.CSSProperties }) {
  const [failed, setFailed] = useState(false);
  if (image && !failed) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={image} alt={persona.name} className={`${className} object-cover`} style={{ objectPosition: "40% 20%", ...style }} loading="lazy" onError={() => setFailed(true)} />;
  }
  return (
    <div className={`${className} grid place-items-center text-white text-6xl font-bold`} style={{ background: persona.gradientCSS, ...HEAD, ...style }} aria-hidden="true">
      {persona.name.charAt(0)}
    </div>
  );
}

function PersonaCard({ persona, image, index, onClick }: { persona: LibraryPersona; image: string | null; index: number; onClick: () => void }) {
  return (
    <motion.button
      type="button"
      initial={{ opacity: 0 }}
      whileInView={{ opacity: 1, transition: { duration: 0.5, delay: index * 0.1 } }}
      viewport={{ once: true, amount: 0.2 }}
      whileHover={{ y: -8, transition: { type: "tween", duration: 0.25 } }}
      transition={{ type: "tween", duration: 0.25 }}
      onClick={onClick}
      aria-label={`Open ${persona.name} persona`}
      className="group w-full h-full flex flex-col text-left bg-white rounded-[20px] overflow-hidden cursor-pointer shadow-[0_4px_20px_rgba(0,0,0,0.08)] hover:shadow-[0_16px_48px_rgba(0,0,0,0.16)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F2937] focus-visible:ring-offset-4 transition-shadow duration-[400ms] ease-[cubic-bezier(0.16,1,0.3,1)]"
    >
      <div className="h-1.5 origin-left" style={{ background: persona.gradientCSS }} />
      <div className="relative h-[280px] overflow-hidden">
        <Photo persona={persona} image={image} className="w-full h-full group-hover:scale-[1.08] transition-transform duration-[600ms] ease-out" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent opacity-80 group-hover:opacity-50 transition-opacity duration-300 pointer-events-none" />
      </div>
      <div className="p-7 flex-1">
        <h3 className="font-bold text-[28px] tracking-normal mb-2" style={{ ...HEAD, color: INK }}>{persona.name}</h3>
        <p className="inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-semibold uppercase tracking-wide mb-5" style={{ backgroundColor: `${persona.locationColor}1F`, color: INK }}>
          <span className="inline-block h-2 w-2 rounded-full" style={{ backgroundColor: persona.locationColor }} />
          {persona.location}
        </p>
        <ul className="space-y-2">
          {persona.traits.map((t, i) => (
            <li key={i} className="relative pl-6 text-[15px] leading-relaxed" style={{ color: SLATE }}>
              <span className="absolute left-0 font-semibold" style={{ color: RULE }} aria-hidden="true">→</span>
              <span className="block">{t}</span>
            </li>
          ))}
        </ul>
      </div>
    </motion.button>
  );
}

function PersonaModal({ persona, personas, image, onClose, projectId, botName, language }: {
  persona: LibraryPersona | null; personas: LibraryPersona[]; image: string | null; onClose: () => void; projectId: string; botName: string; language: string;
}) {
  const isOpen = !!persona;
  useEffect(() => {
    document.body.style.overflow = isOpen ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [isOpen]);
  useEffect(() => {
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [onClose]);

  return (
    <AnimatePresence>
      {persona && (
        <div className="fixed inset-0 z-[2000] flex items-center justify-center p-4 md:p-6" role="dialog" aria-modal="true" aria-label={persona.name}>
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }} onClick={onClose} className="absolute inset-0 bg-black/75 backdrop-blur-sm" />
          <motion.div
            initial={{ opacity: 0, y: 60, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 40, scale: 0.97 }}
            transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
            className="relative bg-white rounded-3xl max-w-[1100px] w-full max-h-[90vh] overflow-hidden shadow-[0_24px_64px_rgba(0,0,0,0.24)]"
          >
            <button type="button" onClick={onClose} aria-label="Close"
              className="absolute top-4 right-4 w-10 h-10 rounded-full bg-[#E2E8F0]/80 backdrop-blur-md flex items-center justify-center hover:bg-[#E2E8F0] hover:rotate-90 transition-all duration-300 z-20" style={{ color: INK }}>
              <X size={20} />
            </button>

            <div className="flex flex-col md:flex-row max-h-[90vh] overflow-y-auto md:overflow-hidden">
              <div className="md:w-[55%] md:overflow-y-auto">
                <div className="relative h-[200px] md:h-[220px] overflow-hidden">
                  <Photo persona={persona} image={image} className="w-full h-full blur-[2px] scale-105" />
                  <div className="absolute inset-0" style={{ background: persona.gradientCSS, opacity: 0.9 }} />
                  <div className="absolute bottom-0 left-0 right-0 p-6 md:p-8 text-white">
                    <motion.h2 initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.3 }}
                      className="font-bold text-3xl md:text-4xl tracking-normal drop-shadow-md w-fit rounded px-1" style={{ ...HEAD, background: INK }}>
                      {persona.name}
                    </motion.h2>
                    <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.5, delay: 0.4 }}
                      className="w-fit text-sm rounded px-1 uppercase tracking-[0.05em] mt-1" style={{ background: INK }}>
                      {persona.location}
                    </motion.p>
                  </div>
                </div>

                <div className="p-6 md:p-8 space-y-8">
                  <div>
                    <h3 className="font-semibold text-xl border-l-4 pl-4 mb-4" style={{ ...HEAD, color: INK, borderColor: INK }}>About {persona.name}</h3>
                    {persona.about.map((t, i) => (
                      <motion.p key={i} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.5 + i * 0.1 }}
                        className="text-sm leading-[1.8] mb-3" style={{ color: SLATE }}>{t}</motion.p>
                    ))}
                  </div>
                  {persona.questions.length > 0 && (
                    <div>
                      <h3 className="font-semibold text-xl border-l-4 pl-4 mb-4" style={{ ...HEAD, color: INK, borderColor: RULE }}>Questions they might ask</h3>
                      <div className="rounded-xl p-6" style={{ background: LINE, borderLeft: `4px solid ${persona.locationColor}` }}>
                        <ul>
                          {persona.questions.map((q, i) => (
                            <motion.li key={i} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.3, delay: i * 0.05 }}
                              className="relative pl-6 py-2.5 text-sm border-b border-[#CBD5E1] last:border-0" style={{ color: SLATE }}>
                              <span className="absolute left-0 top-2.5 font-semibold text-xs" style={{ color: RULE }} aria-hidden="true">▸</span>{q}
                            </motion.li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              <div className="md:w-[45%] md:border-l border-t md:border-t-0 border-[#E2E8F0] flex flex-col justify-center p-6 md:p-8 bg-[#E2E8F0]/30">
                <CallForm selected={persona} personas={personas} projectId={projectId} botName={botName} language={language} />
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

function CallForm({ selected, personas, projectId, botName, language }: { selected: LibraryPersona; personas: LibraryPersona[]; projectId: string; botName: string; language: string }) {
  const [phone, setPhone] = useState("");
  const [countryCode, setCountryCode] = useState("91");
  const [persona, setPersona] = useState(selected.id);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => { setPersona(selected.id); }, [selected.id]);
  const isValid = phone.length >= 8 && /^\d+$/.test(phone) && !!persona;
  const field = "w-full bg-white border-2 border-white/30 rounded-[10px] px-4 py-4 outline-none transition-all duration-300 focus:border-[#94A3B8] focus:ring-2 focus:ring-[#94A3B8]/10";

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!isValid) return;
    setLoading(true); setError("");
    try {
      const r = await fetch("/api/call", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ projectId, personaId: persona, phone, countryCode }) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok || !j.ok) throw new Error(j.message ?? "The call couldn't be placed. Try again in a moment.");
      setSuccess(true);
      setTimeout(() => setSuccess(false), 5000);
    } catch (err) {
      setError(err instanceof Error ? err.message : "The call couldn't be placed. Try again in a moment.");
    } finally {
      setLoading(false);
    }
  }

  const label = "block w-fit font-semibold text-sm text-white rounded px-1 mb-2.5";
  return (
    <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.5, delay: 0.3 }}
      className="rounded-2xl p-6 md:p-8 border-2 border-white/30 shadow-[0_8px_32px_rgba(0,0,0,0.12)]" style={{ background: FORM }}>
      <h3 className="font-bold text-2xl md:text-[28px] text-white text-center mb-8 drop-shadow-sm" style={HEAD}>Call as {personas.find((p) => p.id === persona)?.name ?? selected.name}</h3>
      <form onSubmit={submit} className="space-y-6">
        <div>
          <label htmlFor="lib-phone" className={label} style={{ background: INK }}>Your Phone Number</label>
          <div className="flex flex-col lg:flex-row gap-2">
            <select aria-label="Country code" value={countryCode} onChange={(e) => setCountryCode(e.target.value)}
              className={`${field} lg:w-[160px] shrink-0 px-2 text-[14px]`} style={{ color: INK }}>
              {COUNTRY_CODES.map((c) => <option key={c.code} value={c.code}>+{c.code} {c.flag} {c.label}</option>)}
            </select>
            <div className="flex-1 min-w-0 relative">
              <input id="lib-phone" type="tel" inputMode="numeric" autoComplete="tel-national" value={phone}
                onChange={(e) => setPhone(e.target.value.replace(/\D/g, "").slice(0, 15))} placeholder="Enter mobile number"
                className={`${field} text-[13px] placeholder:text-[#334155]/60`} style={{ color: INK }} />
              {phone.length >= 8 && <span className="absolute right-4 top-1/2 -translate-y-1/2 text-lg" style={{ color: INK }} aria-hidden="true">✓</span>}
            </div>
          </div>
        </div>
        <div>
          <label htmlFor="lib-persona" className={label} style={{ background: INK }}>Call as Persona</label>
          <select id="lib-persona" value={persona} onChange={(e) => setPersona(e.target.value)} className={`${field} text-[15px]`} style={{ color: INK }}>
            {personas.map((p) => <option key={p.id} value={p.id}>{p.dropdownLabel}</option>)}
          </select>
        </div>
        {error && <div role="alert" className="rounded-lg border border-white/40 px-4 py-3 text-white text-sm" style={{ background: INK }}>{error}</div>}
        <button type="submit" disabled={!isValid || loading}
          className="w-full text-white font-bold text-lg py-[18px] rounded-xl shadow-[0_6px_24px_rgba(0,0,0,0.15)] hover:-translate-y-0.5 hover:shadow-[0_10px_32px_rgba(0,0,0,0.2)] active:scale-[0.98] transition-all duration-300 disabled:opacity-60 disabled:hover:translate-y-0 disabled:cursor-not-allowed"
          style={{ ...HEAD, background: FORM }}>
          {loading ? "Connecting…" : success ? `✅ ${botName} is calling you` : "Call me →"}
        </button>
        <p className="text-[13px] text-white rounded px-2 py-1 text-center italic" role="status" style={{ background: INK }}>
          {success ? `${botName} will call you in a few seconds.` : `${botName} will call you in ${language}. Talk as this person for 2 to 3 minutes.`}
        </p>
      </form>
    </motion.div>
  );
}
