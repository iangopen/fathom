import React, { useRef } from 'react';
import {
  DEFAULT_GAME_SETTINGS,
  GameId,
  GameValues,
  Setting,
  isDefaultSettings,
  settingsFor,
} from '../lib/gameSettings';
import { useGameSettings } from '../lib/prefs';
import { Picker } from './Picker';

// A list of settings, each a labelled row of choice buttons.
export const SettingRows: React.FC<{
  // Keeps the radio groups of one screen apart.
  name: string;
  settings: readonly Setting[];
  values: GameValues;
  onPick: (id: string, value: string) => void;
}> = ({ name, settings, values, onPick }) => (
  <div className="ct-settingrows">
    {settings.map((s) => (
      <React.Fragment key={s.id}>
        <Picker
          legend={s.label}
          name={`${name}-${s.id}`}
          choices={s.choices}
          value={values[s.id]}
          hint={s.choices.find((c) => c.id === values[s.id])?.hint}
          onPick={(value) => onPick(s.id, value)}
        />
      </React.Fragment>
    ))}
  </div>
);

interface GameMenuProps {
  game: GameId;
  section: string;
  title: string;
  blurb: string;
  // The best for the settings chosen now, or null for none yet.
  practiceBest: string | null;
  // The exam's fixed rules, in one line.
  examRules: string;
  examBest: string | null;
  onPractice: () => void;
  onExam: () => void;
  // Reference matter under the two blocks.
  children?: React.ReactNode;
}

// The first screen of every game: practice, which the player sets up, and the
// exam, which is fixed. The settings themselves are declared in
// ../lib/gameSettings and remembered in prefs.
export const GameMenu: React.FC<GameMenuProps> = ({
  game,
  section,
  title,
  blurb,
  practiceBest,
  examRules,
  examBest,
  onPractice,
  onExam,
  children,
}) => {
  const { settings, save } = useGameSettings(game);
  const practiceRef = useRef<HTMLHeadingElement>(null);
  const values: GameValues = settings;
  const shown = settingsFor(game).filter((s) => !s.shown || s.shown(values));
  const first = shown.filter((s) => s.first);
  const both = shown.filter((s) => s.both);
  const rows = (list: readonly Setting[]) => (
    <SettingRows
      name={game}
      settings={list}
      values={values}
      onPick={(id, value) => save({ [id]: value } as Partial<typeof settings>)}
    />
  );

  return (
    <section className="ct-fade ct-panel ct-gamemenu">
      <div className="ct-label">{section}</div>
      <h1 className="ct-title" style={{ marginTop: 8 }}>
        {title}
      </h1>
      <p className="ct-body" style={{ maxWidth: '56ch', margin: '16px 0 0' }}>
        {blurb}
      </p>

      {first.length > 0 && rows(first)}

      {both.length > 0 && (
        <div className="ct-gameboth">
          <h2 className="ct-section-title">Practice and exam</h2>
          <p className="ct-label">These settings apply to both.</p>
          {rows(both)}
        </div>
      )}

      <div className="ct-gameblock">
        <h2 ref={practiceRef} tabIndex={-1} className="ct-section-title">
          Practice
        </h2>
        {rows(shown.filter((s) => !s.both && !s.first))}
        <p className="ct-label ct-bests">Best with these settings: {practiceBest ?? 'none yet'}</p>
        <div className="ct-gamestart">
          <button className="ct-solid" onClick={onPractice}>
            Start practice
          </button>
          {!isDefaultSettings(game, values) && (
            <button
              className="ct-link"
              onClick={() => {
                // The link goes with the change it undoes; focus must not.
                practiceRef.current?.focus();
                save(DEFAULT_GAME_SETTINGS[game]);
              }}
            >
              Reset{' '}
              <span className="sr-only">every setting to its default</span>
            </button>
          )}
        </div>
      </div>

      <div className="ct-gameblock">
        <h2 className="ct-section-title">Exam</h2>
        <p className="ct-body ct-measure" style={{ margin: '8px 0 0' }}>
          {examRules}
        </p>
        <p className="ct-label ct-bests">Best: {examBest ?? 'none yet'}</p>
        <div className="ct-gamestart">
          <button className="ct-ghost" onClick={onExam}>
            Start exam
          </button>
        </div>
      </div>

      {children}
    </section>
  );
};
