# Fathom

**Latest audit: `docs/audit-2026-11.md` (2026-11-16)** - findings F-01..F-20, opportunities and the proposed fix order. Read it before starting work.
**Latest security review: `docs/security-2026-12.md` (2026-12-19)** - findings S-01..S-15, incl. the GitHub settings left for the owner.

## Security rules
- **CSP.** index.html carries a Content-Security-Policy meta tag (and
  `referrer: no-referrer`). Scripts are `'self'` only, plus one sha256 for
  @vitejs/plugin-react's dev refresh preamble (if a plugin-react bump breaks
  `npm run dev` with a CSP error, recompute that hash). Fonts are allowed from
  fonts.googleapis.com / fonts.gstatic.com and nothing else is. **Any new
  external origin (a font, image, script, fetch, iframe, form) must be added to
  the CSP in the same change**, or it is silently blocked in production. Check
  with a `securitypolicyviolation` listener on `npm run preview`. Editing that
  meta tag is the standing exception to "index.html is finalized".
- **Actions are pinned to full commit SHAs** with the version in a comment
  (`uses: actions/checkout@<sha> # v7.0.1`). Never pin to a tag. Dependabot's
  github-actions updates bump both. Top-level workflow permissions are
  `contents: read`; only the `deploy` job has `contents: write`, and it uses no
  npm cache.
- Stored data is hostile input: `coerce()` in progress.ts skips `__proto__` /
  `constructor` / `prototype` keys and impossible counts;
  `storageHostile.test.tsx` pins it.

Vite + React + TypeScript app deployed to GitHub Pages at:
https://iangopen.github.io/fathom/

## Stack
- Tailwind CSS **3.4.17, compiled at build time** through PostCSS
  (`tailwind.config.js`, `postcss.config.js`, entry `src/index.css` imported
  from main.tsx). It is used only inside the drill *diagrams* (CompassRose,
  LightDisplay and friends), which were never restyled.
  - It used to be the v3 Play CDN script in index.html, generating CSS in the
    browser. The version is pinned exactly (no caret) to what that CDN served,
    because a major bump changes defaults such as border colours and ring
    widths. The CDN had no inline config, so the theme is stock v3 - nothing was
    ported. `darkMode` is the v3 default (`media`); nothing uses `dark:`.
  - **Class names must be complete literal strings.** The compile-time scanner
    only sees whole tokens in `index.html` and `src/**/*.{ts,tsx}`; a class put
    together from pieces (`bg-${c}-500`, `'text-' + size`) silently never
    reaches the CSS. Choosing between whole literals is fine - CompassRose
    keeps `sizeClass` / `colorClass` variables that each hold complete strings.
    At the switch there were no pieced-together classes anywhere in src.
  - Verified at the switch: all 18 baseline views (hub, photo question
    unanswered and answered, lights diagram, compass rose, Settings, About, in
    both themes, plus hub and question at 375px) matched the CDN build with
    zero differing computed styles, element by element, on `npm run preview`.

## Architecture
- App.tsx is the shell. It wraps everything in PrefsProvider and ChartFrame, so
  the masthead, the ruled ground and the theme are continuous across every
  screen. A `Route` picks between the welcome page, Mastery, a section, a
  category, one drill, About, Photo credits and Settings.
- **The Mastery page is hidden for now (2026-12-23)**, with the section and
  category screens under it, because the library is not finished.
  `MASTERY_SHOWN` in `src/lib/features.ts` is the one constant: false takes away
  the masthead button (ChartFrame gets no `onGoMastery`) and the front page's
  sentence. **To bring it back, set it to true**, and expect
  `masteryHidden.test.tsx` to fail until it is updated. The page, its routes,
  the ledger and the figures all still work, and everything about them below is
  still true. New text must not send anyone there while it is false.
  - Seven test files walk those screens by mocking the constant to true.
    `masteryHidden.test.tsx` uses the real one: it clicks through every screen
    two clicks deep and fails on the words "mastery" or "syllabus", a topic card
    or a way there, then turns it on and finds the button, page and sentence.
