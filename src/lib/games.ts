import { categoryById } from './syllabus';

// The games on the welcome page, one tile each, in this order. To add a game,
// add one entry: `drillId` is an id in src/drills/index.ts, `focus` is what
// that drill is opened on, and the tile, the grid and the trail follow.
export interface Game {
  id: string;
  title: string;
  description: string;
  drillId: string;
  focus: string;
}

// A game that is also a syllabus card takes its name and description from
// there, so they are written once.
function fromSyllabus(categoryId: string): Pick<Game, 'id' | 'title' | 'description'> {
  const cat = categoryById(categoryId);
  if (!cat) throw new Error(`No syllabus category '${categoryId}'`);
  return { id: cat.id, title: cat.name, description: cat.blurb };
}

export const GAMES: Game[] = [
  { ...fromSyllabus('compass'), drillId: 'compass', focus: 'compass' },
  { ...fromSyllabus('relative'), drillId: 'compass', focus: 'relative' },
];
