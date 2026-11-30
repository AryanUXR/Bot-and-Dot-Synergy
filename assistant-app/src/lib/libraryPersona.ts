// A persona in the Dots library's shape (starter/library/src/data/personas.ts and
// starter/UI-SPEC.md): the short role on the chip, the persona's own colour, 3 or 4 traits,
// the About paragraphs and the "Call as Persona" label. Personas written before 30 Nov 2026
// lack some fields; these fall back to what they have.
import type { Persona } from "./types";

// The library's persona colours, in card order.
export const PERSONA_COLOURS = ["#2563EB", "#0D9488", "#7C3AED", "#D97706"] as const;

export interface LibraryPersona {
  id: string;
  name: string;
  location: string; // the chip
  locationColor: string;
  gradientCSS: string;
  traits: string[];
  about: string[];
  questions: string[];
  dropdownLabel: string;
}

const sentences = (s: string) => s.match(/[^.!?]+[.!?]+/g)?.map((x) => x.trim()).filter(Boolean) ?? [s];
const lower = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);

export function libraryPersona(p: Persona, index: number, botName: string): LibraryPersona {
  const locationColor = PERSONA_COLOURS[index % PERSONA_COLOURS.length];
  // Older personas have no label: use their occupation if it is short, never a cut phrase.
  const job = p.occupation.split(/[,(;]/)[0].trim();
  const location = (p.label?.trim() || (job.length <= 28 ? job : p.side === "seeker" ? "Looking for help" : "Provider")).toUpperCase();
  const first = p.name.split(" ")[0];
  // Older personas have no call_reason: use the start of their need only if it fits whole.
  const clause = p.need.split(/[,.;]/)[0].trim();
  const reason = p.call_reason?.trim() || (clause.length <= 40 ? clause : "");
  return {
    id: p.id,
    name: p.name,
    location,
    locationColor,
    gradientCSS: `linear-gradient(135deg, #0A3D8F 0%, ${locationColor} 100%)`,
    traits: (p.traits?.length ? p.traits : [`${p.age}, ${p.occupation}`, `Lives in ${p.area}`, p.need]).slice(0, 4),
    // Older personas have no About: their story, then what they need, worded so any need reads right.
    about: p.about?.length ? p.about : [...sentences(p.story).slice(0, 2), `What ${first} wants from ${botName}: ${lower(p.need.replace(/\.$/, ""))}.`],
    questions: p.questions ?? [],
    dropdownLabel: `${p.name} · ${location.charAt(0) + location.slice(1).toLowerCase()}${reason ? ` (${reason})` : ""}`,
  };
}
