import React, { useId } from 'react';
import { COMPETITIONS, CompetitionChoice } from '../lib/competitions';
import { usePrefs } from '../lib/prefs';

const CHOICES: { id: CompetitionChoice; name: string }[] = [
  ...COMPETITIONS.map(({ id, name }) => ({ id, name })),
  { id: 'all', name: 'All topics' },
];

// design/components/CompetitionSwitch, with its label drawn. The group is
// named by the label and the pressed button together, so a screen reader
// hears "Preparing for Rendezvous" on the way in.
export const CompetitionSwitch: React.FC = () => {
  const { prefs, savePrefs } = usePrefs();
  const base = `prep-${useId().replace(/[^A-Za-z0-9_-]/g, '')}`;

  return (
    <div className="ct-switchrow">
      <span id={base} className="ct-label">
        Preparing for
      </span>
      <div className="ct-switch" role="group" aria-labelledby={`${base} ${base}-${prefs.competition}`}>
        {CHOICES.map(({ id, name }) => (
          <button
            key={id}
            id={`${base}-${id}`}
            type="button"
            aria-pressed={prefs.competition === id}
            onClick={() => savePrefs({ ...prefs, competition: id })}
          >
            {name}
          </button>
        ))}
      </div>
    </div>
  );
};
