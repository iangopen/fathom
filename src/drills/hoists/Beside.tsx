import React, { useId, useState } from 'react';
import { BOOK, SIGNALS, matches } from './book';
import { FLAGS } from './flags';
import { FlagCloth, flagWords } from '../colregs/components/SignalFlagDisplay';

// What is on the table at the event: the flag chart and the code book.

export const Chart: React.FC = () => (
  <section className="ct-panel ct-flagchart" aria-label="Flag chart">
    <ul>
      {FLAGS.map((f) => (
        <li key={f.id} data-flag={f.id}>
          <FlagCloth flag={f.cloth} />
          {f.kind === 'letter' ? (
            <>
              <strong>{f.short}</strong> <span>{f.name}</span>
            </>
          ) : (
            <strong>{f.name}</strong>
          )}
          <span className="sr-only">: {flagWords(f.cloth)}</span>
        </li>
      ))}
    </ul>
  </section>
);

export const Book: React.FC<{ open: boolean }> = ({ open }) => {
  const [query, setQuery] = useState('');
  const id = useId();
  const found = SIGNALS.filter((s) => matches(s, query)).length;
  return (
    <details className="ct-panel ct-book" open={open}>
      <summary>Code book</summary>
      <label className="ct-label" htmlFor={id}>
        Search by code or by word
      </label>
      <input
        id={id}
        className="ct-field"
        type="search"
        autoComplete="off"
        spellCheck={false}
        value={query}
        aria-describedby={`${id}-count`}
        onChange={(e) => setQuery(e.target.value)}
      />
      <p id={`${id}-count`} className="ct-label">
        {found === SIGNALS.length ? `${found} signals, from Pub. 102` : `${found} of ${SIGNALS.length} signals`}
      </p>
      {/* It scrolls by itself, so a keyboard has to be able to reach it. */}
      <div className="ct-booklist" role="region" aria-label="Signals" tabIndex={0}>
        {BOOK.map((section) => {
          const topics = section.topics
            .map((t) => ({
              title: t.title,
              signals: t.signals.filter(([code, page, meaning]) => matches({ code, page, meaning }, query)),
            }))
            .filter((t) => t.signals.length > 0);
          return (
            topics.length > 0 && (
              <section key={section.title}>
                <h3>{section.title}</h3>
                {topics.map((t) => (
                  <React.Fragment key={t.title}>
                    <h4>{t.title}</h4>
                    <dl>
                      {t.signals.map(([code, , meaning]) => (
                        <div key={code}>
                          <dt>{code}</dt>
                          <dd>{meaning}</dd>
                        </div>
                      ))}
                    </dl>
                  </React.Fragment>
                ))}
              </section>
            )
          );
        })}
      </div>
    </details>
  );
};

// A screen of the game with the table beside it, or under it on a phone.
export const Beside: React.FC<{ chart: boolean; bookOpen: boolean; children: React.ReactNode }> = ({
  chart,
  bookOpen,
  children,
}) => (
  <div className="ct-semgrid has-chart">
    {children}
    <div className="ct-hoisttable">
      {chart && <Chart />}
      <Book open={bookOpen} />
    </div>
  </div>
);
