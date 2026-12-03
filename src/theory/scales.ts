import { midiFor, pitchClass, type PitchClass } from '../midi/notes';

export interface ScaleType {
  id: string;
  name: string;
  /** Semitone offsets from the root across one octave (0..11). */
  intervals: number[];
}

export const SCALE_TYPES: ScaleType[] = [
  { id: 'major', name: 'Major (Ionian)', intervals: [0, 2, 4, 5, 7, 9, 11] },
  { id: 'minor', name: 'Natural minor (Aeolian)', intervals: [0, 2, 3, 5, 7, 8, 10] },
  { id: 'harmonic', name: 'Harmonic minor', intervals: [0, 2, 3, 5, 7, 8, 11] },
  { id: 'pentatonic-major', name: 'Major pentatonic', intervals: [0, 2, 4, 7, 9] },
  { id: 'pentatonic-minor', name: 'Minor pentatonic', intervals: [0, 3, 5, 7, 10] },
  { id: 'blues', name: 'Blues', intervals: [0, 3, 5, 6, 7, 10] },
  { id: 'dorian', name: 'Dorian', intervals: [0, 2, 3, 5, 7, 9, 10] },
  { id: 'mixolydian', name: 'Mixolydian', intervals: [0, 2, 4, 5, 7, 9, 10] },
  { id: 'chromatic', name: 'Chromatic', intervals: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11] },
];

export interface BuiltScale {
  label: string;
  /** MIDI notes ascending across one octave, ending on the root an octave up. */
  midis: number[];
  pcs: PitchClass[];
  names: string[];
}

export function buildScale(root: PitchClass, type: ScaleType, octave = 4): BuiltScale {
  const base = midiFor(root, octave);
  const midis = [...type.intervals.map((i) => base + i), base + 12]; // + the octave
  const names = type.intervals.map((i) => pitchClass(base + i));
  return {
    label: `${root} ${type.name}`,
    midis,
    pcs: [...new Set(names)] as PitchClass[],
    names,
  };
}
