// The two lighting states, from the design system in design/tokens.json:
// Night helm (dark, the default) and Day (light). Islander navy and Berkeley
// gold are the two brand colours in both.
//
// Both are expressed as CSS custom properties rather than Tailwind classes,
// because they switch with the theme at runtime and the palette was never put
// in a Tailwind config. ChartFrame spreads the active palette, plus
// STATIC_VARS, on its root, and every screen reads the variables.
//
// The --ct-* names predate the design system. Where a token maps onto an old
// name the old name stayed (so --ct-bg is `page`, --ct-line is `outline`); a
// new name was added only where nothing fitted. The full map is in CLAUDE.md
// under "Design system".

export type ThemeName = 'light' | 'dark';

export type ThemeVars = Record<string, string>;

const NAVY = '#152f70';
const GOLD = '#fdb515';
const GOLD_DEEP = '#b07a00';

export const THEMES: Record<ThemeName, ThemeVars> = {
  dark: {
    '--ct-navy': NAVY,
    '--ct-gold': GOLD,
    '--ct-bg': '#0a1736', // page
    // surface: a darker navy than the brand colour, so Islander navy is
    // reserved for the masthead buttons and the app icon. surface-inset is
    // darker again, so the instrument and figure boxes separate from a panel.
    '--ct-panel': '#0f2459', // surface
    '--ct-inset': '#0b1c48', // surface-inset
    '--ct-ink': '#f5f7fc', // ink
    '--ct-heading': '#ffffff', // heading
    '--ct-muted': '#c3cfe8', // muted
    '--ct-line': '#8a93a8', // outline
    '--ct-selected': GOLD,
    '--ct-on-selected': NAVY,
    '--ct-button': GOLD,
    '--ct-on-button': NAVY,
    '--ct-focus': GOLD,
    '--ct-track': '#0c1d4a',
    // The empty bar on a tile drawn as an inset (the hub syllabus): the
    // track above is 1.01:1 on the night inset and would vanish.
    '--ct-track-inset': '#22376e',
    '--ct-progress': GOLD,
    '--ct-quiz-ready': '#8fb4ff',
    '--ct-stbd': '#7ee2a1', // correct
    '--ct-port': '#ff9b8f', // wrong
    // chart-line: drawn accents only (the grid, the rose, the wordmark wheel,
    // chevrons). Never text - gold is 1.8:1 on white, so Day uses gold-deep.
    '--ct-brass': GOLD,
    '--ct-wordmark': '#f5f7fc', // the word in fathom-wordmark-on-dark.svg
    // The masthead About / Settings / Feedback buttons: Islander navy with
    // white text and icons in both themes; the unavailable one is muted.
    '--ct-masthead-button': NAVY,
    '--ct-on-masthead-button': '#ffffff',
    '--ct-on-masthead-button-muted': '#c3cfe8',
    '--ct-map-shadow': '#030918',
    '--ct-map-light': '#2a4787',
    '--ct-map-filter': '#071330',
  },
  light: {
    '--ct-navy': NAVY,
    '--ct-gold': GOLD,
    '--ct-bg': '#eef2fa',
    '--ct-panel': '#ffffff',
    '--ct-inset': '#eef2fa',
    '--ct-ink': '#0f1f47',
    '--ct-heading': NAVY,
    '--ct-muted': '#4a5880',
    '--ct-line': '#8a93a8',
    '--ct-selected': NAVY,
    '--ct-on-selected': '#ffffff',
    '--ct-button': GOLD,
    '--ct-on-button': NAVY,
    '--ct-focus': NAVY,
    '--ct-track': '#e3e8f3',
    '--ct-track-inset': '#e3e8f3',
    '--ct-progress': GOLD_DEEP,
    '--ct-quiz-ready': '#2f5bd3',
    '--ct-stbd': '#1d7a45',
    '--ct-port': '#b3261e',
    '--ct-brass': GOLD_DEEP,
    '--ct-wordmark': NAVY, // the word in fathom-wordmark-on-light.svg
    '--ct-masthead-button': NAVY,
    '--ct-on-masthead-button': '#ffffff',
    '--ct-on-masthead-button-muted': '#c3cfe8',
    '--ct-map-shadow': '#9fb2d6',
    '--ct-map-light': '#f3f6fc',
    '--ct-map-filter': NAVY,
  },
};

// The name of the lighting you are IN, as tokens.json names the two themes.
// A settings row reads as its current value.
export function themeName(theme: ThemeName): string {
  return theme === 'dark' ? 'Night helm' : 'Day';
}

// Typefaces, by role (design/README.md, "Type"). Every stack ends in system
// faces so a blocked or slow font service degrades rather than breaks.
//   DISPLAY - Inter Tight 600: screen titles, prompts, section and feedback titles
//   SANS    - Source Sans 3: body, answers, buttons, labels
//   SERIF   - Source Serif 4: answer explanations
//   MONO    - Source Code Pro 500: rule citations and counters
// The wordmark is an SVG (components/Wordmark.tsx), never live text.
export const DISPLAY = "'Inter Tight', system-ui, -apple-system, 'Segoe UI', sans-serif";
export const SANS = "'Source Sans 3', system-ui, -apple-system, 'Segoe UI', sans-serif";
export const SERIF = "'Source Serif 4', Georgia, 'Times New Roman', serif";
export const MONO = "'Source Code Pro', ui-monospace, SFMono-Regular, Menlo, monospace";

// The tokens that do not change with the theme: radii, spacing, the one
// shadow, the outline width, the background opacities and the families.
export const STATIC_VARS: ThemeVars = {
  '--ct-radius-badge': '5px',
  '--ct-radius-control': '8px',
  '--ct-radius-card': '11px',
  '--ct-radius-pill': '999px',
  '--ct-space-1': '4px',
  '--ct-space-2': '8px',
  '--ct-space-3': '10px',
  '--ct-space-4': '14px',
  '--ct-space-5': '16px',
  '--ct-space-6': '20px',
  '--ct-space-7': '28px',
  '--ct-outline-width': '2px',
  '--ct-shadow-card': '0 18px 40px -18px rgba(0,0,0,0.45)',
  '--ct-map-strength': '0.85',
  '--ct-chart-lines': '0.4',
  '--ct-map-filter-strength': '0.2',
  '--ct-font-title': DISPLAY,
  '--ct-font-sans': SANS,
  '--ct-font-serif': SERIF,
  '--ct-font-mono': MONO,
};
