export type Theme = "xmas" | "ny";
export type Wish = { t: Theme; to: string; from: string; m: string };

const toB64 = (bytes: Uint8Array) => {
  let s = "";
  bytes.forEach((b) => (s += String.fromCharCode(b)));
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
};
const fromB64 = (s: string) => {
  const bin = atob(s.replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(bin, (c) => c.charCodeAt(0));
};

/** The wish lives entirely in the link, so there is no database to run. */
export const encodeWish = (w: Wish) => toB64(new TextEncoder().encode(JSON.stringify(w)));

export function decodeWish(id: string): Wish | null {
  try {
    const w = JSON.parse(new TextDecoder().decode(fromB64(decodeURIComponent(id))));
    if (!w || typeof w.to !== "string" || !w.to) return null;
    return {
      t: w.t === "ny" ? "ny" : "xmas",
      to: String(w.to).slice(0, 40),
      from: String(w.from ?? "").slice(0, 40),
      m: String(w.m ?? "").slice(0, 400),
    };
  } catch {
    return null;
  }
}

export const occasion = (t: Theme) => (t === "ny" ? "New Year" : "Christmas");

export const SUGGESTIONS: Record<Theme, string[]> = {
  xmas: [
    "May the joy of Christmas fill your home with love and laughter. Merry Christmas! 🎄",
    "Thank you for being a blessing to me. Wishing you a peaceful and joyful Christmas. ❤️",
    "Merry Christmas! May God's love light up every day of your life. ✨",
  ],
  ny: [
    "Happy New Year! May this year bring you more blessings than you can count. 🎆",
    "Cheers to new beginnings! Wishing you health, wealth and happiness. 🥂",
    "Thank you for being part of my year. Here's to an even better one together! ✨",
  ],
};
