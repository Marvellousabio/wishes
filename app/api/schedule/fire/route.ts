import { NextResponse } from "next/server";
import { isCancelled } from "@/lib/store";
import { enqueue, fromQStash, sendEmails, sendPush, type Job } from "@/lib/schedule";

/** Called by QStash at the scheduled moment (or at a 6-day hop along the way). */
export async function POST(request: Request) {
  const body = await request.text();
  if (!(await fromQStash(request, body))) return NextResponse.json({ error: "Bad signature" }, { status: 401 });
  const job = JSON.parse(body) as Job;

  if (await isCancelled(job.sid)) return NextResponse.json({ cancelled: true });

  // Not time yet: this was a hop, so queue the next one.
  if (job.at - Date.now() > 60_000) {
    await enqueue(job, new URL(request.url).origin);
    return NextResponse.json({ hopped: true });
  }

  // Send both and log failures. No retry: a retry would email friends a second time.
  const results = await Promise.allSettled([sendPush(job), sendEmails(job)]);
  results.forEach((r) => r.status === "rejected" && console.error("Scheduled send failed:", r.reason));
  return NextResponse.json({ sent: results.map((r) => r.status) });
}
