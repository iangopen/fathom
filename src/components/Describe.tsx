import React, { useState } from 'react';
import { usePrefs } from '../lib/prefs';

// The Describe button under a drawing, and the description. It is ONE element,
// hidden or shown: the drawing points at `id` with aria-describedby, so that
// has to resolve to the same single node open or closed. Never render a second,
// visible copy.
//
// It follows the "Show drawing descriptions" setting until its own button is
// pressed. Key the panel it is in on the question, so the next one starts from
// the setting again.
export const Describe: React.FC<{ id: string; text: string }> = ({ id, text }) => {
  const { prefs } = usePrefs();
  const [chosen, setChosen] = useState<boolean | null>(null);
  const open = chosen ?? prefs.showDescriptions;
  return (
    <>
      <button
        type="button"
        className="ct-describe"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setChosen(!open)}
      >
        {open ? 'Hide description' : 'Describe'}
      </button>
      <p id={id} className={open ? 'ct-describe-text' : 'sr-only'}>
        {text}
      </p>
    </>
  );
};
