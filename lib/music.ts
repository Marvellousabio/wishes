import type { Theme } from "./wish";

/**
 * Traditional, public-domain tunes played as a soft music box with Web Audio,
 * so there are no audio files to host and no licensing to worry about.
 * Notes are "NAME:beats", e.g. "E4:1 G4:.5".
 */
/** themes: the occasions this tune is offered for. */
export type Track = { id: string; name: string; bpm: number; notes: string; themes: Theme[] };

const HB =
  "G4:.75 G4:.25 A4:1 G4:1 C5:1 B4:2 G4:.75 G4:.25 A4:1 G4:1 D5:1 C5:2 " +
  "G4:.75 G4:.25 G5:1 E5:1 C5:1 B4:1 A4:2 F5:.75 F5:.25 E5:1 C5:1 D5:1 C5:3";

export const TRACKS: Track[] = [
  { id: "hb", name: "Happy Birthday", themes: ["bday"], bpm: 110, notes: HB },
  { id: "hbu", name: "Happy Birthday (upbeat)", themes: ["bday"], bpm: 175, notes: HB },
  {
    // An original tune written for this site.
    id: "pb",
    name: "Party Bells",
    themes: ["bday", "ny"],
    bpm: 140,
    notes:
      "C5:.5 E5:.5 G5:1 E5:.5 G5:.5 C6:2 A5:.5 G5:.5 E5:1 C5:.5 D5:.5 E5:2 " +
      "F5:.5 E5:.5 D5:1 G4:.5 B4:.5 D5:1 C5:.5 E5:.5 G5:.5 E5:.5 C5:2",
  },
  {
    id: "jb",
    themes: ["xmas"],
    name: "Jingle Bells",
    bpm: 150,
    notes:
      "E4:1 E4:1 E4:2 E4:1 E4:1 E4:2 E4:1 G4:1 C4:1.5 D4:.5 E4:4 F4:1 F4:1 F4:1.5 F4:.5 F4:1 E4:1 E4:1 E4:.5 E4:.5 " +
      "E4:1 D4:1 D4:1 E4:1 D4:2 G4:2 E4:1 E4:1 E4:2 E4:1 E4:1 E4:2 E4:1 G4:1 C4:1.5 D4:.5 E4:4 " +
      "F4:1 F4:1 F4:1.5 F4:.5 F4:1 E4:1 E4:1 E4:.5 E4:.5 G4:1 G4:1 F4:1 D4:1 C4:4",
  },
  {
    id: "ww",
    themes: ["xmas"],
    name: "We Wish You a Merry Christmas",
    bpm: 140,
    notes:
      "D4:1 G4:1 G4:.5 A4:.5 G4:.5 F#4:.5 E4:1 E4:1 E4:1 A4:1 A4:.5 B4:.5 A4:.5 G4:.5 F#4:1 D4:1 D4:1 " +
      "B4:1 B4:.5 C5:.5 B4:.5 A4:.5 G4:1 E4:1 D4:.5 D4:.5 E4:1 A4:1 F#4:1 G4:3",
  },
  {
    id: "sn",
    themes: ["xmas"],
    name: "Silent Night",
    bpm: 150,
    notes:
      "G4:1.5 A4:.5 G4:1 E4:3 G4:1.5 A4:.5 G4:1 E4:3 D5:2 D5:1 B4:3 C5:2 C5:1 G4:3 " +
      "A4:2 A4:1 C5:1.5 B4:.5 A4:1 G4:1.5 A4:.5 G4:1 E4:3 A4:2 A4:1 C5:1.5 B4:.5 A4:1 G4:1.5 A4:.5 G4:1 E4:3 " +
      "D5:2 D5:1 F5:1.5 D5:.5 B4:1 C5:3 E5:3 C5:1.5 G4:.5 E4:1 G4:1.5 F4:.5 D4:1 C4:6",
  },
  {
    id: "dh",
    themes: ["xmas"],
    name: "Deck the Halls",
    bpm: 160,
    notes:
      "G4:1.5 F4:.5 E4:1 D4:1 C4:1 D4:1 E4:1 C4:1 D4:.5 E4:.5 F4:.5 D4:.5 E4:1.5 D4:.5 C4:1 B3:1 C4:2 " +
      "G4:1.5 F4:.5 E4:1 D4:1 C4:1 D4:1 E4:1 C4:1 D4:.5 E4:.5 F4:.5 D4:.5 E4:1.5 D4:.5 C4:1 B3:1 C4:2",
  },
  {
    id: "al",
    themes: ["ny"],
    name: "Auld Lang Syne",
    bpm: 100,
    notes:
      "G3:1 C4:1.5 C4:.5 C4:1 E4:1 D4:1.5 C4:.5 D4:1 E4:.5 D4:.5 C4:1.5 C4:.5 E4:1 G4:1 A4:3 " +
      "A4:1 G4:1.5 E4:.5 E4:1 C4:1 D4:1.5 C4:.5 D4:1 E4:.5 D4:.5 C4:1.5 A3:.5 A3:1 G3:1 C4:3",
  },
];

