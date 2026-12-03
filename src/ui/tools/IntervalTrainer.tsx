import { useCallback, useEffect, useRef, useState } from 'react';
import { playMelody } from '../../audio/synth';
import { INTERVALS } from '../../theory/intervals';

type Mark = { pick: number; correct: boolean } | null;

function randInt(lo: number, hi: number) {
  return lo + Math.floor(Math.random() * (hi - lo + 1));
}

/** Ear training: hear two notes, name the interval. Objective, with a replay. */
export function IntervalTrainer() {
  const [base, setBase] = useState(60);
  const [target, setTarget] = useState(INTERVALS[0].semitones);
  const [mark, setMark] = useState<Mark>(null);
  const [right, setRight] = useState(0);
  const [total, setTotal] = useState(0);
  const [streak, setStreak] = useState(0);
  const locked = useRef(false);

  const play = useCallback((b: number, semis: number) => {
    playMelody([
      { midi: b, durMs: 560 },
      { midi: b + semis, durMs: 700 },
    ]);
  }, []);

  const next = useCallback(() => {
    const b = randInt(55, 67);
    const t = INTERVALS[randInt(0, INTERVALS.length - 1)].semitones;
    setBase(b);
    setTarget(t);
    setMark(null);
    locked.current = false;
    setTimeout(() => play(b, t), 250);
  }, [play]);

  useEffect(() => {
    next();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function answer(semis: number) {
    if (locked.current) return;
    locked.current = true;
    const ok = semis === target;
    setMark({ pick: semis, correct: ok });
    setTotal((t) => t + 1);
    if (ok) {
      setRight((r) => r + 1);
      setStreak((s) => s + 1);
    } else setStreak(0);
    setTimeout(next, ok ? 700 : 1500);
  }

  const targetName = INTERVALS.find((i) => i.semitones === target)?.name ?? '';
  const pct = total > 0 ? Math.round((right / total) * 100) : 0;

  return (
    <div className="itrainer">
      <div className="trainer-stats">
        <span>
          <strong>{right}</strong>/{total} right
        </span>
        <span>{pct}%</span>
        <span>🔥 {streak}</span>
      </div>

      <button className="btn-secondary big" onClick={() => play(base, target)}>
        ▶ Play the two notes again
      </button>

      <div className="itrainer-feedback">
        {mark ? (
          mark.correct ? (
            <span className="tf-ok">✓ {targetName}</span>
          ) : (
            <span className="tf-no">
              That was <strong>{INTERVALS.find((i) => i.semitones === mark.pick)?.short}</strong> — it’s a{' '}
              <strong>{targetName}</strong>
            </span>
          )
        ) : (
          <span className="hint">Which interval did you hear?</span>
        )}
      </div>

      <div className="interval-grid">
        {INTERVALS.map((iv) => (
          <button
            key={iv.semitones}
            className={
              'interval-btn' +
              (mark && iv.semitones === target ? ' right' : '') +
              (mark && !mark.correct && iv.semitones === mark.pick ? ' wrong' : '')
            }
            onClick={() => answer(iv.semitones)}
            title={iv.name}
          >
            {iv.short}
          </button>
        ))}
      </div>
    </div>
  );
}
