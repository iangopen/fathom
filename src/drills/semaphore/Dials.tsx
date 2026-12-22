import React from 'react';
import { DIRECTIONS, Direction, Pose, directionWords } from './table';

// One arm's eight positions, laid out round it as they look from in front.
// Native radios in turning order, so one Tab stop and the arrows turn the arm.
const CELL: Record<Direction, [row: number, column: number]> = {
  3: [1, 1], 4: [1, 2], 5: [1, 3],
  2: [2, 1], 6: [2, 3],
  1: [3, 1], 0: [3, 2], 7: [3, 3],
};

const Dial: React.FC<{
  arm: 'right' | 'left';
  value: Direction;
  locked: boolean;
  onTurn: (d: Direction) => void;
}> = ({ arm, value, locked, onTurn }) => (
  <fieldset className="ct-picker">
    <legend className="ct-label">Signaller&rsquo;s {arm} arm</legend>
    <div className="ct-dial">
      {DIRECTIONS.map((d) => (
        <label key={d} className="ct-pick" style={{ gridRow: CELL[d][0], gridColumn: CELL[d][1] }}>
          <input
            type="radio"
            className="sr-only"
            name={`semaphore-${arm}`}
            checked={value === d}
            aria-disabled={locked || undefined}
            onChange={() => {
              if (!locked) onTurn(d);
            }}
          />
          <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
            <path
              d="M12 4V19M6 13L12 19L18 13"
              transform={`rotate(${d * 45} 12 12)`}
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          <span className="sr-only">{directionWords(arm, d)}</span>
        </label>
      ))}
    </div>
  </fieldset>
);

// The signaller faces you, so their right arm is on your left.
export const Dials: React.FC<{ pose: Pose; locked?: boolean; onChange: (p: Pose) => void }> = ({
  pose,
  locked = false,
  onChange,
}) => (
  <div className="ct-dials">
    <Dial arm="right" value={pose.right} locked={locked} onTurn={(right) => onChange({ ...pose, right })} />
    <Dial arm="left" value={pose.left} locked={locked} onTurn={(left) => onChange({ ...pose, left })} />
  </div>
);
