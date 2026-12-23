import type { ComponentType } from 'react';
import {
  BoatPicture,
  DistressPicture,
  FlagsPicture,
  LightsPicture,
  MarksPicture,
  ShapesPicture,
  SoundsPicture,
} from '../components/DrillPictures';
import type { ColregsQuestion } from '../drills/colregs/constants';
import { shuffle } from './shuffle';

// A picture drill trains one skill: say what the picture is, or what it means.
// It is a list of questions the bank already has, run on the question screen,
// so an answer lands on the same ledger record as anywhere else.
//
// The ids are listed by hand. A drawing beside a question is not enough: some
// only illustrate a question about something else (ds-12 asks for a length,
// ss-08 for the minutes between signals), and those stay out.
// pictureDrills.test.tsx checks what can be checked.
//
// A drill asks in its own words. The bank's prompt says in words what the
// picture shows, which suits a written test; here the seeing is the exercise,
// so `prompt` leaves it to the player. THE RULE: a drill prompt never says a
// colour, a shape, a count or a blast from its own picture. It adds only what
// the picture cannot show, and only where a second option would be right
// without it: those are in `prompts`, each with its reason. The words are
// still there for a player who needs them, in the picture's description.
// Everywhere else the question is asked as the bank has it.
//
// To add one: an entry here, and its id in TILES (./games). Its pool
// (poolFor), settings, menu, exam and best scores follow. Its id must not be a
// bank category or a syllabus card, which is what `pic-` is for, and must not
// change: settings and best scores are stored under it.
export interface PictureDrill {
  id: string;
  title: string;
  // One line, on the tile and on the drill's own menu.
  blurb: string;
  // Its heading on the front page.
  group: FrontPageGroup;
  // The tile's picture. Decorative; never a photograph, which needs a credit.
  picture: ComponentType;
  questionIds: readonly string[];
  // What the drill asks, and the questions that need something else asked.
  prompt: string;
  prompts?: Readonly<Record<string, string>>;
  // Where the answer is the name of the thing itself: every question's name.
  // The options are then the right name and three of the others.
  names?: Readonly<Record<string, string>>;
}

// The front page's headings, in order.
export const FRONT_PAGE_GROUPS = ['Rules of the road', 'Navigation', 'Signals', 'Seamanship'] as const;
export type FrontPageGroup = (typeof FRONT_PAGE_GROUPS)[number];

