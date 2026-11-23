import { nanoid } from "nanoid";
import { session } from "@/lib/session";
import { bump, count, kvSet } from "@/lib/store";
import { MAX_BYTES, kindOf, readFile, type Upload } from "@/lib/files";

// One file from the chat's paperclip. It's read straight away (so problems show on the chip,
// before sending) and kept under upload:<id> until the message that carries it is sent.
export const runtime = "nodejs";
export const maxDuration = 60;
const DAILY_UPLOADS = Number(process.env.ASSISTANT_DAILY_UPLOADS ?? 30);

export async function POST(req: Request) {
  const s = await session();
  if (!s.ok || !s.workspace) return Response.json({ error: "Reload the page and try again." }, { status: 401 });
  const day = new Date().toISOString().slice(0, 10);
  if (DAILY_UPLOADS > 0 && (await count(`uploads:${s.workspace}:${day}`)) >= DAILY_UPLOADS) {
    return Response.json({ error: `You've reached today's limit of ${DAILY_UPLOADS} files.` }, { status: 429 });
  }
  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) return Response.json({ error: "No file came through. Try again." }, { status: 400 });
  if (file.size > MAX_BYTES) return Response.json({ error: "That file is over 4 MB. Try a smaller version, or just the pages that matter." }, { status: 413 });
  if (!kindOf(file.name)) return Response.json({ error: "That file type isn't supported. Try PDF, Word, Excel, CSV, text or an image." }, { status: 415 });
  await bump(`uploads:${s.workspace}:${day}`).catch(() => {});
  try {
    const read = await readFile(file.name, Buffer.from(await file.arrayBuffer()));
    const u: Upload = { id: nanoid(14), ws: s.workspace, name: file.name.slice(0, 120), size: file.size, at: Date.now(), ...read };
    await kvSet(`upload:${u.id}`, JSON.stringify(u));
    return Response.json({ id: u.id, name: u.name, kind: u.kind, pages: u.pages, truncated: !!u.truncated });
  } catch (e) {
    console.warn("[upload]", file.name, e instanceof Error ? e.message : e);
    const msg = e instanceof Error && /scanned|no readable|isn't supported/.test(e.message) ? e.message : "That file couldn't be read. It may be damaged or password-protected.";
    return Response.json({ error: msg }, { status: 422 });
  }
}
