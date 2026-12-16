import { v2 as cloudinary } from "cloudinary";
import { CLOUD, decodeWish, normalizeWish, RICH, type Wish } from "./wish";

export { REASONS } from "./reasons";

cloudinary.config({
  cloud_name: CLOUD,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
  secure: true,
});

const ID = /^r[A-Za-z0-9]{10}$/;
export const isStoredId = (id: string) => ID.test(id);

/** Wishes and reports are small JSON files kept as Cloudinary "raw" files. */
const wishFile = (id: string) => `wishes/${id}.json`;
const reportPrefix = (id: string) => `reports/${id}/`;
const rawUrl = (publicId: string) => `https://res.cloudinary.com/${CLOUD}/raw/upload/${publicId}`;

/** A wish is hidden for review once this many reports come in. */
export const AUTO_HIDE_REPORTS = 3;

function newId() {
  const abc = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789";
  const bytes = crypto.getRandomValues(new Uint8Array(10));
  return RICH + Array.from(bytes, (b) => abc[b % abc.length]).join("");
}

/** Writes JSON to Cloudinary, replacing any old copy and clearing it from the CDN. */
function writeJson(publicId: string, data: unknown) {
  const b64 = Buffer.from(JSON.stringify(data)).toString("base64");
  return cloudinary.uploader.upload(`data:application/json;base64,${b64}`, {
    resource_type: "raw",
    public_id: publicId,
    overwrite: true,
    invalidate: true,
  });
}

type Stored = { wish: Wish | null; hidden: boolean };

/** Reads a stored wish's JSON and its hidden flag. Cached for a minute. */
async function readStored(id: string): Promise<Stored | null> {
  const res = await fetch(rawUrl(wishFile(id)), { next: { revalidate: 60 } });
  if (!res.ok) return null;
  const raw = await res.json();
  return { wish: normalizeWish(raw, { rich: true }), hidden: raw.hidden === true };
}

/** Saves a wish with photos, videos or audio, and returns its short id. */
export async function saveWish(w: Wish) {
  const id = newId();
  await writeJson(wishFile(id), w);
  return id;
}

/** Reads any wish: from Cloudinary for short ids, from the link itself otherwise. Hidden wishes read as missing. */
export async function getWish(id: string): Promise<Wish | null> {
  id = decodeURIComponent(id);
  if (!id.startsWith(RICH)) return decodeWish(id);
  if (!ID.test(id)) return null;
  try {
    const s = await readStored(id);
    return s && !s.hidden ? s.wish : null;
  } catch {
    return null;
  }
}

/** Every raw file under a prefix (Admin API; fine for the low volume of reports). */
async function listRaw(prefix: string) {
  const out: { public_id: string; secure_url: string }[] = [];
  let next_cursor: string | undefined;
  do {
    const page = await cloudinary.api.resources({ type: "upload", resource_type: "raw", prefix, max_results: 500, next_cursor });
    out.push(...page.resources);
    next_cursor = page.next_cursor;
  } while (next_cursor);
  return out;
}

async function setHidden(id: string, hidden: boolean) {
  const s = await readStored(id);
  if (s?.wish) await writeJson(wishFile(id), { ...s.wish, hidden });
}

/** Records a report; hides the wish once it has enough reports. Returns the report count. */
export async function reportWish(id: string, reason: string, note: string) {
  const at = new Date().toISOString();
  await writeJson(`${reportPrefix(id)}${Date.now()}-${crypto.randomUUID().slice(0, 8)}.json`, { reason, note, at });
  const count = (await listRaw(reportPrefix(id))).length;
  if (count >= AUTO_HIDE_REPORTS) await setHidden(id, true);
  return count;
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
  for (const r of await listRaw("reports/")) {
    const id = r.public_id.split("/")[1];
    byId.set(id, [...(byId.get(id) ?? []), r.secure_url]);
  }
  const groups = await Promise.all(
    [...byId].map(async ([id, urls]) => {
      const s = await readStored(id).catch(() => null);
      return {
        id,
        hidden: !!s?.hidden,
        wish: s?.wish ?? null,
        reports: await Promise.all(urls.map((u) => fetch(u, { cache: "no-store" }).then((r) => r.json()))),
      };
    }),
  );
  return groups.sort((a, b) => b.reports.length - a.reports.length);
}

/** Turns a Cloudinary delivery URL back into what destroy() needs. */
function assetOf(url: string) {
  const m = /\/(image|video|raw)\/upload\/(?:v\d+\/)?(uploads\/[^?]+)$/.exec(new URL(url).pathname);
  if (!m) return null;
  const type = m[1] as "image" | "video" | "raw";
  // Images and videos (audio counts as video) are addressed without their file extension.
  return { type, publicId: type === "raw" ? m[2] : m[2].replace(/\.[^./]+$/, "") };
}

async function clearReports(id: string) {
  await cloudinary.api.delete_resources_by_prefix(reportPrefix(id), { resource_type: "raw" });
}

/** Deletes every photo, video and audio file in a wish, and leaves a tombstone so the link stays dead. */
export async function removeWish(id: string) {
  const w = (await readStored(id).catch(() => null))?.wish;
  const urls = [...(w?.media?.map((m) => m.url) ?? []), ...(w?.audio ? [w.audio] : [])];
  await Promise.all(
    urls.map((u) => {
      const a = assetOf(u);
      return a && cloudinary.uploader.destroy(a.publicId, { resource_type: a.type, invalidate: true });
    }),
  );
  await writeJson(wishFile(id), { hidden: true, removed: true });
  await clearReports(id);
}

/** The wish was fine: show it again and forget its reports. */
export async function restoreWish(id: string) {
  await setHidden(id, false);
  await clearReports(id);
}

/** Scheduled sends that were cancelled; the fire handler checks this before sending. */
const cancelFile = (sid: string) => `cancelled/${sid}.json`;
export const markCancelled = (sid: string) => writeJson(cancelFile(sid), { at: new Date().toISOString() });
export async function isCancelled(sid: string) {
  const res = await fetch(rawUrl(cancelFile(sid)), { cache: "no-store" });
  return res.ok;
}
