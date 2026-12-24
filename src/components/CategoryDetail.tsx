import React, { useMemo, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { competitionById } from '../lib/competitions';
import { AllGameSettings, isGameId, settingsFor, timeMs } from '../lib/gameSettings';
import { usePrefs, withGameSettings } from '../lib/prefs';
import {
  ChartCategory,
  cardMasteryPct,
  drillTargetFor,
  itemsForCategory,
  questionCount,
} from '../lib/syllabus';
import {
  Progress,
  WEAK_MIN_ATTEMPTS,
  itemsAnswered,
  lastDrilledLabel,
  weakSpots,
} from '../lib/progress';
import {
  COUNT_CHOICES,
  DEFAULT_PLAN,
  SessionPlan,
  TIMER_CHOICES,
  countLabel,
  isDefaultPlan,
  timerLabel,
} from '../lib/session';
import { BELLS_EXAM_MS } from '../drills/bells/table';
import { GameMode } from '../types';
import { SettingRows } from './GameMenu';

// What a game says about its own runs. From here a run is on the whole topic: a
// game asks every point, or mixes its rounds or its directions. How it is
// played (the time, the rose, the pace, the chart) is as the game was last set,
// and the note says so for whatever this screen does not show.
interface GameCopy {
  items: string;
  exam: string;
  note: (games: AllGameSettings) => string;
}
const TIMED = 'A practice time runs until it is up, whatever the count and the timer say.';
const roseCopy = (game: 'compass' | 'relative'): GameCopy => ({
  items: 'points',
  exam: 'Exam · 15s each',
  note: (games) =>
    `Practice asks all 32 points with the rose ${games[game].rose}, as set on the game’s own menu. The question count and the timer shape the exam only.`,
});
const GAME_COPY: Record<string, GameCopy> = {
  compass: roseCopy('compass'),
  relative: roseCopy('relative'),
  bells: {
    items: 'questions, three rounds mixed',
    exam: `Exam · ${timerLabel(BELLS_EXAM_MS)} each`,
    note: () => TIMED,
  },
  semaphore: {
    items: 'letters, receiving and sending mixed',
    exam: 'Exam · one message each way',
    note: ({ semaphore }) =>
      `${TIMED} Practice signals at ${semaphore.pace} letters a minute with the chart ${
        semaphore.chart === 'chart' ? 'shown' : 'hidden'
      }, as set on the game’s own menu. The exam is one message received and one sent, whatever these say.`,
  },
  hoists: {
    items: 'flags, reading, hoisting and decoding mixed',
    exam: 'Exam · two messages each way',
    note: ({ hoists }) =>
      `${TIMED} The flag chart is ${
        hoists.chart === 'chart' ? 'shown' : 'hidden'
      }, as set on the game’s own menu. The exam is the whole event, whatever these say.`,
  },
};

interface CategoryDetailProps {
  category: ChartCategory;
  progress: Progress;
  // Optional for the same reason as on the settings screen: the frame's trail
  // is the way back, so the shell leaves this off and only the retired chart
  // table drill still supplies it.
  onBack?: () => void;
  // The drill's own mode, plus the plan the controls below built. A plan left
  // at its defaults is the same run the drill has always started.
  onStart: (mode: GameMode, plan: SessionPlan) => void;
}

// A figure box inside the screen's card: surface-inset, control radius.
const panel: React.CSSProperties = {
  borderRadius: 'var(--ct-radius-control)',
  background: 'var(--ct-inset)',
  padding: 16,
};

const panelLabel: React.CSSProperties = {
  fontFamily: 'var(--ct-font-sans)',
  fontWeight: 500,
  fontSize: 13,
  lineHeight: 1.4,
  color: 'var(--ct-muted)',
};

const panelValue: React.CSSProperties = {
  fontFamily: 'var(--ct-font-mono)',
  fontSize: 32,
  fontWeight: 500,
  lineHeight: 1.2,
  marginTop: 6,
};

const noteStyle: React.CSSProperties = {
  maxWidth: '56ch',
  fontSize: 15,
  lineHeight: 1.55,
  color: 'var(--ct-muted)',
  margin: '12px 0 0',
};

// The cycling control from the settings screen, reused: one button that steps
// through its choices. Three of these take less room than three rows of radio
// buttons and read as instrument settings rather than a form.
function Cycle<T>({
  label,
  value,
  choices,
  render,
  disabled,
  onChange,
}: {
  label: string;
  value: T;
  choices: readonly T[];
  render: (value: T) => string;
  disabled?: boolean;
  onChange: (value: T) => void;
}) {
  const active = choices.indexOf(value);
  const on = active > 0;

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
      <span style={{ ...panelLabel, flex: 1 }}>{label}</span>
      <button
        className="ct-toggle"
        data-tone={on ? 'on' : 'off'}
        disabled={disabled}
        onClick={() => onChange(choices[(active + 1) % choices.length])}
        style={{ minWidth: 74 }}
      >
        {render(value)}
      </button>
    </div>
  );
}

