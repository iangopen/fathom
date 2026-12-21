import React from 'react';
import { describe, it, expect } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import App from '../App';
import { Hub } from '../components/Hub';
import { ChartFrame, tileGridClass } from '../components/ChartFrame';
import { CreditsScreen } from '../components/CreditsScreen';
import { GAMES } from '../lib/games';
import { IMAGE_CREDITS } from '../lib/imageCredits';
import { SECTION_ORDER } from '../lib/syllabus';
import { readProgress } from '../lib/progress';
import { CategoryDetail } from '../components/CategoryDetail';
import { AboutScreen } from '../components/AboutScreen';
import { SectionScreen } from '../components/SectionScreen';
import { categoryById, sectionByName, sections } from '../lib/syllabus';
import ColregsDrill from '../drills/colregs';
import CompassDrill from '../drills/compass';
import { fitsTwoColumns, TWO_COLUMN_MAX_CHARS } from '../drills/colregs/components/ScenarioCard';

// A shallow guard, not a UI test: it renders the real tree once and asserts
// the frame and the four syllabus sections are actually on the page. It caught
// nothing more than "it mounts", which is exactly what it is for - there is no
// DOM test runner in this project, so without it a broken import or a bad hook
// only shows up in the browser.

describe('app shell renders', () => {
  it('mounts the chart frame and the welcome page', () => {
    const html = renderToStaticMarkup(<App />);
    expect(html).toContain('ct-root');
    // The wordmark is an SVG now; its accessible name is its <title>.
    expect(html).toContain('<title');
    expect(html).toMatch(/<title[^>]*>Fathom<\/title>/);
    // The first screen is the welcome page: every game, not the syllabus. The
    // sections are held to the Mastery page by the next test and by
    // welcome.test.tsx, which reaches it from here.
    expect(html).toContain('Welcome to Fathom');
    for (const game of GAMES) {
      expect(html).toContain(game.title);
      expect(html).toContain(game.description);
    }
    expect(html).not.toContain('The syllabus');
  });

  it('draws a card for every syllabus SECTION, not every category', () => {
    const html = renderToStaticMarkup(
      <ChartFrame
        theme="dark"
        onGoHome={() => undefined}
        onGoSettings={() => undefined}
      >
        <Hub
          progress={readProgress()}
          onOpenSection={() => undefined}
          onOpenDrill={() => undefined}
        />
      </ChartFrame>
    );
    // The dark palette's tokens must reach the root, or every screen inside
    // renders on an unstyled ground.
    expect(html).toContain('--ct-bg:#0a1736');

    // The hub is a welcome screen now: one card per section, and the count
    // read from the syllabus rather than written into the page.
    expect(html).toContain('The syllabus');
    expect(html).toContain(`${sections().length} sections`);
    for (const section of SECTION_ORDER) {
      expect(html).toContain(section);
    }

    // Category names appear only inside a section card's summary line, never
    // as cards of their own - the mastery bar is what a card carries, so
    // counting those is how we tell one kind of card from the other.
    const bars = html.match(/aria-label="Mastery /g) ?? [];
    expect(bars).toHaveLength(sections().length);
  });

  // The stencil FATHOM is retired. The wordmark is the design system's logo
  // (design/assets/fathom-wordmark-on-*.svg) drawn inline, so it follows the
  // theme, and no retired face may come back with it.
  it('pins the SVG wordmark in the masthead, named by its visible word', () => {
    const html = renderToStaticMarkup(
      <ChartFrame theme="dark" onGoHome={() => undefined} onGoSettings={() => undefined}>
        <div />
      </ChartFrame>
    );
    const masthead = html.slice(html.indexOf('<header'), html.indexOf('</header>'));
    const home = masthead.slice(masthead.indexOf('<button'), masthead.indexOf('</button>'));

    // An <svg role="img"> titled "Fathom", inside the button that goes home.
    expect(home).toMatch(/<svg[^>]*class="ct-wordmark"[^>]*role="img"/);
    const labelledBy = home.match(/<svg[^>]*aria-labelledby="([^"]+)"/)?.[1];
    expect(labelledBy).toBeTruthy();
    expect(home).toContain(`<title id="${labelledBy}">Fathom</title>`);
    // Wheel cut-away mask, theme-coloured fills, no live-text wordmark.
    expect(home).toMatch(/<mask id="fathom-wm-cut-[A-Za-z0-9_-]+"/);
    expect(home).toContain('fill="var(--ct-wordmark)"');
    expect(home).not.toContain('FATHOM');

    // F-11: the button has no aria-label of its own, so its name is computed
    // from what it shows - "Fathom" and the line under it.
    expect(home.slice(0, home.indexOf('>'))).not.toContain('aria-label');

    for (const retired of ['Big Shoulders', 'Fraunces', 'IBM Plex', 'ct-stencil']) {
      expect(html).not.toContain(retired);
    }
  });

  it('gives each wordmark its own mask id, so two on a page cannot clash', () => {
    const html = renderToStaticMarkup(
      <>
        <ChartFrame theme="dark" onGoHome={() => undefined} onGoSettings={() => undefined}>
          <div />
        </ChartFrame>
        <ChartFrame theme="light" onGoHome={() => undefined} onGoSettings={() => undefined}>
          <div />
        </ChartFrame>
      </>
    );
    const ids = [...html.matchAll(/<mask id="(fathom-wm-cut-[^"]+)"/g)].map((m) => m[1]);
    expect(ids).toHaveLength(2);
    expect(new Set(ids).size).toBe(2);
    for (const id of ids) expect(html).toContain(`mask="url(#${id})"`);
  });

  it('draws the chart background behind everything, with no data: URI', () => {
    const html = renderToStaticMarkup(
      <ChartFrame theme="light" onGoHome={() => undefined} onGoSettings={() => undefined}>
        <div />
      </ChartFrame>
    );
    // Hidden from assistive tech, and first inside the root.
    expect(html).toMatch(/<div class="ct-root"><div class="ct-chart" aria-hidden="true">/);
    // The CSP's img-src is 'self': a data: URI anywhere would be blocked.
    expect(html).not.toContain('data:');
    // The map is a file, decoded off the main path; 71 meridians and 35
    // parallels make the 5-degree grid.
    expect(html).toMatch(/<image[^>]*href="[^"]*world-grey[^"]*\.webp"/);
    expect(html).toContain('decoding="async"');
    expect(html.match(/<line x1="\d+" y1="0" x2="\d+" y2="180"/g) ?? []).toHaveLength(71);
    expect(html.match(/<line x1="0" y1="\d+" x2="360"/g) ?? []).toHaveLength(35);
    // The grid (and only the grid) is masked clear around the rose, by an
    // inline SVG mask with a radial fade, not an image.
    const mask = html.match(/<mask id="(fathom-rose-water-[A-Za-z0-9_-]+)"/);
    expect(mask).not.toBeNull();
    expect(html).toContain(`<g mask="url(#${mask![1]})">`);
    expect(html).toMatch(/<radialGradient id="fathom-rose-fade-[A-Za-z0-9_-]+">/);
    expect(html).not.toMatch(/<image[^>]*mask=/);
  });
});

