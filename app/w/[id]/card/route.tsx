import { ImageResponse } from "next/og";
import { getWish } from "@/lib/store";
import { cdn, greeting, newYear, styleOf } from "@/lib/wish";

const W = 1080;
const H = 1920;
const dots = Array.from({ length: 90 }, (_, i) => ({ x: (i * 397) % W, y: (i * 233) % H, s: 4 + (i % 6) }));

/** A tall image of the opened card, sized for WhatsApp / Instagram Status. */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const w = await getWish((await params).id);
  if (!w) return new Response("Not found", { status: 404 });
  const st = styleOf(w);
  const ny = w.t === "ny";
  const photo = w.media?.find((m) => m.kind === "image")?.url;
  // Smaller text when there is a photo or a long message, so everything fits.
  const long = w.m.length + (w.media?.length ? 200 : 0);
  const msgSize = long > 400 ? 36 : long > 250 ? 44 : long > 120 ? 52 : 60;
  const m = w.m.length > 600 ? w.m.slice(0, 590) + "…" : w.m;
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
        <div style={{ fontSize: 56, opacity: 0.9 }}>{greeting(w, ny ? newYear() : null)}</div>
        {photo ? (
          <img src={cdn(photo, "w_1120,h_1120,c_fill", "f_jpg")} width={560} height={560} style={{ marginTop: 40, borderRadius: 40, objectFit: "cover", border: `8px solid ${st.accent}` }} />
        ) : null}
        <div style={{ fontSize: nameSize, fontWeight: 700, color: st.accent, marginTop: 40 }}>{w.to}</div>
        <div style={{ fontSize: msgSize, lineHeight: 1.45, marginTop: 50 }}>{m}</div>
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