export const CategoryDetail: React.FC<CategoryDetailProps> = ({
  category,
  progress,
  onBack,
  onStart,
}) => {
  const [plan, setPlan] = useState<SessionPlan>(DEFAULT_PLAN);

  const { prefs, savePrefs } = usePrefs();
  const choice = prefs.competition;
  const competition = competitionById(choice);
  const count = questionCount(category, choice);
  const target = drillTargetFor(category);
  const live = category.status === 'live';
  const game = GAME_COPY[category.id];
  // A game's practice time is the one its own menu shows and remembers.
  const gameId = isGameId(category.id) ? category.id : null;
  const time = gameId && settingsFor(gameId).find((s) => s.id === 'time');
  const timeSet = gameId ? prefs.games[gameId].time : 'none';
  const saveTime = (value: typeof timeSet) => {
    if (gameId) savePrefs(withGameSettings(prefs, gameId, { time: value }));
  };

  const items = useMemo(() => itemsForCategory(category, choice), [category, choice]);
  const labels = useMemo(
    () => new Map(items.map((i) => [i.id, i.label])),
    [items]
  );
  const itemIds = useMemo(() => items.map((i) => i.id), [items]);

  const spots = useMemo(() => weakSpots(progress, itemIds), [progress, itemIds]);
  const answeredHere = itemsAnswered(progress, itemIds);
  // One pass over a category is not enough to call anything a weak spot: an
  // item needs WEAK_MIN_ATTEMPTS answers before it can appear at all, so until
  // there are at least that many answers here there is nothing to say.
  const enoughHistory = answeredHere >= WEAK_MIN_ATTEMPTS * 2;

  // Only offer counts the category can actually fill.
  const countChoices = COUNT_CHOICES.filter((c) => c === null || c < items.length);

  // The rose's practice is not a deck, so there the plan's timer is the exam's.
  const perQuestion = target?.drillId === 'compass' ? null : plan.perQuestionMs;
  const practiceLabel =
    time && timeMs(timeSet) !== null
      ? `Practice · ${time.choices.find((c) => c.id === timeSet).label}`
      : perQuestion !== null
        ? `Practice · ${timerLabel(perQuestion)} each`
        : 'Practice · untimed';

  return (
    <section className="ct-fade ct-panel" style={{ marginTop: 28 }}>
      {onBack && (
        <button className="ct-link" onClick={onBack}>
          <ArrowLeft size={12} strokeWidth={2} aria-hidden="true" style={{ verticalAlign: '-2px', marginRight: 5 }} />All categories
        </button>
      )}

      <h1 className="ct-title" style={{ marginTop: onBack ? 16 : 0 }}>
        {category.name}
      </h1>

      <div className="ct-label" style={{ display: 'flex', flexWrap: 'wrap', gap: 18, marginTop: 8 }}>
        <span>{category.section}</span>
        <span>{category.rule}</span>
        {live && <span>{count} questions</span>}
        {game && <span>{items.length} {game.items}</span>}
        {competition && <span>Preparing for {competition.name}</span>}
      </div>

      <p
        style={{
          maxWidth: '56ch',
          fontSize: 16,
          lineHeight: 1.55,
          color: 'var(--ct-ink)',
          margin: '16px 0 0',
        }}
      >
        {category.blurb}
      </p>

      {target && (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
            gap: 12,
            margin: '26px 0 0',
            // Two figures stretched across the full wide sheet read as empty
            // boxes with a number lost in one corner. They cap; the covered-
            // topics list below is a real list and is allowed the full width.
            maxWidth: 720,
          }}
        >
          <div style={panel}>
            <div style={panelLabel}>Mastery</div>
            <div style={{ ...panelValue, color: 'var(--ct-heading)' }}>
              {cardMasteryPct(progress, category, choice)}%
            </div>
          </div>
          <div style={panel}>
            <div style={panelLabel}>Last drilled</div>
            <div style={{ ...panelValue, color: 'var(--ct-ink)' }}>
              {lastDrilledLabel(progress, category.id)}
            </div>
          </div>
        </div>
      )}

      {/* ── Weak spots ── */}
      {target && (
        <>
          <div className="ct-rule" style={{ margin: '26px 0 18px' }} />
          <div style={panelLabel}>What you are missing</div>

          {!enoughHistory ? (
            <p style={noteStyle}>
              Not enough answers here yet. Drill this category a couple of times and the
              ones you keep getting wrong will be listed here.
            </p>
          ) : spots.length === 0 ? (
            <p style={noteStyle}>
              Nothing missed twice here. Everything you have been asked more than once in
              this category, you have got right.
            </p>
          ) : (
            <ul style={{ listStyle: 'none', padding: 0, margin: '14px 0 0' }}>
              {spots.map((spot) => (
                <li
                  key={spot.id}
                  style={{
                    display: 'flex',
                    gap: 14,
                    alignItems: 'baseline',
                    padding: '11px 0',
                    borderBottom: '1px solid color-mix(in srgb, var(--ct-line) 45%, transparent)',
                  }}
                >
                  <span
                    style={{
                      flex: 1,
                      fontSize: 15,
                      lineHeight: 1.45,
                      color: 'var(--ct-ink)',
                    }}
                  >
                    {labels.get(spot.id) ?? spot.id}
                  </span>
                  <span
                    style={{
                      fontFamily: 'var(--ct-font-mono)',
                      fontWeight: 500,
                      fontSize: 13,
                      whiteSpace: 'nowrap',
                      color: 'var(--ct-port)',
                    }}
                  >
                    {spot.pct}% · {spot.correct}/{spot.answered}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </>
      )}

      <div className="ct-rule" style={{ margin: '26px 0 18px' }} />
      <div style={panelLabel}>Covered</div>

      <ul
        style={{
          listStyle: 'none',
          padding: 0,
          margin: '12px 0 0',
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))',
          gap: '8px 22px',
        }}
      >
        {category.topics.map((topic) => (
          <li
            key={topic}
            style={{ fontSize: 15, lineHeight: 1.5, display: 'flex', gap: 10 }}
          >
            <span aria-hidden="true" style={{ color: 'var(--ct-muted)' }}>
              ·
            </span>
            {topic}
          </li>
        ))}
      </ul>

      {/* ── Set the exercise ── */}
      {target && (
        <>
          <div className="ct-rule" style={{ margin: '26px 0 18px' }} />
          <div style={panelLabel}>Set the exercise</div>

          {time && (
            <SettingRows
              name={category.id}
              settings={[{ ...time, label: 'Practice time' }]}
              values={{ time: timeSet }}
              onPick={(_, value) => saveTime(value as typeof timeSet)}
            />
          )}

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))',
              gap: '14px 26px',
              margin: '16px 0 0',
              // Each control is a label beside its button; left to fill the
              // sheet the two ends of one control end up 300px apart and stop
              // reading as a pair.
              maxWidth: 860,
            }}
          >
            <Cycle
              label="Questions"
              value={plan.count}
              choices={countChoices}
              render={countLabel}
              onChange={(count) => setPlan((p) => ({ ...p, count }))}
            />
            <Cycle
              label="Timer"
              value={plan.perQuestionMs}
              choices={TIMER_CHOICES}
              render={timerLabel}
              onChange={(perQuestionMs) => setPlan((p) => ({ ...p, perQuestionMs }))}
            />
            <Cycle
              label="Focus on weak spots"
              value={plan.weakSpotsOnly}
              choices={[false, true]}
              render={(on) => (on ? 'On' : 'Off')}
              disabled={!enoughHistory}
              onChange={(weakSpotsOnly) => setPlan((p) => ({ ...p, weakSpotsOnly }))}
            />
          </div>

          <p style={{ ...noteStyle, marginTop: 16 }}>
            {plan.weakSpotsOnly
              ? 'The ones you miss more often than you get right come first; if there are too few to fill the run, the rest of the category tops it up. '
              : game
                ? ''
                : 'Left alone, these are the runs as they have always been: practice draws without end, the exam is one timed pass through the whole category.'}
            {game?.note(prefs.games)}
          </p>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, marginTop: 24 }}>
            <button className="ct-solid" onClick={() => onStart('practice', plan)}>
              {practiceLabel}
            </button>
            <button className="ct-ghost" onClick={() => onStart('exam', plan)}>
              {game ? game.exam : 'Exam · 15s each'}
            </button>
          </div>

          {(!isDefaultPlan(plan) || (time && timeSet !== time.initial)) && (
            <button
              className="ct-link"
              style={{ marginTop: 18 }}
              onClick={() => {
                setPlan(DEFAULT_PLAN);
                if (time) saveTime(time.initial as typeof timeSet);
              }}
            >
              Reset to the standard run
            </button>
          )}
        </>
      )}

      {!target && (
        <p style={{ ...noteStyle, marginTop: 30 }}>
          No questions in the bank for this category yet.
        </p>
      )}
    </section>
  );
};
