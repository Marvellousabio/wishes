"use client";
import { useEffect, useState } from "react";
import type { ReportGroup } from "@/lib/store";
import { cdn } from "@/lib/wish";

/** Private page for reviewing reported wishes. Needs the ADMIN_KEY set in Vercel. */
export default function Admin() {
  const [key, setKey] = useState("");
  const [groups, setGroups] = useState<ReportGroup[] | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState<string | null>(null);

  useEffect(() => setKey(sessionStorage.getItem("admin-key") ?? ""), []);

  async function load(k = key) {
    setError("");
    const res = await fetch("/api/admin", { headers: { "x-admin-key": k } });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) return setError(data.error ?? "Could not load reports.");
    sessionStorage.setItem("admin-key", k);
    setGroups(data.groups);
  }

  async function act(id: string, action: "remove" | "restore") {
    if (action === "remove" && !confirm("Delete this wish and all its photos, videos and audio for good?")) return;
    setBusy(id);
    const res = await fetch("/api/admin", {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-admin-key": key },
      body: JSON.stringify({ id, action }),
    });
    setBusy(null);
    if (!res.ok) return setError("That didn't work. Try again.");
    load();
  }

  return (
    <div className="page">
      <main className="admin">
        <h1>Reported wishes</h1>
        {groups === null ? (
          <div className="card">
            <label htmlFor="key">Admin key</label>
            <input id="key" type="password" value={key} onChange={(e) => setKey(e.target.value)} />
            <button className="btn primary" onClick={() => load()}>Open</button>
          </div>
        ) : groups.length === 0 ? (
          <p className="sub">No reports. 🎉</p>
        ) : (
          groups.map((g) => (
            <div className="card" key={g.id} style={{ marginBottom: 14 }}>
              <p>
                <a href={`/w/${g.id}`} target="_blank" rel="noopener">/w/{g.id}</a>{" "}
                · {g.reports.length} report{g.reports.length === 1 ? "" : "s"}
                {g.hidden && <b className="tag">hidden</b>}
                {!g.wish && <b className="tag">deleted</b>}
              </p>
              {g.wish && (
                <>
                  <p className="hint">For {g.wish.to}{g.wish.from ? ` from ${g.wish.from}` : ""}: “{g.wish.m.slice(0, 160)}”</p>
                  <div className="admin-media">
                    {g.wish.media?.map((m) =>
                      m.kind === "image" ? (
                        <img key={m.url} src={cdn(m.url, "w_320")} alt="" />
                      ) : (
                        <video key={m.url} src={m.url} controls preload="metadata" />
                      ),
                    )}
                    {g.wish.audio && <audio src={g.wish.audio} controls />}
                  </div>
                </>
              )}
              <ul className="hint">
                {g.reports.map((r, i) => (
                  <li key={i}>
                    {new Date(r.at).toLocaleString()} — <b>{r.reason}</b>
                    {r.note ? `: ${r.note}` : ""}
                  </li>
                ))}
              </ul>
              <div className="row">
                <button className="btn ghost small" disabled={busy === g.id} onClick={() => act(g.id, "restore")}>
                  It&apos;s fine — show it
                </button>
                <button className="btn small danger" disabled={busy === g.id || !g.wish} onClick={() => act(g.id, "remove")}>
                  Delete wish
                </button>
              </div>
            </div>
          ))
        )}
        {error && <p className="error">{error}</p>}
      </main>
    </div>
  );
}
