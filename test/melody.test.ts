import { test } from "node:test";
import assert from "node:assert/strict";
import { MIDDLE_C, NOTE_TICKS, RANGE, TICKS_PER_QUARTER, formName, parseForm, phrases, pitchName, realize, toMidiFile } from "../src/melody.js";
import { microsecondsPerQuarter, readMidi, toMidi, vlq } from "../src/midi.js";
import { rowForm } from "../src/row.js";

const OP25 = [4, 5, 7, 1, 6, 3, 8, 2, 11, 0, 9, 10];

const ascii = (bytes: Uint8Array, from: number, to: number): string => String.fromCharCode(...bytes.subarray(from, to));
const u32 = (bytes: Uint8Array, at: number): number => ((bytes[at]! << 24) | (bytes[at + 1]! << 16) | (bytes[at + 2]! << 8) | bytes[at + 3]!) >>> 0;
const u16 = (bytes: Uint8Array, at: number): number => (bytes[at]! << 8) | bytes[at + 1]!;

test("each pitch is the nearest one to the last; a tritone goes up", () => {
  assert.deepEqual(realize([0]), [MIDDLE_C]);
  assert.deepEqual(realize([0, 7]), [60, 55]); // G3 is 5 down, G4 would be 7 up
  assert.deepEqual(realize([0, 5]), [60, 65]);
  assert.deepEqual(realize([0, 8]), [60, 56]);
  assert.deepEqual(realize([0, 11]), [60, 59]);
  assert.deepEqual(realize([0, 6]), [60, 66]);
  assert.deepEqual(realize([9, 9]), [69, 69]);
  assert.deepEqual(realize([0, 4, 7, 0]), [60, 64, 67, 72]);
});

test("the line is folded by an octave when it leaves C3-C6", () => {
  assert.deepEqual(RANGE, [48, 84]);
  assert.deepEqual(realize([0, 6, 0, 6, 0, 6]), [60, 66, 72, 78, 84, 78]);
  assert.deepEqual(realize([0, 7, 2, 9, 4, 11]), [60, 55, 50, 57, 52, 59]);
  assert.deepEqual(realize([0, 7, 2, 9, 4, 11, 6, 1]), [60, 55, 50, 57, 52, 59, 54, 49]);
  assert.deepEqual(realize([0, 7, 2, 9, 4, 11, 6, 1, 8], 60, [48, 60]), [60, 55, 50, 57, 52, 59, 54, 49, 56]);
  assert.deepEqual(realize([0, 5, 10, 3], 60, [55, 70]), [60, 65, 70, 63]);
  assert.throws(() => realize([0], 60, [60, 70]), /octave/);
});

test("Schoenberg's Op. 25 row from middle C, as a pianist would read it", () => {
  const pitches = realize(OP25);
  assert.deepEqual(pitches.map(pitchName), ["E4", "F4", "G4", "C#5", "F#5", "D#5", "G#5", "D5", "B4", "C5", "A4", "A#4"]);
  // Every note keeps its pitch class and no step is wider than a tritone, except where the range folds.
  pitches.forEach((p, i) => assert.equal(((p % 12) + 12) % 12, OP25[i]));
  assert.equal(pitchName(60), "C4");
  assert.equal(pitchName(48), "C3");
  assert.equal(pitchName(83), "B5");
});

test("row forms parse as P0, I5, R0, RI7", () => {
  assert.deepEqual(parseForm("P0"), { form: "P", n: 0 });
  assert.deepEqual(parseForm("i5"), { form: "I", n: 5 });
  assert.deepEqual(parseForm(" RI11 "), { form: "RI", n: 11 });
  assert.equal(formName(parseForm("r3")), "R3");
  assert.throws(() => parseForm("X3"), /Bad row form/);
  assert.throws(() => parseForm("P12"), /0 to 11/);
  assert.throws(() => parseForm("P"), /Bad row form/);
});

test("phrases follow the row forms and join nearest-pitch", () => {
  const list = phrases(OP25, [parseForm("P0"), parseForm("I0"), parseForm("R0")]);
  assert.equal(list.length, 3);
  assert.deepEqual(list[1]!.pcs, rowForm(OP25, "I", 0));
  assert.deepEqual(list[2]!.pcs, rowForm(OP25, "R", 0));
  // P0 ends on A#4 (70); I0 starts on E, a tritone away, so it goes up to E5.
  assert.equal(list[0]!.pitches.at(-1), 70);
  assert.equal(list[1]!.pitches[0], 76);
  for (const p of list) p.pitches.forEach((midi, i) => assert.equal(((midi % 12) + 12) % 12, p.pcs[i]));
  assert.throws(() => phrases([0, 1, 2], [parseForm("P0")]), /12 pitch classes/);
});

