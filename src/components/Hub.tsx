import React from 'react';
import { ChevronRight } from 'lucide-react';
import { Competition, competitionById } from '../lib/competitions';
import { usePrefs } from '../lib/prefs';
import {
  ChartCategory,
  SyllabusSection,
  categoryById,
  masteryTotals,
  sections,
} from '../lib/syllabus';
import { Progress } from '../lib/progress';
import { CategoryTile } from './CategoryTile';
import { CompetitionSwitch } from './CompetitionSwitch';
import { tileGridClass } from './ChartFrame';

interface HubProps {
  progress: Progress;
  // A section card opens that section's category list, which is where an
  // individual category - and the run set up on it - is reached. The shortcut
  // at the top skips both and goes straight into the drill's own menu.
  onOpenSection: (section: string) => void;
  // With a competition chosen the tiles are categories, grouped by event.
  onOpenCategory: (categoryId: string) => void;
  onOpenDrill: (drillId: string, focus: string) => void;
}

// The Mastery page. It was the site's first screen until the welcome page
// (WelcomeScreen) took that over. It shows where you stand and offers the
// syllabus one section at a time rather than a wall of every category - the
// section list read from syllabus.ts, so it is however many sections there
// are rather than a number written here.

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
  const live = cats.filter((c) => c.status === 'live' || c.status === 'bells').length;
  if (live > 0) return `${live} of ${cats.length} live`;
  if (cats.some((c) => c.status === 'compass')) return 'drilled on the rose';
  return 'planned';
}

// Panel two, the syllabus: its heading and its tiles in one panel, the
// tiles drawn as insets on it (design/components/TopicCard). Each shows
// the figures the card has always shown - topic count and status, the
// topics, and the mastery bar.
function SyllabusPanel({
  progress,
  onOpenSection,
}: Pick<HubProps, 'progress' | 'onOpenSection'>) {
  const all = sections();

  return (
    <section className="ct-panel" style={{ marginTop: 14 }}>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 14 }}>
        <h2 className="ct-section-title" style={{ fontSize: 22 }}>
          The syllabus
        </h2>
        <span className="ct-label">{all.length} sections</span>
      </div>

      <div className="ct-tilegrid-host" style={{ marginTop: 16 }}>
        <div className={tileGridClass(all.length)}>
          {all.map((section) => {
            const pct = sectionPct(progress, section.categories);

            return (
              <button
                key={section.name}
                className="ct-card ct-card-inset"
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
      </div>
    </section>
  );
}

// Panel two with a competition chosen: the same categories, grouped by the
// events that test them, then what Fathom has nothing for.
function EventsPanel({
  competition,
  progress,
  onOpenCategory,
}: Pick<HubProps, 'progress' | 'onOpenCategory'> & { competition: Competition }) {
  const { name, source, events, uncovered } = competition;
  const partly = events.filter((e) => e.missing);

  return (
    <section className="ct-panel" style={{ marginTop: 14 }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'baseline', gap: '4px 14px' }}>
        <h2 className="ct-section-title" style={{ fontSize: 22 }}>
          {name} events
        </h2>
        <span className="ct-label">
          {events.length} covered · {source.year} {source.title}
        </span>
      </div>

      {events.map((event) => {
        const cats = event.categories
          .map(categoryById)
          .filter((c): c is ChartCategory => c !== undefined);
        return (
          <div key={event.code} style={{ marginTop: 26 }}>
            <h3 className="ct-section-title">
              {event.code} {event.name}
            </h3>
            {event.format && (
              <div className="ct-label" style={{ marginTop: 4 }}>
                {event.format}
              </div>
            )}
            <div className="ct-tilegrid-host" style={{ marginTop: 12 }}>
              <div className={tileGridClass(cats.length)}>
                {cats.map((cat) => (
                  <CategoryTile
                    key={cat.id}
                    category={cat}
                    progress={progress}
                    onOpen={onOpenCategory}
                    inset
                  />
                ))}
              </div>
            </div>
          </div>
        );
      })}

      <div className="ct-rule" style={{ margin: '26px 0 18px' }} />
      <p className="ct-measure ct-body" style={{ margin: 0, fontSize: 15 }}>
        <strong>Not in Fathom yet:</strong>{' '}
        {uncovered.map((e) => `${e.code} ${e.name}`).join(', ')}.
        {partly.length > 0 &&
          ` Covered only in part: ${partly.map((e) => `${e.code} (without ${e.missing})`).join(', ')}.`}
      </p>
    </section>
  );
}

export const Hub: React.FC<HubProps> = ({
  progress,
  onOpenSection,
  onOpenCategory,
  onOpenDrill,
}) => {
  const choice = usePrefs().prefs.competition;
  const competition = competitionById(choice);
  const totals = masteryTotals(progress, choice);

  return (
    <>
      {/* Panel one, the intro: the title and where you stand on the left, the
          shortcut on the right (under the text below 720px). The compass games
          are on the welcome page, so they have no shortcut here. */}
      <section className="ct-panel ct-hub-intro" style={{ marginTop: 28 }}>
        <div>
          <h1 className="ct-title">Mastery</h1>
          <div style={{ marginTop: 14 }}>
            <CompetitionSwitch />
          </div>
          <p className="ct-measure ct-body" style={{ margin: '12px 0 0', fontSize: 17, lineHeight: 1.6 }}>
            Drill the Rules of the Road until they answer before you do. Bearings, lights,
            shapes, signals and seamanship — cited to the rule, every time.
          </p>

          <div
            className="ct-label"
            style={{ display: 'flex', flexWrap: 'wrap', gap: 26, marginTop: 18 }}
          >
            <span>
              Mastery <strong className="ct-counter ct-figure">{totals.pct}%</strong>
            </span>
            <span>
              Drilled <strong className="ct-counter ct-figure">{totals.answered}</strong>
            </span>
          </div>
        </div>

        <div className="ct-hub-actions">
          {/* 'all' is the colregs drill's own across-every-topic filter, so this
              is its existing mixed exam rather than a second engine. */}
          <button className="ct-solid" onClick={() => onOpenDrill('colregs', 'all')}>
            All rules of the road
          </button>
        </div>
      </section>

      {competition ? (
        <EventsPanel
          competition={competition}
          progress={progress}
          onOpenCategory={onOpenCategory}
        />
      ) : (
        <SyllabusPanel progress={progress} onOpenSection={onOpenSection} />
      )}
    </>
  );
};
