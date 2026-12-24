import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ChartFrame, TrailStep } from './components/ChartFrame';
import { AboutScreen } from './components/AboutScreen';
import { CreditsScreen } from './components/CreditsScreen';
import { CategoryDetail } from './components/CategoryDetail';
import { Hub } from './components/Hub';
import { WelcomeScreen } from './components/WelcomeScreen';
import { SectionScreen } from './components/SectionScreen';
import { SettingGroup, SettingsScreen } from './components/SettingsScreen';
import { DRILLS } from './drills';
import { CATEGORIES, cardMasteryPct, categoryById, drillTargetFor, sectionByName } from './lib/syllabus';
import { Tile } from './lib/games';
import { SessionPlan } from './lib/session';
import { DrillStart, GameMode } from './types';
import { PrefsProvider, usePrefs, withGameSettings } from './lib/prefs';
import { themeName } from './lib/theme';
import { Progress, clearProgress, isLedgerStorageEvent, readProgress } from './lib/progress';
import { SaveNotice } from './components/SaveNotice';
import { QuizScreen } from './components/QuizScreen';
import { MASTERY_SHOWN } from './lib/features';
import { quizTitle } from './lib/quizzes';
import { usePaper } from './lib/usePaper';

// One route at a time, and the drill route carries the syllabus category the
// hub card was for, so a drill opens on that category instead of on its own
// top-level menu.
type Route =
  // The welcome page, and what a load opens on.
  | { screen: 'home' }
  // The syllabus by section, with its mastery bars (the Hub component).
  | { screen: 'mastery' }
  | { screen: 'about' }
  // Every photo's full credit, reached from About: Fathom / About / Photo credits.
  | { screen: 'credits' }
  | { screen: 'settings' }
  // Mastery lists sections; a section lists its categories. That middle step
  // is what keeps the Mastery page short rather than a full index.
  | { screen: 'section'; section: string }
  | { screen: 'category'; categoryId: string }
  // `from` is the category screen the run was launched from, so leaving the
  // drill goes back to where it started rather than all the way up. `game` is
  // the title of the welcome-page tile it was opened from, if it was, and
  // `quiz` the quiz whose result sent the player there.
  | {
      screen: 'drill';
      drillId: string;
      focus: string;
      start?: DrillStart;
      from?: string;
      game?: string;
      quiz?: string;
    }
  // A quiz: its start page, its paper or its result, whichever there is.
  | { screen: 'quiz'; quizId: string };

