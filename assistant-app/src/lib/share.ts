import "server-only";
import { getProject, kvGet, kvSet, saveProject } from "./store";
import type { Project } from "./types";

// Readable share links: /p/elder-care-udupi instead of /p/<random id>. A project gets a name only
// when someone shares it, so nothing is public until it's shared. Names are first come, first
// served (share:<name> -> project id); renaming frees the old name.
export const SLUG_RE = /^[a-z0-9](?:[a-z0-9-]{1,46}[a-z0-9])$/;
const RESERVED = new Set(["admin", "api", "app", "login", "uat", "new", "share", "help", "about", "ekstep", "bluedots", "blue-dots", "map", "bot"]);

export function slugify(s: string): string {
  return s.toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "").replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 48).replace(/-+$/, "");
}

function suggest(p: Project): string {
  const b = p.assets.brief;
  const place = (b?.place ?? "").split(",")[0];
  const base = slugify(b ? `${b.bot_name} ${place}` : p.title) || "prototype";
  return base.length >= 3 ? base : `${base}-prototype`;
}

async function free(slug: string, projectId: string): Promise<boolean> {
  if (RESERVED.has(slug)) return false;
  const owner = await kvGet(`share:${slug}`);
  return !owner || owner === projectId;
}

// Give a project its share name (or change it). Returns the name, or an error to show.
export async function claimSlug(p: Project, wanted?: string): Promise<{ slug?: string; error?: string }> {
  if (wanted !== undefined) {
    const s = slugify(wanted);
    if (!SLUG_RE.test(s)) return { error: "Use 3 to 48 letters, numbers or dashes." };
    if (!(await free(s, p.id))) return { error: "That name is taken. Try adding the place or a number." };
    if (p.share_slug && p.share_slug !== s) await kvSet(`share:${p.share_slug}`, "");
    await kvSet(`share:${s}`, p.id);
    p.share_slug = s;
    await saveProject(p);
    return { slug: s };
  }
  if (p.share_slug) return { slug: p.share_slug };
  const base = suggest(p);
  for (let n = 1; n < 50; n++) {
    const s = n === 1 ? base : `${base.slice(0, 44)}-${n}`;
    if (await free(s, p.id)) {
      await kvSet(`share:${s}`, p.id);
      p.share_slug = s;
      await saveProject(p);
      return { slug: s };
    }
  }
  return { error: "Couldn't make a link name. Try again." };
}

// /p/<name or id> -> the project.
export async function resolveShared(key: string): Promise<Project | null> {
  const k = decodeURIComponent(key).toLowerCase();
  if (SLUG_RE.test(k)) {
    const id = await kvGet(`share:${k}`).catch(() => null);
    if (id) return getProject(id);
  }
  return getProject(key);
}
