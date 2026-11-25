import { ImageResponse } from "next/og";
import { resolveShared } from "@/lib/share";
import { COLOURS } from "@/lib/types";

// The card people see when a prototype link is pasted into WhatsApp, email or a slide:
// the bot's name, what it's for, the place, and its real dots drawn in the one map blue.
export const runtime = "nodejs";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "Blue Dots prototype";

const BLUE = "#2563EB";

export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  const p = await resolveShared((await params).id);
  const b = p?.assets.brief;
  const map = p?.assets.map;
  const colour = b ? COLOURS[b.colour] : COLOURS.blue;

  // Fit the dots into the right-hand panel.
  const W = 460, H = 470, PAD = 36;
  const pts = (map?.dots ?? []).slice(0, 80);
  const lats = pts.map((d) => d.lat), lngs = pts.map((d) => d.lng);
  const minLat = Math.min(...lats), maxLat = Math.max(...lats), minLng = Math.min(...lngs), maxLng = Math.max(...lngs);
  const span = Math.max(maxLat - minLat, maxLng - minLng, 0.005);
  const pos = (lat: number, lng: number) => ({
    x: PAD + ((lng - minLng) / span) * (W - 2 * PAD) + ((span - (maxLng - minLng)) / span) * (W - 2 * PAD) / 2,
    y: PAD + ((maxLat - lat) / span) * (H - 2 * PAD) + ((span - (maxLat - minLat)) / span) * (H - 2 * PAD) / 2,
  });
  const you = map?.areas.find((a) => a.name === map.you_area);
  const providers = pts.filter((d) => d.kind === "provider").length;
  const requests = pts.length - providers;

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: "#F7F9FC", fontFamily: "sans-serif" }}>
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", width: 660, padding: "64px 56px 56px 72px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <div style={{ width: 22, height: 22, borderRadius: 11, background: colour.hex }} />
            <div style={{ fontSize: 26, color: "#334155", letterSpacing: 0.5 }}>{`${colour.label} prototype`}</div>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
            <div style={{ fontSize: 76, fontWeight: 700, color: "#0F172A", lineHeight: 1.02 }}>{b?.bot_name ?? "Blue Dots"}</div>
            <div style={{ fontSize: 36, color: "#1E293B", lineHeight: 1.2 }}>{(b?.title ?? p?.title ?? "A Blue Dots prototype").slice(0, 70)}</div>
            {b?.tagline && <div style={{ fontSize: 28, color: "#475569", lineHeight: 1.3 }}>{b.tagline.slice(0, 90)}</div>}
          </div>
          <div style={{ display: "flex", gap: 28, fontSize: 24, color: "#475569" }}>
            {b?.place && <div style={{ display: "flex" }}>{b.place.split(",")[0]}</div>}
            {b?.language && <div style={{ display: "flex" }}>{b.language}</div>}
            {pts.length > 0 && <div style={{ display: "flex" }}>{`${providers} helpers · ${requests} requests`}</div>}
          </div>
        </div>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "center", flex: 1, padding: "60px 60px 60px 0" }}>
          <div style={{ position: "relative", display: "flex", width: W, height: H, borderRadius: 28, background: "#E8EEF6", border: "2px solid #D5DFEB", overflow: "hidden" }}>
            {pts.map((d) => {
              const { x, y } = pos(d.lat, d.lng);
              const r = d.kind === "provider" ? 11 : 8;
              return (
                <div key={d.id} style={{ position: "absolute", left: x - r, top: y - r, width: r * 2, height: r * 2, borderRadius: r,
                  background: d.kind === "provider" ? BLUE : "#FFFFFF", border: `4px solid ${BLUE}`, boxShadow: "0 2px 6px rgba(15,23,42,0.18)" }} />
              );
            })}
            {you && pts.length > 0 && (() => {
              const { x, y } = pos(you.lat, you.lng);
              return (
                <div style={{ position: "absolute", left: x - 28, top: y - 28, width: 56, height: 56, borderRadius: 28, background: "rgba(37,99,235,0.22)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <div style={{ width: 30, height: 30, borderRadius: 15, background: "#0F172A", border: "6px solid #FFFFFF" }} />
                </div>
              );
            })()}
            {!pts.length && <div style={{ display: "flex", margin: "auto", fontSize: 28, color: "#64748B" }}>Map coming soon</div>}
          </div>
        </div>
      </div>
    ),
    size,
  );
}
