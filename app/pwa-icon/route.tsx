import { ImageResponse } from "next/og";

/** App icon for the home screen and notifications, at /pwa-icon?s=192 or 512. */
export function GET(request: Request) {
  const s = Math.min(512, Math.max(48, Number(new URL(request.url).searchParams.get("s")) || 192));
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center",
          background: "linear-gradient(#5b1a5e,#140517)", fontSize: s * 0.6,
        }}
      >
        🎁
      </div>
    ),
    { width: s, height: s, headers: { "Cache-Control": "public, max-age=604800" } },
  );
}
