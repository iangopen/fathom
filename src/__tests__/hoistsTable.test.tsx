import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { FlagCloth, SignalFlagDisplay, describeFlag, flagWords } from '../drills/colregs/components/SignalFlagDisplay';
import { QUESTION_FLAGS } from '../drills/colregs';
import { BOOK, SIGNALS, Signal, cite, matches } from '../drills/hoists/book';
import {
  FAULT_MS,
  LIMIT_MS,
  TARGET_MS,
  WRONG_MS,
  drawExam,
  judgeSent,
  judgeTaken,
  meaningsFor,
  scoreExam,
  unfinished,
} from '../drills/hoists/exam';
import {
  ANSWERING,
  FLAGS,
  SUBSTITUTES,
  codeFrom,
  describeHoist,
  flagById,
  hoistFor,
  lockerOrder,
  readHoist,
} from '../drills/hoists/flags';
import { HOIST_ITEMS, SKILLS, drawHoists } from '../drills/hoists/table';
import type { Progress } from '../lib/progress';
import { DEFAULT_PLAN } from '../lib/session';

const emptyProgress = (): Progress => ({ cats: {}, items: {}, days: [] });
const signal = (code: string): Signal => SIGNALS.find((s) => s.code === code)!;
const cloth = (id: string) => renderToStaticMarkup(<FlagCloth flag={flagById(id).cloth} />).replace(/_R_\w*_|«\w+»/g, 'id');

describe('the forty flags', () => {
  it('are 26 letters, 10 numerals, 3 substitutes and the answering pennant', () => {
    const count = (kind: string) => FLAGS.filter((f) => f.kind === kind).length;
    expect([count('letter'), count('numeral'), count('substitute'), count('answering')]).toEqual([26, 10, 3, 1]);
    expect(FLAGS.map((f) => f.id).join(' ')).toBe(
      'A B C D E F G H I J K L M N O P Q R S T U V W X Y Z 1 2 3 4 5 6 7 8 9 0 sub1 sub2 sub3 answer'
    );
    for (const f of FLAGS.slice(0, 26)) expect(f.name[0]).toBe(f.id);
  });

  it('are drawn differently from one another, and described differently', () => {
    expect(new Set(FLAGS.map((f) => cloth(f.id))).size).toBe(40);
    expect(new Set(FLAGS.map((f) => flagWords(f.cloth))).size).toBe(40);
  });

  // Written out from the plate in Pub. 102 (2020), hoist first and top first.
  it.each([
    ['J', 'blue, white and blue'],
    ['K', 'yellow'],
    ['T', 'red, white and blue'],
    ['3', 'red, white and blue'],
    ['0', 'yellow, red and yellow'],
    ['answer', 'red, white, red, white and red'],
    ['7', 'yellow'],
    ['Z', 'yellow'],
  ])('%s has its colours in the plate’s order: %s', (id, colours) => {
    expect(flagWords(flagById(id).cloth)).toContain(colours);
  });

  // The Signal flags drill draws these, and the game must not have changed them.
  it('leaves the fifteen older drawings as they were, byte for byte', async () => {
    const all = Object.values(QUESTION_FLAGS)
      .map((f) => renderToStaticMarkup(<SignalFlagDisplay flag={f!} label="Hoist" />) + describeFlag(f!))
      .join('\n');
    const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(all)));
    expect([...hash].map((b) => b.toString(16).padStart(2, '0')).join('')).toBe(
      '37c69dcb55f8e1412925b4822b5d5db2229b9d0e5fa884c3dc3b137627221e47'
    );
  });

  it('no description says a name, a letter or what a flag is for', () => {
    for (const f of FLAGS) {
      const words = flagWords(f.cloth);
      for (const other of FLAGS.slice(0, 26)) expect(words.toLowerCase(), f.id).not.toContain(other.name.toLowerCase());
      expect(words, f.id).not.toMatch(/substitute|answer|numeral|repeat|\d|\b[A-Z]\b/);
    }
  });
});

