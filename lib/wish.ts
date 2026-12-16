export type Theme = "xmas" | "ny";
/** s = colour style index (0–2); left out of the link when 0 to keep it short. */
/** a = music track id ("0" = none); left out when it is the occasion's default. */
export type Wish = { t: Theme; to: string; from: string; m: string; s?: number; a?: string };

export type Style = { name: string; top: string; bottom: string; accent: string; dot: string };
/** One palette list, used by the pages, the preview image and the Status card. */
export const STYLES: Record<Theme, Style[]> = {
  xmas: [
    { name: "Forest", top: "#1d3b2a", bottom: "#07150e", accent: "#f5c542", dot: "#ffffff" },
    { name: "Crimson", top: "#5a1420", bottom: "#1a0508", accent: "#f7d27a", dot: "#ffe9c2" },
    { name: "Frost", top: "#1e3a5c", bottom: "#060f1d", accent: "#bfe6ff", dot: "#ffffff" },
  ],
  ny: [
    { name: "Midnight", top: "#1b1f4a", bottom: "#05061a", accent: "#f5c542", dot: "#f5c542" },
    { name: "Champagne", top: "#3a2e14", bottom: "#0b0905", accent: "#ffe08a", dot: "#ffe08a" },
    { name: "Neon", top: "#3b1150", bottom: "#0c0414", accent: "#ff7ad9", dot: "#8af5ff" },
  ],
};
export const styleOf = (w: { t: Theme; s?: number }) => STYLES[w.t][w.s ?? 0] ?? STYLES[w.t][0];

/** Inline CSS for a page wrapper in a given style. */
export const pageStyle = (w: { t: Theme; s?: number }) => {
  const st = styleOf(w);
  return {
    minHeight: "100vh",
    background: `radial-gradient(circle at 50% 0%, ${st.top}, ${st.bottom} 70%)`,
    ["--gold" as string]: st.accent,
  } as React.CSSProperties;
};

const toB64 = (bytes: Uint8Array) => {
  let s = "";
  bytes.forEach((b) => (s += String.fromCharCode(b)));
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
};
const fromB64 = (s: string) => {
  const bin = atob(s.replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(bin, (c) => c.charCodeAt(0));
};

async function pipe(bytes: Uint8Array, stream: CompressionStream | DecompressionStream) {
  const out = new Blob([bytes as BlobPart]).stream().pipeThrough(stream);
  return new Uint8Array(await new Response(out).arrayBuffer());
}

/** Compressed links start with this; older uncompressed links start with "ey". */
const Z = "1";

/** The wish lives entirely in the link, so there is no database to run. Deflate keeps links short. */
export async function encodeWish(w: Wish) {
  const raw = new TextEncoder().encode(JSON.stringify(w));
  const z = await pipe(raw, new CompressionStream("deflate-raw"));
  return z.length < raw.length ? Z + toB64(z) : toB64(raw);
}

export async function decodeWish(id: string): Promise<Wish | null> {
  try {
    id = decodeURIComponent(id);
    const bytes = id.startsWith(Z)
      ? await pipe(fromB64(id.slice(1)), new DecompressionStream("deflate-raw"))
      : fromB64(id);
    const w = JSON.parse(new TextDecoder().decode(bytes));
    if (!w || typeof w.to !== "string" || !w.to) return null;
    return {
      t: w.t === "ny" ? "ny" : "xmas",
      to: String(w.to).slice(0, 40),
      from: String(w.from ?? "").slice(0, 40),
      m: String(w.m ?? "").slice(0, 400),
      s: [1, 2].includes(w.s) ? w.s : 0,
      a: typeof w.a === "string" && /^[a-z0-9]{1,3}$/.test(w.a) ? w.a : undefined,
    };
  } catch {
    return null;
  }
}

/** From Dec 27 through January, default to New Year. */
export const seasonTheme = (d = new Date()): Theme =>
  d.getMonth() === 0 || (d.getMonth() === 11 && d.getDate() >= 27) ? "ny" : "xmas";

/** The New Year being celebrated: next year in December, this year otherwise. */
export const newYear = (d = new Date()) => d.getFullYear() + (d.getMonth() === 11 ? 1 : 0);

/** Midnight that starts the New Year in the viewer's own time zone, or null once it has passed. */
export const nyMidnight = (d = new Date()) => (d.getMonth() === 11 ? new Date(d.getFullYear() + 1, 0, 1) : null);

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
    "New year, new chapter. May every page be filled with joy, peace and success. 📖✨",
    "Happy New Year! May God crown your year with goodness and open doors no one can shut. 🙏🎉",
    "Out with the old, in with the new. So grateful to start another year with you. 🥂❤️",
  ],
};
