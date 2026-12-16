import { occasion, type Theme } from "./wish";

export type About = { relation?: string; personality?: string; loves?: string; does?: string; age?: number };

const first = (s?: string) => (s ?? "").split(/,| and /)[0].trim();

/** Wishes built from what the sender told us, used when the AI writer is not set up or fails. */
export function templateWishes(t: Theme, to: string, a: About): string[] {
  const name = to.trim() || "you";
  const love = first(a.loves);
  const job = first(a.does);
  const trait = first(a.personality);
  // "my best friend" -> "best friend", so we can say "To my best friend".
  const rel = a.relation?.trim().replace(/^(my|our)\s+/i, "");
  const occ = occasion(t);
  const big = t === "bday" ? "this new year of your life" : t === "ny" ? "this new year" : "this season";
  const hello = t === "bday" ? `Happy birthday, ${name}!` : t === "ny" ? `Happy New Year, ${name}!` : `Merry Christmas, ${name}!`;
  return [
    `${hello} ${trait ? `Your ${trait} spirit makes everyone around you better. ` : ""}May ${big} bring you everything your heart desires. ❤️`,
    `${hello} ${love ? `Here's to more ${love}, ` : "Here's to more joy, "}more laughter and more wins. You deserve all of it! 🎉`,
    `${rel ? `To my ${rel}: ` : ""}thank you for being you. ${job ? `Everything you put your hands to (${job} included) shines. ` : ""}Wishing you a beautiful ${t === "bday" ? "birthday" : occ}! ✨`,
    `${name}, may God bless ${big} with peace, good health and open doors. ${occ === "Birthday" ? "Happy birthday" : `Happy ${occ}`}! 🙏`,
    `${hello} ${love ? `I hope your day is full of ${love}` : "I hope your day is full of smiles"} and the people who love you most. 🥳`,
  ].map((s) => s.replace(/\s+/g, " ").trim());
}
