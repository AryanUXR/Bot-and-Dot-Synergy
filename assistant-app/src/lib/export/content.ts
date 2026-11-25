// What each downloadable item contains, as Markdown (documents) or columns and rows (tables).
// One source for every format: Word and PDF are rendered from the same Markdown.
import type { Assets, GenFile } from "../types";
import { COLOURS } from "../types";

export type Item =
  | { id: string; title: string; type: "doc"; markdown: string }
  | { id: string; title: string; type: "table"; columns: string[]; rows: string[][] };

const VERDICT = { fits: "Fits", fits_with_changes: "Fits with changes", not_yet: "Not a fit yet" } as const;
const RESULT = { yes: "Yes", partly: "Partly", no: "No" } as const;
const esc = (s: string) => s.replace(/\|/g, "/").replace(/\n+/g, " ");
const mdTable = (cols: string[], rows: string[][]) =>
  [`| ${cols.map(esc).join(" | ")} |`, `| ${cols.map(() => "---").join(" | ")} |`, ...rows.map((r) => `| ${r.map((c) => esc(c ?? "")).join(" | ")} |`)].join("\n");

function fitDoc(a: Assets): string {
  const f = a.fit!;
  return [
    `# Fit check${a.brief ? `: ${a.brief.title}` : ""}`,
    `**Verdict: ${VERDICT[f.verdict]}.** ${f.summary}`,
    "## Criteria",
    mdTable(["Criterion", "Result", "Why"], f.criteria.map((c) => [c.name, RESULT[c.result], c.note])),
    ...(f.to_make_it_fit.length ? ["## To make it fit", f.to_make_it_fit.map((t) => `- ${t}`).join("\n")] : []),
  ].join("\n\n");
}

function briefDoc(a: Assets): string {
  const b = a.brief!;
  return [
    `# ${b.title}`,
    `*${b.tagline}*`,
    [`- **Dots colour:** ${COLOURS[b.colour]?.label ?? b.colour} (${COLOURS[b.colour]?.area ?? ""})`, `- **Place:** ${b.place}`, `- **Language:** ${b.language}`, `- **Voice bot:** ${b.bot_name}`].join("\n"),
    "## The problem", b.problem,
    "## Who is looking for help", b.seekers,
    "## Who provides", b.providers,
    "## Why nearness and voice matter", b.why_it_matters,
    ...(b.heading ? ["## Bot page", `**${b.heading}**`, b.subheading ?? ""] : []),
  ].join("\n\n");
}

function personasDoc(a: Assets): string {
  const out = [`# Personas${a.brief ? `: ${a.brief.title}` : ""}`, "All people are fictional."];
  for (const p of a.personas!) {
    out.push(`## ${p.name}`,
      `${p.age}, ${p.occupation}, ${p.area}. ${p.side === "seeker" ? "Looking for help" : "Provider"}.`,
      p.story, `**What they need:** ${p.need}`, `> ${p.quote}`);
    if (p.questions?.length) out.push("**Questions they might ask**", p.questions.map((q) => `- ${q}`).join("\n"));
  }
  return out.join("\n\n");
}

function schemaDoc(a: Assets): string {
  const s = a.schema!;
  const fields = (f: typeof s.seeker_fields) => mdTable(["Field", "Example", "Who sees it"], f.map((x) => [x.label, x.example, x.visible === "public" ? "Everyone" : "After connecting"]));
  return [
    `# Schema${a.brief ? `: ${a.brief.title}` : ""}`,
    "## Sectors", mdTable(["Sector", "Description"], s.sectors.map((x) => [x.label, x.description])),
    "## What people looking for help fill in", fields(s.seeker_fields),
    "## What providers fill in", fields(s.provider_fields),
    "## Consent and visibility", s.notes,
  ].join("\n\n");
}

export function personasTable(a: Assets): Item {
  return {
    id: "personas-table", title: "Personas", type: "table",
    columns: ["Name", "Side", "Age", "Area", "Occupation", "Story", "Need", "Quote", "Questions"],
    rows: a.personas!.map((p) => [p.name, p.side === "seeker" ? "Looking for help" : "Provider", String(p.age), p.area, p.occupation, p.story, p.need, p.quote, (p.questions ?? []).join(" / ")]),
  };
}

export function schemaTable(a: Assets): Item {
  const s = a.schema!;
  return {
    id: "schema-fields", title: "Schema fields", type: "table",
    columns: ["Side", "Key", "Field", "Example", "Who sees it"],
    rows: [
      ...s.seeker_fields.map((f) => ["Looking for help", f.key, f.label, f.example, f.visible === "public" ? "Everyone" : "After connecting"]),
      ...s.provider_fields.map((f) => ["Provider", f.key, f.label, f.example, f.visible === "public" ? "Everyone" : "After connecting"]),
    ],
  };
}

export function dotsTable(a: Assets): Item {
  const sector = (id: string) => a.schema?.sectors.find((s) => s.id === id)?.label ?? id;
  return {
    id: "map-dots", title: "Providers and requests", type: "table",
    columns: ["Name", "Type", "Sector", "Who they are", "Area", "Detail", "Offers or needs", "When", "Latitude", "Longitude"],
    rows: a.map!.dots.map((d) => [d.name, d.kind === "provider" ? "Provider" : "Request", sector(d.sector), d.org_type ?? "", d.area, d.detail, (d.offers ?? []).join("; "), d.hours ?? "", d.lat.toFixed(5), d.lng.toFixed(5)]),
  };
}

export const genItem = (f: GenFile): Item =>
  f.type === "table" ? { id: `file:${f.id}`, title: f.title, type: "table", columns: f.columns ?? [], rows: f.rows ?? [] } : { id: `file:${f.id}`, title: f.title, type: "doc", markdown: f.markdown ?? "" };

// Every downloadable item a project has, in the order the Files tab lists them.
export function items(a: Assets): Item[] {
  const out: Item[] = [];
  if (a.fit) out.push({ id: "fit", title: "Fit check", type: "doc", markdown: fitDoc(a) });
  if (a.brief) out.push({ id: "brief", title: "Use-case brief", type: "doc", markdown: briefDoc(a) });
  if (a.personas?.length) { out.push({ id: "personas", title: "Personas", type: "doc", markdown: personasDoc(a) }); out.push(personasTable(a)); }
  if (a.schema) { out.push({ id: "schema", title: "Schema", type: "doc", markdown: schemaDoc(a) }); out.push(schemaTable(a)); }
  if (a.map?.dots.length) out.push(dotsTable(a));
  for (const f of a.files ?? []) out.push(genItem(f));
  return out;
}

export function fileName(title: string): string {
  return title.normalize("NFKD").replace(/[^\w\s-]/g, "").trim().replace(/\s+/g, "-").toLowerCase().slice(0, 60) || "file";
}

// For Word, PDF and Markdown: coordinates only matter in the spreadsheet versions.
export function tableMarkdown(i: Extract<Item, { type: "table" }>): string {
  const keep = i.columns.map((c, n) => (/^(latitude|longitude)$/i.test(c) ? -1 : n)).filter((n) => n >= 0);
  return `# ${i.title}\n\n${mdTable(keep.map((n) => i.columns[n]), i.rows.map((r) => keep.map((n) => r[n] ?? "")))}`;
}
