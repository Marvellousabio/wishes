# Wishes — Build Plan

**Goal:** a free, viral holiday-wish site. Someone writes a personal Christmas / New Year wish, gets a link, shares it on WhatsApp; the recipient opens an animated card and is nudged to send one back.

**Deadline:** live by **Dec 18** (one week of Christmas sharing), New Year features by **Dec 27**. Today is Dec 13.

## Where we are

Done (commit `b6ddd63`):
- Next.js 16 app, no database: the wish is base64url-encoded in the URL (`lib/wish.ts`).
- Create page (`app/CreateWish.tsx`): occasion picker, to/from/message, suggestions, copy link, WhatsApp share text.
- Open page (`app/w/[id]`): animated card (`components/Fx.tsx`), personalized OG image + title for WhatsApp previews.
- Season auto-switch (New Year from Dec 27).

## Phase 1 — Ship it (Dec 14–15)

1. **Deploy to Vercel** and connect a short domain (short links look less spammy in WhatsApp).
2. **Check WhatsApp previews on a real phone**: Android + iOS, with long names, emoji, and non-Latin text. WhatsApp caches previews, so test with fresh links.
3. **Link length:** a 400-char message makes a very long URL. Measure it; if links look ugly, cap the message lower or compress the JSON (e.g. short keys are already used; add deflate via `CompressionStream`).
4. **Edge cases:** bad/old links → friendly `not-found` with a "create your own" button; empty `from`; very long names in the OG image.
5. Basic analytics (Vercel Analytics): creates, opens, "send one back" clicks.

## Phase 2 — Make it spread (Dec 15–18)

1. **"Send one back" loop** on the open page: prefill `from` with the recipient's name and `to` with the sender's.
2. **Reveal moment:** tap-to-open gift/envelope animation before the message shows, with sound toggle off by default.
3. **More themes:** e.g. Eid/birthday later; for now 2–3 visual variants per occasion.
4. **Share targets:** WhatsApp (done), plus native `navigator.share`, Instagram/Status-friendly downloadable image of the card.
5. Mobile polish: test on low-end Android, keep JS small, respect `prefers-reduced-motion`.

## Phase 3 — New Year (Dec 20–27)

1. New Year countdown on NY cards before midnight; fireworks after.
2. Refresh suggestions and OG art for New Year.
3. Verify the Dec 27 auto-switch in production.

## Later (only if traffic justifies it)

- Optional short links (`/w/abc123`) via a KV store — only if long URLs hurt sharing.
- Photo on the card (needs storage + moderation, so skip for now).
- Moderation: since nothing is stored, abuse risk is low; add a report link if needed.

## Risks

| Risk | Mitigation |
|---|---|
| WhatsApp preview fails or caches the wrong image | Test early on real devices; keep OG route fast and fail-safe |
| URLs too long / look spammy | Short domain, compression, message cap |
| Launch too late for Christmas | Phase 1 is the only must-have; everything else is a bonus |

## Definition of done (Phase 1)

- Live on a custom domain.
- A link sent on WhatsApp shows the recipient's name in the preview on both Android and iOS.
- Opening it shows the animated card and a working "send one back" button.