test("the MIDI file is format 0, 480 ticks per quarter, eighth notes in 3/4 at the tempo asked", () => {
  const bytes = toMidiFile(phrases(OP25, [parseForm("P0")]), 96);
  assert.equal(ascii(bytes, 0, 4), "MThd");
  assert.equal(u32(bytes, 4), 6);
  assert.equal(u16(bytes, 8), 0);
  assert.equal(u16(bytes, 10), 1);
  assert.equal(u16(bytes, 12), TICKS_PER_QUARTER);
  assert.equal(ascii(bytes, 14, 18), "MTrk");
  assert.equal(u32(bytes, 18), bytes.length - 22);
  const file = readMidi(bytes);
  assert.deepEqual(file.timeSignature, [3, 4]);
  assert.equal(file.tempo, 625_000);
  assert.equal(microsecondsPerQuarter(120), 500_000);
  assert.equal(file.noteOns.length, 12);
  assert.equal(file.noteOffs.length, 12);
  file.noteOns.forEach((n, i) => {
    assert.equal(n.tick, i * NOTE_TICKS);
    assert.equal(n.channel, 0);
    assert.equal(n.velocity, i === 0 ? 110 : 90);
  });
  assert.deepEqual(file.noteOns.map((n) => n.note), realize(OP25));
  assert.equal(file.noteOffs[11]!.tick, 11 * NOTE_TICKS + NOTE_TICKS - 10);
  assert.equal(file.end, file.noteOffs[11]!.tick);
});

test("four forms make 48 notes over 8 bars, with the first note of each form accented", () => {
  const forms = ["P0", "I0", "R0", "RI0"].map(parseForm);
  const file = readMidi(toMidiFile(phrases(OP25, forms)));
  assert.equal(file.noteOns.length, 48);
  assert.deepEqual(file.noteOns.filter((n) => n.velocity === 110).map((n) => n.tick), [0, 12, 24, 36].map((i) => i * NOTE_TICKS));
  assert.equal(file.noteOffs.at(-1)!.tick, 48 * NOTE_TICKS - 10);
  assert.equal((48 * NOTE_TICKS) / (3 * TICKS_PER_QUARTER), 8);
});

test("variable-length quantities match the examples in the MIDI specification", () => {
  const cases: [number, number[]][] = [
    [0, [0x00]],
    [0x7f, [0x7f]],
    [0x80, [0x81, 0x00]],
    [0x3fff, [0xff, 0x7f]],
    [0x4000, [0x81, 0x80, 0x00]],
    [0x0fffffff, [0xff, 0xff, 0xff, 0x7f]],
  ];
  for (const [n, bytes] of cases) assert.deepEqual(vlq(n), bytes, `0x${n.toString(16)}`);
  assert.throws(() => vlq(-1), /variable-length/);
  assert.throws(() => vlq(0x10000000), /variable-length/);
});

test("the writer sorts note-offs before note-ons at the same tick and rejects bad input", () => {
  const file = readMidi(toMidi([{ note: 60, tick: 0, duration: 240 }, { note: 60, tick: 240, duration: 240 }]));
  assert.deepEqual(file.noteOffs.map((n) => n.tick), [240, 480]);
  assert.deepEqual(file.noteOns.map((n) => n.tick), [0, 240]);
  assert.throws(() => toMidi([{ note: 128, tick: 0, duration: 1 }]), /Bad MIDI note/);
  assert.throws(() => toMidi([{ note: 60, tick: 0, duration: 0 }]), /Bad timing/);
  assert.throws(() => toMidi([{ note: 60, tick: 0, duration: 1, velocity: 0 }]), /Bad velocity/);
  assert.throws(() => toMidi([], { bpm: 0 }), /bpm/);
  assert.throws(() => toMidi([], { channel: 16 }), /channel/);
  assert.throws(() => toMidi([], { timeSignature: [4, 3] }), /power of two/);
  assert.throws(() => readMidi(new Uint8Array(20)), /Not a Standard MIDI File/);
});
