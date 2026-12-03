import { midiFor, pitchClass, type PitchClass } from '../midi/notes';

export const ROOTS: PitchClass[] = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

export interface ChordType {
  id: string;
  name: string;
  /** Semitone offsets from the root. */
  intervals: number[];
  /** Short suffix shown after the root, e.g. "m", "7". */
  suffix: string;
}

export const CHORD_TYPES: ChordType[] = [
  { id: 'maj', name: 'Major', suffix: '', intervals: [0, 4, 7] },
  { id: 'min', name: 'Minor', suffix: 'm', intervals: [0, 3, 7] },
  { id: 'dim', name: 'Diminished', suffix: 'dim', intervals: [0, 3, 6] },
  { id: 'aug', name: 'Augmented', suffix: 'aug', intervals: [0, 4, 8] },
  { id: 'sus2', name: 'Suspended 2nd', suffix: 'sus2', intervals: [0, 2, 7] },
  { id: 'sus4', name: 'Suspended 4th', suffix: 'sus4', intervals: [0, 5, 7] },
  { id: 'maj7', name: 'Major 7th', suffix: 'maj7', intervals: [0, 4, 7, 11] },
  { id: 'min7', name: 'Minor 7th', suffix: 'm7', intervals: [0, 3, 7, 10] },
  { id: 'dom7', name: 'Dominant 7th', suffix: '7', intervals: [0, 4, 7, 10] },
  { id: 'maj6', name: 'Major 6th', suffix: '6', intervals: [0, 4, 7, 9] },
  { id: 'min6', name: 'Minor 6th', suffix: 'm6', intervals: [0, 3, 7, 9] },
];

export interface BuiltChord {
  label: string;
  /** MIDI notes from octave 4 up, for sounding. */
  midis: number[];
  /** Unique pitch classes, for highlighting the keyboard. */
  pcs: PitchClass[];
  /** Note names in order. */
  names: string[];
}

export function buildChord(root: PitchClass, type: ChordType, octave = 4): BuiltChord {
  const base = midiFor(root, octave);
  const midis = type.intervals.map((i) => base + i);
  const names = midis.map((m) => pitchClass(m));
  return {
    label: `${root}${type.suffix}`,
    midis,
    pcs: [...new Set(names)] as PitchClass[],
    names,
  };
}
