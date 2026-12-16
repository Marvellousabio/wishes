"use client";
import { useState } from "react";
import { uploadFile } from "@/lib/upload";
import { MAX_MEDIA, type Media } from "@/lib/wish";

type Item = Media & { key: string; pct?: number; preview: string; error?: string };
type Props = { items: Item[]; setItems: React.Dispatch<React.SetStateAction<Item[]>> };
export type { Item as MediaItem };

/** Add photos and videos, give each a caption, and put them in order. */
export default function MediaPicker({ items, setItems }: Props) {
  const [note, setNote] = useState("");
  const update = (key: string, patch: Partial<Item>) =>
    setItems((xs) => xs.map((x) => (x.key === key ? { ...x, ...patch } : x)));

  function add(files: FileList | null) {
    if (!files) return;
    const room = MAX_MEDIA - items.length;
    const list = Array.from(files).slice(0, room);
    setNote(files.length > room ? `You can add up to ${MAX_MEDIA} photos and videos.` : "");
    for (const file of list) {
      const kind = file.type.startsWith("video/") ? "video" : file.type.startsWith("image/") ? "image" : null;
      if (!kind) continue;
      const key = crypto.randomUUID();
      const item: Item = { key, kind, url: "", caption: "", preview: URL.createObjectURL(file), pct: 0 };
      setItems((xs) => [...xs, item]);
      uploadFile(file, file.name, (pct) => update(key, { pct }))
        .then((url) => update(key, { url, pct: undefined }))
        .catch((e) => update(key, { error: `${(e as Error).message} Remove it and try again.`, pct: undefined }));
    }
  }

  const move = (i: number, d: number) =>
    setItems((xs) => {
      const j = i + d;
      if (j < 0 || j >= xs.length) return xs;
      const copy = [...xs];
      [copy[i], copy[j]] = [copy[j], copy[i]];
      return copy;
    });

  return (
    <div className="media">
      {items.map((it, i) => (
        <div className="media-item" key={it.key}>
          <div className="thumb">
            {it.kind === "image" ? <img src={it.preview} alt="" /> : <video src={it.preview} muted playsInline />}
            {it.pct !== undefined && <span className="pct">{Math.round(it.pct)}%</span>}
          </div>
          <div className="media-body">
            <input
              value={it.caption}
              maxLength={200}
              onChange={(e) => update(it.key, { caption: e.target.value })}
              placeholder={it.kind === "video" ? "Caption for this video (optional)" : "Caption for this photo (optional)"}
            />
            {it.error && <p className="error">{it.error}</p>}
            <div className="media-actions">
              <button type="button" onClick={() => move(i, -1)} disabled={i === 0} aria-label="Move up">↑</button>
              <button type="button" onClick={() => move(i, 1)} disabled={i === items.length - 1} aria-label="Move down">↓</button>
              <button type="button" onClick={() => setItems((xs) => xs.filter((x) => x.key !== it.key))} aria-label="Remove">✕</button>
            </div>
          </div>
        </div>
      ))}
      {items.length < MAX_MEDIA && (
        <label className="add-media">
          📷 Add photos or videos
          <input type="file" accept="image/*,video/*" multiple hidden onChange={(e) => { add(e.target.files); e.target.value = ""; }} />
        </label>
      )}
      {note && <p className="hint">{note}</p>}
    </div>
  );
}
