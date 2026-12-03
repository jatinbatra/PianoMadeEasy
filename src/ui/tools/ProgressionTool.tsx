import { useMemo, useState } from 'react';
import { playChord } from '../../audio/synth';
import { ROOTS } from '../../theory/chords';
import { PROGRESSIONS, progressionChords, type Mode } from '../../theory/progressions';
import type { PitchClass } from '../../midi/notes';

/** Build a common chord progression in any key and hear it. */
export function ProgressionTool() {
  const [root, setRoot] = useState<PitchClass>('C');
  const [mode, setMode] = useState<Mode>('major');
  const [progId, setProgId] = useState(PROGRESSIONS[0].id);

  const prog = PROGRESSIONS.find((p) => p.id === progId)!;
  const chords = useMemo(() => progressionChords(root, mode, prog), [root, mode, prog]);

  function play() {
    chords.forEach((c, i) => setTimeout(() => playChord(c.chord.midis, 850), i * 900));
  }

  return (
    <div className="prog-tool">
      <div className="tool-roots">
        {ROOTS.map((r) => (
          <button key={r} className={'root-btn' + (r === root ? ' on' : '')} onClick={() => setRoot(r)}>
            {r}
          </button>
        ))}
      </div>

      <div className="tool-tabs small">
        <button className={'tool-tab' + (mode === 'major' ? ' on' : '')} onClick={() => setMode('major')}>
          Major key
        </button>
        <button className={'tool-tab' + (mode === 'minor' ? ' on' : '')} onClick={() => setMode('minor')}>
          Minor key
        </button>
      </div>

      <div className="tool-types">
        {PROGRESSIONS.map((p) => (
          <button
            key={p.id}
            className={'type-chip' + (p.id === progId ? ' on' : '')}
            onClick={() => setProgId(p.id)}
          >
            {p.name}
          </button>
        ))}
      </div>

      <div className="prog-chords">
        {chords.map((c, i) => (
          <div key={i} className="prog-card">
            <span className="prog-roman">{c.roman}</span>
            <span className="prog-name">{c.chord.label}</span>
            <span className="prog-notes">{c.chord.names.join(' ')}</span>
          </div>
        ))}
      </div>

      <button className="btn-secondary big" onClick={play}>
        ▶ Hear the progression
      </button>
      <p className="hint tool-hint">
        In {root} {mode}, these are the chords. The left hand can play just each chord’s lowest note.
      </p>
    </div>
  );
}
