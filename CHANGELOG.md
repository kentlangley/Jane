# Changelog

All notable changes to Jane are listed here. Versions follow [Semantic Versioning](https://semver.org/).
Dates are Pacific Time.

## [Unreleased]

## [0.11.0] - 2026-12-31

### Added
- **New Market drop notice** ([#159](https://github.com/kentlangley/Jane/issues/159)). A dot on the 🛒 Market tab shows while a new limited-time drop has an item the learner does not own and the Market has not been opened since that drop started. A one-time "New in the Market!" card on app open shows the drop's items, the countdown, and a "See the Market" button. Both are display only: they read `GET /api/market`, remember per device in localStorage, and write no progress. New drop items carry `dropAt` so the app can tell one drop from the next. A theme look may carry `bgFx`, a richer page background (used by the Ballpark Fireworks Night drop, #158).

### Changed
- **Review rebalanced toward new material** ([#161](https://github.com/kentlangley/Jane/issues/161)). A directly mastered topic retires from routine review once it passes Box 3 (into Box 4) or reaches Box 3 with zero misses; it stays mastered on the map, and any later miss brings it back to review. Topics mastered only by inference no longer generate routine due reviews or pad gates. Review gates scale with the real due backlog: 0 when nothing is due, up to 4/day (2 per gate) when due <= 15, up to 6/day (2 per gate) when due <= 35, and up to 9/day (3 per gate) when due > 35, with no spot-check padding. A regular quest now folds in at least 4 review items (4-5) and keeps at least 60% of graded pack items on new material; quests run 7-12 minutes. Review quests come about every 2-3 weeks, 20-24 graded items, when overdue <= 25. The nightly export's `reviewHealth` reports `retired`.
- **Rare 90-day check for retired topics** ([#161](https://github.com/kentlangley/Jane/issues/161)). A retired topic becomes eligible again about 90 days after its last review. It can fill a leftover gate slot as an ordinary due review, only inside the backlog-scaled gate budget, and never adds slots, at most 2 such checks a day. A right first-try answer keeps it retired and restarts its 90-day clock; a miss un-retires it.

Nothing stored is rewritten: mastery, medals, points, review boxes, due dates, balances and owned Market items are unchanged. `data/marble/` is unchanged.

- **New Market drop notice** ([#159](https://github.com/kentlangley/Jane/issues/159)). A dot on the 🛒 Market tab shows while a new limited-time drop has an item the learner does not own and the Market has not been opened since that drop started. A one-time "New in the Market!" card on app open shows the drop's items, the countdown, and a "See the Market" button. Both are display only: they read `GET /api/market`, remember per device in localStorage, and write no progress. New drop items carry `dropAt` so the app can tell one drop from the next. A theme look may carry `bgFx`, a richer page background (used by the Ballpark Fireworks Night drop, #158).

## [0.10.0] - 2026-12-12

### Added
- **The Market catalog lives in data, with limited-time windows** ([#150](https://github.com/kentlangley/Jane/issues/150)). Skins and stickers moved to `data/market/catalog.json` (same ids, prices and looks), checked by `npm run build`. A row may carry `drop` and `until` (Pacific dates or ISO times). Timed cards show a live countdown and "New this week". After `until` an item is gone for good for anyone who does not own it, and the server refuses to sell it ("That one has left the Market."). Owned items stay forever and can always be worn. The original 13 skins, the gold star sticker and the consumables stay permanent.
- **Prestige skins, stickers and wearable titles** ([#151](https://github.com/kentlangley/Jane/issues/151)). The first limited-time drop runs 2026-12-12 through 2026-12-25 PT: four space skins (2,000 to 5,000), four stickers (150 to 400) and three titles (400 to 800). Titles are worn free in a new slot and show next to the badge.
- **Market drops without a code release** ([#152](https://github.com/kentlangley/Jane/issues/152)). `publish-market.mjs` publishes limited-time rows to KV `market:drops` after review. Expired ids are retired and can never be re-listed, extended or reused. A bad or missing record leaves the built-in catalog. Rules: `LESSONS.md` "Market drops".

### Changed
- **Market prices match a day of play** ([#149](https://github.com/kentlangley/Jane/issues/149), `plans/archive/market-economy.md` Slice 1). Streak Freeze 80 to 500 (about one active day of play), Streak Shield 60 to 150, Jane Whisper 40 to 80, Pick Your Path and Pick a Story Theme 100 to 200 each, Prove-It Ticket 150 to 250. The gold star sticker (25), the 13 skins and the stock caps (5, 3, 2) are unchanged. Ledger rows keep the price paid, so earlier purchases are not rewritten, and balances, owned items, medals and mastery are unchanged.

## [0.9.8] - 2026-12-08

### Fixed
- **An old, never-played quest no longer comes back as the new quest.** Once the newest quests were played, any older unstarted pack (for example a pack that a later quest replaced) was the only "waiting" pack left, so it became the new quest. A pack dated before the newest quest the learner has started or finished is now treated as superseded and skipped, as `LESSONS.md` already said. Nothing stored is rewritten: mastery, medals, points, and review boxes are unchanged. `data/marble/` is unchanged.
- **Untouched areas now list age-appropriate entry topics when no ready starter is in band.** Coverage starters still prefer ready topics no more than 2 years below the target age. If the only ready topics in an area sit below that band, the export falls back to unused topics at or above the review age floor, preferring ones whose unmet hard prerequisites are all below the floor, so a regular quest can open a new area at grade level. Areas whose catalog never reaches the floor still list no starters. Play scoring is unchanged (the +10 unseen-area bonus still applies only to ready topics). Medals, mastery, and points are unchanged. `data/marble/` is unchanged.

## [0.9.7] - 2026-12-01

### Fixed
- **A spot-check missed on the first try no longer verifies the skill when the retry is right** ([#139](https://github.com/kentlangley/Jane/issues/139)). The spot-check of an inferred skill now verifies it only when the answer is right on the first try. A first-try miss, whether the retry is right or the answer is revealed, sends the skill back to learning at box 0 and withdraws the guesses built on it, as the docs already said. The retry is still graded and still earns its points, and no medal is awarded. This applies going forward. Nothing stored is rewritten: mastery, medals, points, review boxes, and past verified marks are unchanged. `data/marble/` is unchanged.

## [0.9.6] - 2026-11-30

### Fixed
- **Below-age topics no longer fill the review pile** ([#137](https://github.com/kentlangley/Jane/issues/137)). When the learner's age is known, a topic below the age floor, `max(9, floor(age) - 3)`, is set aside: it is not due, not served as a review, and not counted. The one exception is a topic missed directly in the last 14 days (a quest review item or a review of a still-mastered skill sets `miss` on its record), so a real slip still comes back. Inferred topics never get the exception. The pile drives free-play review, gates, post-quest practice, Prove-It offers and checks, the map and progress codes (set-aside topics show as mastered, so progress totals do not move), the parent report's due counts and Upcoming reviews (with a "set aside" note), and the nightly export's `reviewHealth` (`due`, `overdue`, plus `setAside`, `setAsideInferred`, `ageFloor`) and `reviewDue`. Authored pack items are still served as written. If age is not configured, there is no floor. Nothing stored is rewritten: mastery, medals, points, review boxes, and due dates are unchanged. `data/marble/` is unchanged.

## [0.9.5] - 2026-11-27

### Fixed
- **Stale or late answers can no longer show the previous hint on the next question or roll back progress** ([#135](https://github.com/kentlangley/Jane/issues/135)). The client sends the on-screen item `id` and a monotonic progress `rev` with `/api/answer`, `/api/stuck`, `/api/skip`, and other writes that touch the current item. If `itemId` does not match `S.current.id`, or if the KV read is behind the client (`S.rev < req.rev`, a stale Cloudflare KV snapshot), the worker does not grade and does not `KV.put`, so a later write cannot clobber `packSeen` or restore an old question. The client retries a `stale` response, and on any response (including a first-miss retry) redraws the card when the item id changed. `render()` clears Jane's speech bubble whenever the item id changes, so a previous hint cannot stick to the next question. Missing `itemId` / `rev` stays compatible with older sessions. Durable Objects were not added: nightly export, publish, and backups read KV directly. Medals, mastery, and points are unchanged. `data/marble/` is unchanged.

## [0.9.4] - 2026-11-27

### Fixed
- **Post-quest free-play review no longer serves items far below the learner's age** ([#133](https://github.com/kentlangley/Jane/issues/133)). The v0.9.3 age floor, `max(9, floor(age) - 3)` when age is known, now also applies to due-review fillers in post-quest Reinforcement practice (`startReinforce`). In-band due reviews come first. If nothing in band is due, practice queues fewer fillers, or only the just-finished quest topics, and never fills with elementary work. Authored quest topics stay in the queue even if one is below the floor. The periodic free-play review path in `next()` already used the floor and is covered by tests. If age is not configured, there is no floor. Medals, mastery, and points are unchanged. `data/marble/` is unchanged.

## [0.9.3] - 2026-11-24

### Fixed
- **Review gates and map grind no longer serve items far below the learner's age** ([#131](https://github.com/kentlangley/Jane/issues/131)). When the app knows the learner's age, runtime picks in review gates, inferred-skill spot-checks, and the map "keep going" trail stay at or above `max(9, floor(age) - 3)`. In-band due reviews come first. If nothing in band is due, the gate serves fewer items or an in-band unverified inferred topic, and never fills with elementary work. A leftover minigame or free-play item from a previous Pacific day is cleared when a new quest starts or on the first open of the day, so it cannot run before the quest or start a grind. An in-progress quest item is left alone. Clearing does not change medals, mastery, points, or review boxes. Authored pack items are not filtered, including short unlock probes below the floor. If age is not configured, there is no floor. For learners aged 11 and up, the procedural review generator also skips single-digit facts such as 2×2. `data/marble/` is unchanged.

## [0.9.2] - 2026-11-23

### Changed
- **"Help shape Jane" asks what the learner has been into lately, and mixes up the wording** ([#129](https://github.com/kentlangley/Jane/issues/129)). The check-in no longer asks anyone to design a quest, or what they would love to learn about next. One question is now a casual, open-ended prompt about recent interests (what they've been wondering about, watched or read, a job that looks cool, a place they would explore, and similar). The other is about the app, including the original "Is anything in Jane confusing or annoying? What should we fix?" plus varied phrasings of that fix question, and the other existing app questions (what was fun, what to add or change, too easy or too hard, and so on). Each learner gets a rotating pool (22 interest prompts, 13 app prompts) so the same wording is not reused until that pool is mostly used, and back-to-back questions avoid the same angle when another unused angle is available. Saved answers keep their original question text. New entries also store a question id. The parent report and the export still show what was asked. The cadence is unchanged (every 8 finished quests, still skippable, still right after the high-five). Nightly authoring treats interest answers as signals for upcoming quests and as seeds for a future earned-island path (NIGHTLY.md, LESSONS.md). Medals, mastery, and points are unchanged (`src/feedback.js`).

## [0.9.1] - 2026-11-23

### Added
- **Pre-Inca periods on the Andes & Peru path** ([#126](https://github.com/kentlangley/Jane/issues/126)). Four new topics cover the Lithic and Archaic first peoples (Lauricocha, Guitarrero), Caral and the first cities, the Wari and Tiwanaku horizon, and the kingdoms just before the Inca (Chimú / Chan Chan, Lambayeque / Sicán, Chincha, Chachapoyas / Kuelap, Chanka). The existing Early Andes cultures topic stays on the same id and now includes Paracas, Julio C. Tello, and a brief mention of Lima, Recuay, and Vicús. The hard prereq chain runs from geography through these periods into the Inca, so the empire is not treated as the start. Periodization follows what Peruvian schools commonly teach. Topic text stays general. `data/marble/` is unchanged. Medals, mastery, and points are unchanged. Nightly two-night bursts and matching geography are in LESSONS.md.

## [0.9.0] - 2026-11-23

### Added
- **Your Place and Andes & Peru history paths** on the History island (`data/jane/`). Your Place is 15 topics: ten on the United States (nations already here, a California close-up, contact, alliance and war, the colonies, enslavement, the break with Britain, the Revolutionary War, the Constitution, and the early republic), plus Kentucky history (nations and land first, frontier and statehood, a Civil War border state, Appalachia) and moving to California. Andes & Peru is five world-history topics (Andes geography, early cultures, the Inca, the Spanish conquest, and independent Peru). Curriculum codes use `cde-hss:` and were checked against the official California History-Social Science text; a topic with no fitting code has an empty list. `data/marble/` is unchanged. Medals, mastery and points are unchanged. Topic text is general: family-specific framing stays in private packs. Authoring rules for a two-night history rotation, Greece and Rome catch-up as pack content, and the privacy rule are in LESSONS.md and docs/NIGHTLY.md.

### Fixed
- **Learner ages 16.5–18 no longer snap back to 10.** The engine only accepted ages 4–16, so a grade 11 profile (age ≈ 16.5) or an explicit age of 17 was treated as 10. It now matches the profile rules and accepts 4–18. The parent Players form can set age and grade for added learners. Progress, medals and points are unchanged (`src/engine.js`, `src/worker.js`, `public/parent.js`).

### Changed
- **"Help shape Jane" now asks right after a quest.** The check-in was already due when a quest crossed the 8-quest mark, but the card waited until the learner picked Reinforcement, Grind a Trail, or Mini-games, or until the next time they opened the app. If they left at the high-five, the questions greeted them at the start of the next session. It now appears on top of the high-five in the same session, then the next-step buttons. The cadence is unchanged (every 8 finished quests, still skippable). If they leave before answering, the same due check-in still shows on the next app open. (`public/app.js`)
- **Longer quests with more review (about 8-12 minutes).** Quests ran about 4-5 minutes and the review backlog kept growing. Regular quests now aim for 24-28 graded questions (the publisher fails above 30, was 16) over 5-7 stages (fails above 8, was 7), with at least 8 review items woven in (a warning below that). Review quests use about 28-30 graded items. Review gates serve up to 4 items each (was 2) and up to 12 a day per quest (was 4); the daily warm-up stays at 1-2. The publisher's time estimate now counts gate items and real pacing ((graded + gate items) × 12 s + cards × 8 s) and warns outside 8-12 minutes. Placement quests keep their budget (16 graded, 7 stages). LESSONS.md, NIGHTLY.md, docs/NIGHTLY.md, BOT-SETUP.md, README and the parent-guide site describe the new sizes (`publish-lessons.mjs`, `src/engine.js`).
- **Review items in a quest now drain the backlog.** A pack question marked `"review": true` with `"skill": "<topic id>"` now counts as a review of that topic: a first-try right moves its Leitner box up, a miss brings it due tomorrow. Before, such items only counted for their stage topic. Mastery, medals and points are unchanged. The publisher warns about a review item with no `"skill"`, and no longer warns that review stages should be spent on new learning.
- **Docs:** README Features, the parent-guide site, LESSONS.md, NIGHTLY.md, docs/NIGHTLY.md, and BOT-SETUP.md now describe Money Math and Money Models, working level on the parent report, the Help shape Jane check-in, Points Market and Grind a Trail, plus the current teaching methods (built-in stretch, extra review items in every regular quest, periodic review quests, and one leap item per review quest).

## [0.8.4] - 2026-11-11

### Changed
- **The "Help shape Jane" check-in comes back every 8 finished quests instead of every 3** (Kent: every 3 was too often). The first check-in still shows on the next app open, "Not now" still snoozes for the rest of the Pacific day, and two "Not now"s in a row now wait for the next 8 quests. The parent report's next check-in line says "Next check-in after N more finished quests (Jane asks every 8 quests)." Saved answers and feedback records are unchanged (`src/feedback.js` `EVERY`).

### Fixed
- **A first "Not now" no longer pushes the first check-in back by a whole cycle.** In v0.8.3 a learner with fewer finished quests than the cycle who tapped "Not now" on their first check-in would not be asked again the next day. The first check-in now stays due until it is answered (or "Not now" is tapped twice in a row).

## [0.8.3] - 2026-11-11

### Added
- **"Help shape Jane" check-in.** Jane now asks the learner one or two open questions, with a free-text box for each, so their ideas can steer what Jane builds and teaches next. It shows on the next app open for every learner (before any quest reveal), then again after every 3 finished quests, right after the quest's high-five choice (never mid-question). Questions rotate through a small pool of pairs: what was most fun and what they'd add or change; what felt too easy or too hard and what to learn next; what their own quest would be about and what's confusing; the coolest thing learned and what would make Jane more fun. "Not now" (or ✕ / Escape) never blocks play: Jane asks again the next day, and after two "not now"s in a row it waits for the next 3 quests instead of nagging. The card scrolls and goes compact on short screens, like the v0.8.1 quest reveal. Answers (date, questions, answers, quests finished and the last quest) are saved per learner in their own `feedback` KV key, sandbox-aware, never in the progress record, so a check-in can't change medals, mastery or points, and it awards nothing. `POST /api/feedback` (`src/feedback.js`, `test/feedback-checkin.test.mjs`). Preview: `/#feedback-preview` (saves nothing).
- **Feedback on the parent report.** A "Feedback from <learner>" section on `/parent` lists every check-in newest first and says when the next one will show. Read-only.
- **Feedback in the export.** `export-progress.mjs` adds `feedback` (`pending`, `new` for the last `--days` days, `all`) and prints new answers under 💬 so the nightly routine can read them (NIGHTLY.md "Feedback check-ins").

### Fixed
- **Working level wording at age 5**: the parent report says "roughly kindergarten" (and "kindergarten-1st grade") instead of "roughly K grade".

## [0.8.2] - 2026-11-10

### Added
- **Working level on the parent report.** A new "Working level" section (after Overview) estimates, per subject, the level a learner is working at: an age and US grade range such as "about age 10-11, roughly 5th-6th grade" (grade is age minus 5). The top of the range is the highest Marble target age (`ageRangeStart`) among topics mastered directly; inferred mastery never sets it. The bottom is the next highest, pulled down a year when a topic at or just below the top is slipping in the 14-day logs (under 70% right first try over 3+ tries, 2+ learning moments, or a failed review). Each subject shows a confidence note (few data points, no ceiling yet, or at the top of what Jane's topics cover), slipping spots, and topics shown well above the learner's age. When the learner has a stored grade or age (`[vars]` for the primary learner, the profile for the others) it says on level, ahead or behind; with neither it shows the level alone. Read-only: it never writes progress or changes medals, mastery or points (`src/level.js`, `test/working-level.test.mjs`).

## [0.8.1] - 2026-11-04

### Fixed
- **The quest reveal can no longer trap a learner.** The v0.8.0 Finale reveal (crown + scroll, about 730px tall) sat in a fixed, `overflow:hidden`, vertically centred overlay with no way to close it. On short screens (a phone in landscape, small phones, split-screen tablets, a zoomed or short browser window) the "👑 Face the Final Boss!" button was cut off below the screen, and the overlay also blocked every tab behind it (🏝️ My World, Quests, Trophies, Market), again on every reload, until the quest was started. Now the reveal scrolls from the top when it is taller than the screen (like the graduation screen already did). Shorter screens get a compact card (smaller crown or chest, then no crown, then no stage path) so the button fits without scrolling. A ✕ "Not now" button (or Escape) closes it and points to 🗺️ Quests. A failed start shows "tap again" and can be retried instead of leaving a dead button, and a double tap can't start the quest twice. The same fix applies to the treasure-chest reveal of normal quests. Display only: no learner data changes.

## [0.8.0] - 2026-11-01

### Added
- **Money Math path on the Life Skills island**: five new topics (compound growth, the Rule of 72, real return and inflation, present value, true average return / geometric mean), ages 11–15, for every learner. They are Jane's own topics, not Marble's: they live in `data/jane/` (same schema as `data/marble/`, ids `jane_…`), are validated by `lib-jane-topics.mjs` and appended after the Marble topics in `public/tax.json`, so a Marble refresh never touches them and existing map positions, medal tiers, bosses and campaign state do not change. Prerequisites link to Marble's Percentages (age 12+), Square and cube numbers (powers and roots), Banks & Saving, Financial Planning, How the Economy Works and Calculating the Mean. Kid prompts in `data/kid-prompts/b12.txt`; glossary adds *inflation* and *compound interest*. Topic ideas from Kent, after "The Five Equations That Quietly Run Your Entire Financial Life" (@lumenxbt on X).
- **Money Models path on the Life Skills island** (business math for a lemonade stand or snack business): profit per customer, payback period (the 30-day payback rule), the offer ladder (attract, upsell, downsell, continuity; take rates), price testing and billing math (28-day billing = 13 payments a year), ages 9–14, for every learner. Same `data/jane/` mechanism (ids `jane_mmod_…`). Prerequisites link to Marble's Costs & Revenue, Money word problems, Marketing Basics, Multiplication and Division Word Problems, Calculating Percentages and Time Units and Calendar Facts. Price testing is the path's boss topic. Glossary adds *revenue*, *acquisition cost*, *upsell*, *downsell*, *payback*, *continuity* and *take rate*. Source: FounderOS — designing-money-models.

- **Finale quest: crown reveal and a graduation screen.** A quest pack marks the Campaign Trail's climax with `"finale": true` in its `quest` block (validated by `publish-lessons.mjs`, documented in LESSONS.md "Finale quest"). The Finale gets a crown **"👑 FINAL BOSS 👑"** reveal instead of the treasure chest and a "👑 FINAL BOSS" tag on the Quests tab. Winning its medal opens a **graduation screen** in place of the plain high-five: a cap toss and confetti (skipped with reduced motion), a "Graduated to the Big Leagues!" banner, Jane's send-off, a recap of every quest medal the learner really has, and a message from the grown-up, then the usual Reinforcement / Grind a Trail / Mini-games choices. Afterwards the trail's boss node turns 🎓 with a "🎓 Graduate" badge, and the medal gets a Graduate ribbon in Trophies. Preview: `/#graduation-preview`.
- **`quest.graduation` send-off** (`title`, `message`, `parentMessage`; plain text, line breaks kept): the closing message now lives on the graduation screen instead of a last boss card shown under "🤩 Fun fact!". It is sent only after the medal is won. The validator warns when a Finale's boss stage ends with a fact/why card. `parentMessage` is personal, so it stays in the gitignored pack and KV only. `finale` and `graduation` are display-only, so a refresh of a started Finale may add them; the rest of the quest block stays locked.

### Changed
- **Rule of 72 unlocks early**: `jane_mm_rule_of_72` now needs only Calculating Percentages (`mt_PNSyfH56eQ`) instead of Compound growth, and starts at age 10, so a 5th grader with basic percentages gets an early taste of Money Math (approved by Kent). It stands on its own as a doubling intro; Compound growth stays the later topic, and the other four Money Math topics are unchanged. No learner progress is touched.
- **Curriculum standards on the money topics**: the five Money Math and five Money Models topics now carry real `standards` codes: Common Core math (`ccss-math:…`, e.g. 6.RP.3c, 7.RP.3, HSF-LE.A.1c) and the 2021 Jump$tart National Standards for Personal Financial Education (new `jumpstart-2021:…` source, e.g. `Saving-8-4c` for the Rule of 72), each checked against the official text. Data only; codes and sources are listed in `data/jane/README.md`.

### Fixed
- **Campaign Trail text after the Finale is published**: the trail and the Quest of Quests overlay no longer say "Jane is forging the finale…" once a Finale quest exists. They say "The Final Boss awaits! 👑" (with "Finish the Finale quest to graduate" once started), and "🎓 Graduated to the Big Leagues!" after the win. Before any Finale pack exists the forging line stays. `campaignState` takes the Finale's status (`finaleState`) on `/api/state` and in the export.
- **Campaign Trail card contrast**: the trail card keeps its dark background (and readable gold taunt) under the light content-card rule and every worn theme. The trail scrolls to show the 👑/🎓 boss node once the Final Boss is unlocked.

## [0.7.2] - 2026-10-28

### Fixed
- **Post-quest answer carry-over** ([#106](https://github.com/kentlangley/Jane/issues/106)): after `questDone`, the server holds the next free-play/review item until the high-five choice, and the client clears/locks the answer UI so a late or double boss tap cannot submit the previous answer on the next item.
- **Quest high-five after skill medal** ([#104](https://github.com/kentlangley/Jane/issues/104)): FX polish wrap around `reveal` now forwards `onClose`, so finishing a quest on the same answer that awards a skill/legendary medal still opens the high-five chooser after Collect.

## [0.7.1] - 2026-10-26

### Removed
- **Fog completely purged**: Map fog overlay, fog finds, scout flare, fog-gated mystery chests, `/api/fog/claim`, and every `fog` field on `/api/state` / `/api/map` / export are gone for good. Progress migration moves Jane-whisper tokens from `S.fog.buffs.hintToken` onto `S.wallet.active.hintToken` and deletes `S.fog` plus any `wallet.active.flares` so old Landon/Christopher KV records stay valid without keeping fog blobs. Market catalog no longer sells scout flare or fog-threshold chests (chest-only skins remain for kids who already own them).

### Fixed
- **Night / Starry Night (and other map themes) contrast**: content cards, coach "Start like this" steps, Explorer Check drag cards, prompts and body text keep dark ink on light surfaces under every worn theme — no more white-on-near-white or same-hue-on-same-hue from shell text color leaking into panels.
- **Grind-path live progress**: after each trail stone, subject **X / Y** counts, bar fill, island %, and the header 🗺️ chip all refresh from the answer `map` payload (and a codes→progress rebuild on fallback) so numbers and bars stay in sync without leaving the grind. Subject bars now fill to the same done count shown in X / Y (learning is not drawn in the bar, so 0 / N never looks partly filled).

## [0.7.0] - 2026-10-24

### Added
- **Live map update on grind trail**: after Explore/Practice / Continue-on-trail, stone colors (and fog when cheap) refresh on the client from the answer `map` payload + `/api/map` before Continue is shown. `grindTrail.done` + client `trailDone` exclude stones finished this session so Continue never re-offers them.
- **Quest complete high-five**: when a quest finishes, a celebratory modal shows the quest medal and Campaign Trail progress (N/12), then three choices — **🧠 Reinforcement** (light practice on quest topics / due reviews via `/api/reinforce`), **🛤️ Grind a Trail** (Map zoomed to a quest subject), **🎲 Mini-games** (free play). Cannot dismiss into silence; fires once when `quest.done` flips. Preview: `/#quest-celebrate-preview`.
- **Continue on this trail** (free-play grind): after a My World map mini-session ("Explore now!" / "Practice now"), the end screen offers **🛤️ Continue on this trail** (next ready/learning/review stone in the same subject, preferring forward in the same domain) as the primary action, with **Back to map** secondary. No auto-jump to the map when a next stone exists. Does not force quest mode, skip mastery, or award medals. Engine: `nextTrailTopic`; `miniAfter` includes `next`.
- **Learner profiles** ([#87](https://github.com/kentlangley/Jane/issues/87)): one household, several kids in one app.
  - **Per-learner records** ([#82](https://github.com/kentlangley/Jane/issues/82)): a `profiles` registry; every per-learner key (progress, logs, quest packs, boosts, sandbox, clock offset) is prefixed `L:<id>:` for added learners, while the primary learner keeps the original keys. `migrate-profiles.mjs` snapshots every key, adds the registry (idempotent) and verifies the record is untouched; `--rollback` removes it. `/api/state` gains `profile`. No registry = one learner from `[vars]`, exactly as before.
  - **Who's playing?** ([#83](https://github.com/kentlangley/Jane/issues/83)): with 2+ profiles the kid app opens on a picker (avatars; a 🔒 PIN pad for profiles with a 4-digit PIN). The pick is remembered on the device (`jl` cookie, 1 year), so one-learner installs and remembered devices go straight in; "🔄 Switch player" in the footer. PINs are a kid-level guard: salted SHA-256, an HttpOnly token cookie, 1 s delay on a wrong PIN, 401 `needPin` on the kid APIs. `GET /api/profiles`, `POST /api/profiles/select`, `POST /api/profiles/forget`.
  - **Parent view per kid** ([#84](https://github.com/kentlangley/Jane/issues/84)): a card per kid (avatar, grade, points, medals, mastered, day streak, last played) switches the report (`/parent?learner=<id>`); "👪 Players" adds a learner (name, grade, interests, avatar, optional PIN) and changes avatars, interests and PINs. `POST /api/parent/profiles`, `POST /api/parent/profiles/update`; an optional `PARENT_PIN` secret guards them. The primary learner's name and grade stay in `[vars]`.
  - **Per-learner nightly** ([#85](https://github.com/kentlangley/Jane/issues/85)): `export-progress.mjs`, `publish-lessons.mjs`, `backup-progress.mjs` and `migrate-medals.mjs` take `--learner <id>` (or `LEARNER_ID`); without it they act on the primary learner exactly as before (and stay offline with `--offline`). The export adds `profile` (id, age, grade, interests) and `learners`; added learners' exports and backups go to `<id>/` sub-folders. LESSONS.md / NIGHTLY.md: loop over learners, one quest per kid at their own level. Wrangler calls time out after 3 minutes instead of hanging.
  - **Placement quests** ([#86](https://github.com/kentlangley/Jane/issues/86)): a quest pack with `"placement": true` finds a new learner's level. Stages carry `ladder` + `band` and run from grade level down; ≥ 2/3 right on the first try passes a stage and skips the rest of its ladder; the result (`S.placementQuest`: level per ladder, `beyondMap` for subjects passed at the taxonomy's ceiling) goes to the export with `taxonomyCeiling`. No review gates or pizza starter in a placement quest. The validator checks the placement rules (4-7 stages, ≥ 3 subjects, 2-4 graded per stage, bands descending). The built-in diagnostic window now follows the learner's age (unchanged for ages 10-10.9) and uses a subject's top band above its ceiling. LESSONS.md "Placement quests"; `packs/examples/example-placement.json`.
    The export's `quests.nextStep` says `PLACEMENT WAITING` while a learner's placement quest is unfinished, so the nightly author never replaces it; `publish-lessons.mjs` prints the learner's real key.
- **Points Market** ([#74](https://github.com/kentlangley/Jane/issues/74), idea credit: Christopher): points buy fun, choice and peeks, never mastery, medals or permanent fog clear.
  - **Wallet** ([#68](https://github.com/kentlangley/Jane/issues/68)): `S.wallet` spend ledger; balance = earned (`S.points`, never decremented) − spent, computed server-side. `GET /api/market`, idempotent `POST /api/market/buy {pid,item,meta}` (same purchase id → one charge; one-time items → `already`), `wallet` on `/api/state`, `purchase` log events, a per-PT-day earned snapshot (last 60 days) and a `market` block in the export (`spent7d`/`earned7d` for price tuning). The whole pre-Market earned total is spendable on day one.
  - **Skins + Market screen** ([#69](https://github.com/kentlangley/Jane/issues/69)): a 🛒 Market tab (balance, cards, buy → confirm → owned, wear / take off; keyboard and reduced-motion safe). 13 skins in 4 slots (ships 300–900, avatars 300–800, boss skins 600–1,000, map themes 800–1,500), bought once, owned forever, equip free (`POST /api/market/equip`). Equipped skins draw on the Map ships, a new avatar chip in the header, the boss emoji/frame and the Map sea/land/fog palette. The ⭐ chip now shows the spendable balance; the parent report shows both earned and spendable.
  - **Scout flare** ([#70](https://github.com/kentlangley/Jane/issues/70)): 200 ⭐ lights one fogged island for 24 hours (from the Market, or "🎆 Light it up!" on a zoomed Map island): thinned fog, names on the ready/learning stones there, ❓ markers for its unclaimed fog finds. The fog returns at expiry; `fogState` adds `flares` only, and mask, clear counts and find eligibility are unchanged.
  - **Prove-it ticket** ([#71](https://github.com/kentlangley/Jane/issues/71)): 150 ⭐ on a review that is due now (Market, or the "🎟️ Prove-It tickets" button on a review-gate card): one harder question, one try (a check item's "why" tier, or the generator one level up). Right first try = the normal review pass (Leitner box +1, new due date, normal points) + 20 bonus earned points; a miss = the review stays due (≤ 1 day, no demotion), no refund. Max 2 a Pacific day; `POST /api/market/prove {pid, topicId}`. Gates are unchanged: the gate on screen keeps its own item.
  - **Pick your path** ([#72](https://github.com/kentlangley/Jane/issues/72)): 100 ⭐ picks the next new quest's topic (from 2–3 ready frontier topics offered that Pacific day, one per subject), and another 100 ⭐ picks its story theme (8 themes). One open pick of each kind; Play shows "🧭 Next quest: your pick!". The export lists `market.choices` / `market.openChoices` and adds a MARKET CHOICE line to `quests.nextStep`. A quest pack marks a pick used with `"honors": {"path", "theme"}` (validated by `publish-lessons.mjs`); `"declined"` closes the pick and refunds it with a new ledger row. LESSONS.md "Market choices", NIGHTLY.md and docs/NIGHTLY.md tell the nightly author how.
  - **Hidden chests + cheap extras** ([#73](https://github.com/kentlangley/Jane/issues/73)): mystery chests appear in the Market only after nearby fog clears (20 topics world-wide, 15 % of a subject) and hold a cosmetic prize fixed by the purchase id (rare chest-only skins, stickers, titles). Extras: 🤫 Jane whisper hint token (40, also wires the existing Hint Token fog find), 🛡️ streak shield (60; keeps 🔥 on one missed question, never the ⭐ run or any mastery), 🧊 streak freeze (80; covers one missed day of the new 📅 days-played streak). Stock caps 5/3/2. `POST /api/whisper`; `stats.daysPlayed` in the export.
- **Campaign Trail + Fog Map** ([#54](https://github.com/kentlangley/Jane/issues/54)): always-on Play trail + taunt, Quest of Quests overlay, literal fog on the Map (direct mastery clears), fog finds (chests/secrets/power-ups, D11 garnish only), and Final Boss unlock persistence with a Finale authoring hook.

### Fixed
- **Cosmetics, Jane whisper, fog, and review bursts** (Landon feedback, [#95](https://github.com/kentlangley/Jane/pull/95)): worn ship/theme/sticker show where kids look (map hero ship, app background, header sticker chip); whisper is a clear 💡 control that only spends a token when a real trap exists; map fog is darker with safe draw guards; free-play reviews no longer dump randomly or repeat the same overdue topic back-to-back; empty quest strip is honest when none is live.
- **New subject re-asking the same kid MCQ** ([#96](https://github.com/kentlangley/Jane/pull/96)): "🎨 New subject" no longer re-serves one fixed kid-prompt topic all sitting — skip fixed prompts already in recent when picking focus, and release focus after a fixed quiz item completes.


## [0.6.0] - 2026-10-22

Marble teaching research ([#44](https://github.com/kentlangley/Jane/issues/44)).

### Added
- **Check-understanding items** ([#42](https://github.com/kentlangley/Jane/issues/42)): `data/checks/checks.txt` has 106
  kid-voice items for Math and Science topics, written offline from the two-tier and interpret/translate assessments,
  with wrong choices taken from the misconceptions. They cover the topics closest to a learner's review
  queue, spot-checks and frontier first; the rest are a follow-up. `build.mjs` validates them and attaches them to
  playable topics (`ck`), skipping pending and hidden-region topics.
  - **In the app:** review gates and spot-checks prefer them over the kid prompt; on generator topics they're used only
    to spot-check inferred skills. The "why" tier becomes the explanation, and the log records `qtype: "check"`.
  - **Progress:** stored progress, medals, gate choice and quest stages are unchanged.
  - **Bosses:** a boss may end with a two-tier "answer + why" pair (`"twoTier"`); `npm run research -- <id> --check`
    prints one.
- **Research in nightly authoring** ([#41](https://github.com/kentlangley/Jane/issues/41)): LESSONS.md "Researched
  stages" rules for Math and Science stages whose topic has research. `publish-lessons.mjs` warns, but never fails, when
  a researched stage has no wrong choice tagged `"misconception"`, or when a topic the learner got stuck on has no
  research re-teach prerequisite in the pack. It prints how many stages were researched. The example quest follows the
  rules.
- **Per-wrong-choice feedback** (optional `"feedback": {"<wrong choice>": "reply"}` on mc, picture and blank-with-choices
  questions): the app shows that reply in place of the generic hint on a first miss, and with the answer on a second.
  It stays server-side like the answer.
- **Research briefs for the lesson author** ([#40](https://github.com/kentlangley/Jane/issues/40)):
  `npm run research -- <topicId>` (`research.mjs`) prints a short brief, at most 6,000 characters, from Marble's teaching
  research. It shows the learn constraints first, then the summary, misconceptions, error patterns with next moves and
  prerequisite re-teach ids (with titles), the diagnostic and response levels, activities and best practices. Learn wins:
  pedagogy or assess text that a learn constraint forbids is dropped and flagged. For example, assess's "Earth's shadow
  points away at full Moon" is gone from the Moon-phases brief. Topics without research, such as all of English, print
  "no research". Pending and hidden-region topics get a notice instead of a brief. `export-progress.mjs` adds a bounded
  `research` section (compact briefs for the needsSupport, goDeeper, quest-refresh, stretch and nearest frontier
  topics) and `research: true` on frontier entries. A test makes sure the research stays out of `public/`, the Worker
  bundle and the Docker image. It is offline tooling only, so the app doesn't change.
- **Household region filter** (`HIDE_REGIONS`): `data/regions/AU.txt` tags 26 topics whose content is specifically
  Australian (Australian Curriculum-only, and about Australian history, government, money, symbols, literature or
  First Nations Australians' Country). Every topic still plays by default. A household that sets `HIDE_REGIONS="AU"`
  (env, Docker build arg, or `[vars]` in `wrangler.toml`) gets a build without them: they are left out like pending
  topics, the prerequisite graph is reconnected around them, they leave the progress total, and medal tiers do not
  change. Progress and medals already earned on them are kept and still listed. `export-progress.mjs` and
  `publish-lessons.mjs` check that `public/tax.json` was built with the configured setting and reject hidden topics.
- **Kid prompts for the new Marble topics** ([#39](https://github.com/kentlangley/Jane/issues/39)): 316 new
  `mt_id|question|right|wrong1|wrong2` lines in `data/kid-prompts/b11.txt`, and 11 math topics made playable through the
  existing generators (they fit: adding and subtracting within 20, sharing and grouping, halves/quarters/eighths, place
  value to 1000). The app now plays 1,916 of the 1,930 upstream topics, linked by 4,081 prerequisite edges.
  - **Still pending (14), each with its reason in `PENDING.txt`:** 6 math topics whose matching generator would ask the
    wrong kind of question (fractions of time, volume with fraction edges, odd/even rules, calculator use, factor
    algorithms, estimating decimal products); 6 body-safety, consent and puberty topics that belong in a conversation with
    a parent rather than a 3-choice quiz; 2 topics that need local knowledge (the First Nations Country of the
    learner's own school and area).
  - **New areas:** Geography (Maps & Spatial Skills, Places & Environments) and new domains in Computing, History, Life
    Skills and Science (Design & Technology) get icons; coverage for a blank learner now counts 66 areas (Science 20).
  - **Medal tiers:** the ancestor-count percentiles move from gold ≥ 31 / silver ≥ 9 to gold ≥ 34 / silver ≥ 10.
    Medals already earned keep their stored tier.

### Changed
- **Marble Skill Taxonomy updated to os-taxonomy `a871973`** ([#38](https://github.com/kentlangley/Jane/issues/38)):
  `data/marble/` is the pinned upstream commit (`data/marble/UPSTREAM`), byte-identical, now including Marble's
  teaching research (`teaching-research.json`, `archived-teaching-research.json`) as offline input for the lesson
  author; it is never copied into `public/` or the Docker image. 1,590 → 1,930 topics, 3,221 → 4,102 prerequisites.
  - **Pending topics:** the 341 new topics are listed in `data/kid-prompts/PENDING.txt` and left out of the app until
    slice 3 ([#39](https://github.com/kentlangley/Jane/issues/39)) writes their kid prompts or reviews a generator.
    `build.mjs` bridges the prerequisite graph across them, so no upstream prerequisite path is lost. The app plays
    1,589 topics (the 1.0.0 topics minus one merged away), linked by 3,320 prerequisite edges.
  - **Aliases:** `data/topic-aliases.json` maps removed ids to their replacement (`mt_3XJkeIn6J6` →
    `mt_UNzojLkNdm`, an upstream merge). `E.migrate` folds topic state, medals, help state, the current item, focus
    and requeued items forward (stronger record wins; one medal per topic, higher tier kept), idempotently.
  - **Scope changes:** records on `mt_bESTSBB0wK` (now pie charts only) and `mt_NSC3LT_-ch` (now capacity) are kept as
    they are; no credit is invented for the split-off line-graph topic. Kid prompts rewritten for those two, for
    `mt_H6LlpWgEYS` (now line-graph problems) and for `mt_QhLAeAlHI0` (food groups vs nutrients, matching upstream's
    correction). Icons added for the three Computing domains that moved out of Artificial Intelligence.
  - **Credits** ([#43](https://github.com/kentlangley/Jane/issues/43)): `NOTICE`, `LICENSING.md` and `/about.html`
    credit the teaching research, name the upstream commit, extend the NGSS notice to the research and add the ACARA
    notice for Australian Curriculum codes.
- **Kid prompts are keyed by topic id** ([#37](https://github.com/kentlangley/Jane/issues/37)): `data/kid-prompts/b*.txt`
  lines are now `mt_id|question|right|wrong1|wrong2` instead of `index|…` (the topic's position in
  `data/marble/topics.json`), so a reordered or extended taxonomy keeps every question on its own topic. `build.mjs`
  joins by id and fails on index-style, unknown or duplicate lines. The one-time converter
  `migrate-kid-prompts.mjs` refuses to run on any `topics.json` other than the release the indexes were written for.
  Build output is unchanged: `public/tax.json` is byte-identical (sha256 `317c4a30…e45e3d1`).

### Docs
- **[BOT-SETUP.md](BOT-SETUP.md):** a setup guide addressed to an AI assistant bot that a parent points at this repo:
  what to ask the parent, install and first run for each hosting option, placement and the first quest, the nightly
  routine (back up, export, refresh or write a quest, validate, verify progress unchanged), the teaching rules,
  privacy rules and how to report to the parent. The README has a new "Set up with an AI bot" section linking to it.
- **[docs/ARCHITECTURE.md](docs/ARCHITECTURE.md):** "How Jane works", a friendly diagram (`docs/architecture.svg`,
  generated by `docs/architecture.mjs`) of the daytime learning loop (no AI) and the nighttime teaching loop (the bot
  writes quests offline), the deploy options and template sharing, with a Mermaid text version and a FAQ. Linked
  from the README and BOT-SETUP.md.
- **Agent-Orchestrated Software (AOS):** ARCHITECTURE.md introduces the term, with Jane as an example and a short
  comparison with SaaS and traditional installed software; the README mentions it. The docs now say the agent may
  host the app but doesn't have to.
- **Friendly guide website** (`site/`, published with GitHub Pages by `.github/workflows/pages.yml`): six hand-written
  pages for parents and curious readers (home, how it works, a day for your kid, get started, privacy & safety, FAQ &
  credits), with the diagram, self-hosted Kalam headings and no trackers or outside scripts. Linked from the top of
  the README.
- **Diagram updated for AOS:** the subtitle names Agent-Orchestrated Software, the bot card says it may host Jane or
  not, and the deploy strip reads "on the bot's computer or anywhere you choose". The Mermaid version matches.

## [0.5.0] - 2026-10-20

### Fixed
- **Due reviews reach the learner in every quest session.** Reviews in a quest came only from the stage gates, and
  Play inside a quest serves no reviews of its own, so a session that stopped between gates (or a quest that ran
  over several days) could pass with no review at all. Now the first time the learner continues a quest each day,
  a 🔥 **warm-up** gate serves 1-2 due reviews (spot-check rules apply) at the next item boundary, never in the middle
  of a question (#25).
- **The gate budget matches the frozen "at most 4 gate items".** Gates could serve 3 × 2 = 6 items in one quest; warm-up
  and stage gates together now serve at most 4 per quest per day, and a gate reached after that opens for free (#25).

### Added
- **`reviewHealth` tells "not reached yet" from "broken":** `reviewsServed7d`, `gatesOpened7d`, `gatesAhead`,
  `lastPlayed`, `daysSinceLastPlay` and a `note` (`ok` / `not played since <date>: gates not reached yet` /
  `played but no reviews served: check the gates`). Answer logs record the gate key (#26).
- **`publish-lessons.mjs --refresh --date <quest date>`:** the nightly refreshes the quest in progress instead of
  starting another. Reached stages and the quest block must stay unchanged (exit **6**, nothing written); the size
  budget counts the remaining stages. `export-progress.mjs` says `REFRESH: …` with the exact commands, lists
  `lockedStages` / `refreshableStages` and writes the stored pack to `exports/quest-<date>.json` to start from (#28).

### Changed
- **One active quest at a time** (replaces the cap of 3). A quest pack published while the current quest is
  unfinished waits hidden: no "New quest!" reveal, not listed, can't be started (409). When the current quest is
  finished, the newest waiting pack becomes the new quest. The Quests tab shows the current quest big, a secret
  "Next up: ???" card and the finished quests; the `x/3` counter is gone. The parent report marks queued quests (#27).
- `publish-lessons.mjs` refuses a new quest while one is in progress (exit **3**, prints the refresh command), also in
  dry runs. Republishing a started quest gets the refresh checks (the v0.4 warning is now an error) (#28).

### Removed
- **Catch-up boosts** and the quest cap (`QUEST_CAP`): the publisher refuses `boostFor` files (exit 1). A `boost:<date>`
  key published earlier still applies in the app (#28).

## [0.4.2] - 2026-10-19

### Added
- **Trophy Case filters.** The medal-type chips at the top (All, Quest, Legendary, Gold, Silver, Bronze) are now
  buttons. Tap one and only those medals show. Tap it again, or tap All, to see everything. The chosen chip glows
  with a ✓ and the others dim, and the grid animates with AutoAnimate (no motion with reduced motion). A type with
  no medals yet shows a friendly message. The buttons are keyboard and screen-reader friendly (`aria-pressed`, a
  polite live region) and have 44 px touch targets. Helpers live in `public/trophies.js`, tested by
  `test/trophy-filter.test.mjs` (#23).

## [0.4.1] - 2026-10-19

### Changed
- **`migrate-medals.mjs` legendary policy:** legendary medals that were already awarded are always kept as legendary,
  and their topics keep their mastery (default). Everything else is re-scored as before. `--no-keep-legendary` gives
  the strict re-score.

### Fixed
- **Review gates behind the learner:** in a quest started before gates existed, a gate before a stage the learner
  already reached showed as a locked 🗝️ behind them. It now shows as passed (the parent report says "not needed").

## [0.4.0] - 2026-10-19

The learning loop: shorter quests, review built into quests, honest medals and wider coverage
(plan: [plans/archive/learning-loop-v0.4.md](plans/archive/learning-loop-v0.4.md)).

### Added
- **🗝️ Review gates.** In a started quest, a gate sits before stage 2, the middle stage and the boss (max 3). The
  learner answers 1-2 due reviews, picked at runtime from the Leitner queue, to open it. Gates never count toward
  quest progress and always open, right or wrong. The quest path shows locked and open keys; the parent report lists
  gate results.
- **Spot-checks.** About 1 gate item in 3 (all of them when nothing is due) checks a skill that was only inferred.
  Right: it counts as shown directly. Miss: back to learning, and the guesses built on it are withdrawn. No medals.
- **Answer-form nudges.** When a question asks for a percent, decimal, fraction or whole number, the right value in
  another form gets a friendly "write it as a percent (like 50%)" nudge instead of a miss. The third nudge shows the
  answer. Packs can set `form`; the validator checks prompts and answers agree.
- **Coverage by area** (`src/coverage.js`): the export's `coverage` (areas seen per subject, untouched areas with
  starter topics), a "new areas: N" line and warning in the validator, a small Play boost for unseen areas
  ("Something different" tries one first), and a "Coverage by area" section in the parent report.
- **`reviewHealth`** in the export (due, overdue, oldest overdue, gate items and spot-checks in 7 days, unverified
  inferred skills) and `unverifiedInferred` in the parent report.
- **`migrate-medals.mjs`**: re-scores existing medals and mastery under the new rules, with `--dry-run` (before/after
  counts), a required verified backup, Cloudflare and `--local` storage. Demoted topics go back into the review queue.
  Not run automatically.
- **`/healthz` on the Worker** (the Node server already had it), reporting the version.
- **Tests:** quest size, quest lock, answer form, medals, trophies, re-score, review gates (+ spot-checks), an
  end-to-end gate run on the Node server, coverage and version (77 tests in all).

### Changed
- **Shorter quests (enforced):** at most 16 graded questions and 7 stages (4-6 recommended), about 8 minutes with the
  gate items. The publisher fails a bigger quest and prints a time estimate. Deep dives are 3-4 questions.
- **Honest medals and mastery:** mastery needs 2 first-try right graded answers (on separate items, once per day per
  question); a medal needs 3; a self-check "yes" never masters a topic; placement doesn't award medals; legendary
  needs 3 first-try right boss answers in one day; quiz/self items are never bosses. Duplicate trophies are merged.
- **Finished quests are locked:** their medal, percentage and stages are snapshotted when finished; the publisher
  refuses to overwrite or boost a finished quest (exit 4, even with `--force`) and warns when a started quest's
  answered stages change. Older finished quests are grandfathered at 100%.
- **Spaced review moved from pack stages to the gates:** the 15-20% review-share rule is retired; a `review: true`
  stage still publishes with a warning. LESSONS.md and docs/NIGHTLY.md are updated for the nightly author (size
  budget, gates, coverage, locked quests).

### Fixed
- Numeric answers like "27%" are accepted where 0.27 is expected (and vice versa when a percent is asked).
- The parent report and export matched quest stages by index after filtering; they now match by topic.

## [0.3.0] - 2026-10-18

A way out when the kid gets stuck, teaching before testing, and bosses that are fair.

### Added
- **"I'm stuck 🤔" button** next to Check on every graded question, boss battles included. Each tap goes one step
  further: a hint, then a worked example of a similar problem plus how to start this one, then **"Skip for now"**.
  Skipping costs no heart, points or streak; in a boss it's neither a hit nor a miss. New `POST /api/stuck` and
  `POST /api/skip` (Worker and Node server).
- **Typing "idk", "I don't know", "dunno", "no idea", "help", "skip", "don't show this"…** in a fill-in opens the
  same help instead of being graded wrong.
- **Deterministic scaffolds** (`src/stuck.js`, no live AI): worked steps for fraction → decimal/percent (halving,
  money, ×10/100/1000), fraction of a number, adding/multiplying/dividing fractions, simplifying and whole-number
  facts, plus fair nudges for mc/order/match/true-false/number line/fraction bar. Packs can supply their own
  `steps` and `example`.
- **Teach before test.** New `learn` card type (idea + worked example, revealed one step per tap) and **guided
  practice** (`"guided": true` + `steps`, shown before answering). In Play, a new or shaky math skill now gets a
  generated Learn-it card and 2 guided items before it's graded.
- **"Boss ahead! Here's your power-up"** recap card before every boss (quest bosses: the stage's `powerup`, or the
  earlier learn card; Play bosses: the skill's idea + a worked example).
- **Support tracking:** `stuck` / `skipped` events in the day log; per-topic `support` in progress; skipped items are
  re-queued for a day later, guided and never as a boss. `export-progress.mjs` adds `stuck`/`skipped` to
  `weakSpots`, plus `needsSupport` and `requeued`; the parent report counts them.
- **Validator rules** (`publish-lessons.mjs`): a new skill's stage must start with a learn/why card and a guided
  question; a boss may only test skills taught/practised earlier in the quest (`teaches`) or mastered; no boss answers
  past thousandths or with decimal percents. `--offline` skips the progress lookup.
- **Tests:** `test/stuck.test.mjs` (stuck → hint → example → skip on the 3/16 boss, fair bosses, retry cap,
  validator rules, and an end-to-end run on the Node server).

### Changed
- **Play bosses are fair and can't trap the kid:** a boss only appears after the skill has 2 right answers, its level is
  capped at 4, generated boss questions never need more than 3 decimal places (no more 3/16 = 0.1875 in a boss), a
  question the kid missed or skipped isn't generated again for a day, and two boss misses pause that boss until tomorrow
  and re-teach the skill first.
- The example quest follows teach → guided → graded → boss (new "Fraction Training Cove" stage before the Kraken).
- LESSONS.md and docs/NIGHTLY.md: the teach → guided practice → graded → boss rule and the gentle "stuck" deep dive.
- Dependencies: `wrangler` 4.149.0 → 4.151.1 (devDependency; brings workerd/miniflare 1.20261006.1 → 1.20261012.1).
  The UI libs (Motion 14.3.0, Floating UI 1.8.0, canvas-confetti 1.9.4, AutoAnimate 0.10.0) and esbuild 0.28.2 were
  already the latest; the vendor bundle was rebuilt. `npm audit`: 0 vulnerabilities.

## [0.2.0] - 2026-10-17

Run the full app anywhere Node 22 runs, or in Docker. No Cloudflare account needed.

### Added
- **Standalone Node server** (`npm start`): runs the same Worker code (`src/worker.js`, `src/engine.js`) with static
  files from `public/` and **file-based storage** (one JSON file per key in `DATA_DIR`, atomic writes, one storage
  request at a time). No runtime dependencies. Configured by env: `LEARNER_NAME`, `LEARNER_AGE`, `LEARNER_GRADE`,
  `PORT` (8787), `HOST` (127.0.0.1), `DATA_DIR` (`./local-data`). `GET /healthz` for monitoring.
- **Local storage for the scripts:** `export-progress.mjs`, `publish-lessons.mjs`, `backup-progress.mjs` and
  `reset.sh` take `--local` (or `STORAGE=file`) to work against `DATA_DIR`; exports and backups go to
  `DATA_DIR/exports/` and `DATA_DIR/backups/`.
- **Docker:** multi-stage `Dockerfile` (build on Node 22, run on Node 22 Alpine with no npm packages), non-root `node`
  user, `/data` volume, health check; `docker-compose.yml` with a named volume, read-only root filesystem, dropped
  capabilities and a localhost-only port by default; `.dockerignore` keeps secrets and the learner's data out of the image.
- **`npm test`:** end-to-end smoke test of the Node server (kid app, `/about`, `/parent`, the first pizza question,
  publishing a quest locally and seeing it as a new quest, a local export).
- **INSTALL.md** now covers three options: Node, Docker and Cloudflare.

### Changed
- README: hosting, architecture, getting started and roadmap updated for the Node server and Docker.
- Cloudflare deployments are unchanged (no app code changed).

### Known limitations
- No passcode on the parent page (the Node server and Docker bind to localhost by default).
- Single learner per deployment.
- Nightly authoring happens outside the app, by a person or an assistant through the scripts.

## [0.1.0] - 2026-10-17

First public release.

### Added
- **Knowledge graph backbone:** the Marble Skill Taxonomy v1 (1,590 micro-topics, 8 subjects, 3,221 prerequisite
  edges), unchanged in `data/marble/`, plus a kid-friendly layer (3-choice questions and a glossary).
- **Adaptive placement with inference:** short placement checks per subject; prerequisites of what you show you know
  are inferred and checked later.
- **Spaced review:** Leitner boxes (1, 3, 7, 21, 60 days); inferred topics come back for a check.
- **Island map** of subjects and topics, with medals (tiers) per topic.
- **Lesson packs and quests:** nightly-authored quests with a boss finale and quest medal, at most 3 active at a time,
  and catch-up boosts when one falls behind.
- **Interactive formats:** multiple choice, pictures, fill-in-the-blank, ordering, matching, true/false speed rounds,
  number lines, fraction bars, numeric and text answers, "why it works" and fun-fact cards; **creative answers** graded
  generously; **glossary popups** for new words; kind hints after a first miss.
- **Parent report** (`/parent`): a calm, read-only report (overall progress, time today and this week, wins and
  struggle spots, what's due, quest status), in Pacific Time.
- **Learner settings:** `LEARNER_NAME`, `LEARNER_AGE`, `LEARNER_GRADE`, with a `{name}` placeholder in kid-facing text.
- **Sandbox mode** for testing against a live deployment without touching the real record.
- **Ops scripts:** `deploy.sh` (backs up progress first), `export-progress.mjs`, `publish-lessons.mjs` (validates
  packs; `--dry-run`), `backup-progress.mjs`, `reset.sh`.
- **UI polish:** a small pinned, vendored bundle (Motion, Floating UI, canvas-confetti, AutoAnimate), View Transitions,
  haptics, optional sound, keyboard and reduced-motion support.
- **Docs:** README (philosophy: no live AI, on purpose), INSTALL, LESSONS.md, docs/NIGHTLY.md, licensing map, NOTICE,
  CITATION.cff, CONTRIBUTING.

### Known limitations
- No passcode on the parent page.
- Single learner per deployment.
- Workers KV free-tier write limits apply.
- Nightly authoring happens outside the app (by a person or an assistant, through the scripts).
- Runs on Cloudflare Workers (or `npm run dev` locally) only; the standalone Node server is planned for v0.2.
  `prototype/` is the early math-only version, not the full app.

[Unreleased]: https://github.com/kentlangley/Jane/compare/v0.9.2...HEAD
[0.9.2]: https://github.com/kentlangley/Jane/releases/tag/v0.9.2
[0.9.1]: https://github.com/kentlangley/Jane/releases/tag/v0.9.1
[0.9.0]: https://github.com/kentlangley/Jane/releases/tag/v0.9.0
[0.8.4]: https://github.com/kentlangley/Jane/releases/tag/v0.8.4
[0.8.3]: https://github.com/kentlangley/Jane/releases/tag/v0.8.3
[0.8.2]: https://github.com/kentlangley/Jane/releases/tag/v0.8.2
[0.8.1]: https://github.com/kentlangley/Jane/releases/tag/v0.8.1
[0.8.0]: https://github.com/kentlangley/Jane/releases/tag/v0.8.0
[0.6.0]: https://github.com/kentlangley/Jane/releases/tag/v0.6.0
[0.5.0]: https://github.com/kentlangley/Jane/releases/tag/v0.5.0
[0.4.2]: https://github.com/kentlangley/Jane/releases/tag/v0.4.2
[0.4.1]: https://github.com/kentlangley/Jane/releases/tag/v0.4.1
[0.4.0]: https://github.com/kentlangley/Jane/releases/tag/v0.4.0
[0.3.0]: https://github.com/kentlangley/Jane/releases/tag/v0.3.0
[0.2.0]: https://github.com/kentlangley/Jane/releases/tag/v0.2.0
[0.1.0]: https://github.com/kentlangley/Jane/releases/tag/v0.1.0
