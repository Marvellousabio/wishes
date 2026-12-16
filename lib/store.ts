import { del, head, list, put } from "@vercel/blob";
import { decodeWish, normalizeWish, RICH, type Wish } from "./wish";

const ID = /^r[A-Za-z0-9]{10}$/;
export const isStoredId = (id: string) => ID.test(id);
const path = (id: string) => `wishes/${id}.json`;
const hiddenPath = (id: string) => `hidden/${id}`;
const reportPrefix = (id: string) => `reports/${id}/`;

/** A wish is hidden for review once this many reports come in. */
export const AUTO_HIDE_REPORTS = 3;

const json = (_?: unknown) =>
  ({ access: "public", contentType: "application/json", addRandomSuffix: false, allowOverwrite: true }) as const;

function newId() {
  const abc = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789";
  const bytes = crypto.getRandomValues(new Uint8Array(10));
  return RICH + Array.from(bytes, (b) => abc[b % abc.length]).join("");
}

const exists = (pathname: string) =>
  head(pathname).then(
    () => true,
    () => false,
  );

/** Saves a wish with photos, videos or audio, and returns its short id. */
export async function saveWish(w: Wish) {
  const id = newId();
  await put(path(id), JSON.stringify(w), { ...json(w), cacheControlMaxAge: 31536000 });
  return id;
}

/** Reads a stored wish, even a hidden one (for the admin page). */
async function readStored(id: string): Promise<Wish | null> {
  const { url } = await head(path(id));
  const res = await fetch(url, { cache: "force-cache" }); // wishes never change once saved
  return res.ok ? normalizeWish(await res.json(), { rich: true }) : null;
}

/** Reads any wish: from the server for short ids, from the link itself otherwise. Hidden wishes read as missing. */
export async function getWish(id: string): Promise<Wish | null> {
  id = decodeURIComponent(id);
  if (!id.startsWith(RICH)) return decodeWish(id);
  if (!ID.test(id)) return null;
  try {
    const [hidden, w] = await Promise.all([exists(hiddenPath(id)), readStored(id)]);
    return hidden ? null : w;
  } catch {
    return null;
  }
}

export { REASONS } from "./reasons";

/** Records a report; hides the wish once it has enough reports. Returns the report count. */
export async function reportWish(id: string, reason: string, note: string) {
  const at = new Date().toISOString();
  await put(`${reportPrefix(id)}${Date.now()}-${crypto.randomUUID().slice(0, 8)}.json`, JSON.stringify({ reason, note, at }), json(null));
  const { blobs } = await list({ prefix: reportPrefix(id) });
  if (blobs.length >= AUTO_HIDE_REPORTS) await put(hiddenPath(id), "1", { ...json(null), contentType: "text/plain" });
  return blobs.length;
}

export type ReportGroup = {
  id: string;
  hidden: boolean;
  wish: Wish | null;
  reports: { reason: string; note: string; at: string }[];
};

/** Every reported wish with its reports, most reported first. */
export async function listReports(): Promise<ReportGroup[]> {
  const byId = new Map<string, string[]>();
  let cursor: string | undefined;
  do {
    const page = await list({ prefix: "reports/", cursor, limit: 1000 });
    for (const b of page.blobs) {
      const id = b.pathname.split("/")[1];
      byId.set(id, [...(byId.get(id) ?? []), b.url]);
    }
    cursor = page.hasMore ? page.cursor : undefined;
  } while (cursor);

  const groups = await Promise.all(
    [...byId].map(async ([id, urls]) => ({
      id,
      hidden: await exists(hiddenPath(id)),
      wish: await readStored(id).catch(() => null),
      reports: await Promise.all(urls.map((u) => fetch(u, { cache: "no-store" }).then((r) => r.json()))),
    })),
  );
  return groups.sort((a, b) => b.reports.length - a.reports.length);
}

async function clearReports(id: string) {
  const { blobs } = await list({ prefix: reportPrefix(id) });
  if (blobs.length) await del(blobs.map((b) => b.url));
}

/** Deletes a wish and every photo, video and audio file in it. */
export async function removeWish(id: string) {
  const w = await readStored(id).catch(() => null);
  const files = [...(w?.media?.map((m) => m.url) ?? []), ...(w?.audio ? [w.audio] : [])];
  if (files.length) await del(files);
  await del(path(id)).catch(() => {});
  // Keep it hidden so a cached copy of the old wish never shows again.
  await put(hiddenPath(id), "1", { ...json(null), contentType: "text/plain" });
  await clearReports(id);
}

/** The wish was fine: show it again and forget its reports. */
export async function restoreWish(id: string) {
  await del(hiddenPath(id)).catch(() => {});
  await clearReports(id);
}
