"use client";
import { useState } from "react";
import Link from "next/link";
import Fx from "@/components/Fx";
import type { Wish } from "@/lib/wish";

export default function OpenWish({ wish }: { wish: Wish }) {
  const [open, setOpen] = useState(false);

  const share = () =>
    window.open(
      `https://wa.me/?text=${encodeURIComponent(`Send a beautiful personal holiday wish for free 👉 ${location.origin}`)}`,
      "_blank",
    );

  return (
    <div className={wish.t}>
      <Fx theme={wish.t} intense={open} />
      <main>
        {!open ? (
          <>
            <button className="gift" onClick={() => setOpen(true)} aria-label="Open your wish">🎁</button>
            <p className="sub">{wish.to}, tap the gift to open your wish</p>
          </>
        ) : (
          <>
            <p className="sub greet">{wish.t === "ny" ? "🎆 Happy New Year 🎆" : "🎄 Merry Christmas 🎄"}</p>
            <div className="to reveal">{wish.to}</div>
            <div className="msg reveal">{wish.m}</div>
            {wish.from && <div className="from reveal">with love, {wish.from}</div>}
            <Link className="btn primary" href="/">💌 Send a wish back</Link>
            <button className="btn ghost" onClick={share}>Share this with someone</button>
          </>
        )}
        <footer>Made with love this season ❤️</footer>
      </main>
    </div>
  );
}