function Shell() {
  const { prefs, savePrefs } = usePrefs();
  const desk = usePaper();
  // A paper that was open when the page reloaded is what a load opens on.
  const [route, setRoute] = useState<Route>(() =>
    desk.paper ? { screen: 'quiz', quizId: desk.paper.quizId } : { screen: 'home' }
  );
  // Where the player asked to go with a paper in progress, until they say
  // whether to leave it.
  const [leaving, setLeaving] = useState<{ go: () => void } | null>(null);
  const stay = useCallback(() => setLeaving(null), []);
  const [progress, setProgress] = useState<Progress>(readProgress);
  // Another open tab recorded answers (or reset): pick them up now, so this
  // tab's bars are current. Writes are safe either way - recordAnswer always
  // re-reads storage just before it writes.
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (isLedgerStorageEvent(e)) setProgress(readProgress());
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  // Bumped every time a run is launched from a category screen - see runKey.
  const [runNonce, setRunNonce] = useState(0);

  // Every way off a quiz but its links to drills. A paper in progress is asked
  // about first; one handed in is put away.
  const depart = (go: () => void) => {
    if (desk.paper?.handedInAt === null) {
      setLeaving({ go });
      return;
    }
    desk.drop();
    go();
  };
  const leavePaper = () => {
    desk.drop();
    setLeaving(null);
    leaving?.go();
  };

  // Drills write progress straight to storage as they go. Re-reading on the
  // way back is what puts those answers on the mastery figures, without
  // the drills having to know those screens exist.
  const goHome = () =>
    depart(() => {
      setProgress(readProgress());
      setRoute({ screen: 'home' });
    });

  const goMastery = () =>
    depart(() => {
      setProgress(readProgress());
      setRoute({ screen: 'mastery' });
    });

  // A tile opens its drill's own menu, unplanned. From a quiz's result, the
  // trail leads back to that result.
  const openTile = useCallback((tile: Tile, quiz?: string) => {
    setRoute({ screen: 'drill', drillId: tile.drillId, focus: tile.focus, game: tile.title, quiz });
  }, []);
  const openQuiz = useCallback((quizId: string) => setRoute({ screen: 'quiz', quizId }), []);

  const openDrill = useCallback((drillId: string, focus: string) => {
    setRoute({ screen: 'drill', drillId, focus });
  }, []);

  const openSection = useCallback((section: string) => {
    setProgress(readProgress());
    setRoute({ screen: 'section', section });
  }, []);

  const openCategory = useCallback((categoryId: string) => {
    setProgress(readProgress());
    setRoute({ screen: 'category', categoryId });
  }, []);

  // Launching from a category screen: the mode is the drill's own, the plan is
  // whatever the controls there were set to.
  const startPlanned = useCallback(
    (categoryId: string, mode: GameMode, plan: SessionPlan) => {
      const cat = categoryById(categoryId);
      const target = cat ? drillTargetFor(cat) : null;
      if (!target) return;
      setRunNonce((n) => n + 1);
      setRoute({
        screen: 'drill',
        drillId: target.drillId,
        focus: target.focus,
        start: { mode, plan },
        from: categoryId,
      });
    },
    []
  );

  const exportProgress = useCallback(() => {
    try {
      const rows = [['category', 'answered', 'correct', 'mastery_pct', 'last_drilled_iso']];
      for (const cat of CATEGORIES) {
        const c = progress.cats[cat.id];
        if (!c) continue;
        rows.push([
          cat.name,
          String(c.answered),
          String(c.correct),
          String(cardMasteryPct(progress, cat)),
          c.last ? new Date(c.last).toISOString() : '',
        ]);
      }
      const csv = rows.map((r) => r.map((f) => `"${f.replace(/"/g, '""')}"`).join(',')).join('\n');
      const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
      const a = document.createElement('a');
      a.href = url;
      a.download = 'fathom-progress.csv';
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      // A blocked download is not worth breaking the settings screen over.
    }
  }, [progress]);

  const settingGroups: SettingGroup[] = useMemo(() => {
    const toggle = (
      key: 'colorblind' | 'haptics' | 'showCitations' | 'showDescriptions',
      label: string,
      help: string
    ) => ({
      key,
      label,
      help,
      ctrlLabel: prefs[key] ? 'On' : 'Off',
      tone: (prefs[key] ? 'on' : 'off') as 'on' | 'off',
      onActivate: () => savePrefs({ ...prefs, [key]: !prefs[key] }),
    });

    // The same settings as on the games' own menus.
    const chartToggle = (game: 'semaphore' | 'hoists', label: string, help: string) => {
      const shown = prefs.games[game].chart === 'chart';
      return {
        key: `${game}Chart`,
        label,
        help,
        ctrlLabel: shown ? 'On' : 'Off',
        tone: (shown ? 'on' : 'off') as 'on' | 'off',
        onActivate: () => savePrefs(withGameSettings(prefs, game, { chart: shown ? 'nochart' : 'chart' })),
      };
    };

    return [
      {
        name: 'Display',
        rows: [
          {
            // The only theme control now that the masthead chip is gone. It
            // cycles like the other controls, and reads as the lighting you
            // are in rather than as an on/off.
            key: 'theme',
            label: 'Lighting',
            help: 'Night helm is gold and white on deep navy, to preserve night vision at the wheel. Day is navy on pale chart blue.',
            ctrlLabel: themeName(prefs.theme),
            tone: (prefs.theme === 'dark' ? 'on' : 'off') as 'on' | 'off',
            onActivate: () =>
              savePrefs({ ...prefs, theme: prefs.theme === 'dark' ? 'light' : 'dark' }),
          },
          toggle(
            'colorblind',
            'Colourblind marks',
            'Adds text labels wherever port red and starboard green carry meaning.'
          ),
          toggle(
            'showDescriptions',
            'Show drawing descriptions',
            'Opens the written description under every drawing: its colours, shapes and positions in words. Each drawing keeps its own Describe button either way.'
          ),
        ],
      },
      {
        name: 'Drilling',
        rows: [
          toggle(
            'showCitations',
            'Rule citations',
            'Show the rule a question is drawn from beside the verdict.'
          ),
          chartToggle(
            'semaphore',
            'Show the semaphore chart',
            'Keeps the alphabet beside the semaphore game, as the event does. Turn it off to practise from memory; best scores are kept separately.'
          ),
          chartToggle(
            'hoists',
            'Show the flag chart',
            'Keeps all forty flags beside the flag hoists game, as the code book does. Turn it off to practise from memory; best scores are kept separately.'
          ),
          toggle(
            'haptics',
            'Haptic feedback',
            'Short pulse on an incorrect answer. Mobile only, where the browser allows it.'
          ),
        ],
      },
      {
        name: 'Data',
        rows: [
          {
            key: 'reset',
            label: 'Reset progress',
            help: 'Clears the record of every answer. Cannot be undone.',
            ctrlLabel: 'Reset',
            tone: 'danger' as const,
            onActivate: () => {
              clearProgress();
              setProgress(readProgress());
            },
          },
          {
            key: 'export',
            label: 'Export progress',
            help: 'Download how many you have answered and got right in each topic, as CSV.',
            ctrlLabel: 'Export',
            tone: 'off' as const,
            onActivate: exportProgress,
          },
        ],
      },
    ];
  }, [exportProgress, prefs, savePrefs]);

  const homeBody = <WelcomeScreen onOpenTile={(tile) => openTile(tile)} onOpenQuiz={openQuiz} />;

  // Every screen below a section repeats the section as a clickable step, so
  // the trail reads Fathom / Mastery / Section / Category / Drill and each
  // level is one click away. The frame supplies the Fathom step itself. With a
  // competition chosen Mastery lists the categories itself, by event, so there
  // is no section on the way and the trail skips it.
  const masteryStep: TrailStep = { label: 'Mastery', onClick: goMastery };
  const sectionSteps = (section: string): TrailStep[] =>
    prefs.competition === 'all'
      ? [{ label: section, onClick: () => openSection(section) }]
      : [];

  // Two runs launched from the same category screen must not share a mounted
  // drill, or the second would inherit the first's deck. Counting them gives
  // each one its own key.
  const runKey = route.screen === 'drill' && route.start ? runNonce : 0;

  // Where you are, said out loud. The Fathom step is added by the frame; this is
  // everything below it, and any step that is not the last one is somewhere
  // you can click back to.
  let trail: TrailStep[] = [];
  let body: React.ReactNode;
  let current: 'mastery' | 'about' | 'settings' | undefined;

  if (route.screen === 'mastery') {
    trail = [{ label: 'Mastery' }];
    current = 'mastery';
    body = (
      <Hub
        progress={progress}
        onOpenSection={openSection}
        onOpenCategory={openCategory}
        onOpenDrill={openDrill}
      />
    );
  } else if (route.screen === 'settings') {
    trail = [{ label: 'Settings' }];
    current = 'settings';
    body = <SettingsScreen groups={settingGroups} />;
  } else if (route.screen === 'about') {
    trail = [{ label: 'About' }];
    current = 'about';
    body = <AboutScreen onOpenCredits={() => setRoute({ screen: 'credits' })} />;
  } else if (route.screen === 'credits') {
    trail = [
      { label: 'About', onClick: () => setRoute({ screen: 'about' }) },
      { label: 'Photo credits' },
    ];
    body = <CreditsScreen />;
  } else if (route.screen === 'section') {
    const section = sectionByName(route.section);
    if (section) trail = [masteryStep, { label: section.name }];
    body = section ? (
      <SectionScreen
        section={section}
        progress={progress}
        onOpenCategory={openCategory}
      />
    ) : (
      homeBody
    );
  } else if (route.screen === 'category') {
    const cat = categoryById(route.categoryId);
    if (cat) trail = [masteryStep, ...sectionSteps(cat.section), { label: cat.name }];
    body = cat ? (
      <CategoryDetail
        category={cat}
        progress={progress}
        onStart={(mode, plan) => startPlanned(cat.id, mode, plan)}
      />
    ) : (
      homeBody
    );
  } else if (route.screen === 'quiz') {
    const { quizId } = route;
    trail = [{ label: quizTitle(quizId)! }];
    body = (
      <QuizScreen
        key={quizId}
        quizId={quizId}
        desk={desk}
        leaving={leaving !== null}
        onLeave={leavePaper}
        onStay={stay}
        onHome={goHome}
        onOpenTile={(tile) => openTile(tile, quizId)}
      />
    );
  } else if (route.screen === 'drill') {
    const drill = DRILLS.find((d) => d.id === route.drillId);
    if (drill) {
      const DrillComponent = drill.component;
      const cat = route.from ? categoryById(route.from) : null;
      trail = cat
        ? [
            masteryStep,
            ...sectionSteps(cat.section),
            { label: cat.name, onClick: () => openCategory(cat.id) },
            { label: drill.title },
          ]
        : route.game
          ? [
              ...(route.quiz ? [{ label: quizTitle(route.quiz)!, onClick: () => openQuiz(route.quiz!) }] : []),
              { label: route.game },
            ]
          : [masteryStep, { label: drill.title }];
      // Keyed on the focus as well as the drill, so picking a different
      // category restarts the drill on it rather than leaving the
      // previous run's state in place.
      const from = route.from;
      body = (
        <DrillComponent
          // Keyed on the focus and the run, so picking a different category -
          // or a different exercise from the same one - restarts the drill
          // rather than leaving the previous run's state in place.
          key={`${drill.id}:${route.focus}:${runKey}`}
          focus={route.focus}
          start={route.start}
          onExit={from ? () => openCategory(from) : undefined}
        />
      );
    } else {
      body = homeBody;
    }
  } else {
    body = homeBody;
  }

  return (
    <ChartFrame
      theme={prefs.theme}
      onGoHome={goHome}
      onGoMastery={MASTERY_SHOWN ? goMastery : undefined}
      onGoSettings={() => depart(() => setRoute({ screen: 'settings' }))}
      onGoAbout={() => depart(() => setRoute({ screen: 'about' }))}
      current={current}
      trail={trail}
    >
      <SaveNotice />
      {body}
    </ChartFrame>
  );
}

export default function App() {
  return (
    <PrefsProvider>
      <Shell />
    </PrefsProvider>
  );
}
