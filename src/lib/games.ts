import type { ComponentType } from 'react';
import { BellsPicture } from '../drills/bells/BellsPicture';
import { BELLS_BLURB } from '../drills/bells/table';
import { LightsPicture } from '../components/DrillPictures';
import { LIGHTS_BLURB, LIGHTS_TITLE } from '../drills/lights/table';
import { CompassPicture, RelativePicture } from '../drills/compass/GamePictures';
import { GAME_BLURBS } from '../drills/compass/blurbs';
import { SemaphorePicture } from '../drills/semaphore/Chart';
import { SEMAPHORE_BLURB } from '../drills/semaphore/table';
import { HoistPicture } from '../drills/hoists/Halyard';
import { HOISTS_BLURB } from '../drills/hoists/table';
import { COLREGS_QUESTIONS } from '../drills/colregs/constants';
import { FRONT_PAGE_GROUPS, FrontPageGroup, PICTURE_DRILLS, PictureDrillId, pictureDrillById } from './pictureDrills';
import { categoryById } from './syllabus';

// The welcome page: the five games, Night lights and the picture drills
// (./pictureDrills), one tile each. `drillId` is an id in src/drills/index.ts, `focus` is what
// that drill is opened on, `picture` is its tile's drawing (decorative, in the
// --ct-* colours). To add a game, add an entry to GAMES and its line in TILES;
// the tile, its heading and the trail follow.
export interface Tile {
  id: string;
  title: string;
  description: string;
  group: FrontPageGroup;
  drillId: string;
  focus: string;
  picture: ComponentType;
  // The syllabus card it trains, where it has questions of its own instead of
  // the bank's. drillForTopic reads it.
  topic?: string;
}

// A game that is also a syllabus card takes its name from there. Its
// description comes from the drill's own menu, not the card: the card covers
// the whole topic, which is more than the game asks.
function fromSyllabus(categoryId: string): Pick<Tile, 'id' | 'title'> {
  const cat = categoryById(categoryId);
  if (!cat) throw new Error(`No syllabus category '${categoryId}'`);
  return { id: cat.id, title: cat.name };
}

export const GAMES: Tile[] = [
  {
    ...fromSyllabus('compass'),
    description: GAME_BLURBS.compass,
    group: 'Navigation',
    drillId: 'compass',
    focus: 'compass',
    picture: CompassPicture,
  },
  {
    ...fromSyllabus('relative'),
    description: GAME_BLURBS.relative,
    group: 'Navigation',
    drillId: 'compass',
    focus: 'relative',
    picture: RelativePicture,
  },
  {
    ...fromSyllabus('bells'),
    description: BELLS_BLURB,
    group: 'Seamanship',
    drillId: 'bells',
    focus: 'bells',
    picture: BellsPicture,
  },
  {
    ...fromSyllabus('semaphore'),
    description: SEMAPHORE_BLURB,
    group: 'Signals',
    drillId: 'semaphore',
    focus: 'semaphore',
    picture: SemaphorePicture,
  },
  {
    ...fromSyllabus('hoists'),
    description: HOISTS_BLURB,
    group: 'Signals',
    drillId: 'hoists',
    focus: 'hoists',
    picture: HoistPicture,
  },
];

// Not one of GAMES: it has the picture drills' settings, not a run's Time, and
// it is no syllabus card.
const NIGHT_LIGHTS: Tile = {
  id: 'night-lights',
  title: LIGHTS_TITLE,
  description: LIGHTS_BLURB,
  group: 'Rules of the road',
  drillId: 'lights',
  focus: 'lights',
  picture: LightsPicture,
  topic: 'lights',
};

const game = (id: string): Tile => GAMES.find((g) => g.id === id)!;

function picture(id: PictureDrillId): Tile {
  const { title, blurb, group, picture } = pictureDrillById(id)!;
  return { id, title, description: blurb, group, drillId: 'colregs', focus: id, picture };
}

// Every tile. The order here is the order under each heading.
export const TILES: Tile[] = [
  NIGHT_LIGHTS,
  picture('pic-shapes'),
  picture('pic-sounds'),
  game('compass'),
  game('relative'),
  picture('pic-marks'),
  picture('pic-flags'),
  game('hoists'),
  game('semaphore'),
  picture('pic-distress'),
  picture('pic-boat'),
  game('bells'),
];

export const FRONT_PAGE = FRONT_PAGE_GROUPS.map((name) => ({
  name,
  tiles: TILES.filter((t) => t.group === name),
}));

// The drill that trains a topic, if there is one: the one that says so, or the
// picture drill whose questions are that topic's. A quiz's result links to it.
export function drillForTopic(topic: string): Tile | undefined {
  const own = TILES.find((t) => t.topic === topic);
  if (own) return own;
  const source = categoryById(topic)?.source;
  const theirs = new Set(COLREGS_QUESTIONS.filter((q) => q.category === source).map((q) => q.id));
  const drill = PICTURE_DRILLS.find((d) => d.questionIds.some((id) => theirs.has(id)));
  return drill && TILES.find((t) => t.id === drill.id);
}