export const PICTURE_DRILLS = [
  {
    id: 'pic-lights',
    title: 'Night lights',
    blurb: 'Say what a vessel is from the lights she shows at night.',
    group: 'Rules of the road',
    picture: LightsPicture,
    questionIds: [
      'nl-21', 'nl-22', 'nl-23', 'nl-24', 'nl-25', 'nl-26', 'nl-27',
      'nl-28', 'nl-29', 'nl-30', 'nl-31', 'nl-32', 'nl-33',
    ],
    prompt: 'What is this vessel?',
    prompts: {
      // Rule 23(d)(ii): a power-driven vessel under 7 metres may show the same
      // light, and "less than 12 metres underway" is an option.
      'nl-22': 'This vessel is more than 12 metres in length. What is she?',
      // Rule 24(e)(i): a vessel being towed shows the same lights, and is an
      // option.
      'nl-25': 'No other vessel is near her. What is this vessel?',
      // A still picture cannot flash. The Rules are named because a submarine,
      // an option, has a flashing light of her own that is not in them.
      'nl-33': 'One of these lights is flashing. Under the International Rules, what is this vessel?',
    },
  },
  {
    id: 'pic-shapes',
    title: 'Day shapes',
    blurb: 'Say what a vessel is doing from the shapes she shows by day.',
    group: 'Rules of the road',
    picture: ShapesPicture,
    questionIds: [
      'ds-01', 'ds-03', 'ds-04', 'ds-07', 'ds-08', 'ds-10',
      'vt-01', 'vt-02', 'vt-03', 'vt-04', 'vt-05', 'vt-06',
    ],
    prompt: 'What is this vessel?',
    prompts: {
      // The answer is what it tells you, not one kind of vessel.
      'ds-04': 'What does this tell you about the vessel?',
      // Rule 3(g)(v) counts her as restricted in her ability to manoeuvre too,
      // which is an option.
      'ds-08': 'What is this vessel? Choose the most exact answer.',
      // It means this only beside a fishing vessel's own signal, which is not
      // drawn.
      'ds-10': 'A vessel fishing, but not trawling, shows this as well as her usual signal. What does it tell you?',
    },
  },
  {
    id: 'pic-sounds',
    title: 'Sound signals',
    blurb: 'Say what a signal on the whistle or the bell means.',
    group: 'Rules of the road',
    picture: SoundsPicture,
    questionIds: [
      'ss-01', 'ss-02', 'ss-03', 'ss-04', 'ss-05', 'ss-06', 'ss-09',
      'ss-10', 'ss-11', 'ss-12', 'ss-13', 'ss-14', 'ss-15',
    ],
    // What a signal means depends on where it is heard. The International
    // Rules are named wherever the Inland Rules give the blasts another meaning.
    prompt: 'In fog, you hear this from a vessel you cannot see. What is she?',
    prompts: {
      'ss-01': 'In sight of one another, under the International Rules. What does this mean?',
      'ss-02': 'In sight of one another, under the International Rules. What does this mean?',
      'ss-03': 'In sight of one another, under the International Rules. What does this mean?',
      // The answer is a list of vessels.
      'ss-06': 'In fog, you hear this from a vessel you cannot see. Which vessel could she be?',
      // The same in either set of Rules, and in any visibility.
      'ss-09': 'What does this mean?',
      // The same drawing as ss-04. Clear weather is the difference.
      'ss-10':
        'In clear weather, under the International Rules, you hear this from a vessel you cannot see. What is she signalling?',
      'ss-11': 'In a narrow channel, under the International Rules. What does this mean?',
      'ss-12': 'In a narrow channel, under the International Rules. What does this mean?',
      'ss-13': 'In a narrow channel, under the International Rules. What does this mean?',
    },
  },
  {
    id: 'pic-marks',
    title: 'Buoys and marks',
    blurb: 'Name a mark from its shape and colours, or say which side to pass it.',
    group: 'Navigation',
    picture: MarksPicture,
    questionIds: [
      'by-01', 'by-02', 'by-04', 'by-05', 'by-06', 'by-07',
      'by-09', 'by-11', 'by-12', 'by-14', 'by-15', 'by-19',
    ],
    prompt: 'What is this mark?',
    prompts: {
      // Lateral colours are the other way round outside Region B.
      'by-01': 'Entering a channel from seaward in the United States. What is this mark?',
      'by-02': 'Entering a channel from seaward in the United States. What is this mark?',
      'by-14': 'Following the Intracoastal Waterway in the conventional direction, which side do you leave this on?',
      'by-15': 'Following the Intracoastal Waterway in the conventional direction, which side do you leave this on?',
      // In Region A the same mark is left on the other side, also an option.
      'by-19':
        'In the United States, returning from seaward, how do you pass this to stay in the preferred channel?',
    },
  },
  {
    id: 'pic-flags',
    title: 'Signal flags',
    blurb: 'Say what a code flag means when it is flown by itself.',
    group: 'Signals',
    picture: FlagsPicture,
    questionIds: [
      'sf-01', 'sf-02', 'sf-03', 'sf-04', 'sf-05', 'sf-06', 'sf-07', 'sf-08',
      'sf-09', 'sf-10', 'sf-11', 'sf-12', 'sf-13', 'sf-14', 'sf-15',
    ],
    prompt: 'What does this flag mean?',
  },
  {
    id: 'pic-distress',
    title: 'Distress signals',
    blurb: 'Recognise a signal that calls for help.',
    group: 'Signals',
    picture: DistressPicture,
    questionIds: ['di-01', 'di-02', 'di-03', 'di-04', 'di-05', 'di-06', 'di-07', 'di-08', 'di-20'],
    prompt: 'Which signal is this?',
    names: {
      'di-01': 'Parachute flare',
      'di-02': 'Hand flare',
      'di-03': 'Orange smoke',
      'di-04': 'Red star rockets',
      'di-05': 'November over Charlie',
      'di-06': 'Square flag and ball',
      'di-07': 'Arms raised and lowered',
      'di-08': 'Flames on the vessel',
      // Not a listed distress signal. The explanation says so.
      'di-20': 'Dye marker',
    },
  },
  {
    id: 'pic-boat',
    title: 'Parts of the boat',
    blurb: 'Name the part picked out on the boat.',
    group: 'Seamanship',
    picture: BoatPicture,
    questionIds: [
      'dk-01', 'dk-02', 'dk-03', 'dk-04', 'dk-05', 'dk-06',
      'dk-07', 'dk-08', 'dk-09', 'dk-10', 'dk-11', 'dk-12',
    ],
    prompt: 'What is the highlighted part called?',
    prompts: {
      // "The quarter" is an option, and is a part there but not the end.
      'dk-02': 'What is the highlighted end called?',
      // "The stern" is an option, and is the whole end.
      'dk-03': 'What is the highlighted surface called?',
      // "The chine" is an option, and from the side can be the same edge.
      'dk-04': "The highlighted part lies on the boat's centreline. What is it called?",
      'dk-06': 'What is the highlighted distance called?',
      'dk-07': 'What is the highlighted distance called?',
      'dk-09': 'What is the highlighted line called?',
      'dk-10': 'What is the highlighted distance called?',
      // "A bulkhead" is an option, and from above looks the same.
      'dk-11': 'The crew sit on the highlighted part. What is it called?',
      // Every option is a place, not a part.
      'dk-12': 'Where in the boat is the highlighted part?',
    },
  },
] as const satisfies readonly PictureDrill[];

export type PictureDrillId = (typeof PICTURE_DRILLS)[number]['id'];

export function pictureDrillById(id: string | undefined): (PictureDrill & { id: PictureDrillId }) | undefined {
  return PICTURE_DRILLS.find((d) => d.id === id);
}

// A bank question as a drill asks it: a copy under the same id, with the same
// explanation, so the ledger record and the citation do not change. The wrong
// names are drawn again each time.
export function asDrillAsks(drill: PictureDrill, question: ColregsQuestion): ColregsQuestion {
  const { id } = question;
  const asked = { ...question, prompt: drill.prompts?.[id] ?? drill.prompt };
  if (!drill.names) return asked;
  const others = drill.questionIds.filter((other) => other !== id).map((other) => drill.names![other]);
  return { ...asked, correctAnswer: drill.names[id], options: [drill.names[id], ...shuffle(others).slice(0, 3)] };
}
