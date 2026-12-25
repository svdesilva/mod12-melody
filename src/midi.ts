/**
 * A minimal Standard MIDI File writer (format 0, one track) and the reader the tests use to
 * check it. Enough of the standard for a melody: tempo, time signature, note on/off, end of
 * track, variable-length quantities and, on the way back in, running status.
 */

export interface MidiNote {
  /** MIDI note number 0..127. */
  note: number;
  /** Start, in ticks. */
  tick: number;
  /** Length, in ticks. */
  duration: number;
  velocity?: number;
}

export interface MidiOptions {
  /** Ticks per quarter note. Default 480. */
  ticksPerQuarter?: number;
  /** Quarter notes per minute. Default 120. */
  bpm?: number;
  /** [numerator, denominator] of the time signature. Default [3, 4]. */
  timeSignature?: [number, number];
  /** Channel 0..15. Default 0. */
  channel?: number;
}

/** A variable-length quantity: seven bits per byte, high bit set on all but the last. */
export const vlq = (n: number): number[] => {
  if (!Number.isInteger(n) || n < 0 || n > 0x0fffffff) throw new Error(`Cannot encode ${n} as a variable-length quantity.`);
  const bytes = [n & 0x7f];
  for (let rest = n >>> 7; rest > 0; rest >>>= 7) bytes.unshift((rest & 0x7f) | 0x80);
  return bytes;
};

const u32 = (n: number): number[] => [(n >>> 24) & 0xff, (n >>> 16) & 0xff, (n >>> 8) & 0xff, n & 0xff];
const u16 = (n: number): number[] => [(n >>> 8) & 0xff, n & 0xff];
const u24 = (n: number): number[] => [(n >>> 16) & 0xff, (n >>> 8) & 0xff, n & 0xff];

/** Microseconds per quarter note, the unit of the MIDI tempo event. */
export const microsecondsPerQuarter = (bpm: number): number => Math.round(60_000_000 / bpm);

/** The bytes of a format 0 file holding the notes, ending on the last note-off. */
export const toMidi = (notes: MidiNote[], options: MidiOptions = {}): Uint8Array => {
  const { ticksPerQuarter = 480, bpm = 120, timeSignature = [3, 4], channel = 0 } = options;
  if (!Number.isInteger(ticksPerQuarter) || ticksPerQuarter < 1 || ticksPerQuarter > 0x7fff) throw new Error("ticksPerQuarter must be an integer from 1 to 32767.");
  if (!Number.isFinite(bpm) || bpm <= 0) throw new Error("bpm must be a positive number.");
  if (!Number.isInteger(channel) || channel < 0 || channel > 15) throw new Error("channel must be an integer from 0 to 15.");
  const [num, den] = timeSignature;
  if (!Number.isInteger(num) || num < 1 || !Number.isInteger(Math.log2(den))) throw new Error("The time signature denominator must be a power of two.");
  const events: { tick: number; order: 0 | 1; bytes: number[] }[] = [];
  for (const n of notes) {
    const velocity = n.velocity ?? 96;
    if (!Number.isInteger(n.note) || n.note < 0 || n.note > 127) throw new Error(`Bad MIDI note: ${n.note}`);
    if (!Number.isInteger(n.tick) || n.tick < 0 || !Number.isInteger(n.duration) || n.duration < 1) throw new Error(`Bad timing for note ${n.note}.`);
    if (!Number.isInteger(velocity) || velocity < 1 || velocity > 127) throw new Error(`Bad velocity: ${velocity}`);
    events.push({ tick: n.tick, order: 1, bytes: [0x90 | channel, n.note, velocity] });
    events.push({ tick: n.tick + n.duration, order: 0, bytes: [0x80 | channel, n.note, 64] });
  }
  // Note-offs sort before note-ons at the same tick so a repeated pitch never overlaps itself.
  events.sort((a, b) => a.tick - b.tick || a.order - b.order);
  const track: number[] = [
    ...vlq(0), 0xff, 0x58, 0x04, num, Math.log2(den), 0x18, 0x08,
    ...vlq(0), 0xff, 0x51, 0x03, ...u24(microsecondsPerQuarter(bpm)),
  ];
  let last = 0;
  for (const e of events) {
    track.push(...vlq(e.tick - last), ...e.bytes);
    last = e.tick;
  }
  track.push(...vlq(0), 0xff, 0x2f, 0x00);
  const header = [0x4d, 0x54, 0x68, 0x64, ...u32(6), ...u16(0), ...u16(1), ...u16(ticksPerQuarter)];
  return Uint8Array.from([...header, 0x4d, 0x54, 0x72, 0x6b, ...u32(track.length), ...track]);
};

export interface MidiFile {
  format: number;
  tracks: number;
  division: number;
  tempo?: number;
  timeSignature?: [number, number];
  noteOns: { tick: number; channel: number; note: number; velocity: number }[];
  noteOffs: { tick: number; channel: number; note: number }[];
  end: number;
}

const readU32 = (b: Uint8Array, at: number): number => ((b[at]! << 24) | (b[at + 1]! << 16) | (b[at + 2]! << 8) | b[at + 3]!) >>> 0;
const readU16 = (b: Uint8Array, at: number): number => (b[at]! << 8) | b[at + 1]!;
const tag = (b: Uint8Array, at: number): string => String.fromCharCode(...b.subarray(at, at + 4));

/** Read a format 0 file back: header, first track, meta events and channel messages with running status. */
export const readMidi = (bytes: Uint8Array): MidiFile => {
  if (tag(bytes, 0) !== "MThd" || readU32(bytes, 4) !== 6) throw new Error("Not a Standard MIDI File.");
  const file: MidiFile = { format: readU16(bytes, 8), tracks: readU16(bytes, 10), division: readU16(bytes, 12), noteOns: [], noteOffs: [], end: 0 };
  if (tag(bytes, 14) !== "MTrk") throw new Error("Expected a track chunk after the header.");
  const stop = 22 + readU32(bytes, 18);
  if (stop > bytes.length) throw new Error("Track length runs past the end of the file.");
  let at = 22;
  let tick = 0;
  let status = 0;
  const readVlq = (): number => {
    let n = 0;
    for (;;) {
      const byte = bytes[at++]!;
      n = (n << 7) | (byte & 0x7f);
      if ((byte & 0x80) === 0) return n;
    }
  };
  while (at < stop) {
    tick += readVlq();
    if (bytes[at]! & 0x80) status = bytes[at++]!;
    else if (status === 0) throw new Error("Data byte without a status byte.");
    if (status === 0xff) {
      const type = bytes[at++]!;
      const len = readVlq();
      if (type === 0x51) file.tempo = (bytes[at]! << 16) | (bytes[at + 1]! << 8) | bytes[at + 2]!;
      if (type === 0x58) file.timeSignature = [bytes[at]!, 1 << bytes[at + 1]!];
      if (type === 0x2f) file.end = tick;
      at += len;
      continue;
    }
    if (status === 0xf0 || status === 0xf7) {
      at += readVlq();
      continue;
    }
    const kind = status & 0xf0;
    const channel = status & 0x0f;
    const d1 = bytes[at]!;
    const twoBytes = kind !== 0xc0 && kind !== 0xd0;
    const d2 = twoBytes ? bytes[at + 1]! : 0;
    at += twoBytes ? 2 : 1;
    if (kind === 0x90 && d2 > 0) file.noteOns.push({ tick, channel, note: d1, velocity: d2 });
    else if (kind === 0x80 || kind === 0x90) file.noteOffs.push({ tick, channel, note: d1 });
  }
  return file;
};
