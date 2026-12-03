import { useCallback, useEffect, useState, lazy, Suspense } from 'react';
import { useInput } from './input/useInput';
import { Home } from './ui/Home';
import { SessionRunner, type AtomOutcome, type ChunkOutcome } from './ui/SessionRunner';
import { Summary } from './ui/Summary';
import { SongLibrary } from './ui/SongLibrary';
import { Progress } from './ui/Progress';
import { Path } from './ui/Path';
import { FreePlay } from './ui/FreePlay';
import { NoteTrainer } from './ui/NoteTrainer';
import { SongSheet } from './ui/SongSheet';
import { Tools } from './ui/Tools';
import { Onboarding, needsOnboarding } from './ui/Onboarding';
import { InstallPrompt } from './ui/InstallPrompt';
import { maybeNotify } from './notify/notify';

// Settings pulls in the Supabase client — lazy-load so it isn't in the initial
// bundle for the (common) case where sync isn't configured.
const Settings = lazy(() => import('./ui/Settings').then((m) => ({ default: m.Settings })));

/** Run a sync if Supabase is configured; dynamically imported to keep it out
 *  of the main bundle. Silent on any failure — the app is local-first. */
async function trySync(): Promise<boolean> {
  try {
    const { supabaseEnabled } = await import('./sync/supabase');
    if (!supabaseEnabled) return false;
    const { syncNow } = await import('./sync/sync');
    const r = await syncNow();
    return r.synced;
  } catch {
    return false;
  }
}
import { computeStreak, type StreakInfo } from './streak/streak';
import {
  getAllDays,
  getAllSessions,
  logPracticeDay,
  saveSession,
  loadProgressMap,
  saveProgress,
  localDateKey,
  loadSongs,
  loadChunkProgressMap,
  getActiveSongId,
  saveChunkProgress,
} from './db/repo';
import { buildPlan, type DayPlan, type ProgressMap } from './atoms/scheduler';
import { review, qualityFromScore, newAtomProgress } from './atoms/sm2';
import { seedSongsIfEmpty } from './songs/seed';
import { lengthFor, DEFAULT_LENGTH, type SessionLength } from './session/lengths';
import { pickChunks, ownedCount, newChunkProgress, updateChunkProgress, chunkKey, type ChunkProgressMap } from './songs/ladder';
import type { Song, SongChunk } from './types/song';
import type { SessionResult, PracticeDay } from './types';

type Screen = 'home' | 'session' | 'summary' | 'songs' | 'progress' | 'settings' | 'path' | 'freeplay' | 'notes' | 'songsheet' | 'tools';

