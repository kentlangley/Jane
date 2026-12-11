# Space Frontier path (Science island)

Status: Slices 1 and 2 built on `feat/space-frontier-path`, PR open for review. Not merged or deployed.
Issues: https://github.com/kentlangley/Jane/issues/146 (Slice 1), https://github.com/kentlangley/Jane/issues/147 (Slice 2)

Kent (2026-12-10): more current space content (new telescopes such as Roman and what they find, SpaceX rocketry,
Starmind space data centers, Starlink, and how fast space tech is changing Earth). It must work for upper elementary,
middle school, and high school learners, each starting at their level.

## Design

- Subject `Science` (an existing island), domain `Space Frontier` (a new path), ids `jane_sf_*`.
- Three tiers by `ageRangeStart`: 9–10 (upper elementary), 12 (middle school), 15 (high school, ends at 18).
- Readiness: coverage starters are *ready* topics with `ageRangeStart >= age − 2`. Learner ages come from the
  profile (grade + 5.5 unless set): 5th grade 10.5, 8th grade 13.5, 11th grade 16.5. So entry topics start at 9–10,
  12 and 15, and have no hard prerequisite. Marble topics are soft prerequisites only. No hard edge crosses a tier.
- Capstone per tier on "how space tech changes Earth"; each needs one in-path topic of its own tier.
- Facts that change are dated and sourced (`data/jane/README.md`). `standards` empty (nothing verified).

## Slice 1: Space Frontier path with an entry point at each level (done)
- Ships: 12 topics, 35 edges, 12 kid prompts (`b12.txt`), path icon 🔭 in `build.mjs`.
- Done test: `npm run build` ok; `npm test` passes; `test/space-frontier.test.mjs` checks ready, in-band starters
  for blank learners at 10.5, 13.5 and 16.5, tier order, conservative prerequisites, prompt quality, no em dashes.
- Updated counts: Science now has 21 areas (`test/coverage.test.mjs`, `test/server.test.mjs`, LESSONS.md).

## Slice 2: nightly guidance and docs (done)
- Ships: LESSONS.md "Space Frontier (current events, every level)", a NIGHTLY.md pointer, README path note,
  `data/jane/README.md` table, entry points, ages 15–18 note and sources, CHANGELOG Unreleased entry.
- Done test: `npm test` passes; no em dashes in the new text.

## Discovered / open
- The high school tier raises the Science `subjectCeiling` from 13 to 15. That changes the working-level report's
  Science ceiling, the placement "beyond the map" cut for Science (band 14+), and the built-in free-play diagnostic
  window for learners 14 and older. Quests are unaffected. Open decision: keep, or count only Marble topics in the
  diagnostic window (a small engine change, not built).
- The nightly's private entry-point lists are outside git; adding Space Frontier to them is a nightly step.
