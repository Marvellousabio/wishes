import { createHmac, timingSafeEqual } from "node:crypto";
import { Client, Receiver } from "@upstash/qstash";
import * as webpush from "web-push";
import type { PushSubscription } from "web-push";
import { Resend } from "resend";

/**
 * Scheduled wishes. QStash calls /api/schedule/fire at the chosen moment; nothing is kept in a database —
 * the whole job travels inside the QStash message. QStash's free plan can only delay up to 7 days, so
 * jobs further out "hop": they re-schedule themselves every 6 days until they're close.
 */
export type Job = {
  sid: string; // schedule id, used to cancel
  at: number; // when to deliver, unix ms
  link: string; // the wish link
  wa: string; // the WhatsApp message text, link included
  to: string; // recipient name on the wish
  from: string;
  occ: string; // "New Year", "Birthday", ...
  push?: PushSubscription;
  emails?: string[];
};

export const MAX_EMAILS = 20;
const HOP_MS = 6 * 24 * 3600 * 1000;

// QSTASH_URL is only needed if Upstash shows one for your region.
const qstash = () => new Client({ token: process.env.QSTASH_TOKEN!, ...(process.env.QSTASH_URL ? { baseUrl: process.env.QSTASH_URL } : {}) });
export const scheduleReady = () => !!process.env.QSTASH_TOKEN;
export const pushReady = () => !!(process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY);
export const emailReady = () => !!(process.env.RESEND_API_KEY && process.env.RESEND_FROM);

/** Queues the job, or its next hop if it's more than 6 days away. */
export async function enqueue(job: Job, origin: string) {
  const when = Math.min(job.at, Date.now() + HOP_MS);
  await qstash().publishJSON({
    url: `${origin}/api/schedule/fire`,
    body: job,
    notBefore: Math.ceil(when / 1000),
    retries: 2, // only retried if our server could not be reached
  });
}

/** Checks a request really came from QStash. */
export async function fromQStash(request: Request, body: string) {
  const receiver = new Receiver({
    currentSigningKey: process.env.QSTASH_CURRENT_SIGNING_KEY!,
    nextSigningKey: process.env.QSTASH_NEXT_SIGNING_KEY!,
  });
  try {
    return await receiver.verify({ signature: request.headers.get("upstash-signature") ?? "", body });
  } catch {
    return false;
  }
}

/** A token that proves the holder created this schedule, so only they can cancel it. */
const secret = () => process.env.QSTASH_CURRENT_SIGNING_KEY ?? "";
export const cancelToken = (sid: string) => createHmac("sha256", secret()).update(sid).digest("base64url");
export function validCancel(sid: string, token: string) {
  const a = Buffer.from(cancelToken(sid));
  const b = Buffer.from(String(token));
  return a.length === b.length && timingSafeEqual(a, b);
}

/** The "it's time" alarm on the sender's phone; tapping it opens WhatsApp with the message ready. */
export async function sendPush(job: Job) {
  if (!job.push || !pushReady()) return;
  webpush.setVapidDetails(
    process.env.VAPID_SUBJECT || "mailto:hello@example.com",
    process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY!,
    process.env.VAPID_PRIVATE_KEY!,
  );
  const payload = JSON.stringify({
    title: `🎉 It's time! Send your ${job.occ} wish`,
    body: `Tap to send "${job.to}" your wish on WhatsApp now.`,
    url: `https://wa.me/?text=${encodeURIComponent(job.wa)}`,
  });
  await webpush.sendNotification(job.push, payload, { urgency: "high", TTL: 3600 });
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

/** Emails the wish to each friend. Needs a domain verified in Resend. */
export async function sendEmails(job: Job) {
  if (!job.emails?.length || !emailReady()) return;
  const resend = new Resend(process.env.RESEND_API_KEY);
  const who = job.from ? esc(job.from) : "Someone special";
  const subject = `${job.from || "Someone"} sent you a ${job.occ} wish 🎁`;
  const html = `<div style="font-family:system-ui,sans-serif;max-width:480px;margin:auto;padding:24px;text-align:center">
  <p style="font-size:44px;margin:0">🎁</p>
  <h2 style="margin:12px 0">${who} sent you a ${esc(job.occ)} wish!</h2>
  <p>It's made just for you — tap below to open it.</p>
  <p><a href="${esc(job.link)}" style="display:inline-block;background:#f5c542;color:#2a1a00;padding:14px 26px;border-radius:12px;font-weight:700;text-decoration:none">Open my wish ✨</a></p>
</div>`;
  const { error } = await resend.batch.send(
    job.emails.map((to) => ({ from: process.env.RESEND_FROM!, to, subject, html })),
  );
  if (error) throw new Error(error.message);
}
