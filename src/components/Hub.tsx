import React from 'react';
import { ChevronRight } from 'lucide-react';
import { ChartCategory, SyllabusSection, sections } from '../lib/syllabus';
import { Progress, overallPct, streakDays, totalAnswered } from '../lib/progress';

interface HubProps {
  progress: Progress;
  // A section card opens that section's category list, which is where an
  // individual category - and the run set up on it - is reached. The two
  // shortcuts at the top skip both and go straight into a drill's own menu.
  onOpenSection: (section: string) => void;
  onOpenDrill: (drillId: string, focus: string) => void;
}

// The hub is a welcome screen, not the whole syllabus laid out at once. It
// used to render every category in every section on one page, which meant the
// first thing a new arrival saw was a wall of a dozen cards. Now it introduces
// the app, shows where you stand, and offers the syllabus one section at a
// time - the section list read from syllabus.ts, so it is however many
// sections there are rather than a number written here.

// Mastery across a whole section: pooled answers, not a mean of percentages,
// so a category with four answers cannot outweigh one with two hundred.
function sectionPct(progress: Progress, cats: ChartCategory[]): number {
  let answered = 0;
  let correct = 0;
  for (const cat of cats) {
    const c = progress.cats[cat.id];
    if (!c) continue;
    answered += c.answered;
    correct += c.correct;
  }
  if (answered === 0) return 0;
  return Math.round((correct / answered) * 100);
}

// Counting "live" alone would read "0 of 2 live" over Navigation, which is
// wrong - those categories are drillable, just against the rose rather than a
// written bank - so each case gets its own wording.
function sectionMeta(section: SyllabusSection): string {
  const cats = section.categories;
  const live = cats.filter((c) => c.status === 'live').length;
  if (live > 0) return `${live} of ${cats.length} live`;
  if (cats.some((c) => c.status === 'compass')) return 'drilled on the rose';
  return 'planned';
}

export const Hub: React.FC<HubProps> = ({ progress, onOpenSection, onOpenDrill }) => {
  const all = sections();

  return (
    <>
      <section className="ct-panel" style={{ marginTop: 28 }}>
        <p className="ct-measure ct-body" style={{ margin: 0, fontSize: 17, lineHeight: 1.6 }}>
          Drill the Rules of the Road until they answer before you do. Bearings, lights,
          shapes, signals and seamanship — cited to the rule, every time.
        </p>

        <div
          className="ct-label"
          style={{ display: 'flex', flexWrap: 'wrap', gap: 26, marginTop: 18 }}
        >
          <span>
            Mastery <strong className="ct-counter ct-figure">{overallPct(progress)}%</strong>
          </span>
          <span>
            Drilled <strong className="ct-counter ct-figure">{totalAnswered(progress)}</strong>
          </span>
          <span>
            Streak <strong className="ct-counter ct-figure">{streakDays(progress)} d</strong>
          </span>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, marginTop: 22 }}>
          {/* 'all' is the colregs drill's own across-every-topic filter, so this
              is its existing mixed exam rather than a second engine. */}
          <button className="ct-solid" onClick={() => onOpenDrill('colregs', 'all')}>
            All rules of the road
          </button>
          <button className="ct-ghost" onClick={() => onOpenDrill('compass', 'compass')}>
            Compass rose
          </button>
        </div>

        <div className="ct-rule" style={{ margin: '24px 0 16px' }} />

        <div style={{ display: 'flex', alignItems: 'baseline', gap: 14 }}>
          <h2 className="ct-section-title" style={{ fontSize: 22 }}>
            The syllabus
          </h2>
          <span className="ct-label">{all.length} sections</span>
        </div>
      </section>

      <section style={{ padding: '14px 0 0' }}>
        {/* Each section is a tile (design/components/TopicCard): surface, card
            radius, the one shadow, a section-title heading, then the figures
            the card has always shown - topic count and status, the topics,
            and the mastery bar. */}
        <div className="ct-cardgrid">
          {all.map((section) => {
            const pct = sectionPct(progress, section.categories);

            return (
              <button
                key={section.name}
                className="ct-card"
                onClick={() => onOpenSection(section.name)}
              >
                <span
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 10,
                  }}
                >
                  <span className="ct-section-title">{section.name}</span>
                  <ChevronRight
                    size={18}
                    strokeWidth={2}
                    aria-hidden="true"
                    style={{ flex: 'none', color: 'var(--ct-brass)' }}
                  />
                </span>

                <span className="ct-label">
                  {section.categories.length}{' '}
                  {section.categories.length === 1 ? 'topic' : 'topics'} ·{' '}
                  {sectionMeta(section)}
                </span>

                <span style={{ fontSize: 15, lineHeight: 1.45, color: 'var(--ct-ink)' }}>
                  {section.categories.map((c) => c.name).join(', ')}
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
      </section>
    </>
  );
};
