// Streams replies through ReplyGate in small chunks, with a fake model, to check what people would see.
// Run: npx jiti sim/guard-test.ts
import { ReplyGate } from "../src/lib/guard";

type Fake = { messages: { create: (args: unknown) => Promise<unknown> } };
const failing: Fake = { messages: { create: async () => { throw new Error("usage limit (fake)"); } } };
const fixing: Fake = { messages: { create: async () => ({ content: [{ type: "text", text: "In Hubli-Dharwad, applications rose 300% once the district promoted the voice number [F23]. Would you like more?" }] }) } };

async function run(name: string, reply: string | string[], client: Fake, expect: (shown: string) => boolean) {
  let shown = "";
  const g = new ReplyGate((t) => { shown += t; }, client as never, "test");
  // A string streams in 7-character chunks; an array streams exactly those chunks.
  const chunks = Array.isArray(reply) ? reply : reply.match(/[\s\S]{1,7}/g) ?? [];
  for (const c of chunks) g.push(c);
  const r = await g.end();
  const ok = expect(shown);
  console.log(`${ok ? "✓" : "✗"} ${name}${r.corrected ? " (corrected)" : ""}\n    shown: ${JSON.stringify(shown)}`);
  return ok;
}

const results = await Promise.all([
  run("Clean reply streams with readable markers",
    "In Ghaziabad, national portals listed 97 local jobs [F1]. In both Ghaziabad and Dharwad, over 70% of applications went to opportunities within 5 km of home [F208]. Want more?",
    failing, (s) => s.includes("[Key Details, p.7]") && s.includes("[Wadhwani Update, Seekers]") && !s.includes("F1") && !/\bKD\b/.test(s)),
  run("Wrong place, correction fails: the bad sentence is dropped",
    "In Ghaziabad, national portals listed 97 local jobs [F1]. In Ghaziabad, applications rose 300% once the district promoted the number [F23]. Would you like more?",
    failing, (s) => s.includes("97") && !s.includes("300%") && s.includes("Would you like more?")),
  run("Wrong place, correction works: the fixed sentence is shown",
    "In Ghaziabad, applications rose 300% once the district promoted the number [F23]. Would you like more?",
    fixing, (s) => s.includes("Hubli-Dharwad") && !s.includes("Ghaziabad")),
  run("Voice rules fixed in place",
    "Schools can be trusted collection points — and NGOs too. Shall I go on?",
    failing, (s) => s === "Schools can be credible collection points, and NGOs too. Shall I go on?"),
  run("A chunk ending right after a colon marker keeps the marker whole",
    ["Adopters keep control of their data [WU: Blue Dots DPGs]", ". Dots are shared only with consent [DS: Introduction]", ". Funders see needs early [LI: What Funders Could Back]", ". Want more?"],
    failing, (s) => s.includes("[Wadhwani Update, Blue Dots DPGs]") && s.includes("[Blue Dots docs site, Introduction]") && s.includes("[Leading Indicators note, What Funders Could Back]") && !/\[(WU|DS|LI)\b/.test(s)),
]);
console.log(results.every(Boolean) ? "\nall passing" : "\nsome failing");
