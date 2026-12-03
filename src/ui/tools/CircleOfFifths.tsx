import { useState } from 'react';
import { playMelody } from '../../audio/synth';
import { buildScale, SCALE_TYPES } from '../../theory/scales';
import type { PitchClass } from '../../midi/notes';

// Majors clockwise from the top of the circle of fifths, with each key's signature.
const WHEEL: { major: PitchClass; minor: string; sig: string }[] = [
  { major: 'C', minor: 'Am', sig: 'no sharps or flats' },
  { major: 'G', minor: 'Em', sig: '1 sharp' },
  { major: 'D', minor: 'Bm', sig: '2 sharps' },
  { major: 'A', minor: 'F#m', sig: '3 sharps' },
  { major: 'E', minor: 'C#m', sig: '4 sharps' },
  { major: 'B', minor: 'G#m', sig: '5 sharps' },
  { major: 'F#', minor: 'D#m', sig: '6 sharps' },
  { major: 'C#', minor: 'A#m', sig: '5 flats (D♭)' },
  { major: 'G#', minor: 'Fm', sig: '4 flats (A♭)' },
  { major: 'D#', minor: 'Cm', sig: '3 flats (E♭)' },
  { major: 'A#', minor: 'Gm', sig: '2 flats (B♭)' },
  { major: 'F', minor: 'Dm', sig: '1 flat' },
];

const major = SCALE_TYPES.find((s) => s.id === 'major')!;

/** A reference circle of fifths. Tap a key to hear its scale and see its signature. */
export function CircleOfFifths() {
  const [sel, setSel] = useState(0);
  const R = 150;
  const cx = 160;
  const cy = 160;

  function play(root: PitchClass) {
    const s = buildScale(root, major);
    playMelody(s.midis.map((m) => ({ midi: m, durMs: 260 })));
  }

  const chosen = WHEEL[sel];

  return (
    <div className="circle-tool">
      <svg viewBox="0 0 320 320" className="circle-svg" role="img" aria-label="Circle of fifths">
        <circle cx={cx} cy={cy} r={R} className="circle-ring" />
        <circle cx={cx} cy={cy} r={R - 56} className="circle-ring inner" />
        {WHEEL.map((w, i) => {
          const ang = (i * 30 - 90) * (Math.PI / 180);
          const ox = cx + Math.cos(ang) * (R - 22);
          const oy = cy + Math.sin(ang) * (R - 22);
          const ix = cx + Math.cos(ang) * (R - 80);
          const iy = cy + Math.sin(ang) * (R - 80);
          return (
            <g key={w.major} onClick={() => setSel(i)} className={'wheel-seg' + (i === sel ? ' on' : '')}>
              <circle cx={ox} cy={oy} r="17" className="wheel-hit" />
              <text x={ox} y={oy + 5} className="wheel-major">
                {w.major}
              </text>
              <text x={ix} y={iy + 4} className="wheel-minor">
                {w.minor}
              </text>
            </g>
          );
        })}
      </svg>

      <div className="circle-info">
        <div className="tool-label">
          {chosen.major} major <span className="dim">/ {chosen.minor}</span>
        </div>
        <div className="hint">{chosen.sig}</div>
        <button className="btn-secondary" onClick={() => play(chosen.major)}>
          ▶ Hear {chosen.major} major scale
        </button>
      </div>
      <p className="hint tool-hint">
        Neighbours on the wheel share almost all their notes — that’s why they sound good together. The inner
        ring is each key’s relative minor.
      </p>
    </div>
  );
}