describe('answers go in two columns only when every option fits on one line', () => {
  it('is two-up only when every option is within the character limit', () => {
    const at = 'x'.repeat(TWO_COLUMN_MAX_CHARS);
    const over = 'x'.repeat(TWO_COLUMN_MAX_CHARS + 1);
    expect(fitsTwoColumns(['Port', 'Starboard', 'Ahead', 'Astern'])).toBe(true);
    expect(fitsTwoColumns([at, 'Short'])).toBe(true);
    // One long option keeps the whole set a list.
    expect(fitsTwoColumns(['Short', over, 'Short'])).toBe(false);
    expect(fitsTwoColumns(['Only one'])).toBe(false);
  });
});

describe('a section screen lists that section and only that section', () => {
  const rules = sectionByName('Rules of the road')!;

  it('draws a card for every category in the section', () => {
    const html = renderToStaticMarkup(
      <SectionScreen
        section={rules}
        progress={readProgress()}
        onOpenCategory={() => undefined}
      />
    );
    for (const cat of rules.categories) {
      expect(html).toContain(cat.name);
    }
    // And nothing from a different section.
    expect(html).not.toContain('Buoyage / IALA marks');
  });

  it('names the section and says how much of it is drillable', () => {
    const html = renderToStaticMarkup(
      <SectionScreen
        section={rules}
        progress={readProgress()}
        onOpenCategory={() => undefined}
      />
    );
    expect(html).toContain('Rules of the road');
    expect(html).toContain('topics');
    expect(html).toContain('drillable');
  });
});

