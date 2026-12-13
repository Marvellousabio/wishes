import { ImageResponse } from "next/og";
import { decodeWish, occasion } from "@/lib/wish";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "A special holiday wish";

const dots = Array.from({ length: 60 }, (_, i) => ({ x: (i * 397) % 1200, y: (i * 233) % 630, s: 3 + (i % 5) }));

/** The WhatsApp preview for each wish shows the recipient's name. */
export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  const w = decodeWish((await params).id);
  const ny = w?.t === "ny";
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%", height: "100%", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center",
          background: ny ? "linear-gradient(#1b1f4a,#05061a)" : "linear-gradient(#1d3b2a,#07150e)", color: "#fff8ec", position: "relative",
        }}
      >
        {dots.map((d, i) => (
          <div key={i} style={{ position: "absolute", left: d.x, top: d.y, width: d.s, height: d.s, borderRadius: 99, background: ny ? "#f5c542" : "#fff" }} />
        ))}
        <div style={{ fontSize: 110 }}>{ny ? "🎆" : "🎁"}</div>
        <div style={{ fontSize: 76, fontWeight: 700, color: "#f5c542", marginTop: 10 }}>{w ? w.to : "A special wish"}</div>
        <div style={{ fontSize: 44, marginTop: 14 }}>
          {w ? `you have a ${occasion(w.t)} wish${w.from ? ` from ${w.from}` : ""}` : "is waiting for you"}
        </div>
        <div style={{ fontSize: 32, marginTop: 30, opacity: 0.8 }}>Tap to open it ✨</div>
      </div>
    ),
    size,
  );
}
