import { zipSync, strToU8 } from "fflate";
import { session } from "@/lib/session";
import { getPhoto, getProject, photoRefs } from "@/lib/store";
import { fileName, items, type Item } from "@/lib/export/content";
import { docMarkdown, toCsv, toDocx, toPdf, toXlsx } from "@/lib/export/render";

// Downloads for the Files tab and the Download menus: one item in one format
// (?item=brief&format=docx), or everything as a zip (?item=all&format=zip). Owner only.
export const runtime = "nodejs";
export const maxDuration = 60;

const TYPES = {
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  pdf: "application/pdf",
  md: "text/markdown; charset=utf-8",
  csv: "text/csv; charset=utf-8",
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  zip: "application/zip",
} as const;
type Format = keyof typeof TYPES;

async function render(i: Item, f: Format): Promise<Buffer | null> {
  if (f === "md") return Buffer.from(docMarkdown(i), "utf8");
  if (f === "docx") return toDocx(i);
  if (f === "pdf") return toPdf(i);
  if (i.type !== "table") return null;
  return f === "csv" ? toCsv(i) : f === "xlsx" ? toXlsx(i) : null;
}

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const s = await session();
  if (!s.ok || !s.workspace) return Response.json({ error: "Reload the page and try again." }, { status: 401 });
  const p = await getProject((await params).id);
  if (!p || p.workspace !== s.workspace) return Response.json({ error: "Not found." }, { status: 404 });
  const q = new URL(req.url).searchParams;
  const format = q.get("format") as Format;
  const want = q.get("item") ?? "";
  if (!(format in TYPES)) return Response.json({ error: "Unknown format." }, { status: 400 });
  const all = items(p.assets);
  const base = p.assets.brief ? fileName(p.assets.brief.title) : "blue-dots-files"; // the chat title is often just the first message
  const send = (body: Buffer, name: string) => new Response(new Uint8Array(body), {
    headers: { "Content-Type": TYPES[format], "Content-Disposition": `attachment; filename="${name}"; filename*=UTF-8''${encodeURIComponent(name)}`, "Cache-Control": "no-store" },
  });

  try {
    if (want === "all") {
      if (!all.length) return Response.json({ error: "Nothing to download yet." }, { status: 404 });
      const files: Record<string, Uint8Array> = {};
      const lines = [`# ${p.assets.brief?.title ?? p.title}`, "", "Made with the Blue Dots Assistant. All people and organisations are fictional.", ""];
      for (const i of all) {
        const name = fileName(i.title);
        const dir = i.type === "doc" ? "documents" : "tables";
        const fmts: Format[] = i.type === "doc" ? ["docx", "pdf", "md"] : ["csv", "xlsx"];
        for (const f of fmts) files[`${base}/${dir}/${name}.${f}`] = new Uint8Array((await render(i, f))!);
        lines.push(`- ${i.title}: ${dir}/${name}.${fmts.join(", .")}`);
      }
      const refs = await photoRefs(p);
      for (const per of p.assets.personas ?? []) {
        const ph = refs[per.id] ? await getPhoto(refs[per.id]) : null;
        if (ph) files[`${base}/photos/${fileName(per.name)}.${ph.mime.includes("png") ? "png" : "jpg"}`] = Buffer.from(ph.base64, "base64");
      }
      if (p.assets.map) files[`${base}/data/map.json`] = strToU8(JSON.stringify({ ...p.assets.map, sectors: p.assets.schema?.sectors }, null, 2));
      files[`${base}/README.md`] = strToU8(lines.join("\n") + "\n");
      return send(Buffer.from(zipSync(files, { level: 6 })), `${base}.zip`);
    }
    const item = all.find((i) => i.id === want);
    if (!item) return Response.json({ error: "That file isn't there any more." }, { status: 404 });
    const body = await render(item, format);
    if (!body) return Response.json({ error: "That format isn't available for this file." }, { status: 400 });
    return send(body, `${fileName(item.title)}.${format}`);
  } catch (e) {
    console.error("[export]", want, format, e);
    return Response.json({ error: "The file couldn't be made. Try again." }, { status: 500 });
  }
}