describe('the substitute rule', () => {
  it.each([
    ['OG', 'O G'],
    ['QL2', 'Q L 2'],
    ['MBY', 'M B Y'],
    ['MMK', 'M sub1 K'],
    ['MAA', 'M A sub2'],
    ['CC', 'C sub1'],
    // Pub. 102's own examples, ch. 1 sec. 5.
    ['VVV', 'V sub1 sub2'],
    ['1100', '1 sub1 0 sub3'],
    ['L2330', 'L 2 3 sub2 0'],
    // A class of its own: the numerals are counted from the first numeral.
    ['AB11', 'A B 1 sub1'],
    ['T1330', 'T 1 3 sub2 0'],
    ['AAA', 'A sub1 sub2'],
    ['AAAA', 'A sub1 sub2 sub3'],
  ])('%s is %s, and back', (code, flags) => {
    expect(hoistFor(code)!.join(' ')).toBe(flags);
    expect(codeFrom(flags.split(' '))).toBe(code);
  });

  it.each([
    ['AAAAA', 'a fifth would need a fourth substitute'],
    ['A-B', 'not letters and numerals'],
  ])('%s cannot be hoisted: %s', (code) => expect(hoistFor(code)).toBeNull());

  it.each([
    [[]],
    [['sub1', 'A']],
    [['A', 'sub2']],
    [['A', 'A']],
    [['A', 'sub1', 'sub1']],
    [['A', '1', 'sub2']],
    [['A', 'B', 'sub3']],
    [[ANSWERING]],
    [['A', ANSWERING]],
  ])('%j reads as no code', (flags) => expect(codeFrom(flags)).toBeNull());

  it('a substitute after a numeral repeats a numeral, never a letter before it', () => {
    expect(codeFrom(['A', '1', 'sub1'])).toBe('A11');
    expect(readHoist('MAA').map((r) => r.repeats)).toEqual([null, null, 'A']);
  });
});

describe('the code book', () => {
  it('turns every code into flags and back, with no flag used twice', () => {
    for (const s of SIGNALS) {
      const flags = hoistFor(s.code)!;
      expect(flags, s.code).not.toBeNull();
      expect(new Set(flags).size, s.code).toBe(flags.length);
      expect(flags).toHaveLength(s.code.length);
      expect(codeFrom(flags), s.code).toBe(s.code);
      expect(describeHoist(flags).split('.').filter(Boolean).length).toBe(1 + flags.length);
    }
  });

  it('has 135 signals: each code and each meaning once, in the book’s order', () => {
    expect(SIGNALS).toHaveLength(135);
    expect(new Set(SIGNALS.map((s) => s.code)).size).toBe(135);
    expect(new Set(SIGNALS.map((s) => s.meaning)).size).toBe(135);
    const medical = SIGNALS.filter((s) => /^M[A-Z]{2}$/.test(s.code));
    const general = SIGNALS.slice(0, -medical.length);
    expect(SIGNALS.slice(-medical.length)).toEqual(medical);
    for (const list of [general, medical]) {
      expect(list.map((s) => s.code)).toEqual(list.map((s) => s.code).sort());
      expect(list.map((s) => s.page)).toEqual(list.map((s) => s.page).sort((a, b) => a - b));
    }
    for (const s of SIGNALS) expect(s.code).toMatch(/^([A-Z]{2}\d?|M[A-Z]{2})$/);
  });

  it('flies every letter, every numeral and two substitutes, and those are the ledger’s items', () => {
    expect(HOIST_ITEMS.map((i) => i.flag)).toEqual(FLAGS.slice(0, 38).map((f) => f.id));
    expect(HOIST_ITEMS[0].id).toBe('hoist:A');
    expect(HOIST_ITEMS[37].id).toBe('hoist:sub2');
  });

  it('the search filters, by the start of a code or of a word, and guesses nothing', () => {
    const found = (q: string) => SIGNALS.filter((s) => matches(s, q)).map((s) => s.code);
    expect(found('')).toHaveLength(135);
    expect(found('ql2')).toEqual(['QL2']);
    expect(found('QL 2')).toEqual(['QL2']);
    expect(found('cb')).toEqual(['CB', 'CB4', 'CB6', 'CB7', 'CB8']);
    expect(found('require helicopter')).toEqual(['BR2']);
    expect(found('helicpoter')).toEqual([]);
    expect(found('elicopter')).toEqual([]);
    for (const q of ['anchor', 'tow', 'pilot', 'doctor']) expect(found(q).length, q).toBeGreaterThan(1);
  });
});

