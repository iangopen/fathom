/**
 * @vitest-environment jsdom
 */
import React from 'react';
import { describe, it, expect, afterEach } from 'vitest';
import { render, cleanup, fireEvent, act } from '@testing-library/react';
import { PICTURE_DRILLS, asDrillAsks } from '../lib/pictureDrills';
import axe from 'axe-core';
import ColregsDrill from '../drills/colregs';
import CompassDrill from '../drills/compass';
import { CompassRose } from '../drills/compass/CompassRose';
import { COMPASS_POINTS, RELATIVE_POINTS } from '../drills/compass/constants';
import { COLREGS_QUESTIONS } from '../drills/colregs/constants';
import {
  VisualPanel,
  hasVisual,
  visualKind,
  visualDescription,
  VisualKind,
  VISUAL_NAMES,
} from '../components/VisualPanel';
import { QUESTION_VISUAL_AFTER_ANSWER } from '../drills/colregs';
import { PrefsProvider } from '../lib/prefs';
import { DEFAULT_PLAN } from '../lib/session';
import { answerAnnouncement } from '../lib/answerA11y';

// The contract in src/lib/answerA11y.tsx, for both drills: one polite live
// region, empty until an answer and then the result; focus to the feedback
// heading on answering and to the prompt on Next; options that stay focusable
// and say their state; and no accessible name that answers the question.

afterEach(() => {
  cleanup();
  localStorage.clear();
});

const status = (c: HTMLElement) => c.querySelector('[role="status"]')!;
const feedback = (c: HTMLElement) => c.querySelector('h3.ct-feedback');
const optionButtons = (c: HTMLElement) => [...c.querySelectorAll<HTMLButtonElement>('.ct-option')];
const buttonNamed = (c: HTMLElement, re: RegExp) =>
  [...c.querySelectorAll<HTMLButtonElement>('button')].find(b => re.test(b.textContent ?? ''));

// ── The colregs quiz ────────────────────────────────────────────────────

function mountColregs(mode: 'practice' | 'exam' = 'practice') {
  return render(
    <PrefsProvider>
      <ColregsDrill focus="anchor-types" start={{ mode, plan: DEFAULT_PLAN }} />
    </PrefsProvider>
  ).container;
}

function questionOnScreen(c: HTMLElement) {
  const text = c.querySelector('h2')!.textContent;
  const q = COLREGS_QUESTIONS.find(q => q.prompt === text);
  if (!q) throw new Error(`no bank question for prompt "${text}"`);
  return q;
}

const optionFor = (c: HTMLElement, label: string) =>
  optionButtons(c).find(b => b.textContent!.includes(label))!;

