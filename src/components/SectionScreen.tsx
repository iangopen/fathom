import React from 'react';
import {
  ChartCategory,
  SyllabusSection,
  cardMasteryPct,
  drillTargetFor,
  questionCount,
} from '../lib/syllabus';
import { Progress } from '../lib/progress';
import { tileGridClass } from './ChartFrame';

interface SectionScreenProps {
  section: SyllabusSection;
  progress: Progress;
  onOpenCategory: (categoryId: string) => void;
}

// One section's category list: the grid the hub used to draw for every section
// at once, now reached by opening a section card. It is deliberately the same
// shape as the old colregs-only topic list - a card per topic, its question
// count, its source, and its mastery bar - generalized to any section, so
// Seamanship and Aids to navigation get the same screen the Rules of the road
// always had.

function tagFor(cat: ChartCategory): string {
  if (cat.status === 'live') return `${questionCount(cat)} Q`;
  if (cat.status === 'compass') return 'compass rose';
  return 'soon';
}

export const SectionScreen: React.FC<SectionScreenProps> = ({
  section,
  progress,
  onOpenCategory,
}) => {
  const live = section.categories.filter((c) => c.status === 'live').length;
  const planned = section.categories.filter((c) => c.status === 'soon').length;

  return (
    <section className="ct-fade" style={{ padding: '28px 0 0' }}>
      <div className="ct-panel">
        <h1 className="ct-title">{section.name}</h1>

        <div className="ct-label" style={{ display: 'flex', flexWrap: 'wrap', gap: 18, marginTop: 8 }}>
          <span>
            {section.categories.length}{' '}
            {section.categories.length === 1 ? 'topic' : 'topics'}
          </span>
          {live > 0 && <span>{live} drillable</span>}
          {planned > 0 && <span>{planned} planned</span>}
        </div>
      </div>

      <div className="ct-tilegrid-host" style={{ marginTop: 14 }}>
        <div className={tileGridClass(section.categories.length)}>
          {section.categories.map((cat) => {
            const pct = cardMasteryPct(progress, cat);
            const target = drillTargetFor(cat);

            return (
              <button
                key={cat.id}
                className="ct-card"
                disabled={target === null}
                onClick={target ? () => onOpenCategory(cat.id) : undefined}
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
                    {tagFor(cat)}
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
          })}
        </div>
      </div>
    </section>
  );
};
