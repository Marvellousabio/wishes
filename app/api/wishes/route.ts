import { NextResponse } from "next/server";
import { saveWish } from "@/lib/store";
import { normalizeWish } from "@/lib/wish";

/** Stores a wish that has photos, videos or recorded audio. */
export async function POST(request: Request) {
  const w = normalizeWish(await request.json().catch(() => null), { rich: true });
  if (!w) return NextResponse.json({ error: "Their name is missing." }, { status: 400 });
  if (!w.media?.length && !w.audio) return NextResponse.json({ error: "Nothing to store." }, { status: 400 });
  try {
    return NextResponse.json({ id: await saveWish(w) });
  } catch {
    return NextResponse.json({ error: "Could not save your wish. Please try again." }, { status: 500 });
  }
}
