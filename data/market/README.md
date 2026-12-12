# Points Market catalog

`catalog.json` holds the cosmetic Market items: skins, stickers and (from Slice 3) titles. Behaviour items (whispers, shields, freezes, picks, Prove-It) stay in `src/engine.js`. Plan: `plans/archive/market-economy.md`.

Each row:

| Field | Meaning |
|---|---|
| `id` | Lowercase letters, digits, hyphens. Never changes or gets reused once shipped. |
| `kind` | `skin`, `sticker` or `title`. |
| `slot` | Skins only: `ship`, `avatar`, `boss` or `theme`. |
| `price` | Skins 300 to 5,000, stickers 25 to 400, titles 400 to 800. Chest-only skins (`chest: true`) are 0 and never sold. |
| `emoji`, `title`, `note` | What the card shows. |
| `look` | Skins only: the colours or emoji the app draws. |
| `drop` | Optional. First day on sale: a Pacific date (`YYYY-MM-DD`, from 00:00 PT) or an ISO time with an offset. |
| `until` | Optional. Last day on sale: a Pacific date (through the end of that day) or an ISO time with an offset. Must be after `drop`. |

Rules:
- No `until` means permanent. The original 13 skins, the gold star sticker and all behaviour items are permanent.
- Before `drop` an item is hidden and cannot be bought. For 7 days after `drop` it shows "New this week".
- A card with `until` shows a countdown ("Ends in 4d 6h", or "Last day" in the final 24 hours).
- After `until` the item is gone for good for anyone who does not own it: it is not listed and the server refuses to sell it.
- Owned items stay forever: they are always listed as owned and can always be worn or taken off.
- No re-runs: an expired id is never re-listed, extended or reused. New drops use new ids.

`npm run build` fails on a bad row (duplicate id, unknown kind or slot, missing look, price out of range, bad date, `until` not after `drop`).

## Publishing a drop without a code release

`publish-market.mjs` adds limited-time rows to storage (KV key `market:drops`), which the app merges with this file. Rules and the operator steps are in `LESSONS.md` "Market drops". A published row needs both `drop` and `until`, may not reuse a built-in or behaviour id, and can never revive or extend an expired id: the record keeps a `retired` list of every id that has expired, and the app caps any row on that list at its recorded end. A bad or missing record is ignored, so this built-in catalog always renders.
