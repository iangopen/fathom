import React from 'react';
import { CompetitionChoice } from '../lib/competitions';
import { usePrefs } from '../lib/prefs';
import { Progress } from '../lib/progress';
import { ChartCategory, cardMasteryPct, drillTargetFor, questionCount } from '../lib/syllabus';

interface CategoryTileProps {
  category: ChartCategory;
  progress: Progress;
  onOpen: (categoryId: string) => void;
  // On a panel rather than on the chart.
  inset?: boolean;
}

function tagFor(cat: ChartCategory, choice: CompetitionChoice): string {
  if (cat.status === 'live') return `${questionCount(cat, choice)} Q`;
  if (cat.status === 'compass') return 'compass rose';
  if (cat.status === 'bells') return 'game';
  return 'soon';
}

// One category: its count, source, blurb and bar, all within the chosen
// competition. A section screen draws these, and so does the Mastery page once
// a competition is chosen.
export const CategoryTile: React.FC<CategoryTileProps> = ({
  category: cat,
  progress,
  onOpen,
  inset,
}) => {
  const { competition } = usePrefs().prefs;
  const pct = cardMasteryPct(progress, cat, competition);
  const target = drillTargetFor(cat);

  return (
    <button
      className={inset ? 'ct-card ct-card-inset' : 'ct-card'}
      disabled={target === null}
      onClick={target ? () => onOpen(cat.id) : undefined}
    >
      <span
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 10,
        }}
      >
        <span className="ct-section-title" style={{ fontSize: 17, lineHeight: 1.25 }}>
          {cat.name}
        </span>
        <span
          className="ct-label"
          style={{
            whiteSpace: 'nowrap',
            color: target ? 'var(--ct-heading)' : 'var(--ct-muted)',
            fontWeight: target ? 600 : 500,
          }}
        >
          {tagFor(cat, competition)}
        </span>
      </span>

      <span className="ct-counter" style={{ color: 'var(--ct-muted)', fontSize: 12 }}>
        {cat.rule}
      </span>

      <span style={{ fontSize: 15, lineHeight: 1.45, color: 'var(--ct-ink)' }}>
        {cat.blurb}
      </span>

      <span
        className="ct-bar ct-bar-thin"
        role="img"
        aria-label={`Mastery ${pct} percent`}
      >
        <span style={{ width: `${pct}%` }} />
      </span>
    </button>
  );
};
