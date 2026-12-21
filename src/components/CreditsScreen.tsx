import React, { useEffect, useRef } from 'react';
import { IMAGE_CREDITS } from '../lib/imageCredits';

// Every photograph in the app, with its subject, its Commons file linked, its
// author and its licence linked to the deed. It used to be the last section of
// About and made that page long; the list itself is unchanged. The credit
// under each photo, where the work is shown, is separate (PhotoCredit) and
// stays where it is, because the CC licences need it there.

const prose: React.CSSProperties = {
  margin: '20px 0 0',
  fontSize: 16,
  lineHeight: 1.6,
  color: 'var(--ct-ink)',
};

export const CreditsScreen: React.FC = () => {
  // Arriving from the link on About, focus goes to the heading, so a screen
  // reader starts at the top of the new screen rather than nowhere.
  const headingRef = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    headingRef.current?.focus();
  }, []);

  return (
    <section className="ct-fade ct-panel" style={{ marginTop: 28 }}>
      <h1 className="ct-title" ref={headingRef} tabIndex={-1}>
        Photo credits
      </h1>
      <p className="ct-measure" style={prose}>
        The photographs come from Wikimedia Commons and are used under the
        licence each one names. They were cropped and resized; nothing else was
        changed. Under a question the credit names only the photographer and the
        licence, because a file title usually names what it shows.
      </p>
      <ul className="ct-measure ct-creditlist">
        {Object.entries(IMAGE_CREDITS).map(([key, c]) => (
          <li key={key}>
            <span style={{ fontWeight: 600 }}>{c.subject}</span>
            <br />
            <a href={c.source} target="_blank" rel="noopener noreferrer">
              {c.title}
            </a>{' '}
            by {c.author},{' '}
            <a href={c.licenseUrl} target="_blank" rel="noopener noreferrer">
              {c.license}
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
};
