"use client";
import { useEffect, useRef, useState } from "react";
import { defaultTrack, play, TRACKS } from "@/lib/music";
import { track } from "@vercel/analytics";
import Fx from "@/components/Fx";
import Ad from "@/components/Ad";
import { encodeWish, occasion, pageStyle, seasonTheme, STYLES, SUGGESTIONS, type Theme } from "@/lib/wish";

const isSuggestion = (m: string) => Object.values(SUGGESTIONS).flat().includes(m);

export default function CreateWish() {
  const [theme, setTheme] = useState<Theme>("xmas");
  const [to, setTo] = useState("");
  const [from, setFrom] = useState("");
  const [style, setStyle] = useState(0);
  const [music, setMusic] = useState("jb");
  const [previewing, setPreviewing] = useState<string | null>(null);
  const stopPreview = useRef<(() => void) | null>(null);
  useEffect(() => () => stopPreview.current?.(), []);

  function preview(id: string) {
    stopPreview.current?.();
    stopPreview.current = null;
    if (previewing === id) return setPreviewing(null);
    const tr = TRACKS.find((x) => x.id === id);
    if (!tr) return setPreviewing(null);
    stopPreview.current = play(tr);
    setPreviewing(id);
  }
  const [msg, setMsg] = useState(SUGGESTIONS.xmas[0]);
  const [link, setLink] = useState("");
  const [copied, setCopied] = useState(false);

  function pick(t: Theme) {
    setTheme(t);
    setStyle(0);
    // Follow the occasion unless the sender already chose something else.
    setMusic((a) => (a === defaultTrack(t === "ny" ? "xmas" : "ny") ? defaultTrack(t) : a));
    setMsg((m) => (!m || isSuggestion(m) ? SUGGESTIONS[t][0] : m));
  }

  useEffect(() => {
    // "Send one back" arrives as /?to=…&from=…&t=…
    const q = new URLSearchParams(location.search);
    const qt = q.get("t");
    const t = qt === "ny" || qt === "xmas" ? qt : seasonTheme();
    if (t !== "xmas") pick(t);
    if (q.get("to")) setTo(q.get("to")!.slice(0, 40));
    if (q.get("from")) setFrom(q.get("from")!.slice(0, 40));
  }, []);

  async function create() {
    if (!to.trim()) {
      document.getElementById("to")?.focus();
      return;
    }
    setLink(`${location.origin}/w/${await encodeWish({ t: theme, to: to.trim(), from: from.trim(), m: msg.trim(), ...(style ? { s: style } : {}), ...(music !== defaultTrack(theme) ? { a: music } : {}) })}`);
    track("create", { theme, style, music });
    stopPreview.current?.();
    stopPreview.current = null;
    setPreviewing(null);
    setCopied(false);
    setTimeout(() => document.getElementById("share")?.scrollIntoView({ behavior: "smooth" }), 50);
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      track("copy_link");
    } catch {
      prompt("Copy this link:", link);
    }
  }

  async function nativeShare() {
    try {
      await navigator.share({ title: `A ${occasion(theme)} wish for ${to.trim()}`, text: waText.replace(link, "").trim(), url: link });
      track("share_native");
    } catch {}
  }
  const [canShare, setCanShare] = useState(false);
  useEffect(() => setCanShare(typeof navigator.share === "function"), []);

  const waText = `🎁 ${to.trim()}, I sent you a special ${occasion(theme)} wish! Tap to open 👉 ${link}`;

  return (
    <div style={pageStyle({ t: theme, s: style })}>
      <Fx theme={theme} color={STYLES[theme][style].dot} />
      <main>
        <h1>Send a wish they&apos;ll remember ✨</h1>
        <p className="sub">Personal, animated, free. Share it on WhatsApp in 10 seconds.</p>

        <div className="card">
          <label>Occasion</label>
          <div className="themes">
            <button className={theme === "xmas" ? "on" : ""} onClick={() => pick("xmas")}>🎄 Christmas</button>
            <button className={theme === "ny" ? "on" : ""} onClick={() => pick("ny")}>🎆 New Year</button>
          </div>

          <label>Style</label>
          <div className="swatches">
            {STYLES[theme].map((st, i) => (
              <button
                key={st.name}
                type="button"
                className={style === i ? "on" : ""}
                onClick={() => setStyle(i)}
                style={{ background: `linear-gradient(135deg, ${st.top}, ${st.bottom})`, color: st.accent }}
              >
                {st.name}
              </button>
            ))}
          </div>

          <label>Music</label>
          <div className="tracks">
            {TRACKS.map((tr) => (
              <div key={tr.id} className={`track ${music === tr.id ? "on" : ""}`}>
                <button type="button" className="pick" onClick={() => setMusic(tr.id)}>
                  {music === tr.id ? "✓ " : ""}{tr.name}
                </button>
                <button type="button" className="play" onClick={() => preview(tr.id)} aria-label={`Preview ${tr.name}`}>
                  {previewing === tr.id ? "■" : "▶"}
                </button>
              </div>
            ))}
            <div className={`track ${music === "0" ? "on" : ""}`}>
              <button type="button" className="pick" onClick={() => setMusic("0")}>{music === "0" ? "✓ " : ""}No music</button>
            </div>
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
            <a className="btn wa" href={`https://wa.me/?text=${encodeURIComponent(waText)}`} target="_blank" rel="noopener" onClick={() => track("share_whatsapp")}>
              Send on WhatsApp
            </a>
            {canShare && <button className="btn ghost" onClick={nativeShare}>Share another way…</button>}
            <a className="btn ghost" href={`${link}/card`} download="wish.png" onClick={() => track("download_card")}>
              Save image for Status
            </a>
            <button className="btn ghost" onClick={copy}>{copied ? "Copied ✓" : "Copy link"}</button>
            <a className="btn ghost" href={link} target="_blank" rel="noopener">Preview</a>
          </div>
        )}

        <Ad slot={process.env.NEXT_PUBLIC_AD_SLOT_CREATE} />
        <footer>Made with love this season ❤️ · <a href="/privacy">Privacy</a></footer>
      </main>
    </div>
  );
}
