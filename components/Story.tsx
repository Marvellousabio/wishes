"use client";
import { cdn, greeting, type Wish } from "@/lib/wish";

type Props = { wish: Wish; year: number | null; sound: boolean; children: React.ReactNode };

/** The whole wish on one scrolling page, like a blog post. */
export default function Story({ wish, year, sound, children }: Props) {
  return (
    <article className="story">
      <header>
        <p className="sub greet">{greeting(wish, year)}</p>
        <div className="to reveal">{wish.to}</div>
      </header>
      <div className="msg reveal">{wish.m}</div>
      {(wish.media ?? []).map((m, i) => (
        <figure key={i} className="reveal">
          {m.kind === "image" ? (
            <img src={cdn(m.url, "w_1200")} alt={m.caption || ""} loading={i > 1 ? "lazy" : undefined} />
          ) : (
            <video src={m.url} controls playsInline muted={sound} preload="metadata" />
          )}
          {m.caption && <figcaption>{m.caption}</figcaption>}
        </figure>
      ))}
      {wish.from && <div className="from">with love, {wish.from}</div>}
      {children}
    </article>
  );
}
