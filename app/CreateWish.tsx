"use client";
import { useEffect, useState } from "react";
import Fx from "@/components/Fx";
import { encodeWish, occasion, SUGGESTIONS, type Theme } from "@/lib/wish";

// From Dec 27 through January, default to New Year.
const seasonTheme = (): Theme => {
  const d = new Date();
  return d.getMonth() === 0 || (d.getMonth() === 11 && d.getDate() >= 27) ? "ny" : "xmas";
};
const isSuggestion = (m: string) => Object.values(SUGGESTIONS).flat().includes(m);

export default function CreateWish() {
  const [theme, setTheme] = useState<Theme>("xmas");
  const [to, setTo] = useState("");
  const [from, setFrom] = useState("");
  const [msg, setMsg] = useState(SUGGESTIONS.xmas[0]);
  const [link, setLink] = useState("");
  const [copied, setCopied] = useState(false);

  function pick(t: Theme) {
    setTheme(t);
    setMsg((m) => (!m || isSuggestion(m) ? SUGGESTIONS[t][0] : m));
  }

  useEffect(() => {
    const t = seasonTheme();
    if (t !== "xmas") pick(t);
  }, []);

  function create() {
    if (!to.trim()) {
      document.getElementById("to")?.focus();
      return;
    }
    setLink(`${location.origin}/w/${encodeWish({ t: theme, to: to.trim(), from: from.trim(), m: msg.trim() })}`);
    setCopied(false);
    setTimeout(() => document.getElementById("share")?.scrollIntoView({ behavior: "smooth" }), 50);
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
    } catch {
      prompt("Copy this link:", link);
    }
  }

  const waText = `🎁 ${to.trim()}, I sent you a special ${occasion(theme)} wish! Tap to open 👉 ${link}`;

  return (
    <div className={theme}>
      <Fx theme={theme} />
      <main>
        <h1>Send a wish they&apos;ll remember ✨</h1>
        <p className="sub">Personal, animated, free. Share it on WhatsApp in 10 seconds.</p>

        <div className="card">
          <label>Occasion</label>
          <div className="themes">
            <button className={theme === "xmas" ? "on" : ""} onClick={() => pick("xmas")}>🎄 Christmas</button>
            <button className={theme === "ny" ? "on" : ""} onClick={() => pick("ny")}>🎆 New Year</button>
          </div>

          <label htmlFor="to">Their name</label>
          <input id="to" maxLength={40} value={to} onChange={(e) => setTo(e.target.value)} placeholder="e.g. Mummy, Ada, Pastor John" />

          <label htmlFor="msg">Your message</label>
          <textarea id="msg" maxLength={400} value={msg} onChange={(e) => setMsg(e.target.value)} />
          <div className="chips">
            {SUGGESTIONS[theme].map((s) => (
              <button type="button" key={s} onClick={() => setMsg(s)}>{s.slice(0, 38)}…</button>
            ))}
          </div>

          <label htmlFor="from">Your name</label>
          <input id="from" maxLength={40} value={from} onChange={(e) => setFrom(e.target.value)} placeholder="e.g. Tunde" />

          <button className="btn primary" onClick={create}>Create my wish 🎁</button>
        </div>

        {link && (
          <div id="share" className="card" style={{ marginTop: 16 }}>
            <p style={{ textAlign: "center" }}>Your wish is ready! 🎉</p>
            <a className="btn wa" href={`https://wa.me/?text=${encodeURIComponent(waText)}`} target="_blank" rel="noopener">
              Send on WhatsApp
            </a>
            <button className="btn ghost" onClick={copy}>{copied ? "Copied ✓" : "Copy link"}</button>
            <a className="btn ghost" href={link} target="_blank" rel="noopener">Preview</a>
          </div>
        )}

        <div className="ad">{/* AD SLOT: create page */}</div>
        <footer>Made with love this season ❤️</footer>
      </main>
    </div>
  );
}
