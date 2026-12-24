import { DrillConfig } from '../types';
import CompassDrill from './compass';
import BellsDrill from './bells';
import SemaphoreDrill from './semaphore';
import HoistsDrill from './hoists';
import LightsDrill from './lights';
import ColregsDrill from './colregs';

// The hub is the syllabus index in src/lib/syllabus.ts, not this list. A drill
// here is the engine a syllabus category is routed to (see drillTargetFor),
// which is why there are fewer entries here than cards on the hub.
export const DRILLS: DrillConfig[] = [
  {
    id: 'compass',
    title: 'Compass & Relative Bearings',
    description: 'Master the 32-point compass rose and relative ship bearings.',
    component: CompassDrill,
  },
  {
    id: 'bells',
    title: "Ship's Bells & 24-hour Time",
    description: "Ship's bells, the watches and the 24-hour clock.",
    component: BellsDrill,
  },
  {
    id: 'semaphore',
    title: 'Sending and receiving',
    description: 'Flag semaphore, letter by letter and as a whole message.',
    component: SemaphoreDrill,
  },
  {
    id: 'hoists',
    title: 'Flag hoists',
    description: 'Code flags in hoists of two and three, with the code book.',
    component: HoistsDrill,
  },
  {
    id: 'lights',
    title: 'Night lights',
    description: 'What a vessel is, from the lights she shows at night.',
    component: LightsDrill,
  },
  {
    id: 'colregs',
    title: 'COLREGS',
    description: 'Navigation lights, sound signals, vessel hierarchy, and day shapes.',
    component: ColregsDrill,
  },
];
