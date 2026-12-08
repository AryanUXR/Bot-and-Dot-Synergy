#!/usr/bin/env node
// How plain are the assistant's answers to concept questions?
//   node sim/plain-check.mjs [--label before] [--repeat 2]
// Needs the dev server on http://localhost:3100. Asks each question in a fresh chat and counts
// jargon words, unexplained acronyms and long sentences. Writes sim/runs/<stamp>-plain-<label>.json.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const BASE = process.env.SIM_BASE ?? "http://localhost:3100";
const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf(`--${k}`); return i >= 0 ? args[i + 1] : d; };
const LABEL = opt("label", "run");
const RESCORE = opt("rescore", ""); // re-judge a saved run instead of asking again
const REPEAT = Number(opt("repeat", "2"));

export const QUESTIONS = [
  "What is Blue Dots?",
  "What is the value proposition of Blue Dots? Why should a government or a funder care?",
  "How is Blue Dots different from a job portal like the National Career Service?",
  "What is the Blue Dots Economy idea?",
  "What do the different dot colours mean?",
  "Who owns the data in Blue Dots?",
  "What has Blue Dots shown so far in Ghaziabad and Dharwad?",
  "How would my district start using Blue Dots?",
];

// Words a district official or NGO worker reading on a phone may not know, or that sound like a report.
export const JARGON = [
  /\bMSMEs?\b/, /\bmobilis\w*/i, /\bsurfac(e|ed|es|ing)\b/i, /\bcumulative\w*/i, /\bgo-live\b/i, /\bwent live\b/i,
  /\bDPGs?\b/, /\bdigital public (good|infrastructure)s?\b/i, /\badopters?\b/i, /\bimplementations?\b/i, /\baggregators?\b/i,
  /\bsignals?\b/i, /\bleading indicators?\b/i, /\blagging\b/i, /\becosystems?\b/i, /\bstakeholders?\b/i, /\bleverag\w*/i,
  /\bhigh availability\b/i, /\bdisaster recovery\b/i, /\bopen-source\b/i, /\binfrastructure\b/i, /\bschema\b/i,
  /\bonboard\w*/i, /\bdiscoverab\w*/i, /\binteroperab\w*/i, /\bconfigur\w*/i, /\bdeploy\w*/i, /\bCSR\b/, /\binterventions?\b/i,
  /\b(demand|supply)[- ]side\b/i, /\bbeneficiar\w*/i, /\blast[- ]mile\b/i, /\bunlock\w*/i, /\bholistic\b/i, /\bgranular\b/i,
  /\bstewardship\b/i, /\banchor(s|ed)?\b/i, /\bverticals?\b/i, /\buse cases?\b/i, /\bscal(e|ing) up\b/i, /\bat scale\b/i,
  /\bframework\b/i, /\bpilots?\b/i, /\bmodalit\w*/i, /\bcatalys\w*/i, /\bsynerg\w*/i, /\boptimi[sz]\w*/i,
];
const KNOWN_ACRONYMS = new Set(["AI", "NGO", "NGOs", "SMS", "QR", "ID", "IDs", "OK", "UP", "PM", "IT", "TV", "CEO", "EkStep", "AWS"]);

const strip = (t) => t.replace(/\[[^\]]*\]/g, "").replace(/\*\*/g, "");
export function measure(text) {
  const plain = strip(text);
  const words = plain.split(/\s+/).filter(Boolean);
  const sentences = plain.split(/(?<=[.?!])\s+|\n+/).map((s) => s.trim()).filter((s) => s.split(/\s+/).length > 2);
  const lens = sentences.map((s) => s.split(/\s+/).length);
  const jargon = [];
  for (const re of JARGON) for (const m of plain.matchAll(new RegExp(re.source, re.flags.includes("i") ? "gi" : "g"))) jargon.push(m[0]);
  const acronyms = [...plain.matchAll(/\b[A-Z]{2,6}s?\b/g)].map((m) => m[0]).filter((a) => !KNOWN_ACRONYMS.has(a) && !jargon.includes(a));
  return {
    words: words.length,
    sentences: sentences.length,
    avgSentence: lens.length ? +(lens.reduce((a, b) => a + b, 0) / lens.length).toFixed(1) : 0,
    longSentences: lens.filter((n) => n > 25).length,
    jargon, acronyms,
  };
}

