import React from 'react';
import { ArrowLeft, Gauge, Info, MessageSquare, Settings } from 'lucide-react';
import { STATIC_VARS, THEMES, ThemeName } from '../lib/theme';
import { ChartBackground } from './ChartBackground';
import { Wordmark } from './Wordmark';
import { FEEDBACK_FORM_URL, feedbackReady } from '../lib/links';

// The chart itself: the map ground, the masthead, and the stylesheet every
// screen inside it draws from.
//
// This is the site's frame, not one drill's. Everything - the hub, the compass
// drill, the colregs drill, settings - renders inside it, which is what makes
// the masthead, the trail and the chart ground continuous from screen to
// screen.
//
// The design expressed hover states as a `style-hover` attribute, which the
// canvas runtime does not implement - it is an authoring annotation. Inline
// styles cannot express :hover at all, so those states live in the stylesheet
// below as real CSS, keyed off the same custom properties as everything else.

const CSS = `
/* Every value below reads a custom property from theme.ts (THEMES plus
   STATIC_VARS), so this sheet is the same in both themes. design/ is the
   reference: design/components/bundle.css and the component READMEs. The only
   literal colours are on the instrument panel, which is navy in both themes. */
.ct-root {
  position: relative;
  isolation: isolate;
  min-height: 100vh;
  background: var(--ct-bg);
  color: var(--ct-ink);
  font-family: var(--ct-font-sans);
  padding: 0 var(--ct-space-5) 72px;
}

/* The chart: map, filter, grid and rose. Fixed behind everything (isolation on
   the root keeps z-index -1 above the page colour), never hit-tested. */
.ct-chart { position: fixed; inset: 0; z-index: -1; pointer-events: none; overflow: hidden; }
.ct-chart-map, .ct-chart-grid { position: absolute; inset: 0; display: block; width: 100%; height: 100%; }
.ct-chart-rose {
  position: absolute; right: 24px; bottom: 24px; width: 146px; height: 146px;
  color: var(--ct-brass); opacity: var(--ct-chart-lines);
}

/* The sheet steps up with the window and stops at 1280. Prose caps itself at
   .ct-measure; the quiz and rose bodies cap at 1000px. */
.ct-sheet { max-width: 760px; margin: 0 auto; }
@media (min-width: 1024px) { .ct-sheet { max-width: 960px; } .ct-root { padding: 0 32px 72px; } }
@media (min-width: 1440px) { .ct-sheet { max-width: 1180px; } .ct-root { padding: 0 44px 80px; } }
@media (min-width: 1800px) { .ct-sheet { max-width: 1280px; } }

.ct-measure { max-width: 62ch; }

/* A plain hairline. The dashed rope went with the chart table: the brand book
   decorates nothing but the background. */
.ct-rule { border-top: 1px solid color-mix(in srgb, var(--ct-line) 45%, transparent); }

/* Type roles (design/tokens.json "type") ----------------------------------- */
.ct-display { font-family: var(--ct-font-title); }
.ct-mono { font-family: var(--ct-font-mono); }
.ct-title {
  margin: 0; font-family: var(--ct-font-title); font-weight: 600;
  font-size: 27px; line-height: 1.22; color: var(--ct-heading);
}
.ct-section-title {
  margin: 0; font-family: var(--ct-font-title); font-weight: 600;
  font-size: 18px; line-height: 1.2; color: var(--ct-heading);
}
.ct-label { font-family: var(--ct-font-sans); font-weight: 500; font-size: 13px; line-height: 1.4; color: var(--ct-muted); }
.ct-counter { font-family: var(--ct-font-mono); font-weight: 500; font-size: 13px; line-height: 1.2; }
.ct-figure { color: var(--ct-heading); font-weight: 600; }
.ct-body { font-size: 16px; line-height: 1.55; color: var(--ct-ink); }
.ct-explanation {
  margin: 0; font-family: var(--ct-font-serif); font-weight: 400;
  font-size: 15px; line-height: 1.6; color: var(--ct-ink); max-width: 62ch;
}
.ct-cite {
  display: inline-block; padding: 3px 8px; border-radius: var(--ct-radius-badge);
  background: color-mix(in srgb, var(--ct-ink) 8%, transparent); color: var(--ct-muted);
  font-family: var(--ct-font-mono); font-weight: 500; font-size: 12px; line-height: 1.4;
}

/* Surfaces ------------------------------------------------------------- */
/* Text sits on a surface, not straight on the map. */
.ct-panel {
  background: var(--ct-panel); color: var(--ct-ink);
  border-radius: var(--ct-radius-card); box-shadow: var(--ct-shadow-card);
  padding: var(--ct-space-6);
}
@media (max-width: 559px) { .ct-panel { padding: var(--ct-space-5); } }

/* Buttons (design/components/Button) ---------------------------------- */
/* Flat: no raised edge, no gradient, no glow. Gold is the one main action. */
.ct-solid, .ct-ghost {
  display: inline-flex; align-items: center; justify-content: center; gap: var(--ct-space-2);
  min-height: 52px; padding: 0 var(--ct-space-6);
  border-radius: var(--ct-radius-control);
  font-family: var(--ct-font-sans); font-weight: 700; font-size: 16px; line-height: 1.2;
  cursor: pointer;
  transition: filter 140ms ease, border-color 140ms ease;
}
.ct-solid { background: var(--ct-button); color: var(--ct-on-button); border: 0; }
.ct-solid:hover { filter: brightness(1.06); }
.ct-ghost {
  background: transparent; color: var(--ct-ink);
  border: var(--ct-outline-width) solid var(--ct-line);
}
.ct-ghost:hover { border-color: var(--ct-selected); }

/* The top-bar controls: a real bordered button with an icon and its word.
   Below 640px the words drop (four labelled buttons need about 600px) and the icons carry it. They sit on the map and
   are filled in Islander navy with white text and icons in both themes
   (--ct-masthead-button). Hover and the current page turn the outline gold:
   the theme's selected colour is navy by day and would vanish into the fill. */
.ct-topbar { display: flex; align-items: center; gap: var(--ct-space-2); }
.ct-icon {
  display: inline-flex; align-items: center; justify-content: center; gap: var(--ct-space-2);
  min-height: 40px; padding: 0 12px;
  background: var(--ct-masthead-button); color: var(--ct-on-masthead-button);
  border: var(--ct-outline-width) solid var(--ct-line); border-radius: var(--ct-radius-control);
  font-family: var(--ct-font-sans); font-weight: 600; font-size: 14px;
  cursor: pointer; transition: border-color 140ms ease;
}
.ct-icon:hover, .ct-icon[aria-current='page'] { border-color: var(--ct-gold); }
.ct-icon[data-disabled='true'] { cursor: default; color: var(--ct-on-masthead-button-muted); }
.ct-icon[data-disabled='true']:hover { border-color: var(--ct-line); }
a.ct-icon { text-decoration: none; }
@media (max-width: 639px) {
  .ct-icon { padding: 0 9px; }
  .ct-icon > span { display: none; }
}
/* At 320px the wordmark and four full-size buttons do not fit the sheet. These
   leave the buttons 33 by 40px. */
@media (max-width: 359px) {
  .ct-topbar { gap: 4px; }
  .ct-icon { padding: 0 7px; }
}

.ct-link {
  display: inline-flex; align-items: center; flex: none; white-space: nowrap;
  background: transparent; border: none; padding: 0;
  color: var(--ct-muted); font-family: var(--ct-font-sans); font-weight: 600; font-size: 14px;
  cursor: pointer; transition: color 140ms ease;
}
.ct-link:hover { color: var(--ct-heading); }
.ct-link-danger:hover { color: var(--ct-port); }

/* Settings and run-setup toggles: one chip shape, 44px touch target. */
.ct-toggle {
  flex: none; min-width: 86px; min-height: 44px; padding: 0 14px;
  background: transparent; color: var(--ct-ink);
  border: var(--ct-outline-width) solid var(--ct-line); border-radius: var(--ct-radius-control);
  font-family: var(--ct-font-sans); font-weight: 600; font-size: 14px;
  cursor: pointer; transition: border-color 140ms ease;
}
.ct-toggle:hover { border-color: var(--ct-selected); }
.ct-toggle[data-tone='on'] {
  background: var(--ct-selected); border-color: var(--ct-selected); color: var(--ct-on-selected);
}
.ct-toggle[data-tone='danger'] { border-color: var(--ct-port); color: var(--ct-port); }
.ct-toggle:disabled { cursor: default; color: var(--ct-muted); }
.ct-toggle:disabled:hover { border-color: var(--ct-line); }

/* The "Preparing for" switch (design/components/CompetitionSwitch). */
.ct-switchrow { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 14px; }
.ct-switch {
  display: inline-flex; gap: 4px; padding: 4px;
  border: var(--ct-outline-width) solid var(--ct-line); border-radius: var(--ct-radius-control);
}
.ct-switch button {
  min-height: 38px; padding: 0 14px; border: 0; border-radius: 6px;
  background: transparent; color: var(--ct-ink);
  font-family: var(--ct-font-sans); font-weight: 600; font-size: 14px; cursor: pointer;
}
.ct-switch button[aria-pressed='true'] { background: var(--ct-button); color: var(--ct-on-button); }

/* The bells game: strikes, the typed answer, and a pick from a few (native
   radios under their labels, so one Tab stop and arrows to move). */
.ct-bellsprompt { margin: 0; border-radius: 2px; }
.ct-bellsprompt > span:first-child { display: block; font-size: 16px; line-height: 1.5; color: var(--ct-ink); }
.ct-bellsprompt > strong {
  display: block; margin-top: 6px; color: var(--ct-heading);
  font-family: var(--ct-font-title); font-weight: 600; font-size: 40px; line-height: 1.1;
}
.ct-strikes { display: inline-flex; flex-wrap: wrap; gap: 8px 18px; }
.ct-bellsprompt .ct-strikes { margin-top: 14px; }
.ct-strike-group { display: inline-flex; gap: 2px; }
.ct-bellrow { display: flex; flex-wrap: wrap; gap: 12px; }
.ct-bellrow [aria-disabled='true'] { cursor: default; color: var(--ct-muted); }
.ct-bellrow [aria-disabled='true']:hover { border-color: var(--ct-line); }
.ct-struck { display: flex; align-items: center; gap: 16px; min-height: 40px; margin: 12px 0 18px; }
.ct-field {
  display: block; width: 100%; max-width: 200px; min-height: 52px; margin-top: 6px; padding: 0 14px;
  background: var(--ct-inset); color: var(--ct-ink);
  border: var(--ct-outline-width) solid var(--ct-line); border-radius: var(--ct-radius-control);
  font-family: var(--ct-font-mono); font-weight: 500; font-size: 22px;
}
.ct-field[aria-invalid='true'] { border-color: var(--ct-port); }
.ct-problem { margin: 14px 0 0; font-size: 15px; font-weight: 600; color: var(--ct-port); }
.ct-picker { margin: 0; padding: 0; border: 0; min-width: 0; }
.ct-picker > div { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 8px; }
.ct-pick {
  position: relative; display: inline-flex; align-items: center; min-height: 44px; padding: 0 14px;
  border: var(--ct-outline-width) solid var(--ct-line); border-radius: var(--ct-radius-control);
  font-family: var(--ct-font-sans); font-weight: 600; font-size: 14px; color: var(--ct-ink); cursor: pointer;
}
.ct-pick:hover { border-color: var(--ct-selected); }
.ct-pick:has(:checked) {
  background: var(--ct-selected); border-color: var(--ct-selected); color: var(--ct-on-selected);
}
.ct-pick:has([aria-disabled='true']) { cursor: default; }
/* The tick on the chosen one: in the corner, so choosing never moves the row. */
.ct-picktick { position: absolute; top: 3px; right: 3px; }
.ct-pickhint { margin: 8px 0 0; max-width: 56ch; font-size: 15px; line-height: 1.5; }

/* A game's menu (GameMenu): the settings both modes read, then Practice and
   the Exam as a block each. */
.ct-gamemenu { margin-top: 28px; }
.ct-gameboth { margin-top: 24px; }
.ct-gameboth > .ct-label { margin: 4px 0 0; }
.ct-gameblock { margin-top: 24px; padding: 20px; background: var(--ct-inset); border-radius: var(--ct-radius-control); }
.ct-gameblock + .ct-gameblock { margin-top: 14px; }
@media (max-width: 559px) { .ct-gameblock { padding: 16px; } }
.ct-settingrows { display: grid; gap: 18px; margin-top: 16px; }
.ct-bests { margin: 16px 0 0; }
.ct-gamestart { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 20px; margin-top: 12px; }
.ct-gamestart .ct-link { min-height: 44px; text-decoration: underline; text-underline-offset: 3px; }
.ct-reftable { border-collapse: collapse; font-size: 15px; line-height: 1.4; color: var(--ct-ink); }
.ct-reftable caption { text-align: left; margin-bottom: 8px; }
.ct-reftable th, .ct-reftable td {
  text-align: left; padding: 7px 22px 7px 0; font-weight: 400; vertical-align: top;
  border-bottom: 1px solid color-mix(in srgb, var(--ct-line) 45%, transparent);
}
.ct-reftable thead th { font-weight: 600; }
/* Tighter columns on a phone, so every row fits on one line at 375px. Narrower
   than that the hours still never wrap; the other columns do. */
@media (max-width: 480px) { .ct-reftable th, .ct-reftable td { padding-right: 14px; } }
.ct-reftable tr > :last-child { padding-right: 0; }
.ct-reftable td:nth-child(2) { white-space: nowrap; }
.ct-reftable td { font-family: var(--ct-font-mono); font-weight: 500; font-size: 14px; }

/* The semaphore game: the figure, one dial of eight positions for each arm, and
   the chart beside the game, or under it when there is no room. */
.ct-semgrid { display: grid; grid-template-columns: minmax(0, 1fr); gap: var(--ct-space-4); align-items: start; margin-top: 24px; }
@media (min-width: 1024px) {
  .ct-semgrid.has-chart { grid-template-columns: minmax(0, 1fr) minmax(0, 400px); }
}
.ct-semgrid > .ct-gamemenu { margin-top: 0; }
.ct-signaller { --ct-sem-ground: var(--ct-panel); display: block; width: 100%; max-width: 230px; }
.ct-semtop { display: flex; align-items: center; justify-content: space-between; gap: 16px; color: var(--ct-muted); }
.ct-semplay { display: grid; justify-items: start; gap: 16px; margin-top: 16px; }
.ct-semplay > div { max-width: 100%; }
.ct-semfigures { display: flex; flex-wrap: wrap; align-items: flex-end; gap: 16px; }
.ct-semfigures > .ct-signaller { width: 230px; }
.ct-semfigures figure { margin: 0; width: 120px; }
.ct-dials { display: flex; flex-wrap: wrap; gap: 16px 24px; }
.ct-picker > .ct-dial { display: grid; grid-template: repeat(3, 44px) / repeat(3, 44px); gap: 2px; }
.ct-dial .ct-pick { padding: 0; justify-content: center; }
.ct-semwords { display: flex; flex-wrap: wrap; gap: 4px 20px; margin: 14px 0 0; font-family: var(--ct-font-mono); font-weight: 500; font-size: 28px; color: var(--ct-heading); }
.ct-semwords .is-sent { color: var(--ct-muted); }
.ct-semwords .is-next { box-shadow: 0 3px 0 var(--ct-selected); }
.ct-semanswer { display: grid; gap: 6px; margin: 0; padding: 0; list-style: none; font-size: 15px; }
.ct-semanswer li { display: flex; align-items: center; gap: 12px; }
.ct-semanswer .ct-signaller { flex: none; width: 76px; }
.ct-semresult { margin-top: 24px; max-width: 420px; }
.ct-semresult table { width: 100%; }
.ct-semchart ul { display: grid; grid-template-columns: repeat(auto-fill, minmax(62px, 1fr)); gap: 4px; margin: 0; padding: 0; list-style: none; }
.ct-semchart li { text-align: center; line-height: 1.2; font-size: 15px; color: var(--ct-ink); }
.ct-sem-wave { animation: ct-sem-wave 700ms ease-in-out infinite alternate; }
/* The other arm the other way, so the flags open and close like scissors. */
.ct-sem-wave.is-left { animation-direction: alternate-reverse; }
@keyframes ct-sem-wave { from { transform: rotate(-20deg); } to { transform: rotate(20deg); } }
@media (prefers-reduced-motion: reduce) { .ct-sem-wave { animation: none; } }

/* The flag hoists game. A flag is drawn at its own shape, so only its width is
   set here. Flags fly on the navy instrument in both themes; in the locker and
   on the chart they sit on the inset, with the outline they are drawn with. */
.ct-flagcloth { display: block; width: 100%; height: auto; }
.ct-halyard { width: 100%; max-width: 300px; }
.ct-hoistline { display: grid; gap: 6px; width: 132px; padding-left: 8px; border-left: 3px solid #cbd5e1; }
.ct-halyards { display: flex; flex-wrap: wrap; gap: 14px; width: 100%; }
.ct-halyards > .ct-halyard { flex: 1 1 200px; }
.ct-hoistbuild { display: grid; grid-template-columns: minmax(0, 1fr); gap: 16px; width: 100%; }
/* On a phone the halyard is above the locker. It keeps the room three flags
   need, so that the locker does not move under a thumb. */
.ct-hoistbuild .ct-hoistline { width: 72px; }
.ct-hoistbuild .ct-halyard { max-width: none; min-height: 262px; }
@media (min-width: 640px) { .ct-hoistbuild .ct-hoistline { width: 132px; } .ct-hoistbuild .ct-halyard { min-height: 0; } }
@media (min-width: 640px) { .ct-hoistbuild { grid-template-columns: 210px minmax(0, 1fr); align-items: start; } }
.ct-hoistbuild .ct-ghost { width: 100%; padding: 0 12px; }
.ct-hoistbuild .ct-ghost[aria-disabled='true'], .ct-locker button[aria-disabled='true'] { cursor: default; }
.ct-hoistbuild .ct-ghost[aria-disabled='true'] { color: var(--ct-muted); }
.ct-hoistbuild .ct-ghost[aria-disabled='true']:hover { border-color: var(--ct-line); }
.ct-locker { display: grid; grid-template-columns: repeat(auto-fill, minmax(50px, 1fr)); gap: 6px; margin-top: 8px; }
.ct-locker button {
  display: grid; align-content: center; gap: 3px; min-height: 48px; padding: 5px;
  background: var(--ct-inset); color: var(--ct-ink);
  border: var(--ct-outline-width) solid transparent; border-radius: var(--ct-radius-control);
  font-family: var(--ct-font-mono); font-weight: 500; font-size: 14px; line-height: 1.1; cursor: pointer;
}
.ct-locker button:hover { border-color: var(--ct-selected); }
/* Gone from the locker: the space it leaves, not only a paler flag. */
.ct-locker button[aria-disabled='true'] { background: transparent; border: 2px dashed var(--ct-line); }
.ct-locker button[aria-disabled='true'] > svg { opacity: 0.15; }
.ct-hoisttold { display: flex; flex-wrap: wrap; gap: 10px 22px; margin: 0; padding: 0; list-style: none; font-size: 15px; }
.ct-hoisttold li { display: flex; align-items: center; gap: 10px; }
.ct-hoisttold svg { flex: none; width: 62px; }
.ct-hoisttable { display: grid; grid-template-columns: minmax(0, 1fr); gap: var(--ct-space-4); }
.ct-flagchart ul { display: grid; grid-template-columns: repeat(auto-fill, minmax(54px, 1fr)); gap: 10px 8px; margin: 0; padding: 0; list-style: none; }
.ct-flagchart li { font-size: 12.5px; line-height: 1.25; text-align: center; color: var(--ct-ink); }
.ct-flagchart li > svg { margin-bottom: 3px; }
.ct-book summary { min-height: 44px; display: list-item; padding: 10px 0; font-family: var(--ct-font-title); font-weight: 600; font-size: 18px; color: var(--ct-heading); cursor: pointer; }
.ct-book .ct-field { max-width: none; font-family: var(--ct-font-sans); font-size: 17px; }
.ct-booklist { max-height: min(60vh, 520px); overflow-y: auto; margin-top: 8px; padding: 0 12px 12px; background: var(--ct-inset); border-radius: var(--ct-radius-control); }
.ct-booklist h3 { margin: 16px 0 0; font-family: var(--ct-font-title); font-weight: 600; font-size: 16px; line-height: 1.3; color: var(--ct-heading); }
.ct-booklist h4 { margin: 10px 0 2px; font-weight: 600; font-size: 13px; color: var(--ct-muted); }
.ct-booklist dl { margin: 0; }
.ct-booklist dl > div { display: flex; gap: 12px; padding: 5px 0; font-size: 15px; line-height: 1.4; color: var(--ct-ink); }
.ct-booklist dt { flex: none; width: 38px; font-family: var(--ct-font-mono); font-weight: 500; }
.ct-booklist dd { margin: 0; min-width: 0; }
.ct-hoistresults { display: grid; gap: 14px; margin: 14px 0 0; padding-left: 22px; font-size: 15.5px; line-height: 1.5; color: var(--ct-ink); }
.ct-hoistresults li > * { display: block; }
/* The tile: the halyard alone, small enough for three flags. */
.ct-hoistpicture { width: 74px; gap: 4px; }

/* Cards (design/components/TopicCard) --------------------------------- */
/* A tile floats over the map: surface, card radius, the one shadow. The
   border is transparent at rest so the hover state does not shift layout. */
.ct-card {
  text-align: left; background: var(--ct-panel); color: var(--ct-ink);
  border: var(--ct-outline-width) solid transparent; border-radius: var(--ct-radius-card);
  box-shadow: var(--ct-shadow-card);
  padding: 18px var(--ct-space-6);
  display: flex; flex-direction: column; gap: var(--ct-space-3);
  cursor: pointer; transition: border-color 140ms ease;
  font-family: inherit;
}
/* The mastery bar is the last child of every card; pinning it to the bottom
   keeps the bars on one line across a row whose titles wrap differently. */
.ct-card > :last-child { margin-top: auto; }
.ct-card:hover { border-color: var(--ct-selected); }
.ct-card[disabled] { cursor: default; opacity: 0.72; }
.ct-card[disabled]:hover { border-color: transparent; }

/* auto-fill rather than auto-fit: a lone card keeps its width. */
.ct-cardgrid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(240px, 1fr));
  gap: var(--ct-space-3);
}
@media (min-width: 1440px) {
  .ct-cardgrid { gap: var(--ct-space-4); grid-template-columns: repeat(auto-fill, minmax(272px, 1fr)); }
}

/* Tile grids (the hub's syllabus, a section's topics). The column count is a
   divisor of the tile count, so a row is never left with a hole: tileGridClass()
   allows three columns only when the count divides by 3 and two only when it
   divides by 2 (or cannot divide by 3 either), never four. The breakpoints are
   container widths that keep every tile at least 260px wide: two columns from
   530px (2 x 260 + one 10px gap), three from 800px (3 x 260 + two gaps). */
.ct-tilegrid-host { container-type: inline-size; }
.ct-tilegrid { display: grid; grid-template-columns: minmax(0, 1fr); gap: var(--ct-space-3); }
@container (min-width: 530px) { .ct-tilegrid.ct-tiles-2 { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
@container (min-width: 800px) { .ct-tilegrid.ct-tiles-3 { grid-template-columns: repeat(3, minmax(0, 1fr)); } }
/* An odd count in two columns has one tile left over: it takes the whole row. */
@container (min-width: 530px) {
  .ct-tilegrid.ct-tiles-2:not(.ct-tiles-3) > :last-child:nth-child(odd) { grid-column: 1 / -1; }
}
/* A tile inside a panel is an inset on it, not a second panel on the map. */
.ct-card.ct-card-inset { background: var(--ct-inset); box-shadow: none; }
.ct-card-inset .ct-bar { background: var(--ct-track-inset); }

/* The welcome page's tiles, one grid to a heading. From 620px of container the
   tiles of a heading share one row in equal parts, so two or three both fill
   it. Below that they are a list: the picture left, the words right. */
.ct-gamegroup {
  margin: 22px 0 10px;
  font-family: var(--ct-font-title); font-weight: 600; font-size: 17px; line-height: 1.3; color: var(--ct-heading);
}
.ct-gamegrid { display: grid; gap: var(--ct-space-3); }
.ct-card.ct-game { flex-direction: row; align-items: center; gap: 14px; padding: 8px; }
.ct-game-text { display: grid; gap: 4px; min-width: 0; }
.ct-card.ct-game > .ct-game-text { margin-top: 0; }
.ct-game .ct-section-title { line-height: 1.25; }
.ct-game-blurb { font-size: 14.5px; line-height: 1.4; color: var(--ct-ink); }
/* Navy in both themes, like .ct-instrument, because the diagrams are drawn for
   it. The colours the simple pictures use are the night ones here to match. */
.ct-game-picture {
  --ct-ink: #f5f7fc; --ct-panel: #0f2459; --ct-brass: #fdb515; --ct-muted: #c3cfe8;
  --ct-heading: #ffffff; --ct-stbd: #7ee2a1; --ct-port: #ff9b8f;
  flex: none; display: flex; align-items: center; justify-content: center; overflow: hidden;
  width: 104px; height: 92px; padding: 6px;
  background: #0b1c48; border-radius: var(--ct-radius-control);
}
.ct-game-picture > svg { width: 100%; height: 100%; }
/* A diagram without its frame, and larger: its subject is mid-canvas. */
.ct-drillpicture { width: 100%; max-width: 170px; transform: scale(1.35); }
.ct-drillpicture > div > div { max-width: none; padding: 0; border: 0; background: none; backdrop-filter: none; }
@container (min-width: 620px) {
  .ct-gamegrid { grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); }
  /* Four in a heading are two and two until there is room for one row, so
     there is never three and one. */
  .ct-gamegrid:has(> :nth-child(4):last-child) { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .ct-card.ct-game { flex-direction: column; align-items: stretch; gap: 10px; padding: 10px; }
  .ct-game-picture { width: auto; height: 164px; padding: 10px; }
  .ct-game-text { padding: 0 6px 6px; }
}
@container (min-width: 860px) {
  .ct-gamegrid:has(> :nth-child(4):last-child) { grid-template-columns: repeat(4, minmax(0, 1fr)); }
}

/* The quizzes. A tile: title, one line, then its figures, under one another. */
.ct-card.ct-quiz { gap: 6px; padding: 16px; }
.ct-card.ct-quiz > .ct-label { padding-top: 6px; }
.ct-quizfigures { display: flex; flex-wrap: wrap; gap: 18px 36px; margin: 22px 0 0; }
.ct-quizfigures dd { margin: 0; }
.ct-quizfigure {
  margin-top: 4px; color: var(--ct-heading);
  font-family: var(--ct-font-title); font-weight: 600; font-size: 24px; line-height: 1.2;
}
.ct-quizfigures .ct-quiznote { margin-top: 4px; max-width: 28ch; font-size: 14.5px; line-height: 1.45; }
.ct-link.ct-tickall { min-height: 44px; text-decoration: underline; text-underline-offset: 3px; }
.ct-solid[aria-disabled='true'] { opacity: 0.6; cursor: default; }

/* The paper: where you are and the clock, the question, the moves, the strip. */
.ct-papertop { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 4px 20px; font-size: 15px; color: var(--ct-ink); }
.ct-clock.is-low { color: var(--ct-port); }
.ct-paperprompt { margin: 14px 0 0; max-width: 60ch; font-size: 22px; line-height: 1.35; }
.ct-papermoves { display: flex; flex-wrap: wrap; align-items: center; gap: 12px; margin-top: 24px; }
.ct-papermoves .ct-solid { margin-left: auto; }
@media (max-width: 559px) { .ct-papermoves .ct-solid { margin-left: 0; } }
.ct-ghost:disabled { opacity: 0.5; cursor: default; }
.ct-ghost:disabled:hover { border-color: var(--ct-line); }
.ct-flag { display: inline-flex; align-items: center; justify-content: center; gap: 7px; }
.ct-strip { display: flex; flex-wrap: wrap; gap: 6px; margin: 8px 0 10px; padding: 0; list-style: none; }
/* Answered has a tick, flagged a flag, and the one on screen is filled in. */
.ct-seat {
  position: relative; width: 44px; height: 44px; padding: 0;
  background: transparent; color: var(--ct-ink);
  border: var(--ct-outline-width) solid var(--ct-line); border-radius: var(--ct-radius-control);
  font-family: var(--ct-font-mono); font-weight: 500; font-size: 15px; cursor: pointer;
}
.ct-seat:hover { border-color: var(--ct-selected); }
.ct-seat[aria-current='true'] {
  background: var(--ct-selected); border-color: var(--ct-selected); color: var(--ct-on-selected);
}
.ct-seatflag { position: absolute; top: 3px; left: 3px; }

/* The result, and what was missed. */
.ct-verdict {
  margin: 10px 0 0; font-family: var(--ct-font-title); font-weight: 600;
  font-size: 56px; line-height: 1; letter-spacing: -0.01em;
}
.ct-verdict.is-pass { color: var(--ct-stbd); }
.ct-verdict.is-short { color: var(--ct-port); }
.ct-topicscores { margin: 10px 0 0; padding: 0; max-width: 640px; list-style: none; font-size: 16px; color: var(--ct-ink); }
.ct-topicscores li {
  display: grid; grid-template-columns: minmax(0, 1fr) 74px 190px; align-items: center; gap: 0 18px; min-height: 44px;
  border-bottom: 1px solid color-mix(in srgb, var(--ct-line) 45%, transparent);
}
.ct-topicscores .ct-inline-link { min-height: 44px; text-align: left; }
/* On a phone the drill goes under its topic. */
@media (max-width: 559px) {
  .ct-topicscores li { grid-template-columns: minmax(0, 1fr) 74px; }
  .ct-topicscores .ct-inline-link { grid-column: 1 / -1; }
}
.ct-missed { margin-top: 24px; padding-top: 24px; border-top: 1px solid color-mix(in srgb, var(--ct-line) 45%, transparent); }
.ct-missed > h3 { max-width: 60ch; line-height: 1.4; }
.ct-missed .ct-quizbody { margin-top: 16px; }
.ct-answers { margin: 0 0 16px; }
.ct-answers dd { margin: 2px 0 12px; font-size: 16px; font-weight: 600; line-height: 1.4; }
.ct-answers .is-wrong { color: var(--ct-port); }
.ct-answers .is-correct { color: var(--ct-stbd); }
.ct-missed .ct-explanation { margin-bottom: 12px; }

/* The Mastery page's intro panel: text and figures left, the shortcut right,
   stacked under the text below 720px. */
.ct-hub-intro { display: grid; grid-template-columns: minmax(0, 1fr); gap: 22px; }
.ct-hub-actions { display: flex; flex-wrap: wrap; gap: 12px; }
@media (min-width: 720px) {
  .ct-hub-intro { grid-template-columns: minmax(0, 1fr) auto; align-items: center; gap: 28px; }
  .ct-hub-actions { flex-direction: column; align-items: stretch; }
}

/* Progress (design/components/ProgressBar): 12px, or 8px on a card. */
.ct-bar {
  display: block; height: 12px; border-radius: var(--ct-radius-pill);
  background: var(--ct-track); overflow: hidden;
}
.ct-bar-thin { height: 8px; }
.ct-bar > span {
  display: block; height: 100%; border-radius: var(--ct-radius-pill); background: var(--ct-progress);
}

/* Instrument panel ---------------------------------------------------- */
/* The diagrams are drawn in white and signal colours, so the panel they sit
   on stays navy (surface-inset, night value #0b1c48) in BOTH themes. Everything inside
   it therefore uses fixed night-helm colours, not the theme's. */
.ct-instrument {
  background: #0b1c48;
  border-radius: var(--ct-radius-card);
  padding: 18px 14px;
  display: flex; flex-direction: column; align-items: center; gap: var(--ct-space-3);
}
.ct-instrument-label {
  align-self: flex-start;
  font-family: var(--ct-font-sans); font-weight: 600; font-size: 13px; color: #c3cfe8;
}
/* TEMPORARY (audit F-03): the diagrams caption in Tailwind text-slate-500,
   3.7:1 on this navy. The diagrams are not restyled yet and their files are
   left alone, so the caption colour is lifted here, to the night muted
   (about 9:1). Delete this rule in the diagrams' own session. */
.ct-instrument .text-slate-500 { color: #c3cfe8; }

/* The photo credit under a photograph. Long authors wrap. */
.ct-credit {
  margin: 0; max-width: 260px; align-self: center;
  font-family: var(--ct-font-sans); font-size: 12px; line-height: 1.5;
  text-align: center; color: #c3cfe8; overflow-wrap: anywhere;
}
.ct-credit a {
  color: #fdb515; text-decoration: underline;
  text-decoration-color: rgba(253,181,21,0.45); text-underline-offset: 2px;
}
.ct-credit a:hover { text-decoration-color: currentColor; }

/* The Describe toggle under a drawing, and the description it shows. */
.ct-describe {
  min-height: 44px; min-width: 44px; padding: 0 16px; align-self: center;
  background: transparent; border: 2px solid #8a93a8;
  border-radius: var(--ct-radius-control); color: #fdb515;
  font-family: var(--ct-font-sans); font-weight: 600; font-size: 14px;
  cursor: pointer; transition: border-color 140ms ease;
}
.ct-describe:hover { border-color: #fdb515; }
.ct-describe-text {
  margin: 0; max-width: 46ch; align-self: center;
  font-size: 14.5px; line-height: 1.55; color: #f5f7fc; text-align: left;
}

/* The credits list on the Photo credits screen, on the theme's own surface. Commons
   titles wrap anywhere rather than push the page sideways at phone width. */
.ct-creditlist {
  margin: 12px 0 0; padding: 0; list-style: none;
  font-size: 14px; line-height: 1.55; color: var(--ct-ink);
}
.ct-creditlist li {
  padding: 9px 0; border-bottom: 1px solid color-mix(in srgb, var(--ct-line) 45%, transparent);
  overflow-wrap: anywhere;
}
.ct-creditlist a {
  color: var(--ct-ink); text-decoration: underline;
  text-decoration-color: var(--ct-brass); text-underline-offset: 2px;
}
.ct-creditlist a:hover { text-decoration-color: currentColor; }
/* A link inside a paragraph that changes the route (it is a button, because
   routes are state, not URLs): reads as a link, in the text's own colour. */
.ct-inline-link {
  background: none; border: none; padding: 0; font: inherit; color: inherit; cursor: pointer;
  text-decoration: underline; text-decoration-color: var(--ct-brass);
  text-decoration-thickness: 2px; text-underline-offset: 3px;
}
.ct-inline-link:hover { text-decoration-color: currentColor; }
/* The front page's links to its own panels, each a full 44px to press. */
.ct-jumps { display: flex; flex-wrap: wrap; gap: 0 28px; margin: 10px 0 0; font-size: 17px; font-weight: 600; }
.ct-jumps a { display: inline-flex; align-items: center; min-height: 44px; }
.ct-section-title[id] { scroll-margin-top: 20px; } /* room for the focus ring */

/* Answer options (design/components/AnswerOption) --------------------- */
/* Two columns only when every option fits on one line. ScenarioCard adds
   .ct-two when every option is at most TWO_COLUMN_MAX_CHARS (24) characters,
   and the container query applies it only where a column is wide enough for
   that many: at 520px each column is 255px, which holds 24 characters of
   15.5px Source Sans beside the badge. Anything longer, or narrower, is a list. */
.ct-opts-wrap { container-type: inline-size; display: flex; flex-direction: column; gap: var(--ct-space-3); }
.ct-opts { display: grid; grid-template-columns: minmax(0, 1fr); gap: var(--ct-space-3); }
@container (min-width: 520px) {
  .ct-opts.ct-two { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); }
}
.ct-option {
  display: flex; align-items: center; gap: 12px; width: 100%; min-height: 56px;
  padding: 10px 14px; text-align: left;
  background: var(--ct-panel); color: var(--ct-ink);
  border: var(--ct-outline-width) solid var(--ct-line); border-radius: var(--ct-radius-control);
  font-family: var(--ct-font-sans); font-weight: 500; font-size: 15.5px; line-height: 1.3;
  cursor: pointer; transition: border-color 140ms ease, background-color 140ms ease;
}
.ct-option:hover:not([aria-disabled='true']) { border-color: var(--ct-selected); }
.ct-option.is-picked {
  border-color: var(--ct-selected);
  background: color-mix(in srgb, var(--ct-selected) 12%, var(--ct-panel));
}
.ct-option.is-correct {
  border-color: var(--ct-stbd);
  background: color-mix(in srgb, var(--ct-stbd) 12%, var(--ct-panel));
}
.ct-option.is-wrong {
  border-color: var(--ct-port);
  background: color-mix(in srgb, var(--ct-port) 10%, var(--ct-panel));
}
/* Answered options stay focusable (aria-disabled, not disabled) so focus is
   never dropped to the page; they just stop looking clickable. */
.ct-option[aria-disabled='true'] { cursor: default; }
/* The soft keycap letter. aria-hidden: it is position, not content. */
.ct-key {
  flex: none; display: grid; place-items: center; width: 30px; height: 30px;
  border-radius: var(--ct-radius-badge);
  background: color-mix(in srgb, var(--ct-line) 45%, var(--ct-panel)); color: var(--ct-ink);
  font-family: var(--ct-font-title); font-weight: 600; font-size: 13px;
}
.ct-option.is-picked .ct-key { background: var(--ct-selected); color: var(--ct-on-selected); }
.ct-option.is-correct .ct-key { background: var(--ct-stbd); color: var(--ct-panel); }
.ct-option.is-wrong .ct-key { background: var(--ct-port); color: var(--ct-panel); }
.ct-mark {
  display: inline-flex; align-items: center; gap: 5px; flex: none;
  font-family: var(--ct-font-sans); font-weight: 600; font-size: 13px;
}
.ct-option.is-correct .ct-mark { color: var(--ct-stbd); }
.ct-option.is-wrong .ct-mark { color: var(--ct-port); }

/* Feedback (design/components/Feedback) ------------------------------- */
/* The tint is 10%, not the bundle's 13%: at 13% the Day green heading falls
   to 4.48:1 on it. */
.ct-feedbackbox {
  border-radius: var(--ct-radius-control); padding: var(--ct-space-5);
  border: var(--ct-outline-width) solid color-mix(in srgb, var(--tone) 45%, transparent);
  background: color-mix(in srgb, var(--tone) 10%, var(--ct-panel));
  color: var(--ct-ink);
  display: flex; flex-direction: column; align-items: flex-start; gap: var(--ct-space-3);
}
.ct-feedbackbox.is-correct { --tone: var(--ct-stbd); }
.ct-feedbackbox.is-wrong { --tone: var(--ct-port); }
.ct-feedback {
  margin: 0; font-family: var(--ct-font-title); font-weight: 600;
  font-size: 19px; line-height: 1.2; color: var(--tone);
}

/* Focus ---------------------------------------------------------------- */
/* One ring for everything a keyboard reaches: 3px solid focus colour (gold at
   night, navy by day), 2px offset. :focus-visible, so a mouse click draws no
   ring - Chrome does draw it when focus is moved by script after a key press,
   which is the case the headings need it for. */
.ct-option:focus-visible, .ct-solid:focus-visible, .ct-ghost:focus-visible,
.ct-link:focus-visible, .ct-icon:focus-visible, .ct-toggle:focus-visible, .ct-switch button:focus-visible,
.ct-locker button:focus-visible, .ct-booklist:focus-visible, .ct-book summary:focus-visible,
.ct-field:focus-visible, .ct-pick:has(:focus-visible), .ct-seat:focus-visible,
.ct-card:focus-visible, .ct-crumb:focus-visible, .ct-creditlist a:focus-visible, .ct-inline-link:focus-visible,
.ct-root header button:focus-visible, .ct-root [tabindex='-1']:focus-visible {
  outline: 3px solid var(--ct-focus); outline-offset: 2px;
}
.ct-root [tabindex='-1']:focus-visible { border-radius: 2px; }
/* On the navy instrument the focus colour is fixed gold in both themes. */
.ct-instrument .ct-describe:focus-visible, .ct-credit a:focus-visible {
  outline: 3px solid #fdb515; outline-offset: 2px;
}

/* Quiz body: the visual panel sits beside the options once there is room. */
.ct-quizbody {
  display: grid; grid-template-columns: 1fr; gap: 22px;
  margin-top: 22px; align-items: start; max-width: 1000px;
}
@media (min-width: 720px) {
  .ct-quizbody.ct-has-visual { grid-template-columns: 260px minmax(0, 1fr); }
}
@media (min-width: 1440px) {
  .ct-quizbody.ct-has-visual { grid-template-columns: 320px minmax(0, 1fr); }
}

/* Night lights: the scene, with the options beside it once there is room and
   the answer under both. The scene and the diagram are night in either theme. */
.ct-lights { display: grid; grid-template-columns: minmax(0, 1fr); gap: 18px; margin-top: 18px; align-items: start; }
.ct-lights > .ct-instrument { padding: 10px; }
.ct-scene { display: block; width: 100%; border-radius: var(--ct-radius-control); background: #050b1c; }
@media (min-width: 1024px) {
  .ct-lights { grid-template-columns: minmax(0, 1.45fr) minmax(0, 1fr); gap: 22px; }
  .ct-lightsafter { grid-column: 1 / -1; }
}
.ct-lightsafter { display: grid; justify-items: start; gap: var(--ct-space-3); }
.ct-lightsafter > .ct-feedbackbox { width: 100%; }
/* 120 flashes a minute, as Rule 21(f) defines a flashing light. */
.ct-flashing { animation: ct-flash 500ms step-end infinite; }
@keyframes ct-flash { 0% { opacity: 1; } 50% { opacity: 0.08; } }
.ct-lightspips { display: flex; gap: 4px; margin: 14px 0 0; }
.ct-lightspips span { flex: 1; height: 6px; border-radius: var(--ct-radius-pill); background: var(--ct-track); }
.ct-lightspips .is-done { background: var(--ct-progress); }
.ct-lightspips .is-here { background: var(--ct-heading); }
.ct-lightsplan {
  width: 100%; display: grid; grid-template-columns: minmax(0, 1fr); gap: 14px; align-items: start;
  padding: 14px; border-radius: var(--ct-radius-control); background: #0b1c48; color: #f5f7fc; font-size: 15px;
}
@media (min-width: 560px) { .ct-lightsplan { grid-template-columns: 190px minmax(0, 1fr); } }
.ct-lightsplan > svg { display: block; width: 100%; max-width: 190px; border-radius: var(--ct-radius-control); background: #050b1c; }
.ct-lightsplan p { margin: 0 0 6px; color: #c3cfe8; }
.ct-lightsplan ul { list-style: none; margin: 0; padding: 0; }
.ct-lightsplan li { display: flex; gap: 9px; align-items: center; padding: 5px 0; border-bottom: 1px solid #2b4078; }
.ct-lightsplan i { width: 11px; height: 11px; border-radius: 50%; flex: none; }
.ct-lightsplan li > :last-child { margin-left: auto; white-space: nowrap; color: #c3cfe8; }
.ct-lightsmissed { list-style: none; margin: 8px 0 0; padding: 0; }
.ct-lightsmissed li { display: grid; gap: 2px; padding: 9px 0; border-bottom: 1px solid color-mix(in srgb, var(--ct-line) 45%, transparent); }

/* Compass body: the rose leads and takes the wider column. */
.ct-rosebody {
  display: grid; grid-template-columns: 1fr; gap: 22px;
  align-items: start; max-width: 1000px;
}
@media (min-width: 720px) {
  .ct-rosebody { grid-template-columns: minmax(0, 1fr) minmax(0, 320px); }
}
/* The rose is drawn first; the panel holding the prompt is first in the
   document, so the prompt is read and tabbed before the 32 points. */
.ct-rosebody > .ct-instrument { order: -1; }
/* A turned rose is a turned square, and its empty corners reach past a phone's
   edge. Clipped at the panel, they do not make the page scroll sideways. */
.ct-rosebody > .ct-instrument { overflow-x: clip; }

/* The trail ------------------------------------------------------------ */
/* It sits on the map, not a surface, so it is ink rather than muted: Day muted
   over the map's darkest tone would fall under 4.5:1. */
.ct-trail {
  display: flex; flex-wrap: wrap; align-items: center; gap: var(--ct-space-2);
  padding: 12px 0 0;
  font-family: var(--ct-font-sans); font-weight: 500; font-size: 14px;
}
.ct-crumb {
  display: inline-flex; align-items: center; flex: none; white-space: nowrap;
  background: transparent; border: none; padding: 0;
  font: inherit; color: var(--ct-ink); cursor: pointer;
  text-decoration: underline; text-decoration-color: transparent; text-underline-offset: 3px;
  transition: text-decoration-color 140ms ease;
}
.ct-crumb:hover { text-decoration-color: currentColor; }
.ct-crumb-sep { color: var(--ct-ink); opacity: 0.6; }
.ct-crumb-here { color: var(--ct-heading); font-weight: 600; }

.ct-fade { animation: ctFade 260ms ease-out; }
@keyframes ctFade {
  from { opacity: 0; transform: translateY(6px); }
  to { opacity: 1; transform: none; }
}
@media (prefers-reduced-motion: reduce) {
  .ct-fade { animation: none; }
  .ct-solid, .ct-ghost, .ct-icon, .ct-link, .ct-toggle, .ct-card, .ct-option, .ct-describe { transition: none; }
}
`;

