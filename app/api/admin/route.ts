import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { isStoredId, listReports, removeWish, restoreWish } from "@/lib/store";

/** Only someone who knows ADMIN_KEY can review reports. */
function allowed(request: Request) {
  const key = process.env.ADMIN_KEY;
  const given = request.headers.get("x-admin-key") ?? "";
  if (!key || key.length < 16) return false;
  const a = Buffer.from(given);
  const b = Buffer.from(key);
  return a.length === b.length && timingSafeEqual(a, b);
}
const denied = () => NextResponse.json({ error: "Wrong admin key." }, { status: 401 });

export async function GET(request: Request) {
  if (!allowed(request)) return denied();
  return NextResponse.json({ groups: await listReports() });
}

/** { id, action: "remove" | "restore" } */
export async function POST(request: Request) {
  if (!allowed(request)) return denied();
  const { id, action } = await request.json().catch(() => ({}));
  if (!isStoredId(String(id))) return NextResponse.json({ error: "Bad id." }, { status: 400 });
  if (action === "remove") await removeWish(id);
  else if (action === "restore") await restoreWish(id);
  else return NextResponse.json({ error: "Bad action." }, { status: 400 });
  return NextResponse.json({ ok: true });
}
