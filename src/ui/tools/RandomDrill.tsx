import { useCallback, useEffect, useState } from 'react';
import { Keyboard } from '../Keyboard';
import { playChord, playMelody } from '../../audio/synth';
import { ROOTS, CHORD_TYPES, buildChord } from '../../theory/chords';
import { SCALE_TYPES, buildScale } from '../../theory/scales';
import type { PitchClass } from '../../midi/notes';

type Kind = 'chord' | 'scale' | 'both';

interface Prompt {
  kind: 'chord' | 'scale';
  label: string;
  midis: number[];
  pcs: PitchClass[];
  names: string[];
}

function pick<T>(a: T[]): T {
  return a[Math.floor(Math.random() * a.length)];
}

function makePrompt(kind: Kind): Prompt {
  const asChord = kind === 'chord' || (kind === 'both' && Math.random() < 0.5);
  const root = pick(ROOTS);
  if (asChord) {
    const t = pick(CHORD_TYPES);
    const c = buildChord(root, t);
    return { kind: 'chord', label: c.label, midis: c.midis, pcs: c.pcs, names: c.names };
  }
  const t = pick(SCALE_TYPES.filter((s) => s.id !== 'chromatic'));
  const s = buildScale(root, t);
  return { kind: 'scale', label: s.label, midis: s.midis, pcs: s.pcs, names: s.names };
}

/** Flashcard drill: a random chord or scale to find, reveal to check, next. */
export function RandomDrill() {
  const [kind, setKind] = useState<Kind>('both');
  const [prompt, setPrompt] = useState<Prompt>(() => makePrompt('both'));
  const [revealed, setRevealed] = useState(false);
  const [done, setDone] = useState(0);

  const next = useCallback((k: Kind) => {
    setPrompt(makePrompt(k));
    setRevealed(false);
  }, []);

  useEffect(() => {
    next(kind);
  }, [kind, next]);

  function reveal() {
    setRevealed(true);
    if (prompt.kind === 'chord') playChord(prompt.midis, 1000);
    else playMelody(prompt.midis.map((m) => ({ midi: m, durMs: 300 })));
  }

  return (
    <div className="drill-tool">
      <div className="tool-tabs small">
        {(['both', 'chord', 'scale'] as Kind[]).map((k) => (
          <button key={k} className={'tool-tab' + (kind === k ? ' on' : '')} onClick={() => setKind(k)}>
            {k === 'both' ? 'Both' : k === 'chord' ? 'Chords' : 'Scales'}
          </button>
        ))}
      </div>

      <div className="drill-prompt">
        <div className="drill-kick">Find this {prompt.kind}</div>
        <div className="tool-label">{prompt.label}</div>
        {revealed && <div className="tool-notes">{prompt.names.map((n, i) => <span key={i} className="tool-note">{n}</span>)}</div>}
      </div>

      <div className="tool-keys">
        <Keyboard octaves={2} highlight={revealed ? prompt.pcs : []} onTap={(m) => playMelody([{ midi: m, durMs: 300 }])} />
      </div>

      <div className="drill-actions">
        {!revealed ? (
          <button className="btn-secondary" onClick={reveal}>
            Reveal & hear
          </button>
        ) : (
          <button
            className="btn-primary small"
            onClick={() => {
              setDone((d) => d + 1);
              next(kind);
            }}
          >
            Next →
          </button>
        )}
      </div>
      <p className="hint tool-hint">Played {done} so far. Try to find it on the keys before you reveal.</p>
    </div>
  );
}
