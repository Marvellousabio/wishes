"use client";
import { useEffect, useRef } from "react";

import { ADSENSE_CLIENT } from "@/lib/ads";

declare global {
  interface Window { adsbygoogle?: unknown[] }
}

/** One responsive AdSense unit. Renders nothing until AdSense IDs are set. */
export default function Ad({ slot }: { slot?: string }) {
  const pushed = useRef(false);
  useEffect(() => {
    if (!ADSENSE_CLIENT || !slot || pushed.current) return;
    pushed.current = true;
    try {
      (window.adsbygoogle = window.adsbygoogle || []).push({});
    } catch {}
  }, [slot]);

  if (!ADSENSE_CLIENT || !slot) return null;
  return (
    <div className="ad">
      <ins
        className="adsbygoogle"
        style={{ display: "block" }}
        data-ad-client={ADSENSE_CLIENT}
        data-ad-slot={slot}
        data-ad-format="auto"
        data-full-width-responsive="true"
      />
    </div>
  );
}
