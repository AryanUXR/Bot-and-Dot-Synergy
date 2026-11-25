import { session } from "@/lib/session";
import { getProject } from "@/lib/store";
import { claimSlug } from "@/lib/share";

// Create (POST {}) or rename (POST { slug }) this prototype's share link.
type Ctx = { params: Promise<{ id: string }> };

export async function POST(req: Request, { params }: Ctx) {
  const s = await session();
  if (!s.ok || !s.workspace) return Response.json({ error: "Reload the page and try again." }, { status: 401 });
  const p = await getProject((await params).id);
  if (!p || p.workspace !== s.workspace) return Response.json({ error: "Not found." }, { status: 404 });
  if (!p.assets.brief) return Response.json({ error: "Build the brief first, then share." }, { status: 400 });
  const { slug } = (await req.json().catch(() => ({}))) as { slug?: string };
  const r = await claimSlug(p, typeof slug === "string" ? slug : undefined);
  if (r.error) return Response.json({ error: r.error }, { status: 409 });
  return Response.json({ slug: r.slug, url: `${new URL(req.url).origin}/p/${r.slug}` });
}
