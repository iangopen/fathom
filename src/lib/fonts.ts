// Attaches the webfonts the site is set in, at runtime, because index.html is
// finalized and cannot carry the <link> tags itself. Same shape as
// installFavicon() in ./favicon and installManifest() in ./manifest.
//
// Four families, all from Google Fonts (already allowed by the CSP), in the
// roles design/README.md gives them - see DISPLAY / SANS / SERIF / MONO in
// ./theme:
//   Inter Tight 600              - screen titles, prompts, section and feedback titles
//   Source Sans 3 400-700        - body, answers, buttons and labels
//   Source Serif 4 400           - answer explanations
//   Source Code Pro 500          - rule citations and counters
//
// Only the weights the design uses are requested. The FATHOM wordmark is an
// inline SVG, so it needs no font at all.
//
// Every consumer declares a full fallback stack, so a blocked or slow font
// service degrades to system faces rather than leaving the site unstyled.

const PRECONNECTS: ReadonlyArray<{ href: string; crossOrigin?: string }> = [
  { href: 'https://fonts.googleapis.com' },
  { href: 'https://fonts.gstatic.com', crossOrigin: 'anonymous' },
];

const STYLESHEET =
  'https://fonts.googleapis.com/css2' +
  '?family=Inter+Tight:wght@600' +
  '&family=Source+Sans+3:wght@400;500;600;700' +
  '&family=Source+Serif+4:wght@400' +
  '&family=Source+Code+Pro:wght@500' +
  '&display=swap';

// Marks what this module injected, so a second call is a no-op rather than
// stacking duplicate links (StrictMode double-invokes effects in dev).
const MARKER = 'data-fathom-fonts';

export function installFonts(): void {
  try {
    if (typeof document === 'undefined') return;
    if (document.head.querySelector(`[${MARKER}]`)) return;

    for (const { href, crossOrigin } of PRECONNECTS) {
      const link = document.createElement('link');
      link.rel = 'preconnect';
      link.href = href;
      if (crossOrigin) link.crossOrigin = crossOrigin;
      link.setAttribute(MARKER, '');
      document.head.appendChild(link);
    }

    const sheet = document.createElement('link');
    sheet.rel = 'stylesheet';
    sheet.href = STYLESHEET;
    sheet.setAttribute(MARKER, '');
    document.head.appendChild(sheet);
  } catch {
    // Fonts are cosmetic - never let them stop the app from mounting.
  }
}
