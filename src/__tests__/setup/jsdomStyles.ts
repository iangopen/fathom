// Empties the style sheets jsdom leaves behind.
//
// ChartFrame renders one <style>. When it is taken away, jsdom (29.1.1) keeps
// its sheet in document.styleSheets, so a file that renders the app a hundred
// times has a hundred copies, and every computed style reads all of them. That
// made axe on the last test of gameSettings ten times slower than on its own,
// and it ran out of time in CI (2026-12-24).
//
// Setup hooks run after the file's own afterEach, so what is still on the page
// here belongs to a test that keeps it, and is left alone.
import { afterEach } from 'vitest';

if (typeof document !== 'undefined') {
  afterEach(() => {
    for (const sheet of document.styleSheets) {
      if (sheet.ownerNode?.isConnected) continue;
      while (sheet.cssRules.length > 0) sheet.deleteRule(sheet.cssRules.length - 1);
    }
  });
}
