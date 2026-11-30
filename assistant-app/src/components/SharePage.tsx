"use client";
import dynamic from "next/dynamic";
import { useState } from "react";
import { Phone } from "lucide-react";
import type { Assets } from "@/lib/types";
import LibraryBotPage from "./LibraryBotPage";

const MapView = dynamic(() => import("./MapView"), { ssr: false, loading: () => <div className="skeleton h-full w-full rounded-none" /> });

// A shared prototype: the bot page in the Dots library standard (LibraryBotPage), and the dot map.
export default function SharePage({ projectId, assets }: { projectId: string; assets: Assets }) {
  const hasBot = !!(assets.bot && assets.personas?.length);
  const [tab, setTab] = useState<"bot" | "map">(hasBot ? "bot" : "map");
  if (!hasBot && !assets.map) {
    return <div className="grid min-h-screen place-items-center bg-white p-8 text-center text-[#334155]">This prototype is still being built. Check back soon.</div>;
  }
  if (tab === "bot" && hasBot) return <LibraryBotPage projectId={projectId} assets={assets} onMap={assets.map ? () => setTab("map") : undefined} />;
  return (
    <main className="relative h-screen bg-white">
      {hasBot && (
        <button type="button" onClick={() => setTab("bot")}
          className="absolute right-4 top-4 z-[1000] inline-flex h-10 items-center gap-2 rounded-full bg-gradient-to-r from-[#0B63CE] to-[#0A3D8F] px-4 text-sm font-semibold text-white shadow-lg">
          <Phone className="h-4 w-4" /> Call the bot
        </button>
      )}
      {assets.map && <div className="absolute inset-0"><MapView map={assets.map} schema={assets.schema} personas={assets.personas} /></div>}
    </main>
  );
}
