import React from 'react';
import { INTERVAL, Pose, describePose, samePose } from './table';

// The signaller, facing you: the game, the chart and the welcome tile all draw
// this one figure, with its arms set from ./table.

// The semaphore flag's own colours, the same in both themes.
const RED = '#d0202e';
const YELLOW = '#ffd23f';

// An arm drawn pointing straight down and turned to its direction. The flag is
// on the staff, which carries on the line of the forearm.
function Arm({ side, degrees, waved }: { side: 'right' | 'left'; degrees: number; waved: boolean }) {
  // The signaller's right shoulder is on the viewer's left.
  const x = side === 'right' ? 89 : 111;
  const out = side === 'right' ? -1 : 1;
  return (
    <g transform={`translate(${x} 88) rotate(${degrees})`} data-arm={side}>
      <g className={waved ? (side === 'left' ? 'ct-sem-wave is-left' : 'ct-sem-wave') : undefined}>
        <path d="M0 0V40" stroke="var(--ct-sem-ground)" strokeWidth="15" strokeLinecap="round" />
        <path d="M0 0V40" stroke="var(--ct-ink)" strokeWidth="10" strokeLinecap="round" />
        <path d="M0 40V78" stroke="var(--ct-ink)" strokeWidth="3" />
        <g transform={`translate(0 50) scale(${out} 1)`}>
          <path d="M0 0H26V26Z" fill={RED} />
          <path d="M0 0V26H26Z" fill={YELLOW} />
          <path d="M0 0H26V26H0Z" fill="none" stroke="var(--ct-ink)" strokeWidth="2" />
        </g>
      </g>
    </g>
  );
}

export const Signaller: React.FC<{
  pose: Pose;
  waved?: boolean;
  // Named by arm position, unless something beside it already says so.
  decorative?: boolean;
}> = ({ pose, waved = false, decorative = false }) => {
  // Both straight down: lean them inwards so the staffs cross.
  const crossed = samePose(pose, INTERVAL);
  const naming = decorative
    ? { 'aria-hidden': true as const, focusable: false }
    : { role: 'img', 'aria-label': `Signaller: ${describePose(pose, waved)}` };
  return (
    <svg viewBox="0 0 200 200" className="ct-signaller" {...naming}>
      <path d="M86 128H114L118 192H104L100 146 96 192H82Z" fill="var(--ct-muted)" />
      <path d="M84 82Q100 74 116 82L114 132H86Z" fill="var(--ct-ink)" />
      <circle cx="100" cy="60" r="13" fill="var(--ct-ink)" />
      <Arm side="right" degrees={crossed ? -16 : pose.right * 45} waved={waved} />
      <Arm side="left" degrees={crossed ? 16 : pose.left * 45} waved={waved} />
      {waved && (
        <g stroke="var(--ct-brass)" strokeWidth="3" strokeLinecap="round" fill="none">
          <path d="M62 22Q72 12 84 10M138 22Q128 12 116 10" />
          <path d="M14 78Q16 66 22 58M186 78Q184 66 178 58" />
        </g>
      )}
    </svg>
  );
};