// The class for a tile grid of `count` tiles: see .ct-tilegrid above. Three
// columns only for a count divisible by 3, two for one divisible by 2 (or by
// neither, where no column count above one fills every row), never four.
export function tileGridClass(count: number): string {
  const three = count % 3 === 0;
  const two = count % 2 === 0 || !three;
  return `ct-tilegrid${three ? ' ct-tiles-3' : ''}${two ? ' ct-tiles-2' : ''}`;
}

// One step of the trail. A step with an `onClick` is somewhere you can go
// back to; the last step is where you are, and never carries one.
export interface TrailStep {
  label: string;
  onClick?: () => void;
}

interface ChartFrameProps {
  theme: ThemeName;
  onGoHome: () => void;
  onGoSettings: () => void;
  onGoAbout?: () => void;
  onGoMastery?: () => void;
  // Which top-bar destination is the screen currently showing, so that button
  // marks itself rather than the trail being the only clue.
  current?: 'mastery' | 'about' | 'settings';
  // Everything below the welcome page. Empty means that page itself, which has
  // no trail: there is nowhere above it to go back to.
  trail?: TrailStep[];
  children: React.ReactNode;
}

export const ChartFrame: React.FC<ChartFrameProps> = ({
  theme,
  onGoHome,
  onGoSettings,
  onGoAbout,
  onGoMastery,
  current,
  trail = [],
  children,
}) => {
  // The theme tokens ride on the root as inline custom properties, which is
  // what lets the stylesheet above stay theme-agnostic.
  const vars = { ...THEMES[theme], ...STATIC_VARS } as React.CSSProperties;

  // The welcome page is always the first step, and the named way back to it.
  const steps: TrailStep[] = [{ label: 'Fathom', onClick: onGoHome }, ...trail];

  return (
    <div style={vars}>
      <style>{CSS}</style>
      <div className="ct-root">
        <ChartBackground theme={theme} />
        <div className="ct-sheet">
          <header
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 16,
              padding: '26px 0 16px',
            }}
          >
            {/* Named from its content - the wordmark's "Fathom" and the line
                under it - so the name holds every word a sighted user sees,
                and "click Fathom" works for voice control (audit F-11). The
                title is the description, not the name. */}
            <button
              onClick={onGoHome}
              title="Go to the welcome page"
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'flex-start',
                gap: 4,
                background: 'transparent',
                border: 'none',
                padding: 0,
                cursor: 'pointer',
                textAlign: 'left',
                borderRadius: 4,
              }}
            >
              <Wordmark height={34} />
              <span className="ct-label" style={{ color: 'var(--ct-ink)', paddingLeft: 2 }}>
                COLREGs &amp; Seamanship
              </span>
            </button>

            <div className="ct-topbar">
              {onGoMastery && (
                <button
                  className="ct-icon"
                  onClick={onGoMastery}
                  title="Mastery"
                  aria-label="Mastery"
                  aria-current={current === 'mastery' ? 'page' : undefined}
                >
                  <Gauge size={15} strokeWidth={1.7} aria-hidden="true" />
                  <span>Mastery</span>
                </button>
              )}

              {onGoAbout && (
                <button
                  className="ct-icon"
                  onClick={onGoAbout}
                  title="About Fathom"
                  aria-label="About Fathom"
                  aria-current={current === 'about' ? 'page' : undefined}
                >
                  <Info size={15} strokeWidth={1.7} aria-hidden="true" />
                  <span>About</span>
                </button>
              )}

              <button
                className="ct-icon"
                onClick={onGoSettings}
                title="Settings"
                aria-label="Settings"
                aria-current={current === 'settings' ? 'page' : undefined}
              >
                <Settings size={15} strokeWidth={1.7} aria-hidden="true" />
                <span>Settings</span>
              </button>

              {/* The form does not exist yet. Rather than ship a button that
                  lands on a dead link, it reads as unavailable until
                  FEEDBACK_FORM_URL in lib/links stops being the placeholder -
                  which is the same one-line change either way. */}
              {feedbackReady() ? (
                <a
                  className="ct-icon"
                  href={FEEDBACK_FORM_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  title="Send feedback"
                  aria-label="Send feedback (opens in a new tab)"
                >
                  <MessageSquare size={15} strokeWidth={1.7} aria-hidden="true" />
                  <span>Feedback</span>
                </a>
              ) : (
                <span
                  className="ct-icon"
                  data-disabled="true"
                  title="Feedback form coming soon"
                  aria-disabled="true"
                >
                  <MessageSquare size={15} strokeWidth={1.7} aria-hidden="true" />
                  <span>Feedback</span>
                </span>
              )}
            </div>
          </header>

          <div className="ct-rule" />

          {trail.length > 0 && (
            <nav className="ct-trail" aria-label="Breadcrumb">
              {steps.map((step, i) => (
                <React.Fragment key={`${step.label}-${i}`}>
                  {i > 0 && (
                    <span className="ct-crumb-sep" aria-hidden="true">
                      /
                    </span>
                  )}
                  {step.onClick ? (
                    <button className="ct-crumb" onClick={step.onClick}>
                      {/* A real arrow glyph rather than the literal "←"
                          character, for the same reason the settings gear is an
                          icon: it renders the same on every platform. */}
                      {i === 0 && (
                        <ArrowLeft
                          size={12}
                          strokeWidth={2}
                          aria-hidden="true"
                          style={{ verticalAlign: '-2px', marginRight: 5 }}
                        />
                      )}
                      {step.label}
                    </button>
                  ) : (
                    <span className="ct-crumb-here" aria-current="page">
                      {step.label}
                    </span>
                  )}
                </React.Fragment>
              ))}
            </nav>
          )}

          {/* The one main landmark (audit F-04). Every screen renders in here,
              the save notice included, so none may add its own. */}
          <main>{children}</main>
        </div>
      </div>
    </div>
  );
};
