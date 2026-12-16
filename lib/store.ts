import { head, put } from "@vercel/blob";
import { decodeWish, normalizeWish, RICH, type Wish } from "./wish";

const ID = /^r[A-Za-z0-9]{10}$/;
const path = (id: string) => `wishes/${id}.json`;

function newId() {
  const abc = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789";
  const bytes = crypto.getRandomValues(new Uint8Array(10));
  return RICH + Array.from(bytes, (b) => abc[b % abc.length]).join("");
}

/** Saves a wish with photos, videos or audio, and returns its short id. */
export async function saveWish(w: Wish) {
  const id = newId();
  await put(path(id), JSON.stringify(w), {
    access: "public",
    contentType: "application/json",
    addRandomSuffix: false,
    cacheControlMaxAge: 31536000,
  });
  return id;
}

/** Reads any wish: from the server for short ids, from the link itself otherwise. */
export async function getWish(id: string): Promise<Wish | null> {
  id = decodeURIComponent(id);
  if (!id.startsWith(RICH)) return decodeWish(id);
  if (!ID.test(id)) return null;
  try {
    const { url } = await head(path(id));
    const res = await fetch(url, { cache: "force-cache" }); // wishes never change once saved
    return res.ok ? normalizeWish(await res.json(), { rich: true }) : null;
  } catch {
    return null;
  }
}
