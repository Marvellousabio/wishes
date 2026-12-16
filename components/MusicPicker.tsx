"use client";
import { useEffect, useRef, useState } from "react";
import { play, tracksFor, TRACKS } from "@/lib/music";
import { uploadFile } from "@/lib/upload";
import type { Theme } from "@/lib/wish";

/** a: a track id, "0" for none, or "custom" for the sender's own audio. */
export type MusicChoice = { a: string; audio?: string; uploading?: boolean };
type Props = { theme: Theme; value: MusicChoice; onChange: (v: MusicChoice) => void };

/** Song library for the occasion, plus uploading a song or recording a voice message. */
export default function MusicPicker({ theme, value, onChange }: Props) {
  const [previewing, setPreviewing] = useState<string | null>(null);
  const stop = useRef<(() => void) | null>(null);
  const [recording, setRecording] = useState(false);
  const [error, setError] = useState("");
  const rec = useRef<MediaRecorder | null>(null);
  const [customName, setCustomName] = useState("");

  const stopPreview = () => {
    stop.current?.();
    stop.current = null;
    setPreviewing(null);
  };
  useEffect(() => () => stop.current?.(), []);

  function preview(id: string) {
    const again = previewing === id;
    stopPreview();
    if (again) return;
    if (id === "custom" && value.audio) {
      const el = new Audio(value.audio);
      el.play();
      stop.current = () => el.pause();
    } else {
      const tr = TRACKS.find((x) => x.id === id);
      if (!tr) return;
      stop.current = play(tr);
    }
    setPreviewing(id);
  }

  async function sendFile(file: Blob, name: string) {
    stopPreview();
    setError("");
    setCustomName(name);
    onChange({ a: "custom", uploading: true });
    try {
      onChange({ a: "custom", audio: await uploadFile(file, name) });
    } catch (e) {
      setError((e as Error).message || "Upload failed. Please try again.");
      onChange({ a: "0" });
    }
  }

  async function toggleRecord() {
    if (recording) return rec.current?.stop();
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const r = new MediaRecorder(stream);
      const chunks: Blob[] = [];
      r.ondataavailable = (e) => chunks.push(e.data);
      r.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        setRecording(false);
        const type = r.mimeType || "audio/webm";
        sendFile(new Blob(chunks, { type }), `voice-message.${type.includes("mp4") ? "m4a" : "webm"}`);
      };
      rec.current = r;
      r.start();
      setRecording(true);
    } catch {
      setError("We couldn't use your microphone. Check your browser's permission.");
    }
  }

  const row = (id: string, label: string, canPreview = true) => (
    <div key={id} className={`track ${value.a === id ? "on" : ""}`}>
      <button
        type="button"
        className="pick"
        onClick={() => {
          stopPreview();
          onChange({ a: id, audio: id === "custom" ? value.audio : undefined });
        }}
      >
        {value.a === id ? "✓ " : ""}
        {label}
      </button>
      {canPreview && (
        <button type="button" className="play" onClick={() => preview(id)} aria-label={`Preview ${label}`}>
          {previewing === id ? "■" : "▶"}
        </button>
      )}
    </div>
  );

  return (
    <div className="tracks">
      {tracksFor(theme).map((tr) => row(tr.id, tr.name))}
      {value.a === "custom" &&
        (value.uploading ? (
          <div className="track on">
            <span className="pick">Uploading {customName}…</span>
          </div>
        ) : value.audio ? (
          row("custom", `🎵 ${customName || "Your audio"}`)
        ) : null)}
      {row("0", "No music", false)}
      <div className="audio-actions">
        <label className="btn ghost small">
          ⬆ Upload a song
          <input
            type="file"
            accept="audio/*"
            hidden
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) sendFile(f, f.name);
              e.target.value = "";
            }}
          />
        </label>
        <button type="button" className={`btn ghost small ${recording ? "rec" : ""}`} onClick={toggleRecord}>
          {recording ? "■ Stop recording" : "🎙 Record a voice message"}
        </button>
      </div>
      {error && <p className="error">{error}</p>}
      <p className="hint">Only upload music you have the right to share.</p>
    </div>
  );
}