describe('the about screen', () => {
  it('lists the syllabus sections rather than a written-out copy of them', () => {
    const html = renderToStaticMarkup(<AboutScreen onOpenCredits={() => undefined} />);
    expect(html).toContain('About Fathom');
    expect(html).toContain(`${sections().length} sections`);
    for (const section of SECTION_ORDER) {
      expect(html).toContain(section);
    }
    expect(html).toContain('33 CFR');
  });
});

describe('the photo credits have their own screen', () => {
  it('About links to it and no longer carries the list', () => {
    const html = renderToStaticMarkup(<AboutScreen onOpenCredits={() => undefined} />);
    expect(html).toContain('See the full photo credits');
    expect(html).not.toContain('ct-creditlist');
    expect(html).not.toContain('id="credits"');
  });

  it('lists every photo, with its title and licence, under a focusable heading', () => {
    const html = renderToStaticMarkup(<CreditsScreen />);
    expect(html).toMatch(/<h1 class="ct-title" tabindex="-1">Photo credits<\/h1>/);
    expect(html.match(/<li>/g) ?? []).toHaveLength(Object.keys(IMAGE_CREDITS).length);
    for (const c of Object.values(IMAGE_CREDITS)) {
      expect(html).toContain(c.licenseUrl);
    }
  });
});

describe('the hub', () => {
  it('has no streak figure, and puts the syllabus heading in the panel with its tiles', () => {
    const html = renderToStaticMarkup(
      <Hub progress={readProgress()} onOpenSection={() => undefined} onOpenDrill={() => undefined} />
    );
    expect(html).not.toMatch(/streak/i);
    const panels = html.split('<section class="ct-panel');
    expect(panels).toHaveLength(3);
    expect(panels[1]).not.toContain('The syllabus');
    expect(panels[1]).toContain('All rules of the road');
    expect(panels[2]).toContain('The syllabus');
    expect(panels[2].match(/class="ct-card ct-card-inset"/g) ?? []).toHaveLength(sections().length);
  });

  it('only allows column counts that fill every row, never four', () => {
    expect(tileGridClass(6)).toBe('ct-tilegrid ct-tiles-3 ct-tiles-2');
    expect(tileGridClass(4)).toBe('ct-tilegrid ct-tiles-2');
    expect(tileGridClass(2)).toBe('ct-tilegrid ct-tiles-2');
    expect(tileGridClass(3)).toBe('ct-tilegrid ct-tiles-3');
    expect(tileGridClass(9)).toBe('ct-tilegrid ct-tiles-3');
    for (let n = 1; n <= 24; n++) {
      const cls = tileGridClass(n);
      if (cls.includes('ct-tiles-3')) expect(n % 3).toBe(0);
      if (cls.includes('ct-tiles-2') && n % 2 !== 0) expect(n % 3).not.toBe(0);
      expect(cls).not.toContain('4');
    }
  });
});

