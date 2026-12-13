"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { track } from "@vercel/analytics";
import Fx from "@/components/Fx";
import { newYear, nyMidnight, pageStyle, styleOf, type Wish } from "@/lib/wish";

type Stage = "closed" | "shaking" | "bursting" | "open";

/** A short bell-like chime, only played if the visitor turned sound on. */
function chime() {
  const ac = new AudioContext();
  [784, 988, 1319].forEach((f, i) => {
    const o = ac.createOscillator();
    const g = ac.createGain();
    o.type = "sine";
    o.frequency.value = f;
    const t = ac.currentTime + i * 0.12;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.18, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.001, t + 1.2);
    o.connect(g).connect(ac.destination);
    o.start(t);
    o.stop(t + 1.3);
  });
}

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
  const [sound, setSound] = useState(false);
  const open = stage === "open";
  const [midnight, setMidnight] = useState(false);
  const [year, setYear] = useState<number | null>(null);
  useEffect(() => setYear(newYear()), []);
  const celebrate = useCallback(() => setMidnight(true), []);

  useEffect(() => {
    setSound(localStorage.getItem("wish-sound") === "on");
  }, []);
  const toggleSound = () => {
    setSound((s) => {
      localStorage.setItem("wish-sound", s ? "off" : "on");
      return !s;
    });
  };

  function unwrap() {
    if (stage !== "closed") return;
    track("open", { theme: wish.t });
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const reveal = () => {
      setStage("open");
      if (sound) chime();
    };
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
      <button className="sound" onClick={toggleSound} aria-label={sound ? "Turn sound off" : "Turn sound on"}>
        {sound ? "🔊" : "🔇"}
      </button>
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
        <footer>Made with love this season ❤️</footer>
      </main>
    </div>
  );
}
