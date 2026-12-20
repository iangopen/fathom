Fathom is a study app for Sea Scouts preparing for the Ancient Mariner Regatta and the Southwestern Rendezvous. It should feel like a calm, precise chart table with the momentum of a good learning app: one question at a time, fast honest feedback, and the rule behind every answer.

## Voice and content

- Write in plain, direct sentences in sentence case. "Pick an answer first", not "Please Select An Option".
- Speak to the player as "you"; never praise the app or narrate what it is doing.
- Use seamanship's own words and cite the rule: "A vessel aground shows three balls in a vertical line" with `Rule 30(d)(ii)`.
- Keep status text short. A card says "21 of 33 seen", "Quiz ready" or "Mastered". Avoid dense joined lines such as "All 15 seen · quiz ready: 10 in a row".
- Feedback headings are "Correct" or "Not quite. The answer is …". Explanations say why, including why the tempting wrong answer is wrong.
- No emoji, no exclamation marks, no streaks or nagging.

## Colour

Two brand colours: `navy` (Islander navy, from the SSS Islander emblem) and `gold` (Berkeley gold). Night helm (dark) is the default theme; Day (light) is the alternative.

- Ground: `page` under everything; cards and panels on `surface`; diagrams in `surface-inset`.
- Text: `ink` for body and answers, `heading` for prompts and titles, `muted` for labels, counters and status lines.
- The main action is gold: `button` with `on-button`. One per view.
- Gold is never text on a light ground. In Day, gold appears only as a fill with navy text, and drawn gold (chart lines, the wordmark wheel, progress) uses `gold-deep`.
- One outline colour for every control and card edge: `outline`, at `outline-width`.
- The picked answer uses `selected` (gold at night, navy by day) with `on-selected` in its badge.
- Results: `correct` and `wrong`, always with a tick, a cross or the word.
- Mastery: `progress` while working through, `quiz-ready` once every question is seen, `correct` once mastered.
- Focus: a 3px solid `focus` ring with a 2px offset on every interactive element.

## The chart background

Every screen sits on a chart:

1. `page` fill.
2. The NASA Blue Marble world map (`assets/Background/blue-marble-world.jpg`), turned to grey and duotoned from `map-shadow` to `map-light`, at `map-strength`.
3. A flat `map-filter` layer at `map-filter-strength`.
4. A drawn latitude and longitude grid every 10 degrees in `chart-line`, hairline weight, no degree labels, plus the compass rose (`assets/Background/compass-rose.svg`) bottom right at about 146px across, all at `chart-lines` opacity.

Cards float above it with `shadow-card`. Nothing else on screen is decorated.

## Type

- `screen-title` (Inter Tight 600) for question prompts and screen titles; `section-title` for hub tiles; `feedback-title` for the verdict.
- `answer`, `body`, `button` and `label` in Source Sans 3.
- `explanation` in Source Serif 4, so the why reads like a reference book.
- `citation` and `counter` in Source Code Pro.
- All four families load from Google Fonts. Use `wordmark` only where live text must stand in for the logo.

## Shape and spacing

- `radius-control` (8px) for buttons, answers, chips and boxes; `radius-card` for cards so controls nest; `radius-badge` for letter badges; `radius-pill` for bars only.
- Flat buttons: no raised bottom edge, no gradients, no glow. The only shadow is `shadow-card`.
- Comfortable spacing: `space-6` card padding, `space-3` between answers and topics, `space-4` between hub panels, `space-5` side gutter on phones.
- Answers go in two columns only when every option fits on one line; otherwise a list.

## Logo

- The wordmark is "Fathom" in Inter Tight with a ship's wheel over the end of the word. Use the files, never rebuild it in live text: `fathom-wordmark-on-dark.svg` on `page` or `navy`, `fathom-wordmark-on-light.svg` on white or `page` in Day.
- The wheel's top spoke lines up with the right edge of the m, the wheel's centre sits on the m's x-height line, and the wheel is cut away around the letters with a hairline gap. Do not move, rotate, recolour or resize the wheel separately from the word.
- Clear space: at least the height of the m on every side. Smallest size: 24px tall.
- App icon: `fathom-app-icon.svg` (gold wheel on navy). Favicon: `fathom-favicon.svg`, a heavier simplified wheel for 16 to 32px. The wheel alone: `fathom-wheel.svg`.

## Iconography

- Icons are simple 2px line icons with round caps, in `ink` or `muted`. The current app uses Lucide; keep to it and add no second set.
- Results use a tick and a cross drawn at 2.4px, inside the letter badge.
- No emoji anywhere.

## Motion and sound

- Answers press without bouncing; feedback appears in place. Nothing advances by itself: the player always presses Continue.
- Under reduced motion, every transition is instant.
- Sound is planned as one module wired to correct, wrong and complete events, silent by default.

## Accessibility

- Every text pair here meets WCAG AA in both themes; outlines, bars and focus rings meet 3:1.
- Results and mastery never rely on colour alone.
- The live region, focus and screen-reader rules in the app's CLAUDE.md ("Answering, for keyboard and screen-reader users") still apply to every component.