describe('a practice run', () => {
  const draw = (over = {}, size: '2' | '3' | 'both' = 'both', progress = emptyProgress()) =>
    drawHoists(['read'], size, { ...DEFAULT_PLAN, ...over }, true, progress);

  it('asks hoists of the size that was set, each once', () => {
    for (const size of ['2', '3'] as const) {
      for (const q of draw({}, size)) expect(q.signal.code).toHaveLength(Number(size));
    }
    const codes = draw().map((q) => q.signal.code);
    expect(new Set(codes).size).toBe(codes.length);
    expect(codes.length).toBeGreaterThan(20);
    expect(draw({ count: 10 })).toHaveLength(10);
  });

  it('puts hoists with the weakest flags first', () => {
    const progress = emptyProgress();
    progress.items['hoist:J'] = { answered: 4, correct: 0 };
    progress.items['hoist:7'] = { answered: 4, correct: 1 };
    for (let i = 0; i < 20; i++) {
      const [first, second] = draw({ weakSpotsOnly: true }, 'both', progress);
      expect(first.signal.code).toContain('J');
      expect(second.signal.code).toContain('7');
    }
  });

  it('mixes the skills when it is given all three', () => {
    const run = drawHoists(SKILLS.map((s) => s.id), 'both', DEFAULT_PLAN, true, emptyProgress());
    expect(new Set(run.slice(0, 3).map((q) => q.skill)).size).toBe(3);
  });

  it('offers the right meaning and three others', () => {
    for (const s of SIGNALS) {
      const four = meaningsFor(s);
      expect(new Set(four).size).toBe(4);
      expect(four).toContain(s.meaning);
    }
  });

  it('the locker is in order only while its letters show', () => {
    expect(lockerOrder(true)).toBe(FLAGS);
    const mixed = lockerOrder(false).map((f) => f.id);
    expect(mixed).not.toEqual(FLAGS.map((f) => f.id));
    expect([...mixed].sort()).toEqual(FLAGS.map((f) => f.id).sort());
  });
});

