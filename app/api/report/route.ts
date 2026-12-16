import { NextResponse } from "next/server";
import { isStoredId, reportWish, REASONS } from "@/lib/store";

// A small per-server-instance limit so one person can't flood reports.
const hits = new Map<string, number[]>();
function limited(ip: string) {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < 60 * 60_000);
  recent.push(now);
  hits.set(ip, recent);
  return recent.length > 5;
}

/** A visitor reports a stored wish. */
export async function POST(request: Request) {
  const b = await request.json().catch(() => ({}));
  const id = String(b.id ?? "");
  if (!isStoredId(id) || !REASONS.includes(b.reason)) return NextResponse.json({ error: "Bad report." }, { status: 400 });
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "local";
  if (limited(ip)) return NextResponse.json({ ok: true }); // quietly accept, don't store
  try {
    await reportWish(id, b.reason, String(b.note ?? "").slice(0, 500));
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Could not send your report. Please try again." }, { status: 500 });
  }
}
