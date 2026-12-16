import { NextResponse } from "next/server";
import { markCancelled } from "@/lib/store";
import {
  cancelToken, emailReady, enqueue, MAX_EMAILS, pushReady, scheduleReady, validCancel, type Job,
} from "@/lib/schedule";

const SID = /^s[A-Za-z0-9]{12}$/;
const EMAIL = /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/;
const MAX_AHEAD_MS = 400 * 24 * 3600 * 1000;

// A small per-server-instance limit so nobody uses this to send bulk email.
const hits = new Map<string, number[]>();
function limited(ip: string) {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < 60 * 60_000);
  recent.push(now);
  hits.set(ip, recent);
  return recent.length > 5;
}

/** What the create page can offer, depending on which services are set up. */
export function GET() {
  return NextResponse.json({ ready: scheduleReady(), push: scheduleReady() && pushReady(), email: scheduleReady() && emailReady() });
}

/** Schedules a wish: an alarm on the sender's phone and/or emails to friends. */
export async function POST(request: Request) {
  if (!scheduleReady()) return NextResponse.json({ error: "Scheduling is not set up yet." }, { status: 503 });
  const b = await request.json().catch(() => ({}));
  const origin = new URL(request.url).origin;
  const at = Number(b.at);
  const link = String(b.link ?? "");
  if (!link.startsWith(`${origin}/w/`)) return NextResponse.json({ error: "Create your wish first." }, { status: 400 });
  if (!(at > Date.now() + 30_000 && at < Date.now() + MAX_AHEAD_MS))
    return NextResponse.json({ error: "Pick a time in the future (within a year)." }, { status: 400 });

  const emails = [...new Set((Array.isArray(b.emails) ? b.emails : []).map((e: unknown) => String(e).trim().toLowerCase()))]
    .filter((e) => EMAIL.test(e as string)) as string[];
  if (emails.length > MAX_EMAILS) return NextResponse.json({ error: `Up to ${MAX_EMAILS} emails per wish.` }, { status: 400 });
  const push = b.push && typeof b.push.endpoint === "string" && b.push.keys ? b.push : undefined;
  if (!push && !emails.length) return NextResponse.json({ error: "Choose a reminder or add an email." }, { status: 400 });
  if (emails.length && !emailReady()) return NextResponse.json({ error: "Email sending is not set up yet." }, { status: 503 });
  if (push && !pushReady()) return NextResponse.json({ error: "Reminders are not set up yet." }, { status: 503 });

  const ip = request.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "local";
  if (limited(ip)) return NextResponse.json({ error: "Too many schedules. Try again later." }, { status: 429 });

  const abc = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789";
  const sid = "s" + Array.from(crypto.getRandomValues(new Uint8Array(12)), (x) => abc[x % abc.length]).join("");
  const job: Job = {
    sid,
    at,
    link,
    wa: String(b.wa ?? link).slice(0, 1000),
    to: String(b.to ?? "").slice(0, 40),
    from: String(b.from ?? "").slice(0, 40),
    occ: String(b.occ ?? "special").slice(0, 20),
    push,
    emails,
  };
  try {
    await enqueue(job, origin);
  } catch (e) {
    console.error("Scheduling failed:", e);
    return NextResponse.json({ error: "Could not schedule it. Please try again." }, { status: 500 });
  }
  return NextResponse.json({ sid, token: cancelToken(sid) });
}

/** Cancels a scheduled wish. Only the browser that scheduled it has the token. */
export async function DELETE(request: Request) {
  const { sid, token } = await request.json().catch(() => ({}));
  if (!SID.test(String(sid)) || !validCancel(sid, token)) return NextResponse.json({ error: "Can't cancel that." }, { status: 400 });
  await markCancelled(sid);
  return NextResponse.json({ ok: true });
}
