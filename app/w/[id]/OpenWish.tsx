"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { play, trackOf } from "@/lib/music";
import Link from "next/link";
import { track } from "@vercel/analytics";
import Fx from "@/components/Fx";
import Ad from "@/components/Ad";
import { newYear, nyMidnight, pageStyle, styleOf, type Wish } from "@/lib/wish";

type Stage = "closed" | "shaking" | "bursting" | "open";

/** Counts down to midnight in the viewer's time zone, then celebrates. */
function Countdown({ onMidnight }: { onMidnight: () => void }) {
  const [left, setLeft] = useState<number | null>(null);
  useEffect(() => {
    const end = nyMidnight();
    if (!end) return;
    const tick = () => {
      const ms = end.getTime() - Date.now();
      setLeft(Math.max(0, ms));
      if (ms <= 0) {
        clearInterval(id);
        onMidnight();
      }
    };
    const id = setInterval(tick, 1000);
    tick();
    return () => clearInterval(id);
  }, [onMidnight]);
  if (left === null || left === 0) return null;
  const s = Math.floor(left / 1000);
  const parts = [
    [Math.floor(s / 86400), "days"],
    [Math.floor(s / 3600) % 24, "hrs"],
    [Math.floor(s / 60) % 60, "min"],
    [s % 60, "sec"],
  ] as const;
  return (
    <div className="countdown" aria-live="off">
      <p>Countdown to {newYear()}</p>
      <div>
        {parts.map(([n, l]) => (
          <span key={l}><b>{String(n).padStart(2, "0")}</b>{l}</span>
        ))}
      </div>
    </div>
  );
}

export default function OpenWish({ wish }: { wish: Wish }) {
  const [stage, setStage] = useState<Stage>("closed");
  const music = trackOf(wish.a, wish.t);
  const [sound, setSound] = useState(true);
  const stopRef = useRef<(() => void) | null>(null);
  const open = stage === "open";
  const [midnight, setMidnight] = useState(false);
  const [year, setYear] = useState<number | null>(null);
  useEffect(() => setYear(newYear()), []);
  const celebrate = useCallback(() => setMidnight(true), []);

  // Music plays by default; a visitor who muted it once stays muted.
  useEffect(() => {
    setSound(localStorage.getItem("wish-sound") !== "off");
    return () => stopRef.current?.();
  }, []);
  const startMusic = () => {
    if (music && !stopRef.current) stopRef.current = play(music);
  };
  const toggleSound = () => {
    const on = !sound;
    setSound(on);
    localStorage.setItem("wish-sound", on ? "on" : "off");
    if (on && stage !== "closed") startMusic();
    if (!on) {
      stopRef.current?.();
      stopRef.current = null;
    }
  };

  function unwrap() {
    if (stage !== "closed") return;
    track("open", { theme: wish.t, music: music?.id ?? "none" });
    // Start inside the tap itself: phones only allow sound that a tap starts.
    if (sound) startMusic();
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const reveal = () => setStage("open");
    if (reduce) return reveal();
    setStage("shaking");
    setTimeout(() => setStage("bursting"), 450);
    setTimeout(reveal, 800);
  }

  const back = `/?${new URLSearchParams({ t: wish.t, to: wish.from, from: wish.to })}`;
  const share = () => {
    track("share_site");
    window.open(
      `https://wa.me/?text=${encodeURIComponent(`Send a beautiful personal holiday wish for free 👉 ${location.origin}`)}`,
      "_blank",
    );
  };

  return (
    <div style={pageStyle(wish)}>
      <Fx theme={wish.t} color={styleOf(wish).dot} intense={open} finale={midnight} />
      {music && (
        <button className="sound" onClick={toggleSound} aria-label={sound ? "Turn music off" : "Turn music on"}>
          {sound ? "🔊" : "🔇"}
        </button>
      )}
      <main>
        {!open ? (
          <>
            <button
              className={`gift ${stage === "shaking" ? "shake" : stage === "bursting" ? "burst" : ""}`}
              onClick={unwrap}
              aria-label="Open your wish"
            >
              {wish.t === "ny" ? "🎁" : "🎁"}
            </button>
            <p className="sub">{wish.to}, tap the gift to open your wish</p>
          </>
        ) : (
          <>
            <p className="sub greet">{wish.t === "ny" ? (midnight ? `🎆 Happy ${year}! 🎆` : `🎆 Happy New Year${year ? ` ${year}` : ""} 🎆`) : "🎄 Merry Christmas 🎄"}</p>
            {wish.t === "ny" && !midnight && <Countdown onMidnight={celebrate} />}
            <div className="to reveal">{wish.to}</div>
            <div className="msg reveal">{wish.m}</div>
            {wish.from && <div className="from reveal">with love, {wish.from}</div>}
            <Link className="btn primary" href={wish.from ? back : "/"} onClick={() => track("send_back")}>
              💌 Send a wish back{wish.from ? ` to ${wish.from}` : ""}
            </Link>
            <a className="btn ghost" href={`${location.pathname}/card`} download="wish.png" onClick={() => track("download_card")}>
              Save this card
            </a>
            <button className="btn ghost" onClick={share}>Share this with someone</button>
          </>
        )}
        {/* Only after the card is opened, so the ad never gets in the way of the surprise. */}
        {open && <Ad slot={process.env.NEXT_PUBLIC_AD_SLOT_WISH} />}
        <footer>Made with love this season ❤️ · <a href="/privacy">Privacy</a></footer>
      </main>
    </div>
  );
}
