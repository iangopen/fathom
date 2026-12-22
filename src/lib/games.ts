import type { ComponentType } from 'react';
import { BellsPicture } from '../drills/bells/BellsPicture';
import { BELLS_BLURB } from '../drills/bells/table';
import { CompassPicture, RelativePicture } from '../drills/compass/GamePictures';
import { GAME_BLURBS } from '../drills/compass/blurbs';
import { SemaphorePicture } from '../drills/semaphore/Chart';
import { SEMAPHORE_BLURB } from '../drills/semaphore/table';
import { categoryById } from './syllabus';

// The games on the welcome page, one tile each, in this order. To add a game,
// add one entry: `drillId` is an id in src/drills/index.ts, `focus` is what
// that drill is opened on, `picture` is its tile's drawing (decorative inline
// SVG in the --ct-* colours, aria-hidden), and the tile, the grid and the trail
// follow.
export interface Game {
  id: string;
  title: string;
  description: string;
  drillId: string;
  focus: string;
  picture: ComponentType;
}

// A game that is also a syllabus card takes its name from there. Its
// description comes from the drill's own menu, not the card: the card covers
// the whole topic, which is more than the game asks.
function fromSyllabus(categoryId: string): Pick<Game, 'id' | 'title'> {
  const cat = categoryById(categoryId);
  if (!cat) throw new Error(`No syllabus category '${categoryId}'`);
  return { id: cat.id, title: cat.name };
}

export const GAMES: Game[] = [
  {
    ...fromSyllabus('compass'),
    description: GAME_BLURBS.compass,
    drillId: 'compass',
    focus: 'compass',
    picture: CompassPicture,
  },
  {
    ...fromSyllabus('relative'),
    description: GAME_BLURBS.relative,
    drillId: 'compass',
    focus: 'relative',
    picture: RelativePicture,
  },
  {
    ...fromSyllabus('bells'),
    description: BELLS_BLURB,
    drillId: 'bells',
    focus: 'bells',
    picture: BellsPicture,
  },
  {
    ...fromSyllabus('semaphore'),
    description: SEMAPHORE_BLURB,
    drillId: 'semaphore',
    focus: 'semaphore',
    picture: SemaphorePicture,
  },
];
