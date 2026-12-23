import React, { useId } from 'react';
import { Check } from 'lucide-react';

// One choice from a few, as native radios under their labels: one Tab stop,
// arrows to move, and the chosen one is announced. It carries a tick as well as
// the fill, so it is not shown by colour alone.
export function Picker<T extends string>({
  legend,
  name,
  choices,
  value,
  locked,
  hint,
  onPick,
}: {
  legend: string;
  name: string;
  choices: readonly { id: T; label: string }[];
  value: T | null;
  locked?: boolean;
  hint?: string;
  onPick: (id: T) => void;
}) {
  const hintId = useId();
  return (
    <fieldset className="ct-picker" aria-describedby={hint ? hintId : undefined}>
      <legend className="ct-label">{legend}</legend>
      <div>
        {choices.map(({ id, label }) => (
          <label key={id} className="ct-pick">
            <input
              type="radio"
              className="sr-only"
              name={name}
              checked={value === id}
              aria-disabled={locked || undefined}
              onChange={() => {
                if (!locked) onPick(id);
              }}
            />
            {label}
            {value === id && <Check className="ct-picktick" size={11} strokeWidth={4} aria-hidden="true" />}
          </label>
        ))}
      </div>
      {hint && (
        <p id={hintId} className="ct-pickhint">
          {hint}
        </p>
      )}
    </fieldset>
  );
}
