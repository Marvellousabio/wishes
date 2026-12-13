import { ImageResponse } from "next/og";
import { decodeWish, newYear, styleOf } from "@/lib/wish";

const W = 1080;
const H = 1920;
const dots = Array.from({ length: 90 }, (_, i) => ({ x: (i * 397) % W, y: (i * 233) % H, s: 4 + (i % 6) }));

/** A tall image of the opened card, sized for WhatsApp / Instagram Status. */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const w = await decodeWish((await params).id);
  if (!w) return new Response("Not found", { status: 404 });
  const st = styleOf(w);
  const ny = w.t === "ny";
  const msgSize = w.m.length > 250 ? 44 : w.m.length > 120 ? 52 : 60;
  const nameSize = w.to.length > 24 ? 80 : w.to.length > 14 ? 100 : 124;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%", height: "100%", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center",
          padding: "0 90px", background: `linear-gradient(${st.top},${st.bottom})`, color: "#fff8ec", position: "relative", textAlign: "center",
        }}
      >
        {dots.map((d, i) => (
          <div key={i} style={{ position: "absolute", left: d.x, top: d.y, width: d.s, height: d.s, borderRadius: 99, background: st.dot, opacity: 0.7 }} />
        ))}
        <div style={{ fontSize: 56, opacity: 0.9 }}>{ny ? `🎆 Happy ${newYear()} 🎆` : "🎄 Merry Christmas 🎄"}</div>
        <div style={{ fontSize: nameSize, fontWeight: 700, color: st.accent, marginTop: 40 }}>{w.to}</div>
        <div style={{ fontSize: msgSize, lineHeight: 1.45, marginTop: 50 }}>{w.m}</div>
        {w.from ? <div style={{ fontSize: 52, fontStyle: "italic", marginTop: 60, opacity: 0.9 }}>{`with love, ${w.from}`}</div> : null}
      </div>
    ),
    {
      width: W,
      height: H,
      headers: { "Content-Disposition": 'inline; filename="wish.png"', "Cache-Control": "public, max-age=86400" },
    },
  );
}
