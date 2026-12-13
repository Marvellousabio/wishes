import { ImageResponse } from "next/og";
import { decodeWish, newYear, occasion, styleOf } from "@/lib/wish";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "A special holiday wish";

const dots = Array.from({ length: 60 }, (_, i) => ({ x: (i * 397) % 1200, y: (i * 233) % 630, s: 3 + (i % 5) }));

/** The WhatsApp preview for each wish shows the recipient's name. */
export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  const w = await decodeWish((await params).id);
  const ny = w?.t === "ny";
  const st = styleOf(w ?? { t: "xmas" });
  // Shrink long names so they stay on one or two lines.
  const n = w?.to.length ?? 0;
  const nameSize = n > 24 ? 52 : n > 14 ? 64 : 76;
  const fromName = w?.from && w.from.length > 22 ? w.from.slice(0, 21) + "…" : w?.from;
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%", height: "100%", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center",
          background: `linear-gradient(${st.top},${st.bottom})`, color: "#fff8ec", position: "relative",
        }}
      >
        {dots.map((d, i) => (
          <div key={i} style={{ position: "absolute", left: d.x, top: d.y, width: d.s, height: d.s, borderRadius: 99, background: st.dot }} />
        ))}
        <div style={{ fontSize: 110 }}>{ny ? "🎆" : "🎁"}</div>
        <div style={{ fontSize: nameSize, fontWeight: 700, color: st.accent, marginTop: 10, maxWidth: 1080, textAlign: "center" }}>{w ? w.to : "A special wish"}</div>
        <div style={{ fontSize: 44, marginTop: 14 }}>
          {w ? `you have a ${occasion(w.t)} wish${fromName ? ` from ${fromName}` : ""}` : "is waiting for you"}
        </div>
        <div style={{ fontSize: 32, marginTop: 30, opacity: 0.8 }}>{ny ? `Tap to open it ✨ Happy ${newYear()}!` : "Tap to open it ✨"}</div>
      </div>
    ),
    size,
  );
}
