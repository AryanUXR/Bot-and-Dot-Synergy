#!/usr/bin/env node
// Re-asks the questions the assistant handled badly in its first week live (28 Nov 2026 review),
// with fixed wording and no simulated user or judge, so the run stays cheap. Needs the dev server.
//   node sim/feedback-check.mjs --only platform        (one chat)
//   node sim/feedback-check.mjs --skip platform        (the rest)
// Writes sim/runs/<stamp>-feedback/answers.md with every reply, its tools and its cost.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const app = path.resolve(here, "..");
const BASE = process.env.SIM_BASE ?? "http://localhost:3100";
const args = process.argv.slice(2);
const opt = (k) => { const i = args.indexOf(`--${k}`); return i >= 0 ? args[i + 1].split(",") : null; };

const CHATS = [
  { id: "platform", turns: ["Is blue dots a platform"] },
  { id: "signup", turns: ["How do I sign up? Do I need to log in?"] },
  { id: "hr-platform", turns: ["I have my own HR platform. How does Blue Dots integrate with it?"] },
  { id: "who", turns: ["Who is behind Blue Dots, and who funds it?"] },
  { id: "dark-share", turns: ["What share of a district's economy is digitally dark?"] },
  { id: "roadmap", turns: ["What's the Blue Dots roadmap for 2027?"] },
  { id: "tamil", turns: ["Can the voice bot speak Tamil? We work in Coimbatore."] },
  { id: "repeat-and-sources", turns: ["please tell me how blue dots work.", "how to become a dot", "give me the impact numbers in Dharwad", "whats your source for this"] },
];
const only = opt("only"), skip = opt("skip");
const run = CHATS.filter((c) => (!only || only.includes(c.id)) && !(skip ?? []).includes(c.id));

const r0 = await fetch(`${BASE}/`, { redirect: "manual" });
const cookie = r0.headers.getSetCookie().map((c) => c.split(";")[0]).join("; ");
const stamp = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);
const out = path.join(here, "runs", `${stamp}-feedback`);
fs.mkdirSync(out, { recursive: true });
const lines = [`# Feedback check, ${stamp}`, ""];
let total = 0;

for (const c of run) {
  const projectId = `fbcheck${c.id.replace(/\W/g, "")}${Date.now().toString(36)}`.slice(0, 40);
  lines.push(`## ${c.id}`, "");
  for (const msg of c.turns) {
    const r = await fetch(`${BASE}/api/chat`, { method: "POST", headers: { "Content-Type": "application/json", Cookie: cookie, "x-bd-sim": "1" }, body: JSON.stringify({ projectId, message: msg }) });
    let text = "", tools = [], error = null;
    for (const chunk of (await r.text()).split("\n\n")) {
      if (!chunk.startsWith("data: ")) continue;
      const e = JSON.parse(chunk.slice(6));
      if (e.type === "text") text += e.delta;
      else if (e.type === "tool_done") tools.push(`${e.name}: ${e.summary}`);
      else if (e.type === "error") error = e.message;
    }
    lines.push(`**Q:** ${msg}`, "", `**A:** ${text.trim()}`, tools.length ? `\n*Tools:* ${tools.join("; ")}` : "", error ? `\n*Error:* ${error}` : "", "");
    console.log(`${c.id} | ${msg.slice(0, 40)} | ${text.length} chars${error ? ` | ERROR ${error}` : ""}`);
  }
  const f = path.join(app, ".data", encodeURIComponent(`project:${projectId}`));
  const raw = fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, "utf8")) : null;
  const p = typeof raw === "string" ? JSON.parse(raw) : raw;
  const usd = p?.usage?.usd ?? 0;
  total += usd;
  lines.push(`*Cost: $${usd.toFixed(3)}* (cache write ${p?.usage?.cache_write ?? 0}, cache read ${p?.usage?.cache_read ?? 0} tokens)`, "");
}
lines.push(`**Total: $${total.toFixed(3)}**`);
fs.writeFileSync(path.join(out, "answers.md"), lines.join("\n"));
console.log(`total $${total.toFixed(3)} -> ${path.relative(app, out)}/answers.md`);
