"use client";
import { useEffect, useState } from "react";
import { track } from "@vercel/analytics";
import { needsHomeScreen, pushSupported, subscribeForReminder } from "@/lib/push";
import { newYear, occasion, type Theme } from "@/lib/wish";

type Props = { theme: Theme; link: string; wa: string; to: string; from: string };
type Saved = { sid: string; token: string; at: number; to: string; how: string };

const STORE = "wish-schedules";
const loadSaved = (): Saved[] => {
  try {
    return (JSON.parse(localStorage.getItem(STORE) ?? "[]") as Saved[]).filter((s) => s.at > Date.now());
  } catch {
    return [];
  }
};
const fmt = (t: number) =>
  new Date(t).toLocaleString(undefined, { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

/** The big moments for each occasion, in the sender's own time zone. */
function presets(theme: Theme): { label: string; at: number }[] {
  const now = new Date();
  if (theme === "ny") return [{ label: `Midnight — 00:00 on 1 Jan ${newYear()}`, at: new Date(newYear(), 0, 1).getTime() }];
  if (theme === "xmas") {
    const y = now.getMonth() === 11 && now.getDate() > 25 ? now.getFullYear() + 1 : now.getFullYear();
    return [{ label: `Christmas — 00:00 on 25 Dec ${y}`, at: new Date(y, 11, 25).getTime() }];
  }
  return [];
}

/** "Send it at the perfect moment": an alarm that opens WhatsApp, and/or automatic emails. */
export default function Scheduler({ theme, link, wa, to, from }: Props) {
  const [caps, setCaps] = useState({ ready: false, push: false, email: false });
  const options = presets(theme).filter((p) => p.at > Date.now() + 60_000);
  const [when, setWhen] = useState<string>(options[0] ? String(options[0].at) : "custom");
  const [custom, setCustom] = useState("");
  const [remind, setRemind] = useState(true);
  const [doEmail, setDoEmail] = useState(false);
  const [emails, setEmails] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState<Saved[]>([]);
  const [iphoneNote, setIphoneNote] = useState(false);

  useEffect(() => {
    fetch("/api/schedule").then((r) => r.json()).then(setCaps).catch(() => {});
    setSaved(loadSaved());
    setIphoneNote(needsHomeScreen());
  }, []);
  const persist = (list: Saved[]) => {
    localStorage.setItem(STORE, JSON.stringify(list));
    setSaved(list);
  };

  if (!caps.ready) return null;
  const canRemind = caps.push && pushSupported() && !iphoneNote;
  const at = when === "custom" ? (custom ? new Date(custom).getTime() : NaN) : Number(when);

  async function schedule() {
    setError("");
    const list = emails.split(/[\s,;]+/).map((e) => e.trim()).filter(Boolean);
    if (!(at > Date.now() + 60_000)) return setError("Pick a time at least a minute from now.");
    if (!(remind && canRemind) && !(doEmail && list.length)) return setError("Choose the alarm or add at least one email.");
    setBusy(true);
    try {
      const push = remind && canRemind ? await subscribeForReminder() : undefined;
      const res = await fetch("/api/schedule", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ at, link, wa, to, from, occ: occasion(theme), push, emails: doEmail ? list : [] }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      const how = [push && "alarm", doEmail && list.length && `${list.length} email${list.length > 1 ? "s" : ""}`].filter(Boolean).join(" + ");
      persist([...loadSaved(), { sid: data.sid, token: data.token, at, to, how }]);
      track("schedule", { theme, push: !!push, emails: doEmail ? list.length : 0 });
    } catch (e) {
      setError((e as Error).message || "Could not schedule it. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  async function cancel(s: Saved) {
    const res = await fetch("/api/schedule", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sid: s.sid, token: s.token }),
    });
    if (res.ok) persist(loadSaved().filter((x) => x.sid !== s.sid));
    else setError("Could not cancel. Please try again.");
  }

  return (
    <div className="scheduler">
      <p className="writer-title">⏰ Send it at the perfect moment</p>

      <label>When</label>
      {options.map((o) => (
        <label key={o.at} className="radio">
          <input type="radio" name="when" checked={when === String(o.at)} onChange={() => setWhen(String(o.at))} /> {o.label}
        </label>
      ))}
      <label className="radio">
        <input type="radio" name="when" checked={when === "custom"} onChange={() => setWhen("custom")} /> Pick a date &amp; time
      </label>
      {when === "custom" && <input type="datetime-local" value={custom} onChange={(e) => setCustom(e.target.value)} />}

      <label>How</label>
      {caps.push && (
        <label className="radio">
          <input type="checkbox" checked={remind && canRemind} disabled={!canRemind} onChange={(e) => setRemind(e.target.checked)} />
          🔔 Alarm on my phone — one tap sends it on WhatsApp to any chat or group
        </label>
      )}
      {caps.push && iphoneNote && (
        <p className="hint">
          On iPhone, first add this site to your Home Screen (Share → Add to Home Screen), then open it from there to set an alarm.
        </p>
      )}
      {caps.email && (
        <>
          <label className="radio">
            <input type="checkbox" checked={doEmail} onChange={(e) => setDoEmail(e.target.checked)} />
            ✉️ Email it to friends automatically
          </label>
          {doEmail && (
            <textarea
              value={emails}
              onChange={(e) => setEmails(e.target.value)}
              placeholder="ada@example.com, tunde@example.com (up to 20)"
            />
          )}
        </>
      )}
      {error && <p className="error">{error}</p>}
      <button className="btn primary" onClick={schedule} disabled={busy}>
        {busy ? "Scheduling…" : `Schedule${Number.isFinite(at) ? ` for ${fmt(at)}` : ""}`}
      </button>

      {saved.length > 0 && (
        <div className="scheduled">
          <p className="hint">Scheduled on this phone:</p>
          {saved.map((s) => (
            <div key={s.sid} className="scheduled-row">
              <span>
                {fmt(s.at)} · {s.to || "wish"} · {s.how}
              </span>
              <button onClick={() => cancel(s)}>Cancel</button>
            </div>
          ))}
          <p className="hint">Keep your phone on and online. The alarm can arrive a few seconds late.</p>
        </div>
      )}
    </div>
  );
}
