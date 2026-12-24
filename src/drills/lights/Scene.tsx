import React, { useId } from 'react';
import { useReducedMotion } from '../../lib/useReducedMotion';
import { SvgA11y, imgProps } from '../../lib/visualA11y';
import { COLOURS, DECK, Vessel, across, inSight } from './table';

// A vessel across dark water, from design/night-lights-mockup.html. Until the
// answer it draws the sky, the sea, the lights in sight and their reflections,
// and NOTHING of the vessel: a mast or a sail would name her. After it, her
// hull, masts and yard, turned to the same angle.

const WATERLINE = 228;
const HORIZON = 206;
const SCALE = 170;

type Point = [x: number, y: number];
type Place = [fore: number, side: number, height: number];

// What the hull hides is not worked out: every shape is drawn as the outline of
// its corners, which reads as solid from any side.
function outline(points: Point[]): string {
  const sorted = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const half = (list: Point[]) => {
    const chain: Point[] = [];
    for (const p of list) {
      for (;;) {
        const [o, a] = [chain[chain.length - 2], chain[chain.length - 1]];
        if (!o || (a[0] - o[0]) * (p[1] - o[1]) - (a[1] - o[1]) * (p[0] - o[0]) > 0) break;
        chain.pop();
      }
      chain.push(p);
    }
    return chain.slice(0, -1);
  };
  return [...half(sorted), ...half([...sorted].reverse())].map((p) => p.map((n) => n.toFixed(1)).join(' ')).join(' ');
}

const both = (list: Place[]): Place[] => list.flatMap(([f, s, h]): Place[] => (s === 0 ? [[f, s, h]] : [[f, s, h], [f, -s, h]]));
const HULL = both([
  [1.1, 0, 0.38], [0.95, 0, 0], [0.35, 0.26, 0.32], [0.3, 0.2, 0], [-1, 0.22, 0.3], [-0.95, 0.18, 0],
]);
const DECKHOUSE = both([[0.2, 0.2, 0.3], [-0.5, 0.2, 0.3], [0.1, 0.18, 0.6], [-0.45, 0.18, 0.6]]);
const SAILS: Place[][] = [
  [[0.1, 0, 1.28], [0.1, 0, 0.4], [-0.85, 0, 0.4]],
  [[0.2, 0, 1.2], [0.95, 0, 0.38], [0.2, 0, 0.38]],
];
// Lights above this are on a mast. The rest are on the hull.
const ON_A_MAST = 0.6;

const STARS = Array.from({ length: 46 }, (_, i) => (
  <circle
    key={i}
    cx={(i * 137.5) % 640}
    cy={((i * 61.8) % 165).toFixed(1)}
    r={i % 5 ? 0.6 : 1}
    fill="#cfdcff"
    opacity={(0.25 + (i % 4) * 0.12).toFixed(2)}
  />
));

export const Scene: React.FC<{ vessel: Vessel; bearing: number; revealed: boolean; a11y: SvgA11y }> = ({
  vessel,
  bearing,
  revealed,
  a11y,
}) => {
  const still = useReducedMotion();
  const id = useId().replace(/[^A-Za-z0-9_-]/g, '');
  const x = (fore: number, side: number) => 320 + SCALE * across(fore, side, bearing);
  const y = (height: number) => WATERLINE - SCALE * 0.8 * height;
  const shape = (corners: Place[]) => outline(corners.map(([f, s, h]): Point => [x(f, s), y(h)]));

  const aloft = vessel.lights.filter((l) => l.height > ON_A_MAST);
  const masts = [...new Set<number>(aloft.map((l) => l.fore))].map((fore) => ({
    fore,
    top: Math.max(...aloft.filter((l) => l.fore === fore).map((l) => l.height)),
  }));

  return (
    <svg viewBox="0 0 640 300" className="ct-scene" {...imgProps(a11y)}>
      <defs>
        <linearGradient id={`${id}sky`} x2="0" y2="1">
          <stop stopColor="#050b1c" />
          <stop offset="1" stopColor="#12244f" />
        </linearGradient>
        <linearGradient id={`${id}sea`} x2="0" y2="1">
          <stop stopColor="#0b1a3d" />
          <stop offset="1" stopColor="#040916" />
        </linearGradient>
        <filter id={`${id}glow`} x="-300%" y="-300%" width="700%" height="700%">
          <feGaussianBlur stdDeviation="6" />
        </filter>
        <filter id={`${id}water`} x="-300%" y="-50%" width="700%" height="200%">
          <feGaussianBlur stdDeviation="2.2 5" />
        </filter>
      </defs>
      <rect width="640" height={HORIZON} fill={`url(#${id}sky)`} />
      {STARS}
      <rect y={HORIZON} width="640" height={300 - HORIZON} fill={`url(#${id}sea)`} />

      {revealed && (
        <g className="ct-hull" fill="#31477f" stroke="#8fa3d6" strokeWidth="1.2" strokeLinejoin="round">
          {masts.map(({ fore, top }) => (
            <rect key={fore} x={x(fore, 0) - 1.5} y={y(top)} width="3" height={y(DECK) - y(top)} />
          ))}
          {/* Her yard, out to each light carried off the centreline. */}
          {aloft
            .filter((l) => l.side !== 0)
            .map((l) => (
              <line key={l.side} x1={x(l.fore, 0)} x2={x(l.fore, l.side)} y1={y(l.height)} y2={y(l.height)} />
            ))}
          {vessel.sail ? (
            SAILS.map((sail, i) => <polygon key={i} points={shape(sail)} />)
          ) : (
            <polygon points={shape(DECKHOUSE)} />
          )}
          <polygon points={shape(HULL)} />
        </g>
      )}

      {vessel.lights.map((light, i) => {
        if (!inSight(light, bearing)) return null;
        const at = { cx: x(light.fore, light.side), cy: y(light.height) };
        const fill = COLOURS[light.colour];
        return (
          <g key={i} className={light.flashing && !still ? 'ct-flashing' : undefined}>
            <ellipse
              cx={at.cx}
              cy={WATERLINE + 12 + light.height * 28}
              rx="3"
              ry={10 + light.height * 10}
              fill={fill}
              opacity="0.32"
              filter={`url(#${id}water)`}
            />
            <circle {...at} r="10" fill={fill} opacity="0.6" filter={`url(#${id}glow)`} />
            <circle {...at} r="4.6" fill={fill} />
            <circle {...at} r="1.8" fill="#fff" opacity="0.85" />
          </g>
        );
      })}
    </svg>
  );
};
