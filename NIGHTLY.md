# Nightly authoring notes

See **LESSONS.md** for the full pack rules and nightly loop.

## Every learner, every night (profiles)

Loop over the export's `learners`: for each id run `export-progress.mjs --learner <id>`, write **one quest per kid at
their own level**, and publish with `publish-lessons.mjs ... --learner <id>`. No `--learner` = the primary learner (the
original commands). A learner without `placementQuest` in the export gets the placement quest first. Details: LESSONS.md
"Several learners (profiles)" and "Placement quests".

## Finale (Campaign Trail)

If export shows `campaign.finalBoss.unlocked: true` (trail full + legendaries lit) and there is no Finale pack yet, you **may** author a one-shot **Finale** quest for the climax. Until then, leave the learner on the normal one-quest-at-a-time lineup — the app already says Jane is forging the finale. Mark the Finale with `"finale": true` in its `quest` block and put the send-off (Jane's `message`, the grown-up's `parentMessage`) in `quest.graduation`, not in a fun-fact card; the trail then says "The Final Boss awaits!" and winning shows the graduation screen. The parent message stays in the gitignored pack only. Details: LESSONS.md "Finale quest". Never award free medals or skip teach → practice → graded → boss to force the unlock.

## Market choices (Points Market)

If the export has `market.openChoices` (the learner spent points on **Pick Your Path** or **Pick a Story Theme**), build the next **NEW QUEST** around the pick and add `"honors": {"path": "<topicId>", "theme": "<themeId>"}` to the pack. `quests.nextStep` says exactly what was picked. If no valid quest fits, use `"declined"` (refunds the pick) with a `"note"` and say why in the hook. Never on a refresh of locked stages. Full rules: LESSONS.md "Market choices".

## Feedback check-ins ("Help shape Jane")

The export's `feedback.new` holds the learner's check-in answers from the last `--days` days (all of them are in
`feedback.all`, newest first), and the console prints them under 💬. Read them before authoring.

Some answers are **interest signals**: what the learner has been wondering about, watching, or curious about lately
(cosmology, architecture, law, and so on). They come from casual, indirect questions, not "design a quest." Use them
to shape upcoming quest themes and topics (a setting, a reading passage, a worked example), and mention them in the
nightly note so the grown-up can see what Jane picked up. Keep a short running list of these interests; they are also
seeds for a future earned-island path (a later island the learner unlocks by being ready for it). Other answers are
about the app itself (what was fun, what felt too easy or too hard, what was confusing or annoying). Use those to
adjust difficulty and flag fixes in the nightly note. Never quote an answer back word for word in a pack, and never
put a child's personal details in a public file.

`feedback.pending` only says whether the app will ask on the next open; the app handles the timing (first open, then
every 8 finished quests, "Not now" snoozes for the day). Questions rotate from a large pool so the same wording is
not reused until that pool is mostly used. Answers live in the learner's `feedback` KV key, not in progress, and never
change medals, mastery or points.

## Stretch, extra review, and review quests

Learners rarely ask for harder work, so every regular quest includes one small **built-in stretch** stage (about 2-3
items) about one notch above that subject's working level. Use it only where the learner is on level or ahead, never
in the boss, and let the result shape the next quest. Skip it in a review quest.

Quests run **7-12 minutes**: 24-28 graded questions (max 30) over 5-7 stages (max 8), plus backlog-scaled review-gate
items the app adds (0 when nothing is due, up to 4/day when due <= 15, up to 6/day when due <= 35, up to 9/day when
due > 35; inferred mastery and retired proven topics do not generate routine gate reviews, except a rare check about 90 days after a retired topic's last review, at most 2 a day, only in leftover gate slots and never adding slots). Fold **4-5 review items**
(at least 4) from the oldest overdue direct mastered topics in `reviewDue` into every regular quest, woven into the
stages, each marked `"review": true` with `"skill": "<topic id>"` so the answer moves that topic's review box.
Keep **at least 60% of graded pack items on new material** (draw from `ready` topics at the learner's level so
difficulty stays steady without jumping ahead).

Write a fun, openly labeled **review quest** only when needed: about every 2-3 weeks (every 10-14 quests) once the
overdue backlog is <= 25, or about weekly only when overdue > 40. Interleave the review topics, keep the gates, skip
the built-in stretch and the new-area stage, and keep review quests shorter (**20-24 graded items**). Each review quest gets **exactly one leap item**: a bonus
challenge that builds on a reviewed topic one step beyond, with no teach step, placed after the reviews it builds on,
never in the boss. Use the result as planning data. Full rules: LESSONS.md "How to plan tomorrow's quest" and
"Review quests".
