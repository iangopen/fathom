import React, { useId } from 'react';
import { COLOURS, KINDS, Light, Vessel, inSight, lightName, standing } from './table';

// Shown once the question is answered: her lights from above, each with its
// sector, and where the player is standing, beside the list of every light with
// its degrees and whether it is in sight.

const point = (radius: number, bearing: number): string => {
  const t = (bearing * Math.PI) / 180;
  return `${(radius * Math.sin(t)).toFixed(1)} ${(-radius * Math.cos(t)).toFixed(1)}`;
};

// Lights of one name share a sector, so they are one line in the list and one
// shape in the diagram.
function byName(lights: readonly Light[]): { light: Light; name: string; count: number }[] {
  const groups = new Map<string, { light: Light; name: string; count: number }>();
  for (const light of [...lights].sort((a, b) => b.height - a.height)) {
    const name = lightName(light);
    const group = groups.get(name);
    if (group) group.count++;
    else groups.set(name, { light, name, count: 1 });
  }
  return [...groups.values()];
}

export const Plan: React.FC<{ vessel: Vessel; bearing: number }> = ({ vessel, bearing }) => {
  const caption = useId();
  const groups = byName(vessel.lights);
  const rings = groups.filter((g) => g.light.kind === 'allRound');
  const radius = ({ light }: (typeof groups)[number]) =>
    light.kind === 'allRound'
      ? 46 - 8 * rings.findIndex((g) => g.light === light)
      : light.kind === 'masthead' || light.kind === 'stern'
        ? 74
        : 60;
  const [youX, youY] = point(90, bearing).split(' ');
  const [toX, toY] = point(84, bearing).split(' ');

  return (
    <div className="ct-lightsplan">
      <svg viewBox="-100 -100 200 200" role="img" aria-label="Her lights from above, bow at the top" aria-describedby={caption}>
        {groups.map((g) => {
          const { kind, colour } = g.light;
          const { from, to } = KINDS[kind];
          const on = inSight(g.light, bearing);
          const r = radius(g);
          const stroke = COLOURS[colour];
          return kind === 'allRound' ? (
            <circle key={g.name} r={r} fill="none" stroke={stroke} strokeWidth="3" opacity={on ? 0.95 : 0.3} />
          ) : (
            <path
              key={g.name}
              d={`M0 0L${point(r, from)}A${r} ${r} 0 ${to - from > 180 ? 1 : 0} 1 ${point(r, to)}Z`}
              fill={stroke}
              fillOpacity={on ? 0.16 : 0.04}
              stroke={stroke}
              strokeWidth="1.6"
              strokeOpacity={on ? 1 : 0.35}
            />
          );
        })}
        <path d="M0-24C9-12 8 8 6 20H-6C-8 8-9-12 0-24Z" fill="#31477f" stroke="#c9d3ea" />
        <line x1="0" y1="0" x2={toX} y2={toY} stroke="#fdb515" strokeDasharray="3 3" />
        <circle cx={youX} cy={youY} r="6" fill="#fdb515" />
      </svg>
      <div>
        <p id={caption}>{standing(bearing)} The gold dot is you.</p>
        <ul>
          {groups.map(({ light, name, count }) => {
            const on = inSight(light, bearing);
            return (
              <li key={name}>
                <i aria-hidden="true" style={{ background: COLOURS[light.colour], opacity: on ? 1 : 0.3 }} />
                <span>{count > 1 ? `${count} × ${name}` : name}</span>{' '}
                <span>
                  {KINDS[light.kind].degrees}°, {on ? 'in sight' : 'hidden from you'}
                </span>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
};