describe('the frame says where you are', () => {
  it('names the hub as the current location, with no way back to itself', () => {
    const html = renderToStaticMarkup(
      <ChartFrame theme="dark" onGoHome={() => undefined} onGoSettings={() => undefined}>
        <div />
      </ChartFrame>
    );
    expect(html).toContain('ct-crumb-here');
    expect(html).toContain('Fathom</span>');
    expect(html).not.toContain('ct-crumb"');
  });

  it('carries a section step between the hub and a category', () => {
    const html = renderToStaticMarkup(
      <ChartFrame
        theme="dark"
        onGoHome={() => undefined}
        onGoSettings={() => undefined}
        trail={[
          { label: 'Rules of the road', onClick: () => undefined },
          { label: 'Navigation lights', onClick: () => undefined },
          { label: 'Rules of the Road' },
        ]}
      >
        <div />
      </ChartFrame>
    );
    // Fathom / Section / Category / Drill as given - three separators. Matched on
    // the attribute, not the bare class name, which also appears in the
    // stylesheet the frame ships inline.
    expect(html.match(/class="ct-crumb-sep"/g) ?? []).toHaveLength(3);
    expect(html).toContain('ct-crumb-here');
  });

  it('puts a labelled way home in front of the current screen', () => {
    const html = renderToStaticMarkup(
      <ChartFrame
        theme="dark"
        onGoHome={() => undefined}
        onGoSettings={() => undefined}
        trail={[{ label: 'Rules of the road' }, { label: 'Navigation lights' }]}
      >
        <div />
      </ChartFrame>
    );
    expect(html).toContain('ct-crumb"');
    expect(html).toMatch(/class="ct-crumb">.*?Fathom<\/button>/);
    expect(html).toContain('Navigation lights');
  });

  // The masthead toggle is gone; the theme control lives in Settings.
  it('no longer carries a theme chip', () => {
    const html = renderToStaticMarkup(
      <ChartFrame theme="light" onGoHome={() => undefined} onGoSettings={() => undefined}>
        <div />
      </ChartFrame>
    );
    expect(html).not.toContain('ct-chip');
    expect(html).not.toContain('Night helm');
  });
});

describe('drills open on the category the hub sent them to', () => {
  it('colregs opens on the focused topic rather than its own list', () => {
    const html = renderToStaticMarkup(<ColregsDrill focus="day-shapes" />);
    expect(html).toContain('Day shapes');
    // Straight to the mode picker - the topic list is skipped, and so is its
    // back link, because the hub is the way back.
    expect(html).toContain('Practice');
    expect(html).not.toContain('All topics');
  });

  it('colregs opened cold still shows its own topic list', () => {
    const html = renderToStaticMarkup(<ColregsDrill />);
    expect(html).toContain('Collision regulations');
    expect(html).toContain('All rules of the road');
  });

  it('compass opens on the rose the hub card names', () => {
    expect(renderToStaticMarkup(<CompassDrill focus="relative" />)).toContain(
      'Relative bearings'
    );
    expect(renderToStaticMarkup(<CompassDrill focus="compass" />)).toContain(
      'Compass bearings'
    );
  });
});

describe('the category screen', () => {
  const lights = categoryById('lights')!;
  const blank = readProgress();

  function detail(progress = blank) {
    return renderToStaticMarkup(
      <CategoryDetail
        category={lights}
        progress={progress}
        onBack={() => undefined}
        onStart={() => undefined}
      />
    );
  }

  it('says so plainly rather than showing an empty weak-spot list', () => {
    const html = detail();
    expect(html).toContain('Not enough answers here yet');
  });

  it('lists the worst questions once there is history', () => {
    const html = detail({
      cats: {},
      items: {
        // The prompt for nl-01 is the starboard sidelight question.
        'nl-01': { answered: 4, correct: 0 },
        'nl-02': { answered: 4, correct: 3 },
      },
      days: [],
    });
    expect(html).toContain('starboard sidelight');
    expect(html).toContain('0% · 0/4');
    expect(html).not.toContain('Not enough answers here yet');
  });

  it('offers the three exercise controls and the standard runs', () => {
    const html = detail();
    expect(html).toContain('Questions');
    expect(html).toContain('Timer');
    expect(html).toContain('Focus on weak spots');
    expect(html).toContain('Practice · untimed');
    expect(html).toContain('Exam · 15s each');
  });
});
