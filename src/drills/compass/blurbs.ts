import { GameType } from '../../types';

// What each compass game asks, in one sentence. Written once: the drill's own
// menu (ControlPanel) and the welcome page's tiles (src/lib/games.ts) both
// read it, so a tile cannot promise something the game does not do.
export const GAME_BLURBS: Record<GameType, string> = {
  compass:
    'The 32-point rose: name the point you are asked for, from north round to north again.',
  relative:
    'The same 32 points read off your own head: ahead, bow, beam, quarter, astern, port and starboard.',
};