export function App() {
  const input = useInput();
  const [screen, setScreen] = useState<Screen>('home');
  const [streak, setStreak] = useState<StreakInfo>({ current: 0, practicedToday: false, missedYesterday: false, freezeActive: false });
  const [days, setDays] = useState<PracticeDay[]>([]);
  const [sessions, setSessions] = useState<SessionResult[]>([]);
  const [progress, setProgress] = useState<ProgressMap>({});
  const [songs, setSongs] = useState<Song[]>([]);
  const [activeSong, setActiveSong] = useState<Song | null>(null);
  const [chunkMap, setChunkMap] = useState<ChunkProgressMap>({});
  const [plan, setPlan] = useState<DayPlan | null>(null);
  const [sessionLength, setSessionLength] = useState<SessionLength>(DEFAULT_LENGTH);
  const [sessionSong, setSessionSong] = useState<{ song: Song; chunks: SongChunk[] } | null>(null);
  const [lastResult, setLastResult] = useState<SessionResult | null>(null);
  const [lastGains, setLastGains] = useState(0);
  const [lastChunkOwned, setLastChunkOwned] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [sheetSong, setSheetSong] = useState<Song | null>(null);

  const refresh = useCallback(async () => {
    const [days, sessionList, atomMap, songList, chunks, activeId] = await Promise.all([
      getAllDays(),
      getAllSessions(),
      loadProgressMap(),
      loadSongs(),
      loadChunkProgressMap(),
      getActiveSongId(),
    ]);
    setStreak(computeStreak(days));
    setDays(days);
    setSessions(sessionList);
    setProgress(atomMap);
    setSongs(songList);
    setChunkMap(chunks);
    setActiveSong(songList.find((s) => s.id === activeId) ?? songList[0] ?? null);
  }, []);

  useEffect(() => {
    void (async () => {
      setShowOnboarding(needsOnboarding());
      await seedSongsIfEmpty();
      await trySync();
      await refresh();
      setLoaded(true);
    })();
  }, [refresh]);

  // Practice-reminder check: on load and once a minute while the app is open.
  useEffect(() => {
    void maybeNotify();
    const id = setInterval(() => void maybeNotify(), 60_000);
    return () => clearInterval(id);
  }, []);

  const handleStart = useCallback(
    (minutes: number) => {
      const length = lengthFor(minutes);
      setSessionLength(length);
      setPlan(buildPlan(progress, localDateKey(), length.recallLimit));
      if (activeSong) {
        setSessionSong({ song: activeSong, chunks: pickChunks(activeSong, chunkMap, progress, length.songCount) });
      }
      setScreen('session');
    },
    [progress, activeSong, chunkMap],
  );

  const handleComplete = useCallback(
    async (result: SessionResult, outcomes: AtomOutcome[], chunkOutcomes: ChunkOutcome[]) => {
      const today = localDateKey();
      const map: ProgressMap = { ...progress };
      let gains = 0;

      for (const o of outcomes) {
        if (!o.result) continue;
        const prev = map[o.atomId] ?? newAtomProgress(o.atomId, today);
        const updated = review(prev, qualityFromScore(o.result), today);
        if (updated.repetitions > prev.repetitions) gains += 1;
        map[o.atomId] = updated;
        await saveProgress(updated);
      }

      // Chunk mastery — measured takes only, one update per chunk practiced.
      let chunkOwned = false;
      const cMap = { ...chunkMap };
      if (sessionSong) {
        const { song } = sessionSong;
        for (const co of chunkOutcomes) {
          if (!co.attempt) continue;
          const key = chunkKey(song.id, co.chunkId);
          const prev = cMap[key] ?? newChunkProgress(song.id, co.chunkId);
          const updated = updateChunkProgress(prev, co.attempt, song.bpm, today);
          if (updated.owned && !prev.owned) chunkOwned = true;
          cMap[key] = updated;
          await saveChunkProgress(updated);
        }
      }

      await saveSession(result);
      await logPracticeDay(result.mode, Math.round((result.finishedAt - result.startedAt) / 60000));
      await refresh();
      setProgress(map);
      setChunkMap(cMap);
      setLastResult(result);
      setLastGains(gains);
      setLastChunkOwned(chunkOwned);
      setScreen('summary');
      void trySync();
    },
    [progress, chunkMap, sessionSong, refresh],
  );

  if (!loaded) return <div className="loading">…</div>;

  if (showOnboarding) return <Onboarding onDone={() => setShowOnboarding(false)} />;

  const skillsLearned = Object.values(progress).filter((p) => p.introduced).length;
  const heroChunks = activeSong
    ? { title: activeSong.title, owned: ownedCount(activeSong, chunkMap), total: activeSong.chunks.length }
    : null;

  // Plain-language preview of what "Start" will do today.
  const previewPlan = buildPlan(progress, localDateKey(), DEFAULT_LENGTH.recallLimit);
  const previewLines: string[] = [
    previewPlan.recall.length > 0
      ? `Warm up ${previewPlan.recall.length} skill${previewPlan.recall.length === 1 ? '' : 's'} you've learned`
      : 'Quick warm-up',
    previewPlan.focus
      ? `${previewPlan.focus.mode === 'reteach' ? 'Revisit' : 'Learn'}: ${previewPlan.focus.atom.label}`
      : 'Lock in what’s slipping',
    `Play ${activeSong?.title ?? 'a song'}`,
  ];

  return (
    <main className="app">
      {screen === 'home' && (
        <Home
          input={input}
          streak={streak}
          skillsLearned={skillsLearned}
          hero={heroChunks}
          previewLines={previewLines}
          onStart={handleStart}
          onOpenProgress={() => setScreen('progress')}
          onOpenSongs={() => setScreen('songs')}
          onOpenSettings={() => setScreen('settings')}
          onOpenPath={() => setScreen('path')}
          onOpenFreePlay={() => setScreen('freeplay')}
          onOpenNotes={() => setScreen('notes')}
          onOpenTools={() => setScreen('tools')}
          installSlot={<InstallPrompt />}
        />
      )}
      {screen === 'session' && plan && sessionSong && (
        <SessionRunner
          input={input}
          plan={plan}
          length={sessionLength}
          song={sessionSong.song}
          chunks={sessionSong.chunks}
          chunkMap={chunkMap}
          onComplete={handleComplete}
          onQuit={() => setScreen('home')}
        />
      )}
      {screen === 'summary' && lastResult && (
        <Summary
          result={lastResult}
          streak={streak}
          atomsStrengthened={lastGains}
          chunkOwned={lastChunkOwned}
          onHome={() => setScreen('home')}
        />
      )}
      {screen === 'path' && <Path progress={progress} onBack={() => setScreen('home')} />}
      {screen === 'freeplay' && <FreePlay input={input} onBack={() => setScreen('home')} />}
      {screen === 'notes' && <NoteTrainer input={input} onBack={() => setScreen('home')} />}
      {screen === 'songsheet' && sheetSong && (
        <SongSheet song={sheetSong} onBack={() => setScreen('songs')} />
      )}
      {screen === 'tools' && <Tools onBack={() => setScreen('home')} />}
      {screen === 'progress' && (
        <Progress
          days={days}
          progress={progress}
          songs={songs}
          chunkMap={chunkMap}
          sessions={sessions}
          onBack={() => setScreen('home')}
        />
      )}
      {screen === 'settings' && (
        <Suspense fallback={<div className="loading">…</div>}>
          <Settings onBack={() => setScreen('home')} onSynced={refresh} />
        </Suspense>
      )}
      {screen === 'songs' && (
        <SongLibrary
          songs={songs}
          activeSongId={activeSong?.id ?? null}
          chunkMap={chunkMap}
          onChanged={refresh}
          onOpen={(s) => {
            setSheetSong(s);
            setScreen('songsheet');
          }}
          onBack={() => setScreen('home')}
        />
      )}
    </main>
  );
}
