"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { cdn, greeting, type Wish } from "@/lib/wish";

type Props = { wish: Wish; year: number | null; sound: boolean; children: React.ReactNode };

const INTRO_MS = 3500;
const PHOTO_MS = 5000;

/** Full-screen, story-style slideshow: a title slide, each photo or video, then the message. */
export default function Slides({ wish, year, sound, children }: Props) {
  const media = wish.media ?? [];
  const count = media.length + 2; // intro + media + message
  const [i, setI] = useState(0);
  const touchX = useRef<number | null>(null);
  const video = useRef<HTMLVideoElement>(null);

  const next = useCallback(() => setI((n) => Math.min(n + 1, count - 1)), [count]);
  const prev = () => setI((n) => Math.max(n - 1, 0));

  // Photos and the title advance on a timer; videos advance when they end; the last slide stays.
  const m = i > 0 && i <= media.length ? media[i - 1] : null;
  useEffect(() => {
    if (i === count - 1 || m?.kind === "video") return;
    const id = setTimeout(next, i === 0 ? INTRO_MS : PHOTO_MS);
    return () => clearTimeout(id);
  }, [i, m, count, next]);

  function onTap(e: React.MouseEvent) {
    if ((e.target as HTMLElement).closest("a,button")) return;
    if (e.clientX < window.innerWidth / 3) prev();
    else next();
  }

  return (
    <div
      className="slides"
      onClick={onTap}
      onTouchStart={(e) => (touchX.current = e.touches[0].clientX)}
      onTouchEnd={(e) => {
        if (touchX.current === null) return;
        const dx = e.changedTouches[0].clientX - touchX.current;
        if (Math.abs(dx) > 50) (dx < 0 ? next : prev)();
        touchX.current = null;
      }}
    >
      <div className="bars">
        {Array.from({ length: count }, (_, n) => (
          <span key={n} className={n < i ? "done" : n === i ? "now" : ""}>
            <i
              style={{
                animationDuration: n === i && m?.kind !== "video" && i < count - 1 ? `${i === 0 ? INTRO_MS : PHOTO_MS}ms` : undefined,
              }}
            />
          </span>
        ))}
      </div>

      {i === 0 && (
        <div className="slide center" key="intro">
          <p className="sub greet">{greeting(wish, year)}</p>
          <div className="to reveal">{wish.to}</div>
          {wish.from && <p className="sub reveal">from {wish.from}</p>}
        </div>
      )}

      {m && (
        <div className="slide" key={i}>
          {m.kind === "image" ? (
            <img className="slide-media" src={cdn(m.url, "w_1600")} alt={m.caption || ""} />
          ) : (
            <video
              ref={video}
              className="slide-media"
              src={m.url}
              autoPlay
              playsInline
              muted={sound}
              onEnded={next}
              onError={next}
            />
          )}
          {m.caption && <p className="caption">{m.caption}</p>}
        </div>
      )}

      {i === count - 1 && (
        <div className="slide center scroll" key="end">
          <div className="msg reveal">{wish.m}</div>
          {wish.from && <div className="from reveal">with love, {wish.from}</div>}
          <div className="slide-actions">{children}</div>
          <button className="btn ghost" onClick={() => setI(0)}>↺ Watch again</button>
        </div>
      )}
    </div>
  );
}
