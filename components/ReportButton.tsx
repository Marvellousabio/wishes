"use client";
import { useState } from "react";
import { usePathname } from "next/navigation";

import { REASONS } from "@/lib/reasons";

/** Lets anyone flag a wish with uploads. Enough reports hide it until it is reviewed. */
export default function ReportButton() {
  const id = usePathname().split("/")[2];
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [note, setNote] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error">("idle");

  async function send() {
    if (!reason) return;
    setState("sending");
    const res = await fetch("/api/report", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, reason, note }),
    }).catch(() => null);
    setState(res?.ok ? "sent" : "error");
  }

  if (!open)
    return (
      <button className="report-link" onClick={() => setOpen(true)}>
        ⚑ Report this wish
      </button>
    );

  return (
    <div className="report-modal" role="dialog" aria-label="Report this wish">
      <div className="card">
        {state === "sent" ? (
          <>
            <p>Thank you. We&apos;ll review this wish and remove it if it breaks our rules.</p>
            <button className="btn ghost" onClick={() => setOpen(false)}>Close</button>
          </>
        ) : (
          <>
            <p style={{ fontWeight: 700 }}>What&apos;s wrong with this wish?</p>
            {REASONS.map((r) => (
              <label key={r} className="radio">
                <input type="radio" name="reason" checked={reason === r} onChange={() => setReason(r)} /> {r}
              </label>
            ))}
            <textarea value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} placeholder="Anything else we should know? (optional)" />
            {state === "error" && <p className="error">Could not send your report. Please try again.</p>}
            <button className="btn primary" onClick={send} disabled={!reason || state === "sending"}>
              {state === "sending" ? "Sending…" : "Send report"}
            </button>
            <button className="btn ghost" onClick={() => setOpen(false)}>Cancel</button>
          </>
        )}
      </div>
    </div>
  );
}
