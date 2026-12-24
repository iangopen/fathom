import React, { useId, useRef, useState } from 'react';
import { capitalise } from '../../lib/visualA11y';
import { FlagCloth, flagWords } from '../colregs/components/SignalFlagDisplay';
import { Flag, FlagId, flagById } from './flags';
import { Halyard } from './Halyard';

// One of every flag, picked by sight. A flag that is on the halyard is not in
// the locker. One Tab stop, and the arrow keys move along it, because forty Tab
// stops for every hoist would be no way to work.
const Locker: React.FC<{
  order: readonly Flag[];
  taken: readonly FlagId[];
  lettered: boolean;
  onPick: (id: FlagId) => void;
}> = ({ order, taken, lettered, onPick }) => {
  const [at, setAt] = useState(0);
  const row = useRef<HTMLDivElement>(null);
  const helpId = useId();
  // The letter that shows is in the button's name too.
  const named = (f: Flag) => (f.name.split(' ').includes(f.short) ? f.name : `${f.short}, ${f.name}`);

  const move = (e: React.KeyboardEvent) => {
    const all = [...row.current!.querySelectorAll('button')];
    const wraps = all.findIndex((b) => b.offsetTop > all[0].offsetTop);
    const across = wraps < 0 ? all.length : wraps;
    const step = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: across, ArrowUp: -across }[e.key];
    const to = e.key === 'Home' ? 0 : e.key === 'End' ? all.length - 1 : step === undefined ? -1 : at + step;
    if (!all[to]) return;
    e.preventDefault();
    setAt(to);
    all[to].focus();
  };

  return (
    <div>
      <p id={helpId} className="ct-label" style={{ margin: 0 }}>
        The locker has one of each flag. With a keyboard, move along it with the arrow keys.
      </p>
      <div ref={row} role="toolbar" aria-label="Flag locker" aria-describedby={helpId} className="ct-locker" onKeyDown={move}>
        {order.map((f, i) => {
          const gone = taken.includes(f.id);
          const words = flagWords(f.cloth);
          return (
            <button
              key={f.id}
              type="button"
              tabIndex={i === at ? 0 : -1}
              aria-label={(lettered ? `${named(f)}: ${words}` : capitalise(words)) + (gone ? ', on the halyard' : '')}
              aria-disabled={gone || undefined}
              onFocus={() => setAt(i)}
              onClick={() => !gone && onPick(f.id)}
            >
              <FlagCloth flag={f.cloth} />
              {lettered && <span aria-hidden="true">{f.short}</span>}
            </button>
          );
        })}
      </div>
    </div>
  );
};

// A hoist being made: the locker, and the halyard it is bent on to.
export const Build: React.FC<{
  label: string;
  flags: readonly FlagId[];
  order: readonly Flag[];
  lettered: boolean;
  // Says what changed, for the live region.
  onChange: (flags: FlagId[], said: string) => void;
}> = ({ label, flags, order, lettered, onChange }) => {
  const change = (next: FlagId[]) =>
    onChange(
      next,
      next.length === 0 ? 'The halyard is empty.' : `${next.length} ${next.length === 1 ? 'flag' : 'flags'} on the halyard.`
    );
  return (
    <div className="ct-hoistbuild">
      <div>
        <Halyard label={label} flags={flags} empty="Pick flags from the locker, top one first." />
        <button
          type="button"
          className="ct-ghost"
          style={{ marginTop: 10 }}
          aria-disabled={flags.length === 0 || undefined}
          onClick={() => flags.length > 0 && change(flags.slice(0, -1))}
        >
          Take off the last flag
        </button>
      </div>
      <Locker
        order={order}
        taken={flags}
        lettered={lettered}
        // Longer than any code here, so that a slip can be made and seen.
        onPick={(id) => flags.length < 4 && change([...flags, id])}
      />
    </div>
  );
};

// What a hoist is, flag by flag, once it may be told.
export const Told: React.FC<{ hoist: { flag: Flag; repeats: string | null }[] }> = ({ hoist }) => (
  <ul className="ct-hoisttold">
    {hoist.map(({ flag, repeats }) => (
      <li key={flag.id}>
        <FlagCloth flag={flagById(flag.id).cloth} />
        <span>
          <strong>{flag.name}</strong>
          {repeats && `: repeats ${repeats}`}
        </span>
      </li>
    ))}
  </ul>
);