describe('colregs: answering', () => {
  it('says nothing before an answer, in a region that is already there', () => {
    const c = mountColregs();
    const region = status(c);
    expect(region.getAttribute('aria-live')).toBe('polite');
    expect(region.textContent).toBe('');
  });

  it('moves focus to the feedback heading and announces a correct answer', () => {
    const c = mountColregs();
    const region = status(c);
    const q = questionOnScreen(c);

    fireEvent.click(optionFor(c, q.correctAnswer));

    expect(document.activeElement).toBe(feedback(c));
    expect(status(c)).toBe(region); // the same node, only its text changed
    expect(region.textContent).toBe('Correct.');
  });

  it('announces a wrong answer with the right one', () => {
    const c = mountColregs();
    const q = questionOnScreen(c);
    const wrong = q.options.find(o => o !== q.correctAnswer)!;

    fireEvent.click(optionFor(c, wrong));

    expect(document.activeElement).toBe(feedback(c));
    expect(status(c).textContent).toBe(`Incorrect. The answer is ${q.correctAnswer}.`);
  });

  it('does not say the verdict twice: the focused heading leaves it to the live region', () => {
    const c = mountColregs();
    const q = questionOnScreen(c);
    fireEvent.click(optionFor(c, q.correctAnswer));
    const heading = feedback(c)!;
    const heard = [...heading.childNodes]
      .filter(n => !(n instanceof HTMLElement && n.getAttribute('aria-hidden') === 'true'))
      .map(n => n.textContent)
      .join('');
    expect(heard).not.toMatch(/correct/i);
    expect(heard).toMatch(/^Explanation/);
  });

  it('keeps every option a focusable button and gives its state in words', () => {
    const c = mountColregs();
    const q = questionOnScreen(c);
    const wrong = q.options.find(o => o !== q.correctAnswer)!;
    fireEvent.click(optionFor(c, wrong));

    for (const b of optionButtons(c)) {
      expect(b.tagName).toBe('BUTTON');
      expect(b.disabled).toBe(false);
      expect(b.getAttribute('aria-disabled')).toBe('true');
    }
    expect(optionFor(c, q.correctAnswer).textContent).toContain('correct answer');
    expect(optionFor(c, wrong).textContent).toContain('your answer, incorrect');
  });

  it('moves focus to the new prompt on Next, and empties the live region', () => {
    const c = mountColregs();
    fireEvent.click(optionButtons(c)[0]);
    fireEvent.click(buttonNamed(c, /next question/i)!);

    expect(document.activeElement).toBe(c.querySelector('h2'));
    expect(status(c).textContent).toBe('');
  });

  it('in the exam, records the answer without giving the verdict, and focuses Next', () => {
    const c = mountColregs('exam');
    const q = questionOnScreen(c);
    fireEvent.click(optionFor(c, q.correctAnswer));

    expect(status(c).textContent).toBe('Answer recorded.');
    expect(document.activeElement).toBe(buttonNamed(c, /next question|see results/i));
    // The picked option says so in visible text, not just a brass border.
    expect(optionFor(c, q.correctAnswer).textContent).toContain('your answer');
  });
});

// ── The compass rose ────────────────────────────────────────────────────

function mountCompass() {
  return render(<CompassDrill focus="compass" start={{ mode: 'practice', plan: DEFAULT_PLAN }} />).container;
}

const points = (c: HTMLElement) =>
  [...c.querySelectorAll<HTMLButtonElement>('button[aria-label^="Point "]')];

function targetIndex(c: HTMLElement) {
  const abbr = c.querySelector('h2')!.querySelectorAll('span')[1].textContent;
  return COMPASS_POINTS.find(p => p.abbr === abbr)!.index;
}

