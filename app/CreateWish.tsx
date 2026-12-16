"use client";
import { useEffect, useState } from "react";
import { track } from "@vercel/analytics";
import Fx from "@/components/Fx";
import Ad from "@/components/Ad";
import WishWriter from "@/components/WishWriter";
import Scheduler from "@/components/Scheduler";
import MediaPicker, { type MediaItem } from "@/components/MediaPicker";
import MusicPicker, { type MusicChoice } from "@/components/MusicPicker";
import { defaultTrack } from "@/lib/music";
import {
  encodeWish,
  occasion,
  occasionEmoji,
  pageStyle,
  seasonTheme,
  STYLES,
  SUGGESTIONS,
  THEMES,
  type Theme,
  type View,
  type Wish,
} from "@/lib/wish";

const isSuggestion = (m: string) => Object.values(SUGGESTIONS).flat().includes(m);

export default function CreateWish() {
  const [theme, setTheme] = useState<Theme>("bday");
  const [to, setTo] = useState("");
  const [from, setFrom] = useState("");
  const [age, setAge] = useState("");
  const [style, setStyle] = useState(0);
  const [music, setMusic] = useState<MusicChoice>({ a: "hb" });
  const [msg, setMsg] = useState(SUGGESTIONS.bday[0]);
  const [media, setMedia] = useState<MediaItem[]>([]);
  const [view, setView] = useState<View>("slides");
  const [link, setLink] = useState("");
  const [copied, setCopied] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [canShare, setCanShare] = useState(false);

  function pick(t: Theme) {
    setTheme(t);
    setStyle(0);
    // Follow the occasion unless the sender chose their own audio or no music.
    setMusic((m) => (m.a === "custom" || m.a === "0" ? m : { a: defaultTrack(t) }));
    setMsg((m) => (!m || isSuggestion(m) ? SUGGESTIONS[t][0] : m));
  }

  useEffect(() => {
    setCanShare(typeof navigator.share === "function");
    // "Send one back" arrives as /?to=…&from=…&t=…
    const q = new URLSearchParams(location.search);
    const qt = q.get("t") as Theme | null;
    pick(qt && THEMES.includes(qt) ? qt : seasonTheme());
    if (q.get("to")) setTo(q.get("to")!.slice(0, 40));
    if (q.get("from")) setFrom(q.get("from")!.slice(0, 40));
  }, []);

  const uploading = !!music.uploading || media.some((m) => m.pct !== undefined);
  const ready = media.filter((m) => m.url && !m.error);
  const rich = ready.length > 0 || !!music.audio;

  async function create() {
    if (!to.trim()) return document.getElementById("to")?.focus();
    if (uploading) return;
    setError("");
    const ageN = Number(age);
    const w: Wish = {
      t: theme,
      to: to.trim(),
      from: from.trim(),
      m: msg.trim(),
      ...(style ? { s: style } : {}),
      ...(theme === "bday" && ageN > 0 ? { age: ageN } : {}),
      ...(music.a !== "custom" && music.a !== defaultTrack(theme) ? { a: music.a } : {}),
    };
    let id: string;
    if (rich) {
      // Photos, videos and recorded audio are too big for a link, so the wish is stored.
      setSaving(true);
      try {
        const res = await fetch("/api/wishes", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            ...w,
            view,
            audio: music.a === "custom" ? music.audio : undefined,
            media: ready.map(({ url, kind, caption }) => ({ url, kind, caption })),
          }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error);
        id = data.id;
      } catch (e) {
        setError((e as Error).message || "Could not save your wish. Please try again.");
        return;
      } finally {
        setSaving(false);
      }
    } else {
      id = await encodeWish(w);
    }
    setLink(`${location.origin}/w/${id}`);
    track("create", { theme, style, music: music.a, media: ready.length, view: ready.length ? view : "card" });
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

  const waText = `🎁 ${to.trim()}, I sent you a special ${occasion(theme)} wish! Tap to open 👉 ${link}`;
  async function nativeShare() {
    try {
      await navigator.share({ title: `A ${occasion(theme)} wish for ${to.trim()}`, text: waText.replace(link, "").trim(), url: link });
      track("share_native");
    } catch {}
  }

  return (
    <div style={pageStyle({ t: theme, s: style })}>
      <Fx theme={theme} color={STYLES[theme][style].dot} />
      <main>
        <h1>Send a wish they&apos;ll remember ✨</h1>
        <p className="sub">Birthdays, Christmas and New Year — with photos, videos and music. Free.</p>

        <div className="card">
          <label>Occasion</label>
          <div className="themes">
            {THEMES.map((t) => (
              <button key={t} className={theme === t ? "on" : ""} onClick={() => pick(t)}>
                {occasionEmoji(t)} {occasion(t)}
              </button>
            ))}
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

          <div className="row">
            <div style={{ flex: 1 }}>
              <label htmlFor="to">Their name</label>
              <input id="to" maxLength={40} value={to} onChange={(e) => setTo(e.target.value)} placeholder="e.g. Mummy, Ada, Pastor John" />
            </div>
            {theme === "bday" && (
              <div style={{ width: 96 }}>
                <label htmlFor="age">Turning</label>
                <input
                  id="age"
                  inputMode="numeric"
                  maxLength={3}
                  value={age}
                  onChange={(e) => setAge(e.target.value.replace(/\D/g, ""))}
                  placeholder="Age"
                />
              </div>
            )}
          </div>

          <label htmlFor="msg">Your message</label>
          <WishWriter theme={theme} to={to} from={from} age={Number(age) || undefined} onPick={setMsg} />
          <textarea id="msg" maxLength={rich ? 2000 : 400} value={msg} onChange={(e) => setMsg(e.target.value)} />
          <div className="chips">
            {SUGGESTIONS[theme].map((s) => (
              <button type="button" key={s} onClick={() => setMsg(s)}>
                {s.slice(0, 38)}…
              </button>
            ))}
          </div>

          <label>Photos &amp; videos</label>
          <MediaPicker items={media} setItems={setMedia} />

          {media.length > 0 && (
            <>
              <label>How should it be shown?</label>
              <div className="themes">
                <button className={view === "slides" ? "on" : ""} onClick={() => setView("slides")}>▶ Slides</button>
                <button className={view === "blog" ? "on" : ""} onClick={() => setView("blog")}>📜 Story</button>
              </div>
              <p className="hint">
                {view === "slides" ? "A full-screen slideshow they tap or swipe through." : "One scrolling page, like a blog post."}
              </p>
            </>
          )}

          <label>Music</label>
          <MusicPicker theme={theme} value={music} onChange={setMusic} />

          <label htmlFor="from">Your name</label>
          <input id="from" maxLength={40} value={from} onChange={(e) => setFrom(e.target.value)} placeholder="e.g. Tunde" />

          {error && <p className="error">{error}</p>}
          <button className="btn primary" onClick={create} disabled={uploading || saving}>
            {uploading ? "Uploading…" : saving ? "Saving…" : "Create my wish 🎁"}
          </button>
        </div>

        {link && (
          <div id="share" className="card" style={{ marginTop: 16 }}>
            <p style={{ textAlign: "center" }}>Your wish is ready! 🎉</p>
            <a
              className="btn wa"
              href={`https://wa.me/?text=${encodeURIComponent(waText)}`}
              target="_blank"
              rel="noopener"
              onClick={() => track("share_whatsapp")}
            >
              Send on WhatsApp
            </a>
            {canShare && <button className="btn ghost" onClick={nativeShare}>Share another way…</button>}
            <a className="btn ghost" href={`${link}/card`} download="wish.png" onClick={() => track("download_card")}>
              Save image for Status
            </a>
            <button className="btn ghost" onClick={copy}>{copied ? "Copied ✓" : "Copy link"}</button>
            <a className="btn ghost" href={link} target="_blank" rel="noopener">Preview</a>
            <Scheduler key={link} theme={theme} link={link} wa={waText} to={to.trim()} from={from.trim()} />
          </div>
        )}

        <Ad slot={process.env.NEXT_PUBLIC_AD_SLOT_CREATE} />
        <footer>
          Made with love ❤️ · <a href="/privacy">Privacy</a>
        </footer>
      </main>
    </div>
  );
}
