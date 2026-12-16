"use client";
import { useState } from "react";
import { track } from "@vercel/analytics";
import type { Theme } from "@/lib/wish";

type Props = { theme: Theme; to: string; from: string; age?: number; onPick: (m: string) => void };

/** "Write it for me": asks who they are, what they love and do, then offers custom wishes. */
export default function WishWriter({ theme, to, from, age, onPick }: Props) {
  const [open, setOpen] = useState(false);
  const [f, setF] = useState({ relation: "", personality: "", loves: "", does: "" });
  const [busy, setBusy] = useState(false);
  const [wishes, setWishes] = useState<string[]>([]);
  const [picked, setPicked] = useState<string | null>(null);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value });

  async function generate() {
    setBusy(true);
    try {
      const res = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ t: theme, to, from, age, ...f }),
      });
      const data = await res.json();
      setWishes(data.wishes ?? []);
      track("generate", { theme, source: data.source });
    } catch {
      setWishes([]);
    } finally {
      setBusy(false);
    }
  }

  if (!open)
    return (
      <button type="button" className="btn ghost writer-open" onClick={() => setOpen(true)}>
        ✨ Write it for me
      </button>
    );

  return (
    <div className="writer">
      <p className="writer-title">✨ Tell us about {to.trim() || "them"} and we&apos;ll write it for you</p>
      <input value={f.relation} onChange={set("relation")} maxLength={60} placeholder="Who are they to you? e.g. my mum, best friend" />
      <input value={f.personality} onChange={set("personality")} maxLength={200} placeholder="What are they like? e.g. funny, kind, always on time" />
      <input value={f.loves} onChange={set("loves")} maxLength={200} placeholder="What do they love? e.g. jollof rice, Arsenal, travelling" />
      <input value={f.does} onChange={set("does")} maxLength={200} placeholder="What do they do? e.g. nurse, student, runs a bakery" />
      <button type="button" className="btn primary" onClick={generate} disabled={busy}>
        {busy ? "Writing…" : wishes.length ? "Write more ↻" : "Write my wishes"}
      </button>
      {wishes.length > 0 && (
        <div className="options">
          <p className="hint">Tap one to use it — you can still edit it below.</p>
          {wishes.map((w) => (
            <button
              type="button"
              key={w}
              className={`option ${picked === w ? "on" : ""}`}
              onClick={() => {
                setPicked(w);
                onPick(w);
              }}
            >
              {w}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
