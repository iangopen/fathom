import React from 'react';
import { ALPHABET, LETTERS, describePose } from './table';
import { Signaller } from './Signaller';

// The whole alphabet, as the event's Manual gives it to you.
export const Chart: React.FC = () => (
  <section className="ct-semchart" aria-label="Semaphore chart">
    <ul>
      {ALPHABET.map((letter) => (
        <li key={letter} data-letter={letter}>
          <Signaller pose={LETTERS[letter]} decorative />
          <strong>{letter}</strong>
          <span className="sr-only">: {describePose(LETTERS[letter])}</span>
        </li>
      ))}
    </ul>
  </section>
);

// The welcome tile's picture: R, both arms straight out.
export const SemaphorePicture: React.FC = () => <Signaller pose={LETTERS.R} decorative />;