// A reader check: a separate model reads each reply as a busy block officer would.
const repo = path.resolve(here, "..", "..");
const apiKey = fs.readFileSync(path.join(repo, "raya/.env"), "utf8").match(/^ANTHROPIC_API_KEY=(.*)$/m)?.[1]?.trim();
const READER = `You are a block development officer in a north Indian district. You read English well enough for work, but it is your second language, and you read this on your phone between meetings. You have never read a policy paper or a tech report.
Read the reply below (text in square brackets is a source label: ignore it). List every word or phrase you would not understand on first reading, or that sounds like a report or a consultant rather than a person talking: jargon, acronyms, abstract nouns, borrowed phrases. Then score how easy the whole reply is to understand, 1 (hard) to 5 (I got all of it at once).
Answer only with JSON: {"hard": ["..."], "score": n}`;
async function readerCheck(text) {
  const r = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "content-type": "application/json", "x-api-key": apiKey, "anthropic-version": "2023-06-01" },
    body: JSON.stringify({ model: "claude-sonnet-5-5", max_tokens: 800, system: READER, messages: [{ role: "user", content: strip(text) }] }),
  });
  const j = await r.json();
  const t = (j.content ?? []).filter((b) => b.type === "text").map((b) => b.text).join("");
  try { return JSON.parse(t.slice(t.indexOf("{"), t.lastIndexOf("}") + 1)); } catch { return { hard: [], score: null, error: t.slice(0, 200) || JSON.stringify(j).slice(0, 200) }; }
}

async function signIn() {
  const r = await fetch(`${BASE}/`, { redirect: "manual" });
  return r.headers.getSetCookie().map((c) => c.split(";")[0]).join("; ");
}
async function ask(cookie, projectId, message) {
  const r = await fetch(`${BASE}/api/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Cookie: cookie, "x-bd-sim": "1" },
    body: JSON.stringify({ projectId, message }),
  });
  if (!r.ok) return `ERROR ${r.status}`;
  let text = "";
  for (const chunk of (await r.text()).split("\n\n")) {
    if (!chunk.startsWith("data: ")) continue;
    const e = JSON.parse(chunk.slice(6));
    if (e.type === "text") text += e.delta;
  }
  return text;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  let results = [];
  if (RESCORE) {
    results = JSON.parse(fs.readFileSync(RESCORE, "utf8")).results.map(({ q, k, text }) => ({ q, k, text, ...measure(text) }));
  } else {
    const cookie = await signIn();
    const jobs = QUESTIONS.flatMap((q, qi) => Array.from({ length: REPEAT }, (_, k) => ({ q, qi, k })));
    for (let i = 0; i < jobs.length; i += 4) {
      results.push(...await Promise.all(jobs.slice(i, i + 4).map(async ({ q, qi, k }) => {
        const text = await ask(cookie, `plain${LABEL.replace(/\W/g, "")}${qi}${k}${Date.now().toString(36)}`, q);
        return { q, k, text, ...measure(text) };
      })));
    }
  }
  for (let i = 0; i < results.length; i += 8) {
    const checks = await Promise.all(results.slice(i, i + 8).map((r) => readerCheck(r.text)));
    checks.forEach((c, j) => { results[i + j].reader = c; });
  }
  const n = results.length;
  const sum = (f) => results.reduce((a, r) => a + f(r), 0);
  const summary = {
    label: LABEL, replies: n,
    jargonPerReply: +(sum((r) => r.jargon.length) / n).toFixed(2),
    acronymsPerReply: +(sum((r) => r.acronyms.length) / n).toFixed(2),
    avgSentence: +(sum((r) => r.avgSentence) / n).toFixed(1),
    longSentencesPerReply: +(sum((r) => r.longSentences) / n).toFixed(2),
    wordsPerReply: Math.round(sum((r) => r.words) / n),
    readerScore: +(sum((r) => r.reader?.score ?? 0) / n).toFixed(2),
    readerHardPerReply: +(sum((r) => r.reader?.hard?.length ?? 0) / n).toFixed(2),
    topJargon: Object.entries(results.flatMap((r) => r.jargon.map((j) => j.toLowerCase())).reduce((m, j) => ((m[j] = (m[j] ?? 0) + 1), m), {})).sort((a, b) => b[1] - a[1]).slice(0, 12),
  };
  const stamp = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);
  fs.mkdirSync(path.join(here, "runs"), { recursive: true });
  const out = path.join(here, "runs", `${stamp}-plain-${LABEL}.json`);
  fs.writeFileSync(out, JSON.stringify({ summary, results }, null, 2));
  console.log(JSON.stringify(summary, null, 2));
  console.log(`\nwrote ${out}`);
}
