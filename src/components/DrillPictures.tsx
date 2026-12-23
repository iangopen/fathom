import React from 'react';
import { BoatPartDisplay } from '../drills/colregs/components/BoatPartDisplay';
import { BuoyDisplay } from '../drills/colregs/components/BuoyDisplay';
import { DistressDisplay } from '../drills/colregs/components/DistressDisplay';
import { SignalFlagDisplay } from '../drills/colregs/components/SignalFlagDisplay';
import { VesselProfile } from '../drills/colregs/components/VesselProfile';

// The picture drills' tiles. Five are the drill's own drawing, which
// .ct-drillpicture strips of its frame and enlarges. Lights and sounds have a
// simple one instead: the lights diagram is a tall plan with labels too small
// to read here, and the sound diagram has a Play button, which cannot go
// inside a tile that is itself a button.
//
// The welcome page hides every tile picture from assistive tech.

const drawn = (drawing: React.ReactNode): React.FC => () => <span className="ct-drillpicture">{drawing}</span>;

export const ShapesPicture = drawn(<VesselProfile type="ram" />);
export const MarksPicture = drawn(<BuoyDisplay type="cardinal-north" />);
export const FlagsPicture = drawn(<SignalFlagDisplay flag="charlie" />);
export const DistressPicture = drawn(<DistressDisplay signal="parachute-flare" />);
export const BoatPicture = drawn(<BoatPartDisplay part="bow" />);

// A power-driven vessel at night, seen from ahead: her masthead light over her
// sidelights, green on her starboard side, which is on your left.
export const LightsPicture: React.FC = () => (
  <svg viewBox="0 0 200 200" aria-hidden="true" focusable="false">
    <path d="M100 58V104M80 104H120L126 126H74ZM52 126H148L132 164H68Z" fill="var(--ct-panel)" stroke="var(--ct-line)" strokeWidth="2" strokeLinejoin="round" />
    <path d="M20 170H180M44 182H156" stroke="var(--ct-line)" strokeWidth="2" strokeLinecap="round" opacity="0.6" />
    {[
      [100, 50, 'var(--ct-ink)'],
      [58, 118, 'var(--ct-stbd)'],
      [142, 118, 'var(--ct-port)'],
    ].map(([x, y, colour]) => (
      <g key={x} fill={colour as string}>
        <circle cx={x} cy={y} r="19" opacity="0.25" />
        <circle cx={x} cy={y} r="9" />
      </g>
    ))}
  </svg>
);

// A horn, and one prolonged and two short blasts.
export const SoundsPicture: React.FC = () => (
  <svg viewBox="0 0 200 200" aria-hidden="true" focusable="false">
    <g stroke="var(--ct-brass)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" fill="none">
      <path d="M40 74H62L118 42V122L62 90H40Z" fill="var(--ct-panel)" />
      <path d="M134 66Q144 82 134 98M150 54Q168 82 150 110" />
    </g>
    <g fill="var(--ct-gold)">
      <rect x="30" y="148" width="76" height="18" rx="9" />
      <rect x="120" y="148" width="20" height="18" rx="9" />
      <rect x="154" y="148" width="20" height="18" rx="9" />
    </g>
  </svg>
);
