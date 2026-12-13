import { ImageResponse } from "next/og";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "Send a personal holiday wish";

export default function Image() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%", height: "100%", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center",
          background: "linear-gradient(#1d3b2a,#07150e)", color: "#fff8ec",
        }}
      >
        <div style={{ fontSize: 110 }}>🎄🎁🎆</div>
        <div style={{ fontSize: 68, fontWeight: 700, color: "#f5c542", marginTop: 20 }}>Send a wish they&apos;ll remember</div>
        <div style={{ fontSize: 38, marginTop: 16 }}>Personal. Animated. Free. Shared on WhatsApp.</div>
      </div>
    ),
    size,
  );
}
