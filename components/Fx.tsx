"use client";
import { useEffect, useRef } from "react";
import type { Theme } from "@/lib/wish";

type P = { x: number; y: number; r?: number; s?: number; vx?: number; vy?: number; l?: number; h?: number };

/** Falling snow for Christmas, fireworks for New Year, confetti for birthdays. `intense` speeds it up once the gift is opened. */
export default function Fx({ theme, color = "#ffffff", intense = false, finale = false }: { theme: Theme; color?: string; intense?: boolean; finale?: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const intenseRef = useRef(intense);
  const finaleRef = useRef(finale);
  useEffect(() => {
    finaleRef.current = finale;
  }, [finale]);

  useEffect(() => {
    intenseRef.current = intense;
  }, [intense]);

  useEffect(() => {
    // Respect "reduce motion": no moving snow or fireworks.
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const cv = ref.current!;
    const cx = cv.getContext("2d")!;
    const size = () => {
      cv.width = innerWidth;
      cv.height = innerHeight;
    };
    size();
    addEventListener("resize", size);

    let parts: P[] = [];
    if (theme === "bday")
      for (let i = 0; i < 80; i++)
        parts.push({ x: Math.random() * cv.width, y: Math.random() * cv.height, r: 4 + Math.random() * 5, s: 1 + Math.random() * 2, h: Math.random() * 360, l: Math.random() * 6.28 });
    if (theme === "xmas")
      for (let i = 0; i < 90; i++)
        parts.push({ x: Math.random() * cv.width, y: Math.random() * cv.height, r: 1 + Math.random() * 3, s: 0.5 + Math.random() * 1.5 });

    let raf = 0;
    const loop = () => {
      cx.clearRect(0, 0, cv.width, cv.height);
      if (theme === "bday") {
        cx.globalAlpha = 0.9;
        for (const p of parts) {
          p.y += p.s! * (intenseRef.current ? 1.8 : 1);
          p.x += Math.sin(p.y / 50 + p.h!) * 0.8;
          p.l! += 0.05;
          if (p.y > cv.height) {
            p.y = -10;
            p.x = Math.random() * cv.width;
          }
          cx.save();
          cx.translate(p.x, p.y);
          cx.rotate(p.l!);
          cx.fillStyle = `hsl(${p.h},90%,65%)`;
          cx.fillRect(-p.r! / 2, -p.r! / 4, p.r!, p.r! / 2);
          cx.restore();
        }
      } else if (theme === "xmas") {
        cx.fillStyle = color;
        cx.globalAlpha = 0.85;
        for (const p of parts) {
          p.y += p.s! * (intenseRef.current ? 2 : 1);
          p.x += Math.sin(p.y / 40) * 0.5;
          if (p.y > cv.height) {
            p.y = -5;
            p.x = Math.random() * cv.width;
          }
          cx.beginPath();
          cx.arc(p.x, p.y, p.r!, 0, 7);
          cx.fill();
        }
      } else {
        cx.globalAlpha = 1;
        if (Math.random() < (finaleRef.current ? 0.3 : intenseRef.current ? 0.08 : 0.03)) {
          const x = Math.random() * cv.width;
          const y = cv.height * (0.15 + Math.random() * 0.4);
          const h = Math.random() * 360;
          for (let i = 0; i < 60; i++) {
            const a = Math.random() * 6.28;
            const v = 1 + Math.random() * 4;
            parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, l: 60, h });
          }
        }
        parts = parts.filter((p) => p.l!-- > 0);
        for (const p of parts) {
          p.x += p.vx!;
          p.y += p.vy!;
          p.vy! += 0.04;
          cx.fillStyle = `hsla(${p.h},100%,65%,${p.l! / 60})`;
          cx.fillRect(p.x, p.y, 2.5, 2.5);
        }
      }
      raf = requestAnimationFrame(loop);
    };
    loop();
    return () => {
      cancelAnimationFrame(raf);
      removeEventListener("resize", size);
    };
  }, [theme, color]);

  return <canvas ref={ref} className="fx" aria-hidden />;
}
