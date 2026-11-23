import { session } from "@/lib/session";
import { getProject, kvGet, kvSet, bump } from "@/lib/store";

// 👍/👎 on one assistant answer. Kept in its own key (fb:<project>), not inside the project, so a
// reply being saved at the same moment can't overwrite it. Each vote is also logged by day
// (feedback:log:<date>) with the question and answer, for reviewing what isn't useful.
type Ctx = { params: Promise<{ id: string }> };
export type Vote = "up" | "down";

export async function POST(req: Request, { params }: Ctx) {
  const s = await session();
  if (!s.ok || !s.workspace) return Response.json({ error: "Reload the page and try again." }, { status: 401 });
  const { id } = await params;
  const p = await getProject(id);
  if (!p || p.workspace !== s.workspace) return Response.json({ error: "Not found." }, { status: 404 });
  const { messageId, value } = (await req.json().catch(() => ({}))) as { messageId?: string; value?: Vote | null };
  if (value !== null && value !== "up" && value !== "down") return Response.json({ error: "Bad vote." }, { status: 400 });
  const i = p.ui.findIndex((m) => m.id === messageId && m.role === "assistant");
  if (i < 0) return Response.json({ error: "Not found." }, { status: 404 });

  const votes = JSON.parse((await kvGet(`fb:${id}`)) ?? "{}") as Record<string, Vote>;
  if (value) votes[messageId!] = value; else delete votes[messageId!];
  await kvSet(`fb:${id}`, JSON.stringify(votes));

  if (value) {
    const day = new Date().toISOString().slice(0, 10);
    bump(`feedback:${value}:${day}`).catch(() => {});
    const textOf = (k: number) => (p.ui[k]?.parts ?? []).filter((x) => x.type === "text").map((x) => (x as { text: string }).text).join(" ");
    const q = p.ui.slice(0, i).reverse().find((m) => m.role === "user");
    const entry = { at: Date.now(), value, project: id, message: messageId, who: s.email ?? "guest", question: q ? textOf(p.ui.indexOf(q)).slice(0, 500) : "", answer: textOf(i).slice(0, 1500) };
    const key = `feedback:log:${day}`;
    const log = JSON.parse((await kvGet(key)) ?? "[]") as unknown[];
    await kvSet(key, JSON.stringify([...log, entry].slice(-500)));
  }
  return Response.json({ ok: true });
}
