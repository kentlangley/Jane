# Market economy rebalance and steady shop drops

Status: done 2026-12-12. All four slices shipped (#149 to #152); archived to plans/archive/.
**Tracking:** [#149](https://github.com/kentlangley/Jane/issues/149) Slice 1, [#150](https://github.com/kentlangley/Jane/issues/150) Slice 2, [#151](https://github.com/kentlangley/Jane/issues/151) Slice 3, [#152](https://github.com/kentlangley/Jane/issues/152) Slice 4

## Problem
A Streak Freeze costs 80 points, about 15% of one active day of play (an active daily learner earns roughly 450 to 600 points per active day, about 3,000 to 3,800 per week). The handy extras, picks and Prove-It are all priced as small change.

The supply side is worse. The Market sells 14 one-time items (1 sticker at 25, 13 skins at 300 to 1,500, 9,825 points in all). The fog-gated mystery chests and scout flares were removed later, so titles and chest stickers can no longer be earned at all. Once a daily learner owns the store, nothing new arrives unless a code release ships, and unspent points pile up.

## What exists (main @ a5c5a73, v0.9.8)
- `src/engine.js`: `MARKET` table (hardcoded, with `check`/`apply` functions on some rows), `HINT_MAX`/`SHIELD_MAX`/`FREEZE_MAX`, `CHEST_PRIZES`, `walletState`, `marketItems`, `buy`, `equip`, `marketExport` (includes `prices`, `spent7d`, `earned7d`). Chest-only skins (`chest:true`) are listed only when owned.
- `src/worker.js`: `GET /api/market`, `POST /api/market/buy`, `POST /api/market/prove`, `POST /api/market/equip`. Quest packs are read from KV keys `lessons:<date>`.
- `public/app.js`: Market tab (`paintMarket`, `mkCard`, `mkShelf`), `MK_GROUP` sections. Titles show on the Market shelf only.
- `test/market.test.mjs`: asserts skin prices 300 to 1,500 and extras 25 to 100.
- Quest packs are published to KV by `publish-lessons.mjs` (via `lib-cli.mjs` `kvPut`), per learner prefix.

## Invariants (unchanged)
- M0: points buy fun, choice and peeks; never mastery, medals, boss hearts, gate opening or quest-stage skips.
- M1: `S.points` is lifetime earned, never decremented.
- M2: balance = earned minus spent, server-side only.
- M3: purchases are idempotent by purchase id.
- M4: prices are knobs; ledger rows keep the price paid, so retuning never rewrites history. Existing balances are not touched and nothing is refunded or clawed back.

## Proposed prices (Slice 1, #149), anchored to about 500 points per active day
| Item | Now | Proposed | Why |
|---|---|---|---|
| Streak Freeze | 80 | 500 | About one active day of play to save a missed day. |
| Streak Shield | 60 | 150 | Protects one answer streak, worth less than a whole day. |
| Jane Whisper | 40 | 80 | A small peek; hints stay free, so a new learner is never stuck without it. |
| Pick Your Path / Story Theme | 100 | 200 | A real choice about the next quest, under half a day. |
| Prove-It Ticket | 150 | 250 | Still capped at 2 per day. |
| Gold star sticker, skins | unchanged | unchanged | Starter items stay reachable in a first session. |

Stock caps stay 5 / 3 / 2.

## Limited-time rule (added 2026-12-12)
Requirement: "there should be a timer on items; if they go away you can't get them again."

- **Window fields.** A catalog row or published drop may carry `drop` (when it appears) and `until` (when it leaves). Both are PT dates (available through the end of that PT day) or ISO timestamps with an offset. `until` must be after `drop`.
- **Permanent items.** Core baseline items (the gold star sticker, consumables, picks, Prove-It, and the existing skins) carry no `until` and stay on sale. Seasonal, weekly and limited-edition cosmetics carry `until`.
- **Countdown.** A card with an `until` shows a timer, for example "Ends in 4d 6h", or "Last day" inside the final 24 hours. The countdown is display only; the server decides.
- **Gone for good.** After `until`, the item disappears from the Market for anyone who does not own it. `buy` checks the window on the server and returns a clean error, so a stale page or a direct request cannot buy it. A retry with a purchase id that already succeeded still returns its original result (M3).
- **Owned stays forever.** A learner who bought a limited-time item before it expired keeps it, sees it in the Market as owned, and can always wear or take it off.
- **No re-runs.** Once an item id has expired, no later catalog change or published drop may re-list it, extend its `until`, or bring it back under a new window. New drops use new ids.

## Catalog and drops (Slices 2 to 4)
- Cosmetic rows move to `data/market/catalog.json`, validated at build. Behaviour rows (extras, picks, Prove-It) stay in code. (#150)
- Drops: a row may carry `drop` and `until`. It is hidden before `drop`, marked "New this week" for 7 days, and leaves for non-owners after `until`. (#150)
- New categories: buyable stickers and titles (titles currently cannot be earned), plus prestige skins at 2,000 to 5,000, sold as limited-time drops. (#151)
- Drops can also be published to KV (`market:drops`) with `publish-market.mjs`, like quest packs, so a themed weekly drop needs no code release. The publisher keeps a record of retired ids and refuses any drop that would bring one back. The nightly may draft a drop; publishing it is an operator step. (#152)

## Slices
- Slice 1 (#149): prices.
- Slice 2 (#150): data catalog, drop windows with `until`, server-side expiry, countdown UI.
- Slice 3 (#151): prestige items, stickers and titles as limited-time drops with timers.
- Slice 4 (#152): KV drops, no re-runs of expired ids, nightly guidance.

## Decisions
- 2026-12-12: The 13 existing skins, the gold star sticker and the consumables stay permanent (no `until`). Once a learner owns something, it is theirs forever.

## Slice records

### Slice 1: Market prices match a day of play (#149)
- Status: done 2026-12-12 on branch `market-prices-rebalance`.
- Shipped: `MARKET` prices in `src/engine.js`: Streak Freeze 80 to 500, Streak Shield 60 to 150, Jane Whisper 40 to 80, Pick Your Path and Pick a Story Theme 100 to 200 each, Prove-It Ticket 150 to 250. The gold star sticker (25), the 13 skins and the stock caps (5, 3, 2) are unchanged. The extras comment no longer says 25 to 100. `CHANGELOG.md` has an Unreleased entry.
- Tests: the extras test now asserts the new prices and the caps. New tests check all six new prices plus the unchanged sticker and skins, and that an older ledger row bought at 80 still reads 80 after a new freeze is bought at 500, with `spent`, `S.points`, medals and mastery as expected, and a retry of the old purchase id returns the row at 80 (M4). Existing Prove-It and pick tests that hard-coded the old spent totals (150, 200, 100, refund -100, 475) were updated to the new totals (250, 400, 200, refund -200, 575).
- Done test: `npm run build && node --test test/market.test.mjs && npm test`. Build OK. Market tests: 29 tests, 29 pass, 0 fail. Full suite: 337 tests, 336 pass, 0 fail, 1 skipped (pre-existing).
- Not touched: balances, owned items, ledger rows, progress. Not deployed.
- Next: review of the Slice 1 PR, then Slice 2 (#150).

### Slice 2: The Market catalog lives in data, ready for weekly drops (#150)
- Status: done 2026-12-12 on branch `market-catalog-data`.
- Shipped: `data/market/catalog.json` (the gold star sticker, 13 skins and 3 chest-only skins, same ids, prices and looks) and `data/market/README.md`. `src/market-catalog.js` checks rows (`checkRow`, `checkCatalog`), parses windows (`drop` from 00:00 PT, `until` through the end of that PT day, or ISO times with an offset) and formats the countdown. `build.mjs` fails on a bad catalog. The engine builds `MARKET` from the catalog plus the behaviour rows, adds `marketDefs`, `defOf` and `marketWindow`, lists owned rows always, hides rows before `drop` and after `until` for non-owners, and `buy` refuses them ("That one has left the Market.", no charge). A retry of a finished purchase id still returns its original row. `GET /api/market` items carry `limited`, `until`, `endsInMs` and `isNew`. The Market shows a "New this week" section and badge and a live countdown ("Ends in 4d 6h", "Last day").
- Tests: 6 new market tests (shipped catalog unchanged and untimed, build checks, Pacific dates, drop window and badge, expiry refuses non-owners with no charge, owners keep and wear an expired item, retry after expiry). The build scratch copies in `test/jane-topics.test.mjs` and `test/kid-prompts.test.mjs` now include `src/market-catalog.js`.
- Done test: `npm run build && node --test test/market.test.mjs && npm test`. Market: 35 tests, 35 pass, 0 fail. Full suite: 343 tests, 342 pass, 0 fail, 1 skipped (pre-existing). `npm run deploy:dry` bundles cleanly.

### Slice 3: Prestige items, stickers and titles give daily learners something to save for (#151)
- Status: done 2026-12-12 on branch `market-prestige-titles`.
- Shipped: the first limited-time drop in `data/market/catalog.json`, on sale from 2026-12-12 through 2026-12-25 PT: prestige skins Deep Space theme (4,000), Rocket Fleet ships (2,500), Orbit Bosses (3,000), Comet Rider avatar (2,000); stickers Rocket (150), Telescope (250), Ringed planet (300), Satellite (400); titles Stargazer (400), Time Traveler (600), Star Navigator (800). Titles wear in a new `title` slot (free, owned only; chest titles from older records can be worn too) and show in a header chip next to the badge; the Market shelf has wear and take-off buttons for titles. Newer themes paint the page from `look.bg` (a dark look reuses the night card colours). The Golden Galleon note lost its dash.
- Tests: 5 new market tests (drop prices, windows and countdowns; sticker and title bought once; only owned titles can be worn, free, M0 intact; after 12-25 PT the new items are refused for non-owners with no charge; owned stickers and titles stay and the title still wears). The permanent skin tests now filter out timed rows.
- Done test: `npm run build && node --test test/market.test.mjs && npm test`, plus a headless Chrome check on a made-up learner (local Node server, temp data). Results below.
- Results: Market 40 tests, 40 pass, 0 fail. Full suite 348 tests, 347 pass, 0 fail, 1 skipped (pre-existing). Headless Chrome: 20 of 20 checks pass, zero console errors (a local-only favicon 404 is ignored).

### Slice 4: New Market drops can be published without a code release (#152)
- Status: done 2026-12-12 on branch `market-publish-drops`.
- Shipped: `publish-market.mjs` (`--dry-run`, `--local`) writes limited-time rows to KV `market:drops` (`{v, items, retired, updated}`), shared by every learner. It rejects built-in or behaviour ids, bad rows, a missing `drop` or `until`, an `until` already past, a changed published id, and any expired id; a rejected drop writes nothing, and it never writes progress. Engine: `dropsRecord` (cleans a raw record and retires every expired id, built-in or published) and `setDrops` (merges valid rows; caps a retired id at its recorded end, so no row can revive or extend it; owners keep it). The Worker reads `market:drops` on each API request; a bad or missing record leaves the built-in catalog. Docs: `LESSONS.md` "Market drops", `docs/NIGHTLY.md` pointer, `data/market/README.md`.
- Tests: 5 new market tests (merge and fallback for bad records; no re-runs in the app; publisher dry run and rejections; publish, no-op republish, changed id refused, expired id refused with nothing written; server test with a locally published drop, buy once, kept after `until`, malformed record still serves).
- Done test: `node publish-market.mjs <sample-drop.json> --dry-run --local` and `npm run build && node --test test/market.test.mjs && npm test`. Results below.
- Results: sample drop dry run OK (1 new item, nothing written). Market 45 tests, 45 pass, 0 fail. Full suite 353 tests, 352 pass, 0 fail, 1 skipped (pre-existing). `npm run deploy:dry` bundles cleanly. Headless Chrome on a made-up learner: 20 of 20 checks pass, zero console errors.
- Next: release and deploy (not part of the plan).
