import React from 'react';
import { SyllabusSection } from '../lib/syllabus';
import { Progress } from '../lib/progress';
import { CategoryTile } from './CategoryTile';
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

export const SectionScreen: React.FC<SectionScreenProps> = ({
  section,
  progress,
  onOpenCategory,
}) => {
  const live = section.categories.filter((c) => c.status === 'live' || c.status === 'bells').length;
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
          {section.categories.map((cat) => (
            <CategoryTile
              key={cat.id}
              category={cat}
              progress={progress}
              onOpen={onOpenCategory}
            />
          ))}
        </div>
      </div>
    </section>
  );
};