- **The welcome page is the first screen** (`{ screen: 'home' }`, the default
  on load; `WelcomeScreen.tsx`, 2026-12-21): a "Welcome to Fathom" panel, whose
  "Drills" and "Quizzes" links (`href="#drills"`, `"#quizzes"`: the browser
  scrolls and moves focus to those headings, which are `tabIndex={-1}`), a
  **Drills** panel and a **Quizzes** panel (see "Quizzes"). Only the quizzes
  depend on the competition, so its switch is in their panel.
  - **Twelve tiles under four headings (2026-12-24)**: the five games, Night
    lights (its own section below) and the six picture drills (next section).

    | Heading (h3) | Tiles |
    |---|---|
    | Rules of the road | Night lights, Day shapes, Sound signals |
    | Navigation | Compass bearings, Relative bearings, Buoys and marks |
    | Signals | Signal flags, Flag hoists, Semaphore, Distress signals |
    | Seamanship | Parts of the boat, Bells and time |

  - **`src/lib/games.ts` holds them**: `GAMES` (the five games), `TILES` (every
    tile, whose order is the order under each heading) and `FRONT_PAGE` (the
    tiles by `group`, headings from `FRONT_PAGE_GROUPS`). **To add a game:** an
    entry in `GAMES` (`id`, `title`, `description`, `group`, `drillId` from
    src/drills/index.ts, `focus`, what that drill opens on, and `picture`) and
    its line in `TILES`. The tile, its heading and the trail follow.
  - **Layout** (`.ct-gamegrid`, one per heading, not `tileGridClass`): from
    620px of container a heading's tiles share one row in equal parts, so two or
    three both fill it with no hole. **Four are two and two from 620px and one
    row from 860px**, by a `:has()` rule that counts them. Below that they are a list, picture left
    and words right, with the blurb always visible.
  - **Pictures** sit on the instrument navy in both themes
    (`.ct-game-picture` fixes the night colours the simple ones use), and that
    span is `aria-hidden`, so a picture never adds to the tile's name. Never a
    photograph: it would need its credit there. Never a button inside one.
  - **The description is shared with the drill's own menu**, one sentence
    written once (`GAME_BLURBS`, `BELLS_BLURB`, `SEMAPHORE_BLURB`, a picture
    drill's `blurb`), never the syllabus card's: that covers the whole topic. A
    tile opens the drill's own menu, unplanned, and sets the drill route's
    `game` (its title), which makes the trail "Fathom / Compass bearings".
    `welcome.test.tsx` walks all of it.
- **The Mastery page is what used to be the hub** (`{ screen: 'mastery' }`,
  still the `Hub` component; "hub" elsewhere in this file means this page). It
  is not the whole index, and has **two panels, so
  every heading sits in the panel with what it heads** (2026-12-21). Panel
  one, the intro: the "Mastery" title, the intro text and the Mastery /
  Drilled figures on the left, the "All rules of the road" shortcut on the
  right (the compass shortcut went when the games moved to the welcome page;
  the Navigation section stays, because that is where the bearings' mastery
  is tracked) (`.ct-hub-intro`; stacked under
  the text below 720px). Panel two, the syllabus: "The syllabus · N sections"
  and **one tile per SECTION**, drawn as insets on the panel (`.ct-card
  .ct-card-inset`, surface-inset, no shadow). **There is no streak figure:
  Fathom has no streaks by design.** `streakDays` is deleted from progress.ts
  (no test covered it); the ledger still stores `days`, unchanged, so the
  stored shape and its migrations stay as they are, though nothing reads it. `src/lib/syllabus.ts`
  describes every category under one of six sections — Navigation, Rules of
  the road, Signals and communication, Aids to navigation, Seamanship,
  Weather and tides — and `sections()` is what the hub and About both read,
  so adding a seventh to SECTION_ORDER adds a card and an About line with no
  other edit. Nothing hardcodes the section count. (21 cards: 16 on the
  question bank, 2 on the compass rose, 3 on games of their own (bells,
  semaphore, hoists); counted 2026-12-24.)
- **Card status `'game'`** (it was `'bells'`): a card drilled by a game whose
  drill id is the card's own id. Its items come from `GAME_ITEMS` in
  syllabus.ts and its wording on the category screen from `GAME_COPY` in
  CategoryDetail. Another such game is one entry in each.
- A section card opens `SectionScreen`, that section's own category list.
  `drillTargetFor()` says which drill answers a category, and there are more
  cards than drills, on purpose.
- A category card opens `CategoryDetail`, which is where a run is set up and
  started.
  It hands the drill a `focus` (which category) and a `start` (which of the
  drill's own modes, and a `SessionPlan`), and the drill goes straight into
  that run. The "All rules of the road" shortcut on Mastery skips both the
  section and the category screen and opens the drill's own menu, unplanned.
- **The trail** is the navigation signpost: ChartFrame draws a breadcrumb
  under the masthead rule from a `trail: TrailStep[]` App computes per route.
  It goes five deep - Fathom / Mastery / Section / Category / Drill - and
  every step but the last is clickable. A game opened from the welcome page is
  Fathom / <game>; the credits screen is Fathom / About / Photo credits, its
  About step going back to About. The first step is always "Fathom", a
  labelled button to the welcome page (ChartFrame's `onGoHome`, which the
  wordmark uses too). **The welcome page itself has no trail** (2026-12-23): an
  empty `trail` draws no `<nav>`, because a lone "Fathom" led nowhere. It
  replaces the implicit
  "click the wordmark" convention (the wordmark still works), so CategoryDetail
  and SettingsScreen take `onBack` as optional and the shell no longer passes
  one; only the retired chart table drill, which has no trail, still does.
- The masthead carries a four-button group: Mastery (while it is shown), About,
  Settings, Feedback. Below 640px the words drop and the icons carry it (it was 560px
  with three buttons; four labelled ones need about 600px). The
  feedback link is `FEEDBACK_FORM_URL` in `src/lib/links.ts` and nowhere else;
  while it still contains the PLACEHOLDER sentinel, `feedbackReady()` is false
  and the button renders as unavailable rather than as a dead link. Swapping in
  the real form URL is that one line.
- Theme is set in Settings ("Display → Lighting"), not from the masthead - the
  old `.ct-chip` toggle there is gone. `DEFAULT_PREFS.theme` is `dark`: night
  helm is the first-run default, and `readPrefs` only overrides it for a theme
  that was stored explicitly. `src/__tests__/prefs.test.ts` pins that.
- Drills write to the shared progress ledger as they go; App re-reads it on the
  way back to the welcome page or Mastery, which is what fills the mastery bars.
- Adding a drill = new folder + register in src/drills/index.ts + point a
  syllabus category at it in drillTargetFor().

### Picture drills (2026-12-23)
A picture drill trains one skill: say what the picture is, or what it means. It
is **a list of question ids the bank already has**, run on the colregs question
screen, so explanations, citations, Describe, focus and the leak guards are the
same code, and an answer goes to the question's one ledger record.

| Drill | Id | Pictures |
|---|---|---|
| Day shapes | `pic-shapes` | 12: ds-01, 03, 04, 07, 08, 10, vt-01 to vt-06 |
| Sound signals | `pic-sounds` | 13: ss-01 to ss-15 but not ss-07 or ss-08 |
| Buoys and marks | `pic-marks` | 12: all of QUESTION_BUOYS |
| Signal flags | `pic-flags` | 15: all of QUESTION_FLAGS |
| Distress signals | `pic-distress` | 9: all of QUESTION_DISTRESS |
| Parts of the boat | `pic-boat` | 12: dk-01 to dk-12 |

- **`PICTURE_DRILLS` in `src/lib/pictureDrills.ts` is the declaration**: id,
  title, blurb, group, picture, questionIds, prompt, and where needed
  `prompts` and `names`. **To add one:** an entry there and its line in
  `TILES` (games.ts). Pool, settings, menu, exam, bests and the tests follow.
- **The prompt rule: a drill asks in its own words, and never says what the
  picture shows** (no colour, shape, count, position or blast). `prompt` is
  what the drill asks; `prompts` holds the questions that need context the
  picture cannot show, each with its reason beside it. The bank's prompt is
  unchanged and is used everywhere else. Before a question joins a drill, read
  the short prompt against its four options: if a second one is right, put back
  the least that fixes it, or better, replace that option in the bank, as was
  done for nl-22, nl-25 and ds-08 (2026-12-24). Six still need it
  (ds-10, by-19, dk-02, 03, 04, 11). All of them, old and new:
  `docs/picture-drill-prompts.md`.
- **`names` overrides the options.** Distress signals asks "Which signal is
  this?", and the options are the right name and three of the other eight,
  drawn again each time. The dye marker is one of the names, and its explanation
  still says it is not a listed distress signal.
- **`asDrillAsks(drill, question)` is the one place both happen.** It returns a
  copy with the same id, category and explanation, so the ledger record, the
  citation and the leak guards do not change. `showQuestion` calls it.
- **The picture in words is the description**, so every picture in a drill must
  have one that is enough by itself. The guard in `answerA11y.test.tsx` runs on
  the drills' versions too, with four exceptions (di-03, 06, 07, 08), whose
  names are plain descriptions of the picture.
- **The ids are listed by hand, because a drawing is not enough.** A question
  belongs only if its picture shows before the answer AND it asks what the
  picture is or means. Out for that reason: ds-12, ds-13, ds-16 (lengths and
  exemptions), ss-07, ss-16 (durations, drawn after the answer), ss-08 (the
  minutes between ringings) and dk-13 (drawn after the answer). by-14, by-15 and
  by-19 are in: which side to pass a mark is what it means. Each question is in
  one drill at most. Anchors, PFDs and clouds have five pictures each, too few.
- **`pic-lights` was retired on 2026-12-24** for the Night lights drill. Its best
  scores are still in storage, so never use that id again.
- An id must not be a bank category or a syllabus card (hence `pic-`) and must
  never change: settings and bests are stored under it.
- **The pool is `poolFor(id)`, always the full list, whatever the competition**,
  because the front page does not show that choice.
- **Settings**, the same for all: Questions (10, All, Endless), Time per
  question (None, 10s, 20s), Focus on weak ones (Off, On). A drill of ten or
  fewer leaves "10" off and opens on All (Distress signals). The exam is every
  picture once at 15s and reads none of them. Endless goes through the whole
  drill and reshuffles, never the same picture twice running. Weak ones come
  first and the rest still fill the run.
- Best scores: `best:colregs:<id>:practice:<questions>:<clock>:<weak>` and
  `best:colregs:<id>:exam`. As in the games, Finish keeps a score and Abandon
  does not (a topic run's Abandon still shows its result, as before).
- `pictureDrills.test.tsx` sits every exam, and holds the lists, the settings,
  the bests and the shared ledger record.
- Tile pictures are in `src/components/DrillPictures.tsx`: the drill's own
  drawing for five, and a simple one for lights (labels too small) and sounds
  (it has a Play button).
- Screenshots: `docs/screenshots/picture-drills-2026-12/`.
  Prompts: `docs/screenshots/drill-prompts-2026-12/`.
- **Open:** nl-32 draws its two lights close together near the middle, not one
  forward and one aft.

### Night lights (2026-12-24)
`src/drills/lights/`, drill id `lights`, tile and settings id `night-lights`. A
vessel across dark water, seen from any side, with only the lights in sight from
there. The question is always "What is this vessel?". The bank's nl questions and
their overhead drawings are separate, and stay as they are for the quizzes.
Design: `design/night-lights-mockup.html`.
- **`VESSELS` in table.ts is the one table**, 21 vessels. The scene, the diagram
  from above, the list of lights, the description, the options and the
  explanations are read from it. `docs/night-lights-table.md` is printed from it
  by `lightsTable.test.ts`: after a change, run that file with `-u`.
- **Sectors (Rule 21)** are in `KINDS`, once per kind: masthead 225, sidelights
  112.5, sternlight and towing 135, all-round 360. A sidelight shows 1 degree
  across the bow (Annex I 9(a)(i)), so both are in sight from right ahead.
  Bearings are where the PLAYER is, clockwise from her bow, starboard positive.
- **Positions (Annex I), held by tests for every vessel**: the after masthead
  light higher than the forward one and at least half her length from it, the
  forward one in her first quarter; lights in one line equally spaced; the lower
  of a fishing vessel's pair at least twice as far above the sidelights as the
  pair is apart; sidelights at most three quarters of the masthead light's
  height; the towing light directly over the sternlight.
- **A view is fair** when no other vessel in the table could show it from any side
  (every 5 degrees) and no two of her lights run together. Two views are the same
  when the colours, their order from top to bottom and which line up all match
  (`viewFrom().signature`). `FAIR` is worked out from the table; a wrong option is
  never a vessel in `couldShow()`. **The one exception** is the lone white light
  at anchor: asked, but only against vessels that can never show one white light
  alone, and its explanation says it may be a sternlight.
- **To add a vessel:** one entry in `VESSEL_LIST` (an id that never changes, a
  name that says no colour or light, her lights each with its Rule, and an
  explanation that opens "Rule 23(a):"), then `also` for any vessel whose name is
  true of her too. Run the tests: she needs a fair view, and she may take fair
  views away from the others. Then her line in the tests' Rules list, and `-u`.
- **Where the Rules differ**: constrained by her draft is International only, and
  her explanation says so. "Probably 50 metres or more" is deliberate, because a
  shorter vessel may show the second light. "Ordinary" keeps the power-driven
  names from being true of a tug. The International text was read on Wikisource,
  then compared on 2026-12-24 with NOAA's Coast Pilot 4 (58th edition, ch. 2):
  Rules 21 to 30 and Annex I sections 1 to 3 and 9 agree with the table.
- **Nothing of the vessel is drawn before an answer** (`Scene.tsx`): sky, sea,
  lights and reflections only. `lightsGame.test.tsx` holds every vessel's
  drawing, lights taken away, to be identical.
- The yellow light flashes 120 times a minute (`.ct-flashing`). Under reduced
  motion it is steady and the question adds "The yellow light is flashing."
- Settings: Questions (10, 20, Endless), Time per question (None, 10s, 20s),
  Focus on weak ones. The exam is all 21 once at 15s, and keeps every verdict for
  the result, which lists what was missed.
- **Ledger**: items `lights:<vessel>`, category `night-lights`, which is on no
  syllabus card on purpose: the Navigation lights card counts the bank's
  questions, and a tally there would move its bar without moving its list.
- Not one of `GAMES` (those have a Time setting and are syllabus cards). Its tile
  has `topic: 'lights'`, which is how a quiz's result finds it.
- Its options, verdict and Describe button are the colregs drill's own:
  `AnswerOptions` and `AnswerFeedback` in ScenarioCard, and `Describe.tsx`.
- Screenshots: `docs/screenshots/night-lights-2026-12/`.

### Writing a question (2026-12-24)
All 320 questions have been checked against published sources and rewritten for
length. `docs/question-review-rules.md` (114, rules and buoyage) and
`docs/question-review-general.md` (the other 206) have the source and result for
each, what is unsure or unchecked, and the ten answers that changed meaning.
- **The length rule.** The right answer must not stand out by length. It is
  never over 1.25 times the longest wrong option, and across a category it is
  the single longest in about a quarter, never the rule and never avoided.
  Being the shortest every time is the same fault. Cut the right answer and put
  the detail in the explanation; lengthen a wrong option only where it reads
  naturally. `answerLength.test.ts` holds the whole bank and each category to
  1.25, at most 35% longest and at most 25% shortest. Now 74 of 320 longest
  (23.1%; it was 149, 46.6%, at the audit) and 46 shortest (14.4%).
- **The word "distress" is in no option of a distress question, or in at least
  two** (`distressWord.test.ts`). It used to mark the right answer in 11 of 24.
- **A question stands alone.** A quiz draws them in any order, so no prompt or
  explanation may lean on "those calls" or "the next question".
- **One right answer.** Read every wrong option as if arguing for it. The usual
  traps are the small-vessel exceptions (under 7, 12, 20 and 50 metres), a "may"
  read as a "must", the Inland Rules differing, and one class being a kind of
  another (constrained by draft is power-driven; mineclearance is restricted).
  Fix it by replacing the option, not by adding a clue to the prompt, and keep
  what the old option taught in the explanation.
- **Read the text, not a summary of it.** The November audit's own correction of
  vt-04 named the wrong paragraph: the cones are Rule 26(b)(i) and 26(c)(i).
  Rule 18 lists not under command and restricted in her ability to manoeuvre
  side by side, and constrained by her draft (International only) is a duty not
  to impede, 18(d), not a rung.
- One spelling: manoeuvre, metres, colour, draft.
- **Equipment rules that changed, as the bank now states them.** Life jackets:
  new approvals are to Levels 50, 70 and 100 since January 2025, Level 100
  replaced Type I (pf-30 used to say Type II), and serviceable Type-marked ones
  still count. A Type V counts when used as its label says, not always "only when
  worn". Under 16 is a limit of the older inflatables only. Extinguishers: 5-B
  and 20-B; B-I and B-II only on boats of model year 2017 or earlier; a
  non-rechargeable one goes 12 years after manufacture. Electric SOS lights meet
  the night requirement only.
- **Where the sources disagree** (the first list in the general review): the Sea
  Scout Manual says the current stops exactly at high and low water, and Fathom
  follows NOAA, which does not (ti-15). The Manual's "meet her" slows the swing
  and does not stop it (dk-26).
- **Open, unchecked:** ti-20 and wx-16 (no official page found), the FCC and Coast Guard radio pages
  (47 CFR 80 was used instead), the exact 80-pound limit (pf-21), the CQR's
  hinge (an-10) and a definition of thwart (dk-11).

### A question on more than one card
A colregs question has one home, its `category`: the bucket it is written in
(`COLREGS_QUESTIONS_BY_CATEGORY`, still an exact partition of the bank), the
card its answers are credited to and the label shown beside it. It can also
name other cards in **`alsoOn`**. `COLREGS_DECK_BY_CATEGORY` is what a card
drills: its own bucket, then every question that names it, as the same
objects, never copies. `getPool`, `questionCount` and `itemsForCategory` read
the deck, so the count, the drill and the weak-spot list all follow.
- vt-01 to vt-06 (NUC, RAM, CBD, fishing, sail alone, the long-tow diamond)
  are `alsoOn: ['day-shapes']`. Day shapes is 15 questions (its own 9 plus
  those 6), Vessel types 6, the whole bank still 320. That replaces the five
  day-shape copies dropped in the drawing-leak session.
- **One record per question.** The ledger keys items by question id, and the
  category tally goes to the question's HOME card (`progressIdFor` reads the
  question, not the run's filter). Totals (`overallPct`, `totalAnswered`)
  sum the category tallies, so a shared question is counted once there.
- **The bar-counting rule (2026-10-10): a card's mastery bar counts exactly
  what its "What you are missing" list counts.** `cardMasteryPct(p, cat)` in
  syllabus.ts reads the per-item tallies of `itemsForCategory(cat)` -
  cross-listed questions included - through `itemsMasteryPct`, which
  de-duplicates the ids. So Day shapes' bar measures all 15; answering a vt
  question on any card moves the bar of every card it is on, from its one
  record, and never counts it twice within one bar. Hub cards, the category
  screen and the CSV export all use it; nothing else should call
  `masteryPct` for a bar. The category tally is read only as the fallback
  when none of a card's items has a per-item record (a ledger from before
  the per-item grain), so that history does not read as 0%. "Last drilled"
  is still the category tally's timestamp, so it follows the home card.
- `crossListing.test.tsx` holds every card and every plan's queue (default,
  counts, weak spots, with an empty and an all-weak ledger) to one copy of
  each id, and walks a whole Day shapes exam in jsdom checking the stored
  ledger: each id answered once, tallies summing to the run. Deliberately
  breaking `planQueue` (top-up drawn from the whole pool) and the deck builder
  (home questions listed twice) both fail it. `picker.test.ts` still requires
  each pool to be exactly its home questions plus its declared cross-listings.
  The same file holds the bar rule: on every card the bar reads exactly the
  missing list's items, and a vt question answered on Day shapes (rendered in
  jsdom) moves both bars from one stored record. Recording the answer once
  per card it is on, adding the category tally to the bar, and dropping the
  de-duplication each fail it.
- vt-06 and ds-04 were compared (2026-10-10) and are not duplicates: ds-04
  draws a lone diamond (either end of a long tow), vt-06 draws the tow astern
  (the towing vessel, tow over 200 m). A comment beside vt-06 says so.

