import { useMemo, useState } from 'react';
import { Keyboard } from './Keyboard';
import { playChord, playMelody } from '../audio/synth';
import { ROOTS, CHORD_TYPES, buildChord } from '../theory/chords';
import { SCALE_TYPES, buildScale } from '../theory/scales';
import type { PitchClass } from '../midi/notes';

type Tab = 'chords' | 'scales';

/**
 * Piano tools — a little reference bench, in the spirit of guitarist.tools:
 * pick a root and a chord or scale, see the keys light up, hear it, and read
 * the note names. All offline, no scoring.
 */
export function Tools({ onBack }: { onBack: () => void }) {
  const [tab, setTab] = useState<Tab>('chords');
  const [root, setRoot] = useState<PitchClass>('C');
  const [chordId, setChordId] = useState('maj');
  const [scaleId, setScaleId] = useState('major');

  const chordType = CHORD_TYPES.find((c) => c.id === chordId)!;
  const scaleType = SCALE_TYPES.find((s) => s.id === scaleId)!;

  const chord = useMemo(() => buildChord(root, chordType), [root, chordType]);
  const scale = useMemo(() => buildScale(root, scaleType), [root, scaleType]);

  const built = tab === 'chords' ? chord : scale;

  function hear() {
    if (tab === 'chords') playChord(chord.midis, 1100);
    else playMelody(scale.midis.map((m) => ({ midi: m, durMs: 320 })));
  }

  return (
    <div className="tools">
      <header className="lib-head">
        <button className="link-btn" onClick={onBack}>
          ← Back
        </button>
        <h1>Piano tools</h1>
      </header>

      <div className="tool-tabs">
        <button className={'tool-tab' + (tab === 'chords' ? ' on' : '')} onClick={() => setTab('chords')}>
          Chords
        </button>
        <button className={'tool-tab' + (tab === 'scales' ? ' on' : '')} onClick={() => setTab('scales')}>
          Scales
        </button>
      </div>

      <div className="tool-roots">
        {ROOTS.map((r) => (
          <button key={r} className={'root-btn' + (r === root ? ' on' : '')} onClick={() => setRoot(r)}>
            {r}
          </button>
        ))}
      </div>

      <div className="tool-types">
        {(tab === 'chords' ? CHORD_TYPES : SCALE_TYPES).map((t) => {
          const active = tab === 'chords' ? t.id === chordId : t.id === scaleId;
          return (
            <button
              key={t.id}
              className={'type-chip' + (active ? ' on' : '')}
              onClick={() => (tab === 'chords' ? setChordId(t.id) : setScaleId(t.id))}
            >
              {t.name}
            </button>
          );
        })}
      </div>

      <div className="tool-result">
        <div className="tool-label">{built.label}</div>
        <div className="tool-notes">
          {built.names.map((n, i) => (
            <span key={i} className="tool-note">
              {n}
            </span>
          ))}
        </div>
        <button className="btn-secondary" onClick={hear}>
          ▶ Hear {tab === 'chords' ? 'chord' : 'scale'}
        </button>
      </div>

      <div className="tool-keys">
        <Keyboard
          octaves={2}
          highlight={built.pcs}
          onTap={(m) => playMelody([{ midi: m, durMs: 300 }])}
        />
      </div>

      <p className="hint tool-hint">
        {tab === 'chords'
          ? 'Highlighted keys = the chord. Left hand often plays just the lowest note (the root).'
          : 'Highlighted keys = every note of the scale. Play them left to right, low to high.'}
      </p>
    </div>
  );
}
