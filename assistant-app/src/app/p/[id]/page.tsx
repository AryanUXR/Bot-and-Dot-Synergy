import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { photoRefs } from "@/lib/store";
import { resolveShared } from "@/lib/share";
import { Public_Sans, Titillium_Web } from "next/font/google";
import SharePage from "@/components/SharePage";

// The Dots library fonts (starter/library/src/index.css).
const heading = Titillium_Web({ subsets: ["latin"], weight: ["400", "600", "700"], variable: "--font-heading" });
const body = Public_Sans({ subsets: ["latin"], variable: "--font-body" });

// A shared prototype: /p/<share name> (or the project id). The preview card is opengraph-image.tsx.
type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await resolveShared((await params).id);
  const b = p?.assets.brief;
  const title = b ? `${b.bot_name} · ${b.title}` : "Blue Dots prototype";
  const description = b ? `${b.tagline} A Blue Dots prototype for ${b.place.split(",")[0]}: call the bot and see the map.` : "A Blue Dots prototype.";
  return { title, description, openGraph: { title, description, type: "website", siteName: "Blue Dots" }, twitter: { card: "summary_large_image", title, description } };
}

export default async function Share({ params }: Props) {
  const p = await resolveShared((await params).id);
  if (!p?.assets.brief) notFound();
  const { brief, personas, schema, map, bot } = p.assets;
  const photos = await photoRefs(p);
  return (
    <div className={`${heading.variable} ${body.variable}`}>
      <SharePage projectId={p.id} assets={{ brief, personas, schema, map, photos, bot: bot ? { ...bot, agent_id: "", prompt: undefined } : undefined }} />
    </div>
  );
}