## Competitions
Added 2026-12-21. The crew prepares for two competitions that test the same
subjects at different depths: AMR (Ancient Mariner Regatta, 2026 Boarding
Guide) and the Rendezvous (2025 Rendezvous Manual).
- **The profiles are data in `src/lib/competitions.ts`**: per event the code,
  name, format line (null when the source gives none; never guess one),
  references, the syllabus category ids that feed it and `missing` (the part
  Fathom has nothing for) and an optional `maxLevel`; per competition
  `uncovered`. "All
  topics" is not a profile but the absence of one, and behaves as Fathom did
  before.

  | Categories | AMR | Rendezvous |
  |---|---|---|
  | hierarchy, lights, types, shapes, sound, buoyage | T-17 | T-13 |
  | flags, hoists | T-18 | T-16 |
  | semaphore | T-19 | not tested |
  | compass, relative | S-5 | S-4 |
  | vhf, distress | T-7 | T-3 |
  | chart, tides | T-14 | T-4 |
  | anchors, deck | S-3 | T-11 |
  | pfd, fire, bells | S-3 | S-6 |
  | weather | S-3 | not tested |

- **Every question has a required `level`** (`QuestionLevel` in constants.ts):
  1 a term, definition or recognition the Sea Scout Manual states directly;
  2 applying a rule to a situation; 3 rule-text detail (exact arcs, ranges,
  lengths, subparagraph distinctions, Annex material, Inland-only
  differences). Outside the Rules: 1 name it, 2 choose, do or explain,
  3 exact regulatory figures, label or annex text, and one-region systems
  (ICW, Western Rivers, IALA cardinals). 159 / 108 / 53.
  `questionLevels.test.ts` pins the counts per category. The levels were
  tagged from the question text, not checked against the Manual. The arcs of
  visibility (nl-03, nl-06, nl-20) and the under-20-metre sailing lantern
  (nl-13) are level 2 on purpose: past AMR papers (2015, 2018) ask them as
  basics.
- **The level cut is T-13 only (2026-12-22).** `maxLevel` sits on the EVENT,
  and Rendezvous T-13 (hierarchy, lights, types, shapes, sound, buoyage) is the
  only one that sets it, to 2. The levels were written for Rules depth, the
  COLREGs text against the Manual's chapter. When the cut covered every category it
  dropped 10 PFD, 9 distress and 1 anchor question that the other Rendezvous
  events do test, as practical knowledge. Questions elsewhere keep their
  `level`; it describes depth and filters nothing. `competitionDepth()` reads
  a category's depth from its events (0 = not tested).
- **`poolFor(filter, choice)` in syllabus.ts is the ONE filter.** A picture
  drill's id is a filter too, and ignores the choice. getPool (so
  every planQueue queue), questionCount, itemsForCategory, cardMasteryPct and
  masteryTotals all read it. Never filter by level or competition anywhere
  else. An untested category's pool is empty; the mixed 'all' run draws on
  every covered category. AMR takes levels 1-3 (320 questions), the
  Rendezvous 264: levels 1-2 on the T-13 categories,
  everything elsewhere but weather and semaphore. `competitions.test.ts` holds pool = missing list = bar
  on every card under each choice.
- **Pass the choice.** Those functions default to 'all', so a screen that
  forgets `usePrefs().prefs.competition` shows All topics figures.
- The ledger is untouched by a switch. The old category-tally fallback for a
  bar applies only while the card shows its whole deck, because a tally cannot
  say which questions it was earned on. Best scores get a competition in their
  key only where the pool is narrowed. The CSV export is always All topics.
- `prefs.competition` ('amr' | 'rendezvous' | 'all', default 'all'), read
  defensively. `CompetitionSwitch` is in the front page's Quizzes panel and on
  the Mastery page; its group is named
  by label plus pressed button ("Preparing for Rendezvous"). With one chosen,
  Mastery lists `CategoryTile`s by event and the trail skips the section step.
- **To add an event:** one entry in `events`, removed from `uncovered`. **To
  add a competition:** its id in `CompetitionId` and one entry in
  `COMPETITIONS`; the switch, page and preference follow.
- **Open, not in Fathom:** AMR T-12 (A) Sailing, T-16 First Aid; Rendezvous T-2 First Aid, T-9 Sailing. Only in part: AMR S-3
  (other Apprentice and Ordinary requirements), T-7 (practical drill), T-14
  (chart work), T-19 (reading aloud to a teammate who records); Rendezvous S-6 (Sea Scouting, customs, station bill,
  drill and lookout topics), T-11 (motor boating).
- **Covered since 2026-12-21:** watches, bell time and the 24-hour clock (the
  bells game), for AMR S-3 and Rendezvous S-6.
- **Covered since 2026-12-22:** semaphore, for AMR T-19 only.
- **Covered since 2026-12-24:** the hoisting event itself, for T-18 and T-16
  (Flag hoists). Only the handling of real flags is missing.
- **Open:** category blurbs and "Covered" lists are the same under every
  choice, so under the Rendezvous Buoyage still mentions the ICW.

## Quizzes (2026-12-23)
Papers that work like the written tests: a set number of questions, one clock,
no feedback until it is handed in, then a review. They ask the bank's 320
questions in their full wording.
- **`src/lib/quizzes.ts` is the declaration. To add a quiz:** one entry in
  `QUIZZES` (id, title, blurb, topics, questions, minutes, and `events` if an
  event gives figures). The tile, start page, paper, result and tests follow;
  the tests that list the quizzes and the topics need the new one. Never change
  an id: the last paper is stored under it.

  | Quiz | Topics | Questions, time |
  |---|---|---|
  | `rules` | the six T-17 / T-13 categories | 25, 30 min |
  | `signals` | flags, distress, vhf | 20, 20 min |
  | `seamanship` | anchors, deck, pfd, fire, weather, tides, chart | 20, 20 min |
  | `own` (the builder) | any on the bank | 10, 20 or 40; none, 10, 20, 30 or 45 min |

- **Whose figures they are.** `events[id].from` quotes the event's document, by
  code, and the start page prints it. Anything not in there prints "Our figure,
  not an event's." Never fill one in without the document.

  | Figure | AMR T-17 | Rendezvous T-13 | Everything else |
  |---|---|---|---|
  | 25 questions | theirs | theirs | ours |
  | 30 minutes | **ours** | theirs | ours |
  | To pass | theirs: 70%, so 18 of 25 | theirs: 112 of 150, so 19 of 25 | ours: 70% |

  70% is rounded up (`toPass`), so 17 of 25 does not pass.
- **Drawing** (`drawPaper`): every pool is `poolFor`, so the Rendezvous has no
  weather and no level 3 rules questions. Each topic gets one question, then each
  next one goes to the topic furthest below its share by size (`spread`). A
  question on two topics (the vt ones) belongs to its home topic when that is on
  the paper. The last paper HANDED IN of the same quiz (`quiz:last:<id>`,
  localStorage) is avoided; a topic repeats one only when it has nothing else.
  The builder never offers fewer questions than topics.
- **The paper is one object** (`src/lib/paper.ts`), held by `usePaper` in the
  shell and stored in sessionStorage (`quiz:paper`) at every change. States:
  none, in progress, handed in. `readPaper` is all or nothing: one bad part and
  there is no paper. A load with a paper stored opens on it.
- **Rules of the paper.** Any answer can change until it is handed in
  (`changeable` on ScenarioCard), and nothing shows right or wrong before that;
  drawings in `QUESTION_VISUAL_AFTER_ANSWER` are left out until the review. Hand
  in asks once, in the page, with the number unanswered. Handing in marks it and
  writes the ledger in one go (`recordAnswers`), the last value of each answer,
  under the question's id and home card. A blank counts as wrong and is not
  recorded. `handIn` does nothing the second time.
- **A paper is recorded once, whichever tab hands it in (2026-12-24).** A
  duplicated tab copies sessionStorage, so each paper has an `id` and
  `claimPaper` keeps the last 200 recorded in localStorage (`quiz:recorded`).
  The effect in `usePaper` is the only thing that records: it runs for any
  paper that is handed in, so one whose tab closed too soon is recorded on
  return. Two copies share a deadline, so it holds a Web Lock where there is
  one. The first copy handed in counts; the other still shows its own result.
- **The clock is `startedAt` plus the minutes**, never a stored remainder, so it
  runs through a reload, and a paper whose time ran out while the page was closed
  is handed in on return, dated at its deadline.
- **Leaving** goes through `depart` in App, whatever was clicked: with a paper in
  progress QuizScreen asks first, and leaving records nothing. **A new way off
  the quiz screen must use `depart`.** The one exception is a result's link to a
  drill: the trail there is Fathom / quiz / drill and the quiz step goes back to
  the result.
- `drillForTopic` (games.ts) finds a topic's drill: the tile that names the topic
  (Night lights), or the picture drill whose question ids are the topic's. Hierarchy, VHF, anchors, PFDs, fire, weather, tides and chart
  symbols have none.
- **Focus and speech:** every move focuses the question's `h2`, which starts with
  a hidden "Question 7."; a question asked in the page focuses its own heading;
  the result focuses its `h1`. A strip button is named "Question 7, answered,
  flagged". The live region is in QuizScreen, above paper and result, and only
  says "Five minutes left.", "One minute left." and that time ran out.
- Tests: `quizzes.test.ts` (200 papers per quiz and competition, the spread, the
  pass marks, the stored paper) and `quizPaper.test.tsx` (the paper through the
  app). Screenshots: `docs/screenshots/quizzes-2026-12/`.
- An option whose wording changes drops any paper stored with the old one, so a
  paper open across a deploy that edits its questions is lost.

## Sessions, plans and the ledger
- `src/lib/progress.ts` is the one ledger. It keeps a per-category tally
  (mastery, drilled total, last drilled) **and** a per-item tally keyed by
  question id, or by `'<gameType>:<abbr>'` for compass points. Category
  mastery cannot say *which* questions are costing it; the per-item grain is
  what the weak-spot list reads.
- A ledger written before the per-item grain existed reads back with an empty
  `items` and its category figures intact - `coerce()` handles it, and
  `src/__tests__/ledger.test.ts` pins that.
- Audit status: F-01, F-08 and F-09 are **resolved** (2026-12-19), see below.
- `weakSpots()` is the report: lowest accuracy first, an item needs
  `WEAK_MIN_ATTEMPTS` answers before it can appear, and anything answered right
  every time is never listed. `isWeakItem()` is the stricter queue filter -
  missed more often than got right - used by "focus on weak spots".
- **The ledger is versioned (2026-12-19; audit F-08 resolved).** The stored
  object is `{version, cats, items, days}`; a ledger with no `version` is
  version 0. `LEDGER_VERSION` is `MIGRATIONS.length` (2 now: 0->1 adds the
  field, 1->2 merges retired ids). On read, `migrate()` runs `MIGRATIONS[v]`
  for each version from the stored one up, in order, once; the migrated
  ledger is written back, and the stored version advances only if that write
  succeeds. **To add a migration:** append a pure function of the raw parsed
  object to `MIGRATIONS` (never edit or reorder a shipped one - it must
  tolerate anything, because it runs before `coerce()`), and add a test that
  seeds the previous version. `ledgerVersion.test.ts` pins the runner.
- **Retiring a question id needs an alias (audit F-01 resolved).**
  `src/drills/colregs/idAliases.ts` maps each retired id to the question that
  replaced it; `mergeAliasedItems` folds its tally in (answered and correct
  summed, the later last-seen kept, a record it cannot merge safely left
  under its own id). It is migration 2 and also runs on every read, so a
  straggling write under a retired id is folded in too.
  `src/drills/colregs/knownQuestionIds.ts` lists every id that has ever been
  in the bank (327, from git history) and is **append-only**:
  `knownIds.test.ts` fails CI if a bank id is missing from it, or if a known
  id is neither in the bank nor aliased, or if an alias does not resolve to
  the bank. So: a new question means a new line in the known list; a retired
  one means an alias in the same change. The seven aliases today:
  ds-02->vt-01, ds-05->vt-02, ds-06->vt-03, ds-09->vt-04, ds-11->ds-04,
  ds-14->ds-01, ds-15->vt-05, each checked from the question text before and
  after be5f07e (the commit that removed them; 0816455 was its docs).
