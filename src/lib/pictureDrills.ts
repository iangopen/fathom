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

// A picture drill trains one skill: say what the picture is, or what it means.
// It is a list of questions the bank already has, run on the question screen,
// so an answer lands on the same ledger record as anywhere else.
//
// The ids are listed by hand. A drawing beside a question is not enough: some
// only illustrate a question about something else (ds-12 asks for a length,
// ss-08 for the minutes between signals), and those stay out.
// pictureDrills.test.tsx checks what can be checked.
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
  },
  {
    id: 'pic-distress',
    title: 'Distress signals',
    blurb: 'Recognise a signal that calls for help.',
    group: 'Signals',
    picture: DistressPicture,
    questionIds: ['di-01', 'di-02', 'di-03', 'di-04', 'di-05', 'di-06', 'di-07', 'di-08', 'di-20'],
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
  },
] as const satisfies readonly PictureDrill[];

export type PictureDrillId = (typeof PICTURE_DRILLS)[number]['id'];

export function pictureDrillById(id: string | undefined) {
  return PICTURE_DRILLS.find((d) => d.id === id);
}
