import { midiFor, pitchClass, type PitchClass } from '../midi/notes';
import { CHORD_TYPES, buildChord, type ChordType, type BuiltChord } from './chords';

const MAJOR = [0, 2, 4, 5, 7, 9, 11];
const MINOR = [0, 2, 3, 5, 7, 8, 10];

const chordType = (id: string): ChordType => CHORD_TYPES.find((c) => c.id === id)!;

// Diatonic triad quality for each scale degree (1-based).
const MAJOR_QUALITIES = ['maj', 'min', 'min', 'maj', 'maj', 'min', 'dim'];
const MINOR_QUALITIES = ['min', 'dim', 'maj', 'min', 'min', 'maj', 'maj'];
const MAJOR_ROMAN = ['I', 'ii', 'iii', 'IV', 'V', 'vi', 'vii°'];
const MINOR_ROMAN = ['i', 'ii°', 'III', 'iv', 'v', 'VI', 'VII'];

export type Mode = 'major' | 'minor';

export interface DiatonicChord {
  degree: number; // 1..7
  roman: string;
  chord: BuiltChord;
}

/** The seven diatonic triads of a key, lowest note the scale degree. */
export function diatonicChords(root: PitchClass, mode: Mode): DiatonicChord[] {
  const scale = mode === 'major' ? MAJOR : MINOR;
  const qualities = mode === 'major' ? MAJOR_QUALITIES : MINOR_QUALITIES;
  const romans = mode === 'major' ? MAJOR_ROMAN : MINOR_ROMAN;
  const base = midiFor(root, 4);
  return scale.map((semis, i) => {
    const degreeRoot = pitchClass(base + semis);
    return {
      degree: i + 1,
      roman: romans[i],
      chord: buildChord(degreeRoot, chordType(qualities[i])),
    };
  });
}

export interface Progression {
  id: string;
  name: string;
  /** Scale degrees (1..7), in order. */
  degrees: number[];
}

export const PROGRESSIONS: Progression[] = [
  { id: 'I-IV-V', name: 'I – IV – V', degrees: [1, 4, 5] },
  { id: 'I-V-vi-IV', name: 'I – V – vi – IV (pop)', degrees: [1, 5, 6, 4] },
  { id: 'I-vi-IV-V', name: 'I – vi – IV – V (50s)', degrees: [1, 6, 4, 5] },
  { id: 'ii-V-I', name: 'ii – V – I (jazz)', degrees: [2, 5, 1] },
  { id: 'I-IV-I-V', name: 'I – IV – I – V', degrees: [1, 4, 1, 5] },
  { id: '12-bar', name: '12-bar blues', degrees: [1, 1, 1, 1, 4, 4, 1, 1, 5, 4, 1, 5] },
];

/** Resolve a progression in a key to its chords (one per degree listed). */
export function progressionChords(root: PitchClass, mode: Mode, prog: Progression): DiatonicChord[] {
  const diatonic = diatonicChords(root, mode);
  return prog.degrees.map((d) => diatonic[d - 1]);
}