- **No silent loss (audit F-09 resolved).** Before a stored ledger is
  replaced by one that does not carry all of it (unparseable, partly
  dropped or repaired, or another version), its raw string is copied to
  `charttable:progress:backup:<ISO time>`; at most three are kept, and if the
  backup cannot be written the ledger is not overwritten. A read never
  replaces an unparseable ledger; only the next answer does, after the
  backup. Well-formed records for unknown ids are kept; a sound tally with a
  broken `last` is repaired to 0; hostile keys and impossible counts are still
  rejected (S-07). A failed save is reported (`ledgerSaveFailed`,
  `subscribeLedgerSave`), and `SaveNotice` shows one calm line, once per page
  session, in existing classes only. `clearProgress` (Settings -> Reset) takes
  no backup: it says it cannot be undone. `ledgerLoss.test.tsx` and
  `ledgerSafety.test.ts` (the audit's simulation, committed failing first) pin it.
- **Two tabs.** `recordAnswer` always re-reads storage immediately before it
  writes - never cache the ledger in a module - and App re-reads on a
  `storage` event for the ledger key (or a clear).
  `ledgerTwoTabs.test.tsx` simulates a second tab.
- `src/lib/session.ts` holds `SessionPlan` (count / per-question timer / weak
  spots) and `planQueue()`, the single place a run's questions are chosen.
  **`DEFAULT_PLAN` must always mean "behave exactly as before":** with it,
  `planQueue` is a plain shuffle of the whole pool, no clock is set, and an
  unplanned colregs practice run still draws without end. `isDefaultPlan()` is
  what the drills check, and `src/__tests__/session.test.ts` pins the contract.
- Widening is deliberate: a weak-spots run puts the weak questions first and
  tops the queue up from the rest of the pool, so asking for 20 when only 6 are
  weak still gives 20.
- **The queue convention is FRONT-FIRST (2026-10-11): index 0 is asked
  first, in both drills and every run type.** A builder puts what a run is
  for at the front, and a count cuts from the back. `planQueue` orders the
  weak ones weakest first (lowest accuracy, then most answered; shuffled
  before a stable sort, so exact ties stay random), then the shuffled
  top-up. The colregs deck (`showQuestion(queue[0])`, `slice(1)` on Next)
  and the compass exam (`const [front, ...rest] = deck`) both play from the
  front. The compass weak-spot exam keeps planQueue's order rather than
  reshuffling it. Never read a queue from its end again.
  - Before this, the builders were front-first (the slice, and unplanned
    practice's `queue[0]`) while both deck players were back-first, so a
    weak-spot run asked its top-up first and its weak questions last. The
    players were the odd ones out and were flipped. Under a fixed
    `Math.random`, the shuffled runs (exam, count, timer, compass exam)
    still draw the same questions, now played from the other end of the same
    shuffle. Unplanned practice and compass practice and timed runs ask
    identical sequences. No run was ever deliberately in order. Option
    shuffling is untouched.
  - `weakSpotOrder.test.tsx` pins both halves. A weak-spot run asks the
    weakest first: colregs practice (count and no count), the exam, Day
    shapes with a cross-listed weak vt question, and the compass exam. Every
    other run asks its queue front-first: with the shuffle a no-op, the exam,
    count, timer and compass-exam runs ask in bank or rose order. Sorting
    weakest-last fails 6 of its 8 tests, and reading the colregs deck from
    the end fails 5.
- Exam mode's 15s per question is fixed and a plan does not override it; the
  plan's timer sets up a *timed practice* run instead. On the compass, a count
  applies to the exam only: its practice draws until its time is up, or without
  end, and is not a deck.

## The games: practice and exam (2026-12-23)
One pattern for Compass, Relative, Bells, Semaphore and Flag hoists, and for the picture
drills, whose own settings and keys are under "Picture drills". **Practice has settings
the player edits; the exam is fixed.** There is no timed attack mode:
`GameMode` is `'practice' | 'exam'`, and a time limit is a value of the Time
setting.
- **`GAME_SETTINGS` in `src/lib/gameSettings.ts` is the one declaration**, per
  game id (its id in games.ts, also its syllabus card). A setting is `id`,
  `label`, `choices` (`id`, `label`, optional one-line `hint`), `initial`,
  and optionally `both` (it also decides the exam, so the menu puts it above
  the two blocks) and `shown` (leave it off while it would change nothing: Pace
  when sending). `first` puts a row above everything else on the menu (what Flag
  hoists practises); the exam ignores it like any practice setting.

  | Game | Both blocks | Practice, default first |
  |---|---|---|
  | compass, relative | | Time 60s, Points 32, Rose fixed |
  | bells | Round | Time no limit |
  | semaphore | Direction, Chart | Letters or words, Pace 20, Time no limit |
  | hoists | Chart | What to practise (first), Flags in a hoist, Time no limit, Focus on weak ones |

- **`GameMenu` (`src/components/GameMenu.tsx`) is every game's first screen**:
  title, the `both` rows, the Practice block (rows, best, Start practice,
  Reset), the Exam block (one line of rules, best, Start exam), then
  `children` for reference matter. `SettingRows` draws any list of settings and
  `Picker` one row: native radios, and a tick on the chosen one so it is not
  colour alone. Reset moves focus to the Practice heading, because the link
  goes away with the change it undoes.
- **To add a game's settings:** one entry in `GAME_SETTINGS` (use `time()` for
  Time), render `<GameMenu game="id" ...>` when idle, read
  `useGameSettings('id').settings`. Prefs, the defensive read, Reset, the
  topic screen's Time and the pattern's tests (which loop over GAMES and TILES) follow.
- **Remembered in `prefs.games`.** `readGameSettings` takes a value only if it
  is the id of one of that setting's choices, else that setting's default. The
  old `showSemaphoreChart` and `semaphorePace` fields are read while `games` is
  absent; the first save drops them. Settings -> "Show the semaphore chart" is
  the same value as the menu's.
- **An exam never reads a practice setting.** Compass 32 points at 15s, turned;
  bells 48 at 20s; semaphore one T-19 message, always at `DEFAULT_PACE` (it
  followed the Pace preference before, which made it editable).
  `gameSettings.test.tsx` films each whole exam under a seeded `Math.random`,
  from the defaults and with every practice setting changed, and requires the
  same markup throughout.
- **Rose turned** is the old timed attack's rose: a new random heading for every
  point, and the points drawn alike. Fixed is the old practice rose.
- **No limit** has no clock and ends on Finish, which keeps the score; a run
  with a limit has Abandon, which does not.
- **Best-score keys: one per combination, and nothing was migrated.** The part
  of the key that names the run is `practiceName(values, old)`: `practice:` plus
  the values that change what a score is worth, except that the two
  combinations that existed before keep their old names.

  | Key | Run |
  |---|---|
  | `best:compass:<type>:practice`, `:timed` | 60s, 32 points, rose fixed, turned |
  | `best:compass:<type>:practice:<time>:<points>:<rose>` | any other |
  | `best:bells:<round>:practice`, `:timed` | no limit, 60s |
  | `best:bells:<round>:practice:<time>` | 30s, 2 min |
  | `best:semaphore:<way>:<content>:practice:<chart>`, `:timed:<chart>` | no limit, 60s, at pace 20 if the figure signals |
  | `best:semaphore:<way>:<content>:practice:<time>[:<pace>]:<chart>` | any other; no pace when sending |
  | `best:night-lights:practice:<questions>:<clock>:<weak>`, `best:night-lights:exam` | Night lights |
  | `best:hoists:<skill>:practice:<time>:<flags>:<weak>:<chart>`, `best:hoists:exam:<chart>` | Flag hoists; the exam's is SECONDS, lower wins |
  | `...:exam` (semaphore `<way>:message:exam:<chart>`, and `:lpm`) | unchanged |

  Never rename `practice` or `timed` in these keys, and never change a choice's
  id: both would orphan stored bests. The pace of an old semaphore best was
  never recorded, so all of them read as pace 20.
- **From the topic screen** a run is on the whole topic (32 points, all rounds,
  both directions, single letters), and how it is played is the game's
  remembered setting. Time is on that screen, the same stored value as on the
  menu; the rose, pace and chart are named in its note. With a time set, a
  bells or semaphore run ignores the plan's count and timer.
- **Open:** a weak-spots practice run from the topic shares the best of the
  full run, as it always has, though it may ask fewer points.
- Screenshots: `docs/screenshots/game-menus-2026-12/`.

## Design system
Islander navy and Berkeley gold, a world chart under every screen. Night helm
(dark) is the default; Day is the alternative. **`design/` is the reference**
(committed 7aa18ac: README.md is the brand book, tokens.json / tokens.css both
themes, components/bundle.css plus a README per component, assets/). The app
copies from it; when a token changes in the app on purpose, the same change is
made in tokens.json and tokens.css in the same commit so the reference keeps
matching (first done 2026-12-20 for the grid, night panels and masthead
buttons). Restyled to it 2026-12-20; screenshots of
every screen in both themes are in `docs/screenshots/restyle-2026-12/`.

- **Tokens live in `src/lib/theme.ts`** as CSS custom properties: `THEMES` (the
  two palettes, values from tokens.json) and `STATIC_VARS` (radius, space,
  shadow, outline width, background opacities, the four font stacks).
  ChartFrame spreads both on its root. They are custom properties rather than
  Tailwind classes because they switch with the theme at runtime; the Tailwind
  config holds no theme. `DEFAULT_PREFS.theme` is still `dark`.
- **Token map.** Old `--ct-*` names were kept wherever a token maps onto one,
  so components read one set of variables:

  | Property | Token | Night | Day |
  |---|---|---|---|
  | `--ct-bg` | page | #0a1736 | #eef2fa |
  | `--ct-panel` | surface | #0f2459 | #ffffff |
  | `--ct-inset` (new) | surface-inset | #0b1c48 | #eef2fa |
  | `--ct-ink` | ink | #f5f7fc | #0f1f47 |
  | `--ct-heading` (new) | heading | #ffffff | #152f70 |
  | `--ct-muted` | muted | #c3cfe8 | #4a5880 |
  | `--ct-line` | outline | #8a93a8 | #8a93a8 |
  | `--ct-stbd` / `--ct-port` | correct / wrong | #7ee2a1 / #ff9b8f | #1d7a45 / #b3261e |
  | `--ct-brass` | chart-line | #fdb515 | #b07a00 |
  | `--ct-selected` / `--ct-on-selected` (new) | selected | gold / navy | navy / #fff |
  | `--ct-button` / `--ct-on-button` (new) | button | gold / navy | gold / navy |
  | `--ct-focus` (new) | focus | gold | navy |
  | `--ct-track` / `--ct-progress` (new) | track / progress | #0c1d4a / gold | #e3e8f3 / #b07a00 |
  | `--ct-track-inset` (new) | track-inset | #22376e | #e3e8f3 |
  | `--ct-quiz-ready` (new, unused yet) | quiz-ready | #8fb4ff | #2f5bd3 |
  | `--ct-map-shadow` / `-light` / `-filter` (new) | map tokens | | |
  | `--ct-wordmark` (new) | the wordmark's word fill | #f5f7fc | #152f70 |
  | `--ct-masthead-button` / `--ct-on-masthead-button` / `--ct-on-masthead-button-muted` (new) | masthead-button / on-masthead-button / on-masthead-button-muted | #152f70 / #fff / #c3cfe8 | same |
  | `--ct-navy` / `--ct-gold` (new) | navy / gold | | |

  `--ct-grid` is retired (the SVG grid replaced it). **`--ct-brass` is
  chart-line: drawn accents only** (the grid, the rose, the wordmark wheel,
  card chevrons), never text: gold is 1.8:1 on white. Everything that used to
  be brass text is `--ct-heading` now. Parchment is gone.
- **Darker night panels (2026-12-20).** Night surface is #0f2459 and
  surface-inset #0b1c48 (they were Islander navy #152f70 and #0f2459), so
  Islander navy is kept for the brand: the masthead buttons and the app icon.
  The page stays #0a1736 and Day's white panels are unchanged. On #0f2459:
  ink 13.8, muted 9.5, heading 14.8, correct 9.4, wrong 7.3, quiz-ready 7.2,
  gold 8.3, outline 4.8 (:1); gold progress on track 9.1. The empty track
  #0c1d4a is now 1.1:1 against the panel, so an empty bar barely shows; its
  value is in the fill and the `aria-label`.
- **Masthead buttons** (`.ct-icon`: About, Settings, Feedback) are filled
  `--ct-masthead-button` (Islander navy) with `--ct-on-masthead-button` (white,
  12.6:1) text and icons in BOTH themes, keeping the 2px `--ct-line` outline,
  radius 8 and the focus ring. Hover and the current page turn the outline
  `--ct-gold` (the theme's selected colour is navy by day and would vanish into
  the fill). The unavailable Feedback button uses
  `--ct-on-masthead-button-muted` (#c3cfe8, 8.0:1).
- **Type** (`DISPLAY` / `SANS` / `SERIF` / `MONO` in theme.ts, injected by
  `src/lib/fonts.ts`, each with a full fallback stack): Inter Tight 600 for
  screen titles, prompts, section and feedback titles (`.ct-title` 27px,
  `.ct-section-title` 18px, `.ct-display`); Source Sans 3 400-700 for body,
  answers, buttons and labels (`.ct-label` 13px muted, sentence case, no
  tracking); Source Serif 4 400 for explanations (`.ct-explanation`); Source
  Code Pro 500 for rule citations (`.ct-cite` chip) and counters
  (`.ct-counter`). Only those weights are requested. Big Shoulders Stencil,
  Fraunces and IBM Plex are gone.
- **The wordmark rule (replaces the STENCIL rule): the logo is an SVG, never
  live text.** `src/components/Wordmark.tsx` carries the geometry of
  design/assets/fathom-wordmark-on-dark.svg and -on-light.svg, copied, not
  redrawn (the two files differ only in fills). The word fills
  `--ct-wordmark`, the wheel `--ct-brass`, so one inline drawing follows the
  theme with no second request. Its mask id and title id come from `useId`
  (stripped to `[A-Za-z0-9_-]`), so two wordmarks on a page cannot clash.
  It is `role="img"` named by `<title>Fathom</title>`. The masthead button has
  no `aria-label`: its name is computed from content ("Fathom COLREGs &
  Seamanship"), which closes F-11. `renderSmoke.test.tsx` pins all of it,
  including no retired face anywhere.
- **The chart background** (`src/components/ChartBackground.tsx`, first child
  of `.ct-root`, `position: fixed`, `z-index: -1` inside an isolated root,
  `aria-hidden`, `pointer-events: none`):
  1. the page colour on `.ct-root`, so first paint is the plain page;
  2. `src/assets/world-grey.webp` (copied from design/, 2400x1200, 149,672 B,
     emitted hashed by Vite) as an SVG `<image decoding="async">`, run through
     an inline SVG filter (grey, then a duotone table from map-shadow to
     map-light, computed per theme), at map-strength 0.85;
  3. a map-filter rect at 0.2;
  4. a 5-degree grid (71 meridians, 35 parallels, 1px non-scaling hairlines
     in `--ct-brass`) and the compass rose (design/assets/compass-rose.svg as
     inline SVG in currentColor) fixed bottom right at 146px, both at
     chart-lines opacity **0.4**. It was a 10-degree grid at 0.75; at 1280x900
     a 10-degree cell is about 50px and read as graph paper, and doubling the
     lines at 0.75 hid the continents, so the opacity came down with it
     (tokens.json and tokens.css say 0.4 too).
  5. **Clear water round the rose** (2026-12-21): the grid, and only the
     grid, is masked by an inline SVG `<mask>` with a radial gradient centred
     on the rose (97px in from the right and bottom), fully clear to 76px
     (just outside the N / E / S / W letters, which reach about 73px; the
     outer ring itself is 45px) and back to full strength at 106px (40%
     further). The grid therefore sits in its own pixel-space SVG
     (`.ct-chart-grid`), so the mask is placed from the bottom-right corner
     by a nested `<svg x="100%" y="100%">`; inside it a nested SVG with the
     map's 360x180 viewBox and `slice` keeps the lines on their meridians.
     The map under the rose is not masked; the rose's size, place, opacity
     and aria-hidden are unchanged. renderSmoke pins the mask.
  Map and grid share one 360x180 viewBox with `slice`, so grid lines sit on
  real meridians however the window crops. **No CSS background-image and no
  `data:` URI anywhere** (the CSP's img-src is `'self'`); the soundings row and
  the ruled CSS gradient are gone.
- **Surfaces.** Text sits on a surface, never straight on the map: a screen's
  header and prose are in a `.ct-panel` (surface, radius-card 11px,
  shadow-card); a section's tile grid sits on the chart, the hub's sits in
  its syllabus panel as insets. The only things on the map itself
  are the masthead and the trail, which use ink rather than muted for that
  reason. `.ct-card` is a tile: surface, radius 11, shadow-card, a transparent
  2px border that turns `--ct-selected` on hover. Figure boxes inside a card
  use `--ct-inset` at radius 8.
- **Controls** follow design/components/bundle.css: `.ct-solid` is the one
  gold main action per view (52px, radius 8, Source Sans 700, flat, no
  shadow), `.ct-ghost` the secondary (2px outline). Settings and run-setup
  toggles are `.ct-toggle` (44px, radius 8, 2px outline; "on" is
  selected/on-selected, "danger" is wrong). (Not `.ct-chip`: that name
  belonged to the retired masthead theme toggle and a test still guards it.)
  Progress is `.ct-bar` 12px / `.ct-bar-thin` 8px, track plus progress, pill
  radius, keeping `role="img"` and its `aria-label`. One outline colour,
  `--ct-line`, at 2px everywhere.
- **Answer options** (`ScenarioCard`): 2px outline, radius 8, surface fill,
  Source Sans 500 15.5px; state is a class (`is-picked`, `is-correct`,
  `is-wrong`), never inline colour. The letter is a soft keycap `.ct-key`
  badge, **`aria-hidden`**, so the option is named by its answer and its state
  words alone (the letter used to be in the name). textContent, the live
  region and every leak guard read what they read before.
- **The two-column rule: answers go two-up only when every option is at most
  `TWO_COLUMN_MAX_CHARS` (24) characters AND the options column is at least
  520px wide.** `fitsTwoColumns()` in ScenarioCard adds `.ct-two`; a CSS
  container query on `.ct-opts-wrap` applies the two columns only from 520px,
  where each 255px column holds 24 characters of 15.5px Source Sans beside the
  badge. Anything longer, or narrower, is a list. It is deterministic (nothing
  is measured after render) and DOM order never changes. renderSmoke pins the
  character half.
- **Feedback** (colregs and compass): `.ct-feedbackbox` with a tone border at
  45% and a 10% tone tint (not the bundle's 13%: at 13% the Day green heading
  is 4.48:1), the verdict in Inter Tight 19px in the tone, the explanation in
  Source Serif 4, and the citation as a `.ct-cite` chip under it (it used to
  sit in the heading).
- **Focus ring: one rule, 3px solid `--ct-focus` (gold at night, navy by
  day), 2px offset**, on options, buttons, toggles, cards, links, crumbs, the
  masthead button and the tabindex -1 headings. Inside the instrument it is
  fixed gold. Compass points keep their literal Tailwind ring (diagram).
- **`.ct-instrument` stays navy in both themes** (#0b1c48, the night
  surface-inset, radius 11), because the diagrams are drawn in white and
  signal colours. Everything inside it (label, `.ct-credit`, `.ct-describe`,
  the description text) uses fixed night values: muted #c3cfe8, gold #fdb515,
  ink #f5f7fc.
  - **Temporary:** `.ct-instrument .text-slate-500 { color: #c3cfe8 }` in
    ChartFrame lifts the diagrams' 10px captions (Tailwind `text-slate-500`,
    3.7:1) for F-03 without touching the diagram files. Delete it in the
    diagrams' own session.
- **No horizontal scroll, checked from 320px up: `npm run check:layout`.** Run
  it after any layout change. `scripts/check-layout.mjs` builds, serves the
  preview on port 4399 and walks every screen through the app's own buttons at
  320, 375, 768 and 1280 in both themes (274 screens a pass, every question of
  four papers and every Night lights vessel answered included, and 69 of Mastery
  and its topics from a second build with `MASTERY_SHOWN` on; 2746 in all, about
  45 seconds; 2026-12-24). It fails on
  `document.documentElement.scrollWidth > innerWidth` or a masthead past
  `.ct-sheet`. Sections and cards are found by walking the page; **a new game
  or a new kind of screen needs its lines in `visit()`**. It needs a browser
  (installed Chrome, else `npx playwright install chromium`), so it is not in
  `npm test` or CI, and `playwright` is a devDependency for it alone, pinned
  exactly. Proven to fail: with the 320px masthead fix removed, both 320px
  passes report the 5px scroll. The masthead must end inside `.ct-sheet`: an overhang
  smaller than the page margin does not scroll. 320 is in the list since
  2026-12-22, when the masthead was found too wide there; below 360px its
  button gap is 4px (from 8) and their side padding 7px (from 9). Since
  2026-12-23 it opens a turned rose, which found the compass exam scrolling
  sideways by up to 35px at 320 and 375: the turned square's corners. The
  rose's panel clips them (`overflow-x: clip`). jsdom has no layout, so no unit
  test can hold this.
- The sheet is responsive: 760px, stepping to 960 / 1180 / 1280 at 1024 /
  1440 / 1800. Prose caps itself at `.ct-measure`, and the quiz and rose
  bodies cap at 1000px.
- **The tile-grid rule (2026-12-21): a tile grid's column count divides its
  tile count, so no row has a hole, and it is never four.**
  `tileGridClass(count)` (ChartFrame) allows three columns only when the
  count divides by 3 and two when it divides by 2 (or by neither); a
  container query on `.ct-tilegrid-host` applies two from 530px and three
  from 800px of container width, which keeps every tile at least 260px. The
  hub (6) is 3 / 2 / 1; a section screen (2, 4 or 5) is 2 / 1. Measured on
  `npm run preview`: hub 3 columns at 1024-1920 (tiles 300-407px), 2 at
  768 and 900, 1 at 375 and 560; Rules of the road 2 columns at 1280 (it
  was 3 with two empty slots). Old hub: 4 columns from 1440. The bar is the
  tile's last child with `margin-top: auto`, so bars line up across a row.
  The colregs drill's own topic menu (17 cards, which no column count
  fills) keeps `.ct-cardgrid`'s auto-fill; CategoryDetail has no tile grid.
  On an inset tile the empty bar is `--ct-track-inset` (night #22376e, 1.4:1
  on the inset, gold on it 6.4:1; Day #e3e8f3 as before), because the night
  track is 1.01:1 on the night inset. An odd tile left over in two columns
  (Seamanship and Signals have 5 tiles, the flags events 1) spans the whole row.
- Not done yet, in design/ but out of scope for the restyle: the
  "Quiz ready" / mastery-quiz card states (`--ct-quiz-ready` is
  defined, unused), sounds, the copy changes the brand book's voice section
  implies, and the drill diagrams themselves.

## Chart Table
`src/drills/charttable/` was a standalone drill that carried this design. The
design is now the site's, so the drill was retired and then deleted — its
`index.tsx`, `CategoryIndex`, `QuizScreen` and `ResultsScreen` are gone, and
the folder with them; see git history for the originals. Everything worth
keeping had already moved out: the theme, frame, visual panel, settings
screen, syllabus, progress ledger, citation reader and `CategoryDetail` now
live in `src/lib` and `src/components`. The `charttable:` localStorage key
prefixes in `prefs.tsx` and `progress.ts` stay as they are, for the same
reason the `nauticalmaster` namespace does.

## Bells and time (the third game, 2026-12-21)
`src/drills/bells/`, drill id and syllabus id `bells`, status `'game'`
(Seamanship). Ship's bells, the watches and the 24-hour clock.
- **`WATCHES` in table.ts is the one table.** Half hours, questions, answers,
  explanations, the menu's reference and the strike descriptions all derive
  from it. Never write a time or a count anywhere else.
- **Convention: US, as past AMR keys use it.** First 2000-2400, Middle
  0000-0400, Morning 0400-0800, Forenoon 0800-1200, Afternoon 1200-1600, First
  dog 1600-1800, Second dog 1800-2000. A bell per half hour, eight at the end:
  eight bells is the watch that is ENDING (0800 is the morning watch). First
  dog 1-2-3-4; second dog 1-2-3-8. `bellsTable.test.ts` holds all 48 half hours
  to a table written out by hand, and both AMR examples (1830, 0730).
- **Three rounds of 48**: `toTime` (watch and strikes -> typed 24-hour time),
  `toBells` (time -> strikes and a watch), `clock` (12-hour <-> 24-hour; the
  direction alternates by half hour, so every hour is asked both ways). Noon
  and midnight are shown by name; 0000 and 2400 are both right.
- **Answers are produced, never picked from candidates.** A slip (three digits,
  no watch) is reported and the question stays open; it is not recorded.
- **Ledger keys** are `bells:<round>:<hhmm>`, tallied on card `bells`; its bar
  and missing list are all 144. Best-score
  keys are listed under "The games". A run
  from the category screen mixes the rounds (`mixed`).
- **Modes**: practice is untimed and endless (Finish ends it) unless it is given
  a time or a plan shapes it; exam 20s a question (`BELLS_EXAM_MS`, not 15s,
  because up to eight strikes and a watch have to be entered).
- **Leak rule**: strikes are named by what is heard ("five strikes: two, two,
  one"), the watch's hours and the reference never show while a question is
  open. `bellsGame.test.tsx` checks all 144 questions.
- The one live region also says the strike count and what is missing while a
  question is open; it is emptied by the next edit or question.
- `strikeGroups()` is the data a sound module can ring. There is no audio yet.

## Semaphore (the fourth game, 2026-12-22)
`src/drills/semaphore/`, drill id and syllabus id `semaphore`, status
`'game'` (Signals and communication). For AMR T-19.
- **Source: Sea Scout Manual, 12th ed. (BSA 33239), printed p. 97**, its chart
  checked by eye against all 26 letters and the interval on 2026-12-22.
- **`LETTERS` in table.ts is the one table**: per letter, a direction for each
  arm, 0 (down) to 7, clockwise in eighths as you see a signaller facing you.
  The figure, chart, tile, answer key and descriptions all read it; K, C, R and
  AR are spelled from it. Answers compare the UNORDERED pair, because the flags
  are alike. `semaphoreTable.test.ts` pins letters by hand.
- **Procedure signals**: attention is U's arms WAVED overhead (the Manual's
  scissor motion); the event sheet calls it "waving J", so a waved J is
  accepted too. Interval is both flags down in front, staffs crossed.
- **`Signaller.tsx` is the only figure.** It is named by arm positions
  ("right arm low; left arm straight down"), never by the letter. The live
  region says the same as it signals, so Receive can be played by ear.
- **The chart setting**: `prefs.games.semaphore.chart`, `'chart'` by default,
  in Settings and on the game's menu, not changeable mid-run. The chart is
  reference, not a leak. With it off, `semaphoreGame.test.tsx` requires all 26
  questions' markup to be identical apart from the arms and their description.
  Pace is one of `PACES`, default 20 letters a minute, and practice only.
- **Runs**: Receive or Send, single letters or random 2-3 letter words;
  practice and exam. From the topic both directions are mixed,
  and the exam is one message received and then one sent. A new run must never
  show its last run's place: `usePlayer` keys it by run, because one stale
  render flashed the next word's letter.
- **The exam (`Message.tsx`) is one message**: attention, four two-letter
  words and one of three, the interval after EVERY word, AR. Random letters.
  No feedback before the result, no replay, and nothing hints that a procedure
  signal is due.
- **Scoring**: letters out of 11, procedure out of 7 (sending: attention, five
  intervals, AR; receiving: K, five C, R), total time, and letters a minute,
  which counts correct letters only. A skipped signal costs itself and does not
  shift what follows (`judge`). In practice the clock stops while feedback is
  read.
- **Ledger keys** are `semaphore:<receive|send>:<letter>`, 52 items on card
  `semaphore`; procedure signals are not in it. Bests are
  listed under "The games".
- **Settled by the owner (2026-12-22), from the T-19 scoring guide:** the
  interval and its C follow every word, the fifth included (7 signals and 7
  replies, 14 points). Keep accepting both attentions, since a judge could
  expect either; the figure shows the Manual's.
- Left out on purpose: the Manual's IMI (repeat), eight E's (error) and
  NUMERAL. T-19 messages are letters only and the guide never scores them.
- Screenshots: `docs/screenshots/semaphore-2026-12/`.

## Flag hoists (the fifth game, 2026-12-24)
`src/drills/hoists/`, drill id and syllabus id `hoists`, status `'game'`
(Signals and communication). For AMR T-18 and Rendezvous T-16. The Signal flags
drill (what one flag means) is separate.
- **Source: Pub. 102, International Code of Signals, US edition, revised 2020.**
  The dco.uscg.mil copy refuses automated requests; the one used is the same
  edition at pprivermuseum.com/images/signalcode.pdf. `docs/flag-hoists.md`
  lists the flags and the book, printed from the tables by
  `hoistsTable.test.tsx` (after a change, run that file with `-u`).
- **The flag table is `FLAGS` in `colregs/components/SignalFlagDisplay.tsx`**, all
  forty, one row each: a `Field` (the pattern) and an `outline` (swallowtail,
  pennant, triangle). The drawing and its words both read the row.
  `FlagCloth` is a flag without its rigging. A hash in the test holds the 15
  older drawings byte for byte. Our pennants are shorter than the plate's.
  `flags.ts` gives each its id: `A` to `Z`, `0` to `9`, `sub1` to `sub3`, `answer`.
- **The substitute rule is `hoistFor(code)` and `codeFrom(flags)`** in flags.ts,
  and nowhere else (ch. 1 sec. 5, p. 8). A substitute counts from the top of the
  class (letters or numerals) just before it, and a place filled by an earlier
  substitute counts: 1100 is 1, 1st, 0, 3rd. Both return null for what one set
  cannot make or what reads as nothing.
- **The code book is `BOOK` in book.ts**, 135 signals word for word, US spelling
  included, with the page. **To add one:** a line `[code, page, meaning]` in code
  order under Pub. 102's own heading; no blanks to fill in, no tables, no meaning
  twice; then the count in the tests, and `-u`. Search (`matches`) filters by the
  start of a code or of a word, and never guesses.
- **Practice**: Read, Hoist or Decode. `drawHoists` runs planQueue over the FLAGS
  and gives each a code that flies it. From the topic, all three are mixed.
- **The chart**: `prefs.games.hoists.chart`, also in Settings. Hidden, the locker
  loses its letters AND its order, because A to Z would name every flag.
- **Descriptions** give shape, colours and pattern from the hoist, never a name
  or a use. In the locker each button is named by its description, with the
  letter and name before it when the chart shows. The locker is one Tab stop,
  with arrows, Home and End.
- **The exam (`FlagEvent.tsx`, scored in `exam.ts`)** is the event: two messages
  each way on one clock, taking turns, or both sends first when
  `prefs.competition` is `rendezvous`. A wrong message is 2 minutes (once, however
  wrong), a procedure error 1; 10:00 or less in all is satisfactory; it stops
  at 20:00, where what is unfinished is wrong. Procedure errors: lowering before
  the answering pennant is up (3 to 6 seconds), and no reply, or one that is
  not the answering pennant or R. **Nothing on screen says a step is due.** An
  empty code or meaning is a slip and is said; a missing reply is not.
- **Ledger keys** are `hoist:<flag>`, 38 items on card `hoists`: letters,
  numerals, `hoist:sub1`, `hoist:sub2`. A 3rd substitute needs four flags, so it
  is only ever a wrong choice; it and the answering pennant are not recorded. Each
  flag of a hoist is marked by its own place; a wrong Decode marks the places
  where the chosen meaning's code differs. A timeout records nothing.
- **Left out:** the single answering pennant a sender hoists after the last
  hoist (sec. 5), which the event does not ask for. Pub. 102 prints Alfa; Fathom
  says Alpha throughout.
- Screenshots: `docs/screenshots/flag-hoists-2026-12/`.

## Drill Pattern
Every drill follows this structure:
- Practice / Exam modes
- Question prompt + visual aid + multiple choice answers
- Multiple-choice options are shuffled per draw, never rendered in bank order,
  and correctness is decided on option **text**, never on an index
- Shared scoring and timer logic pattern from compass drill
- **No drill advances by itself.** In colregs, answering or the clock expiring
  locks the options and shows a "Next question" button; that button is the only
  thing that calls `advance()`. The 1.2s/2s auto-advance that used to follow
  an answer was not long enough to read an explanation and a rule citation.
  `src/__tests__/quizFlow.test.tsx` pins it. The compass rose followed suit in
  the accessibility session: it used to jump to the next point 0.5-1.5s after
  a click, which left no time to hear the result and nowhere for focus to go,
  and now shows a "Next point" button. Its exam clock is per question and
  freezes once the question is answered; practice runs with a time
  limit keep their one clock running across the Next press, as they always
  ran across the auto-advance.

## Answering, for keyboard and screen-reader users
The portfolio audit's accessibility finding (no announcement of the result,
focus left on a disabled button) is **closed** (2026-10-06). The contract,
shared by both drills through `src/lib/answerA11y.tsx`:

- **One live region per run**, `role="status"`, polite, `aria-atomic`. It is
  rendered empty with the question view and only its text changes - never
  mount it already filled. Text is derived from state: `''` before an answer,
  `Correct.` / `Incorrect. The answer is <answer>.` / `Time expired. The
  answer is <answer>.` after, and `''` again when the next question loads.
  The colregs exam withholds the verdict on screen, so it says only
  `Answer recorded.` (or `Time expired.`). On the compass the answer is a
  position: `The answer is point 20 of 32.`
- **Focus.** Answering moves focus to the feedback heading (`h3.ct-feedback`,
  `tabIndex={-1}`), so the explanation reads next and Next is the next Tab.
  The colregs exam has no feedback to read and focuses Next instead. Next
  moves focus to the new prompt (`h2`, `tabIndex={-1}`); the results screen
  moves it to the result heading. Focus is never left on an option.
- **No double announcement.** The feedback heading's visible verdict
  ("Correct") is `aria-hidden` and the heading is named "Explanation" /
  "Feedback" for assistive tech, because the live region already said the
  verdict with the answer.
- **Options.** Real `<button>`s. Answered options get `aria-disabled`, NOT
  `disabled` - a disabled button drops focus to the page - and the click
  handler ignores them. Their state is in words: an sr-only ", correct
  answer" / ", your answer, incorrect", and in the exam a visible "your
  answer" (the brass border alone was colour alone).
- **Compass points** are buttons in clockwise DOM order, named by POSITION -
  `Point 3 of 32` - never by name, because the question is "find NNE" and a
  button called NNE would answer it. The rose's group label says the numbering
  runs clockwise from north (or dead ahead), which is point 1 - the same thing
  the N on the rose tells a sighted reader. After an answer the right point
  shows a tick and a wrong pick a cross, as well as green against orange.
  The control panel (prompt, then feedback and Next) is first in the DOM and
  the rose is drawn first by `.ct-rosebody > .ct-instrument { order: -1 }`, so
  Tab goes prompt -> points.
- **Focus ring**: one 3px outline in `--ct-focus` (gold at night, navy by
  day) with a 2px offset on `:focus-visible` for options, buttons and the
  focused headings (ChartFrame); fixed gold on the navy instrument. Compass
  points use literal Tailwind `focus-visible:ring-2
  focus-visible:ring-amber-300` classes, on the navy instrument in both themes.
  Checked 2026-12-20 on `npm run preview`: prompt -> Tab -> Describe -> Tab ->
  first option -> Enter leaves focus on `h3.ct-feedback` with a 3px gold ring
  at 2px offset (`docs/screenshots/restyle-2026-12/dark-keyboard-focus.png`).

**Accessible names must not leak answers.** Alt text, `aria-label` and
`title` on anything shown before an answer describe the FRAME, never the
subject ("Photograph of an anchor, shown for identification"). The
`fathom-imagery` photo rules already said this for photographs; it now applies
to every accessible name, including the compass points.

`src/__tests__/answerA11y.test.tsx` pins all of it with Testing Library in
jsdom: focus after answering and after Next in both drills; live region text
before, after a right and a wrong answer, and in the exam; options focusable
with their state in words; no alt / aria-label / title in any of the 122
visuals drawn before an answer (2026-10-09, dk-13 now held back) carrying a word only its answer uses; no compass point named for
itself; and axe-core (16 rules evaluated) finding zero violations on an
unanswered and an answered colregs, photo and compass question. axe cannot
judge colour contrast in jsdom; it reports it as incomplete, not passed.
In a real browser (2026-11-16 audit, F-03/F-04) axe found contrast,
`landmark-one-main`, `region` and `page-has-heading-one` violations.
**F-03 resolved (2026-12-20):** axe-core 4 in headless Chrome on `npm run
preview`, hub, answered question, lights question, compass and Settings in
both themes (10 runs): 7 contrast violations before the restyle (instrument
label x2, diagram caption x2, compass label x2, the Day Settings chip), 0
after. Text over the map is reported by axe as incomplete, not passed; it is
kept off the map by design (see "Surfaces"). **F-11 resolved:** the
`label-content-name-mismatch` violation on the masthead button, present on
every run before, is gone. 
**F-04 resolved (2026-12-21).** axe-core 4 in headless Chrome on `npm run
preview`, 12 screens in both themes (24 runs: welcome, compass menu / round /
answered, Mastery, section, category, question, answered, About, credits,
Settings). Before, as screens (nodes): `landmark-one-main` 24 (24), `region`
24 (128), `page-has-heading-one` 8 (8). After: 0 violations of any rule.
- ChartFrame holds the landmarks: `<header>` (banner), `<nav
  aria-label="Breadcrumb">` and **the one `<main>`**, round everything App
  passes it, the save notice included. A screen must never add its own.
- **Every screen has exactly one `h1`.** The two in-play views have an
  `sr-only` one with the drill's title (the topic, or the game); the prompt
  stays the `h2` that takes focus, and the live region is unchanged.
- `landmarks.test.tsx` walks every route through App: one main, one h1 inside
  it, one banner, one Breadcrumb nav, and axe's `region` finding nothing (axe
  can judge `region` in jsdom, but not the main and h1 rules, so the test
  counts those itself).

Still open - the last open accessibility item:
- **A real screen-reader pass by hand** (NVDA or VoiceOver) has not been
  done. Everything above, and the drawing descriptions below, is verified in
  jsdom and in Chrome's computed accessibility tree on `npm run preview`,
  not by listening.

Resolved (2026-10-13): **sighted players get a Describe toggle.** See
"Describe, and the one-node rule" under the drawing descriptions below.

Resolved (2026-10-11): **weak-spot runs ask the weakest questions first.**
They used to ask them last, because both deck players read the queue from
its end. See "The queue convention is FRONT-FIRST" under Sessions, plans and
the ledger. Checked on `npm run preview` from a seeded ledger: the first two
questions asked were nl-05 (0 of 4) and nl-02 (1 of 4).

Resolved (2026-10-10): **scenario labels no longer sit on their arrows.**
`labelY()` in VesselScenario puts the label on the side of the hull away
from her arrow (below for an arrow up the page, above otherwise). Measured
with getBBox on `npm run preview`, 31 of the 34 labelled drawings (17
questions, unanswered and answered) overlapped their own arrowhead before;
after, every label's intersection with its own arrowhead, arrow and hull and
with every other vessel is 0. `scenarioLabels.test.ts` holds all 17 to it
from the drawing geometry. The same screenshots showed the answered orange
and cyan arrows had no heads (marker ids `arrow-giveway` / `arrow-standon`
against `arrow-give-way` / `arrow-stand-on` on the lines); fixed, and the
same test file requires every marker-end to name a marker that exists.

### Text equivalents for the drawings (2026-10-09)
Every drawn visual - 101 before an answer, plus the three held back until
one - has a description a screen reader reads after the drawing's name. The
photographs of marks and distress signals (9) have one too since 2026-12-23;
the other 12 (anchors, clouds, PFDs) keep only their frame-describing alt.

**The describe-from-data rule.** A description is generated, never written
by hand, by one function per drawing type that reads the same data the
drawing is painted from: `describeLights`, `describeDayShapes`,
`describeSoundSignal`, `describeVesselProfile`, `describeScenario`,
`describeBuoy`, `describeDistress`, `describePfd`, `describeBoatPart`,
`describeFlag`, each beside its component. It says what a sighted reader
sees - positions, colours, shapes, counts, order - and never what it means.
A drawing whose parts were hand geometry (distress, PFDs, boat parts) was
first moved onto a table it paints from, with the markup checked
byte-identical before and after. Colour words come from the colour itself
(`colourName` in `src/lib/visualA11y.ts`), not from a second copy of the
palettes.
- **A photograph has no data to read, so its words are written from it by eye**:
  `PHOTOGRAPHED` in BuoyDisplay (body, bands, topmark, said by the same
  generator) and `PHOTO_WORDS` in DistressDisplay. Replace the photograph and
  its entry has to be read again; `visualDescriptions.test.tsx` pins all nine.
- Lights: more than one all-round light gets a sentence saying their order from
  top to bottom, because "white over red" is the signal. The towing light has the
  sternlight's arc (Rule 21(d)); it was drawn shining all round until 2026-12-23.
- Exposure: the `<svg>` is `role="img"`, its `aria-label` names only the KIND
  (`VISUAL_NAMES` in VisualPanel - "Flag diagram", "Scene diagram"), and
  `aria-describedby` points at an `sr-only` `<p>` VisualPanel renders with a
  `useId` id. role="img" goes on the SVG itself, not a wrapper, so the sound
  diagram's Play button stays a button. The kind names had to be neutral:
  "Vessel encounter diagram" and "Signal diagram" both failed the names
  check against answers that use those words.
- Names are not answers: lights are described by colour, place and arc,
  never as "masthead" or "anchor" lights; buoy bodies as "tapered" or
  "straight-sided", never nun or can; boat parts by where the highlight sits
  ("the right-hand end", "from the top edge of the side down to the surface
  of the water"), never by any part name.
- `visualDescriptions.test.tsx` renders each drawing and checks the
  description against what the SVG actually paints (counts, colours, order,
  arrangement), pins one question per type word for word, and fails any
  drawn visual without a description or any photo with one.

### Describe, and the one-node rule (2026-10-13)
Every drawing with a description has a **Describe** button under it in
VisualPanel (`Describe.tsx`): a real `<button type="button">` with `aria-expanded` and
`aria-controls`, labelled "Describe" closed and "Hide description" open,
styled `.ct-describe` in ChartFrame (fixed gold on the navy panel, 44px
minimum height, a fixed gold 3px focus ring). It matters most to red-green
colour-blind players on the lights questions.
- **The one-node rule: a description is ONE element.** Describe switches the
  existing `<p>` between `sr-only` and `.ct-describe-text`; it never renders
  a visible copy. So `aria-describedby` resolves to exactly one node open or
  closed, `aria-controls` names that same node, and a screen reader's tree is
  the same either way apart from `aria-expanded`. Never add a second copy.
- The 12 photographs without a description get no button (only frame alt
  text). A drawing held back until the answer (`QUESTION_VISUAL_AFTER_ANSWER`)
  has no resolved visual before it, so its button arrives with the drawing.
- **Settings -> Display -> "Show drawing descriptions"** (`showDescriptions`
  in prefs, stored in `charttable:prefs`, off by default, on only for an
  explicit `true`) opens every description. A panel follows the setting until
  its own button is pressed; the panel is keyed per question, so the next
  question starts from the setting again.
- `describeToggle.test.tsx` pins it: a button on every drawing and none on
  the 12 photos without a description; aria-expanded, label and visible text equal to the
  generated description; aria-describedby resolving to one node (and no other
  node with that text) open and closed, on every drawing before and after an
  answer; no button on a held-back drawing before the answer; the setting
  opening every description, set through the Settings screen and read back
  after an unmount. Rendering a visible second copy fails two of its tests.
- Checked on `npm run preview` in headless Chrome over CDP: a lights
  question open in both themes and at 375px (no horizontal scroll), the
  setting on after a reload, and the keyboard path prompt -> Tab to Describe
  -> Enter (focus stays on the button, now "Hide description",
  aria-expanded=true) -> Tab to the first option.
- The button text sits in the panel text the leak guards read; they are
  unchanged and still pass.

**The extended leak guard** is the description block in
`answerA11y.test.tsx`, with no allowlist. Before the answer, a description
may not contain the answer label; a word only the right answer uses, unless
the prompt already says it or the drawing prints it; a vessel class the
answer names; any phonetic flag name; or the subject vocabulary of its kind
(part names, mark types, PFD types, light types, "distress"). A short list
of function words ("with", "both", "vessel") is ignored. Descriptions are
also in the panel text the older checks read, so "no drawing labels a vessel
the right answer names" covers them too. The guard found real leaks on its
first runs - "through", "other", "course" - and each was fixed by rewording
the generator, not by loosening the guard.

**dk-13 is now held back until answered.** It asks which side is the port
side and answers "the left-hand side", and its drawing picked out the left
half of the hull: the picture was the answer, to sighted players too, and no
description could avoid "left". It joins ss-07 and ss-16 in
`QUESTION_VISUAL_AFTER_ANSWER`.

Two drawing bugs found on the way and fixed, each checked in a screenshot:
the sidelight arcs fanned forward and across the hull (Rule 21(b) puts each
from right ahead to 22.5 degrees abaft its own beam), and the wind-to-port
vessel in the sail-vs-sail scenario pointed her bow against her own course
arrow.

Resolved (2026-10-09): **ds-12 cites Rule 30(e)**, not 30(g). It asks for the
under-7-metre anchor exemption, which is 30(e) in both the International
Rules and 33 CFR 83.30(e) (checked against the eCFR text). Inland 30(g) is a
different exemption, under 20 metres at anchor in a Coast Guard special
anchorage, and the explanation now names it as the reason the "under 20
metres, anywhere" option is wrong. `citationFormat.test.ts` pins it by hand,
since the format checks cannot tell a wrong rule from a right one.

Resolved (2026-10-09): **no drawing shows its own answer.** 31 questions used
to: day shapes that asked "which shape?" and drew it, sound signals that asked
"which signal?" and drew it, and four give-way scenarios (vh-01, vh-02, vh-09,
vh-17) that labelled the vessel the answer names. The fixes:
- Flipped to the identify direction, as the navigation lights were: ds-01,
  03, 04, 07, 08, 10 and ss-01 to 06, 10 to 15. The drawing is the signal,
  and the question asks what it means.
- Dropped where the flip was a copy of an existing question: ds-02, 05, 06,
  09 and 15 (vt-01 to vt-05), ds-11 (ds-04) and ds-14 (ds-01).
- Drawing shown only after answering, for the two that cannot be flipped:
  ss-07 and ss-16 ask how long a blast lasts, which the legend states.
  That list is `QUESTION_VISUAL_AFTER_ANSWER`, and a test pins it by hand.
  dk-13 joined it later; see the drawing descriptions above.
- Labels: a scenario vessel marked `typeAfterAnswer` is drawn unlabelled
  until the answer.

**The rule: a visual shown before the answer is the stimulus, never the
answer.** A question that asks for a configuration ("which shape", "which
signal", "which lights", "how many balls", "where is it shown") gets no
drawing of that configuration before it is answered. Either flip it, or show
the drawing only after the answer. Two more rules came with it:
- **One drawing, one right answer.** Several signals mean more than one thing
  (Rule 35(c) is six vessel types; a lone diamond is either end of a long
  tow), so the right option is the grouped answer, and no distractor may be
  another correct reading.
- **Say "under the International Rules"** in a sound prompt whenever the
  Inland Rules give those blasts a different meaning: one and two short
  blasts, the overtaking signals, and one prolonged blast when leaving a
  berth (33 CFR 83.34).

The guard is the "no drawing shows its own answer" block in
`answerA11y.test.tsx`, and it has no allowlist. For lights, shapes and sound
drawings it rejects an answer worded in the drawing's own terms, a bare-count
answer and a configure-direction prompt. It rejects a pre-answer drawing that
labels a vessel class the answer names, and, where two questions draw exactly
the same thing, it rejects either one offering the other's answer as a
distractor.
- **VisualPanel and ScenarioCard are siblings and their keys must differ.**
  Both were keyed on the bare question id; React's answer to duplicate sibling
  keys is that children "may be duplicated and/or omitted", and it stopped
  unmounting the diagram, so every picture drawn piled up in the DOM under the
  questions after it - including the ones built with no diagram on purpose.
  They are `visual-<id>` and `card-<id>` now. Same test pins it, and it is a
  DOM test (jsdom, via a `@vitest-environment` docblock) because a single
  static render cannot see a reconciliation bug.

## Photographic assets
Anchors and clouds are PHOTOGRAPHS, not drawings: `AnchorDisplay` and
`CloudDisplay` render `<img>` from `src/assets/`. The line art for both went
through several rounds of correction without reading as the real thing, and
five anchors told apart by shape - or a mackerel sky, which is a texture - are
exactly where an illustration has to beat a photograph to be worth drawing.
Every other visual category is still drawn, and follows one at a time.

Two rules, and they are the reason this is here rather than in the skill:

- **No image may name its own answer.** A drawing could not leak because it
  carried no text; a photograph can - a maker's plate, a fluke stamped with its
  pattern name, a caption baked into a product shot - and a second specimen of
  a different type in frame counts too. Vet every candidate at full resolution
  BEFORE cropping. The bottom-matching questions (an-06 … an-13) still get no
  picture at all.
- **No image ships without a licence and a credit.** Public domain or Creative
  Commons only; the CC ones require attribution. If no properly licensed image
  can be found for a form, leave that one on its drawing and SAY SO rather than
  reaching for an unlicensed one.

### How credits render
All 21 photos are credited on-site, in two places, from `src/lib/imageCredits.ts`.
17 of them are CC BY / BY-SA and legally need it (that is the portfolio
audit's "17 uncredited"); the other 4 - three public domain, one CC0 - are
credited anyway, so the rule is simply "every photo".

- **Under each photo**, inside the instrument panel: `PhotoCredit`, wired in
  `VisualPanel` (which decides per question whether the visual is a photo -
  buoys, distress and PFDs are photos for some names and drawings for others).
  Styled by `.ct-credit` in ChartFrame with fixed colours, because the panel is
  navy in both themes.
- **The Photo credits screen** (`{ screen: 'credits' }`, `CreditsScreen.tsx`,
  trail Fathom / About / Photo credits): every photo with subject, file
  title linked to its Commons page, author and licence linked to its deed. It
  was the last section of About (the `#credits` anchor, now gone) and made that
  page 3,445px tall at 1280 (now 1,946). About keeps a "Photo credits" heading
  with one short paragraph and a "See the full photo credits" link
  (`.ct-inline-link`, a button, since routes are state); the credits screen
  moves focus to its `h1` on arrival. The line under each photo is unchanged.

**The no-leak rule for credit text.** Before a question is answered, the
credit line shows `Photo <author> · <licence>` and nothing else. Never the file
title or subject - Commons titles name the answer ("Bruce anchor in
Gdansk.jpg"). The author link goes to `?curid=<pageId>` rather than the
`source` URL, because a browser shows the href on hover and the `source` URL
spells out the filename. The title is added once the question is answered.
`src/__tests__/photoCredit.test.tsx` renders every photo question unanswered
and fails on the answer label, a word only the answer uses, the title, the
subject, or a filename in an href. `imageCredits.test.ts` requires author,
licence, licence URL, source URL and page id for every photo (no waiver for
PD/CC0), and checks each CC licence name against its deed URL. Public-domain
photos link to the Commons licence tag they carry (PD-self,
PD-USGov-Military-Air_Force).

The credit line needs nothing special for screen readers: it is plain text
and two links in reading order after the photo, and the photo's alt names the
frame, not the subject. The accessibility session checked it in the
accessibility tree of an unanswered question.

How to source, vet, crop and wire one up - and the credits files those rules
are enforced by - is in the `fathom-imagery` skill, not here.

## Link preview card (2026-10-16)
`public/og-image.png` is 1200x630 (42 KB), served at
https://iangopen.github.io/fathom/og-image.png (Vite base is /fathom/). It is
the app's night-helm palette in flat colours: navy #0a1929 ground, brass
#d4a94a wordmark in Big Shoulders Stencil, tagline in Fraunces, the
icon-wheel.svg mark on the left, all inside the central 1000x500 safe area.
No offline, verified-content or user-number claims. It was rendered from a
throwaway HTML file in the OS temp folder with the machine's own Chrome
(`--headless=new --screenshot`); the HTML is not committed and Playwright is
not a dependency. To change the card, redo it the same way. index.html holds
the og: and twitter: tags (absolute URLs, LinkedIn ignores relative ones).
sw.js and manifest.json were not touched.
- **Open:** refresh LinkedIn's cache at linkedin.com/post-inspector.
- **Open (2026-12-20):** og-image.png is still the chart-table card (stencil
  FATHOM, brass on #0a1929). Redo it in the design/ palette and wordmark.
- Resolved (2026-11-02, a79bb61): the licence holder is Ian Gopen (see Notes).

## Deployment
Pushing to main deploys automatically - see .github/workflows/ci.yml, which
runs tsc, build and test on every push (job `build`, Node 24) and then a
separate `deploy` job runs this same `deploy` script on main only. The workflow calls the npm script rather than restating the
gh-pages flags, so the --remove fix below lives in exactly one place. Running
`npm run deploy` by hand still works but is no longer necessary.

**Workflow pins (2026-10-27, commit c135f8a, run 40455816421):** the job runs on
`ubuntu-24.04` (not `ubuntu-latest`, which moves to Ubuntu 26.04 between
2026-10-19 and 2026-11-19; bump it deliberately), Node 24 (since 2026-12-19), `npm ci`,
`actions/checkout` v7.0.1 and `actions/setup-node` v7.2.0, SHA-pinned since
2026-12-19 (see Security rules). The `build` job's concurrency group is
`ci-<ref>`, the `deploy` job's is `pages`, both `cancel-in-progress: false`, so gh-pages pushes never overlap or get cancelled
mid-push. checkout v6+ no longer leaves credentials in `.git/config`; the deploy
step never relied on that (it puts `GITHUB_TOKEN` in the origin URL).
Verified on that run: 0 annotations, image ubuntu-24.04, 18 files / 1171 tests,
deployed bundle identical to a fresh `npm ci` build (only `.nojekyll` extra).
**Restore the previous workflow** (the commit before the change is 91f3312):
`git checkout 91f3312 -- .github/workflows/ci.yml` then commit and push.

`npm run deploy` is `gh-pages -d dist --nojekyll` plus an explicit `--remove`
glob. gh-pages' default remove pattern (`.`) does not match dotfiles, so any
dotfile that ever lands on the gh-pages branch survives every later deploy —
that is how `.claude/settings.local.json` and `.gitignore` stayed publicly
served. The glob wipes stray dotfiles (but not `.git`); `.nojekyll` is
recreated after the remove step. Never deploy with `-d .` or `--dotfiles`.

PWA plumbing (manifest, service worker, runtime <head> injection) and the app
icon/favicon workflow live in the `fathom-assets` skill, not here.

## Notes
- The project was renamed NauticalMaster → Fathom (repo, Pages URL, Vite base,
  document title). The old /nauticalmaster/ URL is dead by design.
- vite.config.ts is finalized — do not modify it under any circumstances. The
  one authorized edit was the rename of the base path; it is now /fathom/ and
  must not be removed or changed again. The Tailwind build move was authorized
  to touch it but did not need to: Vite loads `postcss.config.js` by itself.
- Do not use @/ path aliases — they are not configured
- index.html is finalized - do not modify it under any circumstances. A
  one-off authorization (the Tailwind build move, 2026-10-06) made exactly two
  edits: the `cdn.tailwindcss.com` script tag was removed and `<title>` changed
  from NauticalMaster to Fathom. A second (2026-10-09) made one: the unused
  Space Grotesk `<link>` was deleted. It has no meta description,
  and no font links: every font comes from `src/lib/fonts.ts`.
  installTitle() in src/lib/title.ts still sets the title at runtime, as a
  backstop.
  A third (2026-10-16) added the Open Graph and Twitter tags after <title>; see
  "Link preview card". A fourth (2026-12-19, security review) added the CSP
  and referrer meta tags after the viewport tag; see Security rules.
  - The font removal was checked on `npm run preview` in headless Chrome over
    CDP: the Space Grotesk stylesheet request is gone, no Space Grotesk face
    was ever downloaded, and the computed font-family of every element, the
    loaded faces and the platform fonts rendered for the headings, body and
    cards were identical before and after.
- Dependencies: `npm audit` and `npm audit --omit=dev` are both clean (0) since
  2026-12-19 (security review S-01). Dependabot (`.github/dependabot.yml`)
  proposes grouped minor/patch bumps weekly and ignores the majors that get
  their own sessions.
- **License.** The code is MIT (`LICENSE`, holder "Ian Gopen" since a79bb61,
  matching git `user.name`; package.json `license` is `MIT`). **Open:**
  package.json still has no `author` field. The photographs are NOT under it: they keep their own PD / CC
  licences, credited in the app and in IMAGE-CREDITS.md, and the README says
  so. GitHub detects the repo as MIT.
- README numbers come from a one-off count of the syllabus and bank, not
  from memory (2026-10-10: 320 questions, 16 bank cards summing to 326 with
  the 6 cross-listed, 6 sections; 21 cards on 2026-12-24). Recount when the bank changes.
- Tests: 44 files / 1778 tests (2026-12-24, with Flag hoists). Plain `npm test`, no flags, on
  any Node from 22 up.
- **The time limit per test is 20 seconds**, set in the `npm test` script
  (2026-12-24). About ten long tests take 3 to 4 seconds on an idle machine, so
  Vitest's default of 5 failed one in CI and four on a busy PC. A bare
  `npx vitest` still has the default: add `--testTimeout=20000`.
- **`src/__tests__/setup/jsdomStyles.ts` empties leftover style sheets** after each
  test (2026-12-24). jsdom keeps the sheet of every `<style>` that is taken away,
  so a file slowed down with each render of the app, until the semaphore axe test
  passed 20 seconds in CI. If long files get slow again, look at
  `document.styleSheets.length` before raising the limit.
- **Node versions.** CI runs Node 24; `.nvmrc` says 24 and `engines` says
  `>=22`. `npm test` passes unflagged on 22, 24, 25 and 26 (verified on
  Windows, with the npm script itself running on each version).
  - **Why `src/__tests__/setup/jsdomStorage.ts` exists:** from Node 25, Node
    has a global `localStorage` / `sessionStorage` of its own, and without
    `--localstorage-file` it is useless (an empty object on 25, `undefined` on
    26). Vitest's jsdom environment does not override a global the Node global
    already has unless it is on Vitest's own key list, and storage is not, so
    Node's won, and `window` is the global there, so the app's
    `window.localStorage` got it too. 28 tests failed on 25 and 26. The setup
    file puts jsdom's storage back on jsdom files only. It feature-detects
    instead of passing `--no-experimental-webstorage`, because Node could
    rename or drop an experimental flag, and an unknown flag stops every
    worker from starting. It is plain JS with no shell syntax, so it behaves
    the same on macOS. The old `NODE_OPTIONS=...` instruction is retired.
  - **Closed (2026-11-16): a plain `npm test` on macOS** (Darwin 25.6.0
    arm64, Node v25.8.2, NODE_OPTIONS unset) passed 18 files / 1171.
- localStorage keys still use the `nauticalmaster` namespace (src/lib/storage.ts)
  on purpose, so existing best scores survive the rename. Do not "fix" it.
- The local working directory is still named nauticalmaster; only the GitHub
  repo was renamed.
- Always run `npm run build` after changes and fix all TS errors before finishing
- The working copy was `C:\devwork\github projects\nauticalmaster` on Windows; on the
  MacBook it is `~/Desktop/project folders/nauticalmaster`. The Windows copy was **not** inside
  OneDrive (`%OneDrive%` is `C:\Users\iango\OneDrive`). A cleanup audit
  (2026-10-06) found no conflict copies, cloud-only placeholders, zero-byte
  files or `~$`/`.tmp` leftovers, and all 11 test files on disk
  (`src/__tests__`) are collected by Vitest: 11 files / 1010 tests passing,
  build clean. Nothing was deleted, hydrated or quarantined, and no
  `.gitignore` entries were added since no such files exist.
- Account renamed to `iangopen` (Sept 2026). Homepage field, README
  badge/link and this file all use it now; live site is
  https://iangopen.github.io/fathom/. Old-account strings still exist in git
  history only (left alone on purpose). The MacBook clone's `origin` is
  `https://github.com/iangopen/fathom.git` (fixed 2026-12-19, F-20).
- `.claude/settings.local.json` is untracked and gitignored; it was removed from
  tracking earlier (c588140). It is still in history but only held an npm/npx
  permission allowlist, no secrets. History was not rewritten.
