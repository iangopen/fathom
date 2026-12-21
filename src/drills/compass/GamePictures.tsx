import React from 'react';
import { CompassPoint } from '../../types';
import { COMPASS_POINTS, RELATIVE_POINTS } from './constants';

// The pictures on the welcome page's game tiles (src/lib/games.ts). They are
// decoration: aria-hidden, so a tile is named by its title and blurb alone.
// The ring is drawn from the same 32 points the game asks, so a picture cannot
// show a rose the game does not have.

const R = 74;
const TICK: Record<CompassPoint['type'], number> = {
  cardinal: 20,
  intercardinal: 15,
  'secondary-intercardinal': 10,
  'tertiary-intercardinal': 6,
};

function Rose({
  points,
  picked,
  top,
  children,
}: {
  points: CompassPoint[];
  // The index of the one point picked out in gold.
  picked: number;
  // What the top of the rose says.
  top: string;
  children?: React.ReactNode;
}) {
  return (
    <svg viewBox="0 0 200 200" aria-hidden="true" focusable="false">
      <text
        x="100"
        y="21"
        textAnchor="middle"
        fill="var(--ct-heading)"
        style={{ fontFamily: 'var(--ct-font-title)', fontWeight: 600, fontSize: 22 }}
      >
        {top}
      </text>
      <g transform="translate(100 114)" stroke="var(--ct-brass)" strokeLinecap="round">
        <g strokeWidth="2" opacity="0.7">
          <circle r={R} fill="none" />
          {points.map((p) => (
            <line
              key={p.index}
              data-point={p.index}
              y1={-R}
              y2={TICK[p.type] - R}
              transform={`rotate(${p.angle})`}
            />
          ))}
        </g>
        {children}
        <g transform={`rotate(${points[picked].angle})`} data-picked={picked}>
          <line y1={-34} y2={-R} strokeWidth="5" />
          <circle cy={-R} r="9" fill="var(--ct-gold)" strokeWidth="2" />
        </g>
      </g>
    </svg>
  );
}

export const CompassPicture: React.FC = () => (
  <Rose points={COMPASS_POINTS} picked={6} top={COMPASS_POINTS[0].abbr}>
    {/* The four-pointed star at the centre of a printed rose. */}
    <path
      d="M0-46 7-7 46 0 7 7 0 46-7 7-46 0-7-7Z"
      fill="var(--ct-panel)"
      strokeWidth="2"
      strokeLinejoin="round"
    />
  </Rose>
);

export const RelativePicture: React.FC = () => (
  <Rose points={RELATIVE_POINTS} picked={28} top={RELATIVE_POINTS[0].full}>
    {/* Own vessel from above, bow up: hull, then her deckhouse. */}
    <path
      d="M0-42C12-26 16-10 16 6L13 38H-13L-16 6C-16-10-12-26 0-42Z"
      fill="var(--ct-panel)"
      strokeWidth="3"
      strokeLinejoin="round"
    />
    <rect x="-8" y="2" width="16" height="20" rx="3" fill="none" strokeWidth="2" />
  </Rose>
);
