#!/usr/bin/env node
// Times real chat messages on production and UAT, from this machine, as a guest.
//   node sim/speed-check.mjs
// One warm-up message (so the knowledge cache is written once), then the same two questions on
// each site, alternating, twice. For each message: time to the first byte, to the first words,
// to "you can type again" (reply_done on builds that send it, else the end of the stream) and
// to the end of the stream. Deletes its test chats afterwards. Costs about $0.45.
const SITES = { prod: "https://assistant.bluedotseconomy.org", uat: "https://blue-dots-assistant-uat.vercel.app" };
const QUESTIONS = ["In two sentences, what is a dot?", "How is that different from a job portal?"];

async function guest(base) {
  const r = await fetch(`${base}/`, { redirect: "manual" });
  return r.headers.getSetCookie().map((c) => c.split(";")[0]).join("; ");
}

async function ask(base, cookie, projectId, message) {
  const t0 = performance.now();
  const r = await fetch(`${base}/api/chat`, { method: "POST", headers: { "Content-Type": "application/json", Cookie: cookie }, body: JSON.stringify({ projectId, message }) });
  const out = { status: r.status, region: r.headers.get("x-vercel-id")?.split("::").slice(-2, -1)[0], firstByte: null, firstText: null, canType: null, end: null, chars: 0 };
  if (!r.ok || !r.body) return out;
  const reader = r.body.getReader(), dec = new TextDecoder();
  let buf = "";
  for (;;) {
    const { value, done } = await reader.read();
    const t = Math.round(performance.now() - t0);
    if (done) { out.end = t; out.canType ??= t; break; }
    out.firstByte ??= t;
    buf += dec.decode(value, { stream: true });
    let i;
    while ((i = buf.indexOf("\n\n")) >= 0) {
      const chunk = buf.slice(0, i); buf = buf.slice(i + 2);
      if (!chunk.startsWith("data: ")) continue;
      const e = JSON.parse(chunk.slice(6));
      if (e.type === "text") { out.firstText ??= t; out.chars += e.delta.length; }
      if (e.type === "reply_done") out.canType ??= t;
    }
  }
  return out;
}

const cookies = { prod: await guest(SITES.prod), uat: await guest(SITES.uat) };
const made = [];
const id = (site, n) => { const x = `speed${site}${n}${Date.now().toString(36)}`; made.push([site, x]); return x; };

console.log("warm-up (writes the cache once)");
const w = await ask(SITES.prod, cookies.prod, id("prod", "w"), "Hi, what is Blue Dots in one sentence?");
console.log(`  prod warm-up: first words ${w.firstText} ms, can type ${w.canType} ms`);

const rows = [];
for (let round = 1; round <= 2; round++) {
  for (const site of round === 1 ? ["prod", "uat"] : ["uat", "prod"]) {
    const pid = id(site, round);
    for (const q of QUESTIONS) {
      const r = await ask(SITES[site], cookies[site], pid, q);
      rows.push({ site, round, q: q.slice(0, 28), ...r });
      console.log(`  ${site} r${round} ${r.region} | ${q.slice(0, 28).padEnd(28)} | status ${r.status} | first byte ${r.firstByte} | first words ${r.firstText} | can type ${r.canType} | end ${r.end} ms`);
    }
  }
}
const avg = (site, k) => Math.round(rows.filter((r) => r.site === site && r[k] != null).reduce((a, r) => a + r[k], 0) / rows.filter((r) => r.site === site && r[k] != null).length);
console.log("\naverage over 4 messages each (ms):");
for (const k of ["firstByte", "firstText", "canType", "end"]) console.log(`  ${k.padEnd(9)} prod ${String(avg("prod", k)).padStart(6)}   uat ${String(avg("uat", k)).padStart(6)}`);

for (const [site, pid] of made) await fetch(`${SITES[site]}/api/projects/${pid}`, { method: "DELETE", headers: { Cookie: cookies[site] } }).catch(() => {});
console.log(`deleted ${made.length} test chats`);
