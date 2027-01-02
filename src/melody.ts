/**
 * Realizing a row as a melody: pitch classes become MIDI pitches by always taking the
 * nearest pitch to the one before (a tritone goes up), starting in the octave of middle C
 * and folded back into a singable range if the line drifts. The result can be written as
 * a MIDI file, one row form after another, as eighth notes in 3/4 (two bars per row).
 */

import { mod } from "./pcset.js";
import { type Form, type Row, checkRow, rowForm } from "./row.js";
import { type MidiNote, toMidi } from "./midi.js";

export const MIDDLE_C = 60;

/** The range the melody is kept in: C3 to C6. */
export const RANGE: [number, number] = [48, 84];

const NOTE_NAMES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];

/** Scientific pitch name for a MIDI note: 60 is C4. */
export const pitchName = (midi: number): string => `${NOTE_NAMES[mod(midi, 12)]}${Math.floor(midi / 12) - 1}`;

/**
 * Pitches for a sequence of pitch classes: the first in the octave of middle C, each next one
 * the nearest pitch with its class (up to 5 semitones either way; a tritone goes up), then
 * folded by an octave whenever it leaves the range.
 */
export const realize = (pcs: number[], start = MIDDLE_C, range: [number, number] = RANGE): number[] => {
  const [low, high] = range;
  if (high - low < 11) throw new Error("The range must span at least an octave.");
  const out: number[] = [];
  let prev: number | undefined;
  for (const raw of pcs) {
    const pc = mod(raw, 12);
    let pitch: number;
    if (prev === undefined) pitch = start + pc;
    else {
      const up = mod(pc - prev, 12);
      pitch = up <= 6 ? prev + up : prev + up - 12;
    }
    while (pitch > high) pitch -= 12;
    while (pitch < low) pitch += 12;
    out.push(pitch);
    prev = pitch;
  }
  return out;
};

export interface FormSpec {
  form: Form;
  n: number;
}

/** Parse "P0", "I5", "R0", "RI7" (case-insensitive). */
export const parseForm = (raw: string): FormSpec => {
  const m = /^(P|I|R|RI)(\d{1,2})$/i.exec(raw.trim());
  if (!m) throw new Error(`Bad row form: ${raw}. Use P0, I5, R0 or RI7.`);
  const n = Number(m[2]);
  if (n > 11) throw new Error(`Bad row form: ${raw}. The transposition must be 0 to 11.`);
  return { form: m[1]!.toUpperCase() as Form, n };
};

export const formName = (f: FormSpec): string => `${f.form}${f.n}`;

export interface Phrase {
  form: FormSpec;
  pcs: Row;
  pitches: number[];
}

/** Each requested form of the row as a phrase; the line carries on from the previous phrase's last note. */
export const phrases = (row: Row, forms: FormSpec[]): Phrase[] => {
  const p0 = checkRow(row);
  const out: Phrase[] = [];
  for (const form of forms) {
    const pcs = rowForm(p0, form.form, form.n);
    // Continue from the last pitch: realize it again in front so the join is also nearest-pitch.
    const last = out[out.length - 1]?.pitches.at(-1);
    const pitches = last === undefined ? realize(pcs) : realize([last, ...pcs], last - mod(last, 12)).slice(1);
    out.push({ form, pcs, pitches });
  }
  return out;
};

export const TICKS_PER_QUARTER = 480;

/** Eighth notes, so a row is two bars of 3/4. */
export const NOTE_TICKS = TICKS_PER_QUARTER / 2;

/** The phrases as one MIDI track of eighth notes, each row form following the last without a gap. */
export const toMidiFile = (list: Phrase[], bpm = 120): Uint8Array => {
  const notes: MidiNote[] = [];
  let tick = 0;
  for (const phrase of list) {
    phrase.pitches.forEach((note, i) => {
      // Lean on the first note of each row form.
      notes.push({ note, tick, duration: NOTE_TICKS - 10, velocity: i === 0 ? 110 : 90 });
      tick += NOTE_TICKS;
    });
  }
  return toMidi(notes, { ticksPerQuarter: TICKS_PER_QUARTER, bpm, timeSignature: [3, 4] });
};