describe('the exam', () => {
  const four = ['OG', 'MMK', 'QL2', 'CB'].map(signal);
  const good = [
    judgeSent(four[0], ['O', 'G'], true),
    judgeTaken(four[1], 'MMK', four[1].meaning, [ANSWERING]),
    judgeSent(four[2], ['Q', 'L', '2'], true),
    judgeTaken(four[3], 'CB', four[3].meaning, ['R']),
  ];
  const min = 60000;

  it('has the event’s figures', () => {
    expect([LIMIT_MS, TARGET_MS, WRONG_MS, FAULT_MS]).toEqual([20 * min, 10 * min, 2 * min, min]);
  });

  it('with no errors is the time taken', () => {
    expect(scoreExam(good, 7 * min, false)).toEqual({
      wrong: 0, faults: 0, ms: 7 * min, total: 7 * min, stopped: false, satisfactory: true,
    });
    expect(scoreExam(good, 10 * min, false).satisfactory).toBe(true);
    expect(scoreExam(good, 10 * min + 1, false).satisfactory).toBe(false);
  });

  it('a wrong message adds 2 minutes, once, however wrong it is', () => {
    const wrongs = [
      judgeSent(four[0], ['G', 'O'], true),
      judgeSent(signal('MAA'), ['M', 'A', 'sub1'], true),
      judgeSent(signal('BB'), ['sub1', 'B'], true),
      judgeTaken(four[3], 'BC', four[3].meaning, ['R']),
      judgeTaken(four[3], 'CB', four[0].meaning, ['R']),
      judgeTaken(four[3], 'BC', four[0].meaning, ['R']),
    ];
    for (const w of wrongs) {
      expect(w.wrong).not.toBeNull();
      expect(w.fault).toBeNull();
      expect(scoreExam([w, ...good.slice(1)], 7 * min, false)).toMatchObject({ wrong: 1, faults: 0, total: 9 * min });
    }
    expect(wrongs[1].wrong).toBe('You hoisted Mike, Alpha, 1st substitute, which reads MAM. It should be Mike, Alpha, 2nd substitute.');
    expect(scoreExam([wrongs[0], wrongs[3], ...good.slice(2)], 7 * min, false).satisfactory).toBe(false);
  });

  it('a procedure error adds 1 minute, and the message still counts', () => {
    const faults = [
      judgeSent(four[0], ['O', 'G'], false),
      judgeTaken(four[3], 'CB', four[3].meaning, []),
      judgeTaken(four[3], 'CB', four[3].meaning, ['C']),
      judgeTaken(four[3], 'CB', four[3].meaning, ['R', ANSWERING]),
    ];
    for (const f of faults) {
      expect(f.wrong).toBeNull();
      expect(f.fault).not.toBeNull();
      expect(scoreExam([f, ...good.slice(1)], 7 * min, false)).toMatchObject({ wrong: 0, faults: 1, total: 8 * min });
    }
    // Both in one message: 3 minutes.
    const both = judgeSent(four[0], ['O'], false);
    expect(scoreExam([both, ...good.slice(1)], 7 * min, false).total).toBe(10 * min);
  });

  it('time running out: what is unfinished is wrong, and it is never satisfactory', () => {
    const results = [good[0], good[1], ...['QL2', 'CB'].map((c) => unfinished({ way: 'send', signal: signal(c) }))];
    expect(scoreExam(results, LIMIT_MS, true)).toEqual({
      wrong: 2, faults: 0, ms: 20 * min, total: 24 * min, stopped: true, satisfactory: false,
    });
  });

  it('is two messages each way, in the order of the event, with a substitute in one', () => {
    for (let i = 0; i < 200; i++) {
      for (const rendezvous of [false, true]) {
        const legs = drawExam(rendezvous);
        expect(legs.map((l) => l.way)).toEqual(
          rendezvous ? ['send', 'send', 'receive', 'receive'] : ['send', 'receive', 'send', 'receive']
        );
        expect(new Set(legs.map((l) => l.signal.code)).size).toBe(4);
        for (const way of ['send', 'receive']) {
          expect(legs.filter((l) => l.way === way).map((l) => l.signal.code.length).sort()).toEqual([2, 3]);
        }
        expect(legs.some((l) => hoistFor(l.signal.code)!.some((f) => SUBSTITUTES.includes(f)))).toBe(true);
      }
    }
  });
});

// The document is printed from the tables. After a change:
// `npx vitest run src/__tests__/hoistsTable.test.tsx -u`.
describe('docs/flag-hoists.md', () => {
  const text = [
    '# Flag hoists: the flags and the code book',
    '',
    'Printed from `src/drills/hoists/` by `hoistsTable.test.tsx`, which fails if the two differ. Do not edit it by hand.',
    '',
    'Source: Pub. 102, International Code of Signals, US edition of 1969, revised 2020. The flags are its plate, the',
    'substitute rule is chapter 1, section 5 (p. 8), and each signal is copied word for word from the page beside it.',
    '',
    '## The forty flags',
    '',
    'Pub. 102 prints Alfa. Fathom writes Alpha, as its signal flag questions do.',
    '',
    '| Flag | Name | What it looks like | Ledger |',
    '|---|---|---|---|',
    ...FLAGS.map((f) => {
      const item = HOIST_ITEMS.find((i) => i.flag === f.id);
      return `| ${f.short} | ${f.name} | ${flagWords(f.cloth)} | ${item ? `\`${item.id}\`` : 'not recorded'} |`;
    }),
    '',
    '## The code book',
    '',
    `${SIGNALS.length} signals. Flags are listed from the top of the hoist down.`,
    ...BOOK.flatMap((section) => [
      '',
      `### ${section.title}`,
      ...section.topics.flatMap((topic) => [
        '',
        `**${topic.title}**`,
        '',
        '| Code | Flags | Meaning | Source |',
        '|---|---|---|---|',
        ...topic.signals.map(([code]) => {
          const s = signal(code);
          return `| ${code} | ${hoistFor(code)!.map((id) => flagById(id).short).join(', ')} | ${s.meaning} | ${cite(s)} |`;
        }),
      ]),
    ]),
    '',
  ].join('\n');

  it('is these tables', async () => {
    await expect(text).toMatchFileSnapshot('../../docs/flag-hoists.md');
  });
});