/** Used when the sender didn't choose: a carol for Christmas, Auld Lang Syne for New Year, Happy Birthday for birthdays. */
export const defaultTrack = (t: Theme) => ({ xmas: "jb", ny: "al", bday: "hb" })[t];
export const tracksFor = (t: Theme) => TRACKS.filter((x) => x.themes.includes(t));

/** "0" means no music. */
export const trackOf = (id: string | undefined, t: Theme) =>
  id === "0" ? null : (TRACKS.find((x) => x.id === (id ?? defaultTrack(t))) ?? null);

const SEMI: Record<string, number> = { C: -9, "C#": -8, D: -7, "D#": -6, E: -5, F: -4, "F#": -3, G: -2, "G#": -1, A: 0, "A#": 1, B: 2 };
const freq = (n: string) => {
  const m = /^([A-G]#?)(\d)$/.exec(n)!;
  return 440 * 2 ** ((SEMI[m[1]] + (Number(m[2]) - 4) * 12) / 12);
};

/** Plays a track on a loop as a music box. Returns a function that stops it. */
export function play(track: Track, { loop = true } = {}) {
  const ac = new AudioContext();
  const out = ac.createGain();
  out.gain.value = 0.22;
  // A short echo makes the plain tones sound warmer.
  const echo = ac.createDelay();
  echo.delayTime.value = 0.18;
  const fb = ac.createGain();
  fb.gain.value = 0.25;
  out.connect(ac.destination);
  out.connect(echo).connect(fb).connect(echo);
  fb.connect(ac.destination);

  const beat = 60 / track.bpm;
  const notes = track.notes.split(" ").map((s) => {
    const [n, b] = s.split(":");
    return { f: freq(n), d: Number(b) * beat };
  });
  const length = notes.reduce((a, n) => a + n.d, 0) + 1.5; // pause before repeating

  const bell = (f: number, t: number, d: number) => {
    for (const [mult, vol] of [[1, 1], [2, 0.25], [3, 0.08]]) {
      const o = ac.createOscillator();
      const g = ac.createGain();
      o.frequency.value = f * mult;
      o.type = "sine";
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(vol, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.001, t + Math.max(0.6, d * 1.6));
      o.connect(g).connect(out);
      o.start(t);
      o.stop(t + Math.max(0.6, d * 1.6) + 0.05);
    }
  };

  let start = ac.currentTime + 0.1;
  const schedule = () => {
    let t = start;
    for (const n of notes) {
      bell(n.f, t, n.d);
      t += n.d;
    }
  };
  schedule();
  // Queue the next loop a little before this one ends.
  const timer = loop
    ? setInterval(() => {
        start += length;
        schedule();
      }, length * 1000)
    : undefined;

  return () => {
    clearInterval(timer);
    out.gain.setTargetAtTime(0, ac.currentTime, 0.1);
    setTimeout(() => ac.close(), 400);
  };
}