describe('compass: answering', () => {
  it('puts all 32 points in the tab order as buttons named by position', () => {
    const c = mountCompass();
    const ps = points(c);
    expect(ps).toHaveLength(32);
    ps.forEach((b, i) => {
      expect(b.tagName).toBe('BUTTON');
      expect(b.tabIndex).toBe(0);
      expect(b.getAttribute('aria-label')).toBe(`Point ${i + 1} of 32`);
    });
    expect(status(c).textContent).toBe('');
  });

  it('puts the prompt before the points, so Tab from the prompt lands on the rose', () => {
    const c = mountCompass();
    const prompt = c.querySelector('h2')!;
    expect(document.activeElement).toBe(prompt);
    expect(prompt.compareDocumentPosition(points(c)[0]) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('moves focus to the feedback heading and announces a correct find', () => {
    const c = mountCompass();
    fireEvent.click(points(c)[targetIndex(c)]);
    expect(document.activeElement).toBe(feedback(c));
    expect(status(c).textContent).toBe('Correct.');
  });

  it('announces a miss with the point that was wanted, and marks both points', () => {
    const c = mountCompass();
    const t = targetIndex(c);
    const wrong = (t + 5) % 32;
    fireEvent.click(points(c)[wrong]);

    expect(document.activeElement).toBe(feedback(c));
    expect(status(c).textContent).toBe(`Incorrect. The answer is point ${t + 1} of 32.`);
    expect(points(c)[t].getAttribute('aria-label')).toBe(`Point ${t + 1} of 32, correct answer`);
    expect(points(c)[wrong].getAttribute('aria-label')).toBe(`Point ${wrong + 1} of 32, your answer, incorrect`);
    expect(points(c).every(b => b.getAttribute('aria-disabled') === 'true')).toBe(true);
  });

  it('waits for Next, then moves focus to the new prompt', () => {
    const c = mountCompass();
    fireEvent.click(points(c)[targetIndex(c)]);
    const asked = c.querySelector('h2')!.textContent;
    // No auto-advance any more.
    act(() => { /* flush */ });
    expect(c.querySelector('h2')!.textContent).toBe(asked);

    fireEvent.click(buttonNamed(c, /next point/i)!);
    expect(document.activeElement).toBe(c.querySelector('h2'));
    expect(status(c).textContent).toBe('');
  });
});

// ── No accessible name answers the question ─────────────────────────────

// What a screen reader can reach, in two parts. `names` are the ones only
// assistive tech gets - alt, aria-label, title - which this layer is
// responsible for. `text` is the text in the panel, which includes a drawing's
// visually hidden description, so the two checks on `text` below hold
// descriptions too. Descriptions get their own, stricter block further down.
function heard(root: Element): { names: string; text: string } {
  const names: string[] = [];
  const text: string[] = [];
  const walk = (n: Node) => {
    if (n instanceof Element) {
      if (n.getAttribute('aria-hidden') === 'true') return;
      for (const a of ['alt', 'aria-label', 'title']) {
        const v = n.getAttribute(a);
        if (v) names.push(v);
      }
    } else if (n.nodeType === Node.TEXT_NODE) {
      text.push(n.textContent ?? '');
    }
    n.childNodes.forEach(walk);
  };
  walk(root);
  return { names: names.join(' | ').toLowerCase(), text: text.join(' | ').toLowerCase() };
}

// The words of the right answer that no wrong option shares - for "Claw
// anchor" against three other anchors, "claw".
function distinctiveWords(correct: string, options: string[]): string[] {
  const words = (s: string) => s.toLowerCase().match(/[a-z]{4,}/g) ?? [];
  const elsewhere = new Set(options.filter(o => o !== correct).flatMap(words));
  return words(correct).filter(w => !elsewhere.has(w));
}

describe('accessible names before an answer', () => {
  const withVisual = COLREGS_QUESTIONS.filter(q => hasVisual(q.id));

  it('no alt text, aria-label or title names or implies its own answer', () => {
    expect(withVisual.length).toBeGreaterThan(100);
    const leaks: string[] = [];
    for (const q of withVisual) {
      const { container } = render(<VisualPanel questionId={q.id} revealed={false} />);
      const { names } = heard(container);
      if (names.includes(q.correctAnswer.toLowerCase())) leaks.push(`${q.id}: answer label`);
      for (const w of distinctiveWords(q.correctAnswer, q.options)) {
        if (new RegExp(`\\b${w}`).test(names)) leaks.push(`${q.id}: "${w}"`);
      }
      cleanup();
    }
    expect(leaks).toEqual([]);
  });

  // Visible text in a drawing is the same for every reader, so it gets the
  // coarser check: it must never carry the answer label whole. Word-level
  // matching here is all noise - "Blast Sequence" is every sound diagram's
  // caption. A drawing can leak by picture as well as by text; the block
  // below is the guard for that.
  it('no drawing spells out its own answer label', () => {
    const leaks = withVisual.filter(q => {
      const { container } = render(<VisualPanel questionId={q.id} revealed={false} />);
      const hit = heard(container).text.includes(q.correctAnswer.toLowerCase());
      cleanup();
      return hit;
    });
    expect(leaks.map(q => q.id)).toEqual([]);
  });

  it('no compass point is named for what it is, whatever the target', () => {
    for (const [gameType, set] of [['compass', COMPASS_POINTS], ['relative', RELATIVE_POINTS]] as const) {
      for (const target of set) {
        const { container } = render(
          <CompassRose
            targetPoint={target}
            gameState="playing"
            onPointClick={() => {}}
            clickedIndex={null}
            rotation={0}
            turned={false}
            gameType={gameType}
          />
        );
        const names = points(container).map(b => b.getAttribute('aria-label'));
        expect(names.every(n => /^Point \d+ of 32$/.test(n!))).toBe(true);
        cleanup();
      }
    }
  });
});

// ── No drawing shows its own answer ─────────────────────────────────────

// A drawing of lights, day shapes or a blast sequence can only be the
// stimulus: "here is the signal, what does it mean?". Asked the other way -
// "which signal does she sound?" - the drawing IS the answer, to every reader,
// and it carries no word a name check could catch. These tests hold the
// question bank to the identify direction. There is no allowlist: a question
// that needs to ask for a configuration either has no drawing, or shows it only
// once it has been answered (revealed = true), which this never inspects.

// The words a drawing of each kind is made of. A right answer phrased in them,
// beside that drawing, is a description of the picture.
const DRAWN_VOCABULARY: Partial<Record<VisualKind, RegExp>> = {
  lights: /\b(lights?|masthead|sidelights?|sternlight|all-round|red|green|white|yellow)\b/,
  shapes: /\b(balls?|cones?|diamonds?|cylinders?|apex(es)?|shapes?|yardarm|fore part|masthead)\b/,
  sounds: /\b(blasts?|short|prolonged|bell|gong|strokes?|ringing|whistle|seconds?)\b/,
};

// A bare count or "none" beside a drawing is answered by counting it.
const BARE_COUNT = /^(none|nothing|zero|one|two|three|four|five|six|seven|eight|nine|ten|\d+)$/;

// Prompts written in the configure direction - asking for the signal, the
// shape, the lights, or where one is shown.
const CONFIGURE_PROMPT =
  /\b(which|what) (day |sound |fog )?(shapes?|signal)\b|\bwhich lights\b|\bhow many (black )?(balls|shapes|blasts|lights)\b|\bwhere on the vessel\b|\bduration of\b/;

// The vessel classes a scenario or profile may print, each with the short
// forms the diagrams use.
const VESSEL_CLASSES: Record<string, RegExp> = {
  'not under command': /\bnuc\b|not under command/,
  'restricted in ability to manoeuvre': /\bram\b|restricted in (her )?ability/,
  'constrained by draft': /\bcbd\b|constrained by (her )?drau?g?ht/,
  'engaged in fishing': /\bfishing\b/,
  sailing: /\bsailing\b/,
  'power-driven': /\bpower(-driven)?\b/,
  'at anchor': /\bat anchor\b|\banchored\b/,
  aground: /\baground\b/,
  towing: /\btow(ing|ed)?\b/,
};
const classesIn = (s: string) =>
  Object.entries(VESSEL_CLASSES).filter(([, re]) => re.test(s.toLowerCase())).map(([name]) => name);

describe('no drawing shows its own answer', () => {
  const drawn = COLREGS_QUESTIONS.filter(q => visualKind(q.id, false) !== null);

  it('a lights, shapes or sound drawing is never asked for in its own terms', () => {
    const leaks: string[] = [];
    for (const q of drawn) {
      const kind = visualKind(q.id, false)!;
      const vocab = DRAWN_VOCABULARY[kind];
      if (!vocab) continue;
      const answer = q.correctAnswer.toLowerCase();
      if (vocab.test(answer)) leaks.push(`${q.id}: answer "${q.correctAnswer}" describes the ${kind} drawing`);
      if (BARE_COUNT.test(answer)) leaks.push(`${q.id}: answer "${q.correctAnswer}" is counted off the ${kind} drawing`);
      if (CONFIGURE_PROMPT.test(q.prompt.toLowerCase())) leaks.push(`${q.id}: prompt asks for the ${kind} it draws`);
    }
    expect(leaks).toEqual([]);
  });

  it('no drawing labels a vessel the right answer names', () => {
    const leaks: string[] = [];
    for (const q of drawn) {
      const { container } = render(<VisualPanel questionId={q.id} revealed={false} />);
      const shown = classesIn(heard(container).text);
      cleanup();
      for (const c of classesIn(q.correctAnswer)) {
        if (shown.includes(c)) leaks.push(`${q.id}: drawing labels "${c}"`);
      }
    }
    expect(leaks).toEqual([]);
  });

  // The other way a flipped question goes wrong: one drawing, two right
  // answers. Where two questions draw exactly the same thing, neither may
  // offer the other's answer as a wrong one.
  it('no distractor is the right answer to another question with the same drawing', () => {
    const markupOf = new Map<string, string>();
    for (const q of drawn) {
      const { container } = render(<VisualPanel questionId={q.id} revealed={false} />);
      // The description's id is generated per render. Two identical drawings
      // differ only in it, so it is taken out before comparing.
      markupOf.set(q.id, container.innerHTML.replace(/\b(id|aria-describedby)="[^"]*"/g, '$1=""'));
      cleanup();
    }
    const clashes: string[] = [];
    for (const q of drawn) {
      for (const other of drawn) {
        if (other.id === q.id || markupOf.get(other.id) !== markupOf.get(q.id)) continue;
        if (q.options.includes(other.correctAnswer) && other.correctAnswer !== q.correctAnswer) {
          clashes.push(`${q.id} offers ${other.id}'s answer "${other.correctAnswer}" as wrong`);
        }
      }
    }
    expect(clashes).toEqual([]);
  });
});

// ── No description gives away its own answer ────────────────────────────

// Every drawn visual carries a text equivalent (src/lib/visualA11y.ts). It is
// held to the names check above and to more, because a description is the one
// place a screen-reader user is told what the picture shows, and a sentence
// can name an answer far more easily than a drawing can.
//
// For every question, the description shown BEFORE answering may not contain:
//   1. the right answer's label;
//   2. a word only the right answer uses (not shared with a wrong option),
//      unless the prompt already says it or the drawing prints it for every
//      reader to see - repeating those tells nobody anything new;
//   3. a vessel class the right answer names, however it is abbreviated;
//   4. the name of any flag of the phonetic alphabet;
//   5. the vocabulary that names or means the subject of its kind of drawing:
//      a boat part, a type of mark, a type of PFD, a type of light, what a
//      signal means. These are absolute - no prompt or label excuses them.
// There is no allowlist. A drawing that cannot be described without one of
// these is a drawing that shows its own answer, and is held back until the
// question is answered (QUESTION_VISUAL_AFTER_ANSWER), description and all.

const PHONETIC =
  /\b(alfa|alpha|bravo|charlie|delta|echo|foxtrot|golf|hotel|india|juliett?|kilo|lima|mike|november|oscar|papa|quebec|romeo|sierra|tango|uniform|victor|whiske?y|x-?ray|yankee|zulu)\b/;

// What each kind of drawing must never be described as. The subject is what
// the question asks for, so naming it is answering it.
const SUBJECT_VOCABULARY: Partial<Record<VisualKind, RegExp>> = {
  lights:
    /\b(masthead|sidelights?|sternlight|anchor\w*|tow\w*|trawl\w*|fishing|pilot\w*|aground|restricted|constrained|under ?way|making way|power\w*|sailing|hovercraft|air-cushion|not under command)\b/,
  shapes:
    /\b(anchor\w*|aground|fishing|trawl\w*|tow\w*|mine\w*|restricted|constrained|drau?g?ht|sailing|machinery|power\w*|not under command|gear)\b/,
  vessel:
    /\b(anchor\w*|aground|fishing|trawl\w*|tow\w*|restricted|constrained|drau?g?ht|sailing|power\w*|not under command|nuc|ram|cbd|net)\b/,
  sounds:
    /\b(alter\w*|course|starboard|port|astern|overtak\w*|doubt\w*|anchor\w*|aground|bend|agree\w*|warn\w*|propulsion|visibility|fog|under ?way|making way|power\w*|restricted)\b/,
  scenario: /\b(give[- ]way|stand[- ]on|keeps? clear|keep out|priority|right of way|rule \d+)\b/,
  buoy:
    /\b(lateral|cardinal|starboard|port|north|south|east|west|junction|preferred|isolated|danger|safe water|special|nun|can|pillar|spar|icw|intracoastal)\b/,
  distress:
    /\b(distress|emergency|mayday|assistance|help|sos|rocket\w*|flares?|parachute|november|charlie|code)\b/,
  pfd: /\b(type|offshore|throwable|special-use|inflatable|flotation|life ?jacket|vest|buoyancy|cushion|ring)\b/,
  'boat-part':
    /\b(bows?|stern|transom|keel|gunwales?|freeboard|drau?g?ht|rudder|water ?line|beam|thwarts?|amidships|athwartships|port|starboard|forward|fore|aft|after|abaft|abeam|stem|sheer)\b/,
  flag: /\b(letter|code|meaning|signal)\b/,
};

const wordsOf = (s: string) => new Set(s.toLowerCase().match(/[a-z]{4,}/g) ?? []);

// Words that can be "only the answer's" by accident and still say nothing:
// "the vessel WITH the other on her starboard side", "BOTH vessels alter
// course". A description needs them to be a sentence. Function words and the
// word "vessel" only - every word that could name or locate an answer is
// still checked, and vessel classes have their own rule above.
const FUNCTION_WORDS = new Set([
  'with', 'both', 'other', 'that', 'this', 'from', 'have', 'into', 'each', 'their',
  'there', 'which', 'when', 'where', 'then', 'than', 'them', 'they', 'only', 'also',
  'vessel', 'vessels',
]);

function descriptionLeaks(
  q: (typeof COLREGS_QUESTIONS)[number],
  kind: VisualKind,
  description: string,
  printed: string
): string[] {
  const d = description.toLowerCase();
  const leaks: string[] = [];
  if (d.includes(q.correctAnswer.toLowerCase())) leaks.push('the answer label');

  const alreadySaid = new Set([...wordsOf(q.prompt), ...wordsOf(printed)]);
  for (const w of distinctiveWords(q.correctAnswer, q.options)) {
    if (FUNCTION_WORDS.has(w) || alreadySaid.has(w)) continue;
    if (new RegExp(`\\b${w}`).test(d)) leaks.push(`"${w}"`);
  }

  const described = classesIn(d);
  for (const c of classesIn(q.correctAnswer)) {
    if (described.includes(c)) leaks.push(`vessel class "${c}"`);
  }

  const letter = PHONETIC.exec(d);
  if (letter) leaks.push(`flag name "${letter[0]}"`);

  const subject = SUBJECT_VOCABULARY[kind]?.exec(d);
  if (subject) leaks.push(`${kind} vocabulary "${subject[0]}"`);
  return leaks;
}

describe('no description gives away its own answer', () => {
  const drawn = COLREGS_QUESTIONS.filter(q => visualKind(q.id, false) !== null);

  const leaksOf = (questions: typeof COLREGS_QUESTIONS) => {
    const leaks: string[] = [];
    let described = 0;
    for (const q of questions) {
      const description = visualDescription(q.id, false);
      if (description === null) continue;
      described += 1;
      const kind = visualKind(q.id, false)!;
      // What the drawing prints for everyone: its text with the description
      // taken out, so a description cannot excuse itself.
      const { container } = render(<VisualPanel questionId={q.id} revealed={false} />);
      container.querySelectorAll('.sr-only').forEach(n => n.remove());
      // Text node by text node: textContent runs neighbouring SVG labels
      // together ("Wind to PortWind to Stbd"), which hides words.
      const printed = heard(container).text;
      cleanup();
      for (const l of descriptionLeaks(q, kind, description, printed)) leaks.push(`${q.id}: ${l}`);
    }
    expect(described).toBeGreaterThan(0);
    return leaks;
  };

  it('says nothing a sighted reader is not shown, and never the answer', () => {
    expect(leaksOf(drawn)).toEqual([]);
  });

  // The same check on the questions as the picture drills ask them. Their
  // prompts say less, so they excuse less. The four exceptions are signals
  // whose name is a plain description of the picture: nobody can be told that a
  // figure raises both arms without the word "arms". A sighted player reads the
  // name off the picture in the same way.
  it('nor for a picture drill, whose prompt says less', () => {
    const asked = PICTURE_DRILLS.flatMap(d =>
      d.questionIds.map(id => {
        const q = asDrillAsks(d, COLREGS_QUESTIONS.find(b => b.id === id)!);
        // Against every name in the drill, not the three drawn this time.
        return 'names' in d ? { ...q, options: Object.values(d.names) } : q;
      })
    );
    expect(leaksOf(asked)).toEqual([
      'di-03: "orange"',
      'di-06: "square"',
      'di-06: "flag"',
      'di-07: "arms"',
      'di-07: "raised"',
      'di-07: "lowered"',
      'di-08: "flames"',
    ]);
  });

  it('keeps the description of a drawing held back until the answer back too', () => {
    for (const id of QUESTION_VISUAL_AFTER_ANSWER) {
      expect(visualDescription(id, false), id).toBeNull();
      const { container } = render(<VisualPanel questionId={id} revealed={false} />);
      expect(container.querySelector('[aria-describedby]'), id).toBeNull();
      cleanup();
    }
  });

  it('reads each description as the drawing\'s own, after a name that says only what kind it is', () => {
    for (const q of drawn) {
      const description = visualDescription(q.id, false);
      if (description === null) continue;
      const { container } = render(<VisualPanel questionId={q.id} revealed={false} />);
      const img = container.querySelectorAll('[role="img"], img');
      expect(img, q.id).toHaveLength(1);
      if (img[0].tagName === 'IMG') expect(img[0].getAttribute('alt'), q.id).toMatch(/^Photograph of a .+, shown for identification$/);
      else expect(img[0].getAttribute('aria-label'), q.id).toBe(VISUAL_NAMES[visualKind(q.id, false)!]);
      const target = document.getElementById(img[0].getAttribute('aria-describedby') ?? '');
      expect(target?.textContent, q.id).toBe(description);
      expect(target?.className, q.id).toContain('sr-only');
      cleanup();
    }
  });
});

// ── axe ─────────────────────────────────────────────────────────────────

async function violations(c: HTMLElement) {
  // `region` wants every node inside a landmark; these render a drill without
  // the app shell (ChartFrame) that supplies those, so it is out of scope here.
  const result = await axe.run(c, { rules: { region: { enabled: false } } });
  return result.violations.map(v => `${v.id}: ${v.nodes.map(n => n.target.join(' ')).join(', ')}`);
}

describe('axe', () => {
  it('finds nothing on an unanswered and an answered colregs question', async () => {
    const c = mountColregs();
    expect(await violations(c)).toEqual([]);
    fireEvent.click(optionButtons(c)[0]);
    expect(await violations(c)).toEqual([]);
  });

  it('finds nothing on an unanswered and an answered photo question', async () => {
    // Walk the anchor deck until a photograph is on screen.
    const c = mountColregs();
    for (let i = 0; i < 40 && !c.querySelector('.ct-instrument img'); i++) {
      fireEvent.click(optionButtons(c)[0]);
      fireEvent.click(buttonNamed(c, /next question/i)!);
    }
    expect(c.querySelector('.ct-instrument img')).toBeTruthy();
    expect(await violations(c)).toEqual([]);
    fireEvent.click(optionButtons(c)[0]);
    expect(await violations(c)).toEqual([]);
  });

  it('finds nothing on an unanswered and an answered compass round', async () => {
    const c = mountCompass();
    expect(await violations(c)).toEqual([]);
    fireEvent.click(points(c)[0]);
    expect(await violations(c)).toEqual([]);
  });
});

describe('the announcement text', () => {
  it('reads as the contract says', () => {
    expect(answerAnnouncement({ correct: true, timedOut: false, answer: 'X' })).toBe('Correct.');
    expect(answerAnnouncement({ correct: false, timedOut: false, answer: 'Mushroom anchor' }))
      .toBe('Incorrect. The answer is Mushroom anchor.');
    expect(answerAnnouncement({ correct: false, timedOut: true, answer: 'Mushroom anchor' }))
      .toBe('Time expired. The answer is Mushroom anchor.');
    expect(answerAnnouncement({ correct: true, timedOut: false, answer: 'X', withheld: true }))
      .toBe('Answer recorded.');
  });
});
