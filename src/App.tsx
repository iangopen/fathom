import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ChartFrame, TrailStep } from './components/ChartFrame';
import { AboutScreen } from './components/AboutScreen';
import { CreditsScreen } from './components/CreditsScreen';
import { CategoryDetail } from './components/CategoryDetail';
import { Hub } from './components/Hub';
import { SectionScreen } from './components/SectionScreen';
import { SettingGroup, SettingsScreen } from './components/SettingsScreen';
import { DRILLS } from './drills';
import { CATEGORIES, cardMasteryPct, categoryById, drillTargetFor, sectionByName } from './lib/syllabus';
import { SessionPlan } from './lib/session';
import { DrillStart, GameMode } from './types';
import { PrefsProvider, usePrefs } from './lib/prefs';
import { themeName } from './lib/theme';
import { Progress, clearProgress, isLedgerStorageEvent, readProgress } from './lib/progress';
import { SaveNotice } from './components/SaveNotice';

// One route at a time, and the drill route carries the syllabus category the
// hub card was for, so a drill opens on that category instead of on its own
// top-level menu.
type Route =
  | { screen: 'hub' }
  | { screen: 'about' }
  // Every photo's full credit, reached from About: Chart table / About / Photo credits.
  | { screen: 'credits' }
  | { screen: 'settings' }
  // The hub lists sections; a section lists its categories. That middle step
  // is what keeps the landing screen a welcome rather than a full index.
  | { screen: 'section'; section: string }
  | { screen: 'category'; categoryId: string }
  // `from` is the category screen the run was launched from, so leaving the
  // drill goes back to where it started rather than all the way to the hub.
  | { screen: 'drill'; drillId: string; focus: string; start?: DrillStart; from?: string };

function Shell() {
  const { prefs, savePrefs } = usePrefs();
  const [route, setRoute] = useState<Route>({ screen: 'hub' });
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

  // Drills write progress straight to storage as they go. Re-reading on the
  // way back to the hub is what puts those answers on the mastery bars,
  // without the drills having to know the hub exists.
  const goHub = useCallback(() => {
    setProgress(readProgress());
    setRoute({ screen: 'hub' });
  }, []);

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
            help: 'Clears mastery and drilled totals for every category. Cannot be undone.',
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
            help: 'Download per-category answered, correct and mastery figures as CSV.',
            ctrlLabel: 'Export',
            tone: 'off' as const,
            onActivate: exportProgress,
          },
        ],
      },
    ];
  }, [exportProgress, prefs, savePrefs]);

  const hubBody = (
    <Hub progress={progress} onOpenSection={openSection} onOpenDrill={openDrill} />
  );

  // Every screen below a section repeats the section as a clickable step, so
  // the trail reads Chart table / Section / Category / Drill and each level is
  // one click away. The frame supplies the Chart table step itself.
  const sectionStep = (section: string): TrailStep => ({
    label: section,
    onClick: () => openSection(section),
  });

  // Two runs launched from the same category screen must not share a mounted
  // drill, or the second would inherit the first's deck. Counting them gives
  // each one its own key.
  const runKey = route.screen === 'drill' && route.start ? runNonce : 0;

  // Where you are, said out loud. The hub step is added by the frame; this is
  // everything below it, and any step that is not the last one is somewhere
  // you can click back to.
  let trail: TrailStep[] = [];
  let body: React.ReactNode;
  let current: 'about' | 'settings' | undefined;

  if (route.screen === 'settings') {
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
    if (section) trail = [{ label: section.name }];
    body = section ? (
      <SectionScreen
        section={section}
        progress={progress}
        onOpenCategory={openCategory}
      />
    ) : (
      hubBody
    );
  } else if (route.screen === 'category') {
    const cat = categoryById(route.categoryId);
    if (cat) trail = [sectionStep(cat.section), { label: cat.name }];
    body = cat ? (
      <CategoryDetail
        category={cat}
        progress={progress}
        onStart={(mode, plan) => startPlanned(cat.id, mode, plan)}
      />
    ) : (
      hubBody
    );
  } else if (route.screen === 'drill') {
    const drill = DRILLS.find((d) => d.id === route.drillId);
    if (drill) {
      const DrillComponent = drill.component;
      const cat = route.from ? categoryById(route.from) : null;
      trail = cat
        ? [
            sectionStep(cat.section),
            { label: cat.name, onClick: () => openCategory(cat.id) },
            { label: drill.title },
          ]
        : [{ label: drill.title }];
      // Keyed on the focus as well as the drill, so picking a different
      // category from the hub restarts the drill on it rather than leaving the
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
      body = hubBody;
    }
  } else {
    body = hubBody;
  }

  return (
    <ChartFrame
      theme={prefs.theme}
      onGoHub={goHub}
      onGoSettings={() => setRoute({ screen: 'settings' })}
      onGoAbout={() => setRoute({ screen: 'about' })}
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
