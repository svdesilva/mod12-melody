import { test } from "node:test";
import assert from "node:assert/strict";
import {
  checkRow,
  columnLabels,
  derivedFrom,
  formatMatrix,
  intervals,
  isAllInterval,
  matrix,
  parseRow,
  rowForm,
  rowLabels,
  segments,
} from "../src/row.js";
import { label, primeForm } from "../src/pcset.js";

// Schoenberg, Suite for Piano Op. 25: E F G Db Gb Eb Ab D B C A Bb.
const OP25 = [4, 5, 7, 1, 6, 3, 8, 2, 11, 0, 9, 10];
// Webern, Concerto Op. 24: B Bb D Eb G F# G# E F C C# A, four (014) trichords.
const OP24 = [11, 10, 2, 3, 7, 6, 8, 4, 5, 0, 1, 9];
// Berg, Lyric Suite: F E C A G D Ab Db Eb Gb Bb B, the famous all-interval row.
const LYRIC = [5, 4, 0, 9, 7, 2, 8, 1, 3, 6, 10, 11];

const isPermutation = (xs: number[]): boolean => new Set(xs).size === 12 && xs.every((x) => x >= 0 && x < 12);

test("rows parse from integers, t and e, and must use every pitch class once", () => {
  assert.deepEqual(parseRow("4 5 7 1 6 3 8 2 11 0 9 10"), OP25);
  assert.deepEqual(parseRow("5, 4, 0, 9, 7, 2, 8, 1, 3, 6, t, e"), LYRIC);
  assert.deepEqual(parseRow("12 13 14 15 16 17 18 19 20 21 22 23"), [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
  assert.throws(() => parseRow("0 1 2"), /needs 12 pitch classes, got 3/);
  assert.throws(() => parseRow("0 0 1 2 3 4 5 6 7 8 9 10"), /missing 11/);
  assert.throws(() => parseRow("0 1.5 2 3 4 5 6 7 8 9 10 11"), /integers/);
  assert.throws(() => checkRow([]), /got 0/);
});

test("the four forms: P transposes, I mirrors about the first note, R and RI read backwards", () => {
  assert.deepEqual(rowForm(OP25, "P", 0), OP25);
  assert.deepEqual(rowForm(OP25, "P", 2), [6, 7, 9, 3, 8, 5, 10, 4, 1, 2, 11, 0]);
  assert.deepEqual(rowForm(OP25, "I", 0), [4, 3, 1, 7, 2, 5, 0, 6, 9, 8, 11, 10]);
  assert.deepEqual(rowForm(OP25, "R", 0), [...OP25].reverse());
  assert.deepEqual(rowForm(OP25, "RI", 0), [...rowForm(OP25, "I", 0)].reverse());
  for (let n = 0; n < 12; n++) {
    assert.equal(rowForm(OP25, "P", n)[0], (4 + n) % 12);
    assert.equal(rowForm(OP25, "I", n)[0], (4 + n) % 12, "In starts where Pn starts");
    assert.deepEqual(rowForm(OP25, "RI", n), [...rowForm(OP25, "I", n)].reverse());
    // Inverting an inversion gives the transposition back.
    assert.deepEqual(rowForm(rowForm(OP25, "I", n), "I", 0), rowForm(OP25, "P", n));
  }
  assert.deepEqual(rowForm(OP25, "P", 12), OP25);
  assert.deepEqual(rowForm(OP25, "P", -1), rowForm(OP25, "P", 11));
});

test("the matrix holds P0 across the top, I0 down the side, and every form once", () => {
  const m = matrix(OP25);
  assert.equal(m.length, 12);
  assert.deepEqual(m[0], OP25);
  assert.deepEqual(m.map((r) => r[0]), rowForm(OP25, "I", 0));
  const rows = rowLabels(OP25);
  const cols = columnLabels(OP25);
  assert.deepEqual(rows, [0, 11, 9, 3, 10, 1, 8, 2, 5, 4, 7, 6]);
  assert.deepEqual(cols, [0, 1, 3, 9, 2, 11, 4, 10, 7, 8, 5, 6]);
  for (let i = 0; i < 12; i++) {
    assert.ok(isPermutation(m[i]!), `row ${i}`);
    assert.ok(isPermutation(m.map((r) => r[i]!)), `column ${i}`);
    assert.deepEqual(m[i], rowForm(OP25, "P", rows[i]!), `P${rows[i]}`);
    assert.deepEqual([...m[i]!].reverse(), rowForm(OP25, "R", rows[i]!), `R${rows[i]}`);
    assert.deepEqual(m.map((r) => r[i]!), rowForm(OP25, "I", cols[i]!), `I${cols[i]}`);
    assert.deepEqual(m.map((r) => r[i]!).reverse(), rowForm(OP25, "RI", cols[i]!), `RI${cols[i]}`);
    // The main diagonal is the first note; mirrored entries sum to twice it.
    assert.equal(m[i]![i], OP25[0]);
    for (let j = 0; j < 12; j++) assert.equal((m[i]![j]! + m[j]![i]!) % 12, (2 * OP25[0]!) % 12);
  }
});

test("Op. 25 opens and closes with the tritone E-Bb and ends on the B-A-C-H tetrachord", () => {
  assert.equal((OP25[11]! - OP25[0]! + 12) % 12, 6);
  assert.deepEqual(intervals(OP25), [1, 2, 6, 5, 9, 5, 6, 9, 1, 9, 1]);
  assert.equal(label(primeForm(OP25.slice(8))), "(0123)");
  assert.deepEqual([...OP25.slice(8)].sort((a, b) => a - b), [9, 10, 11, 0].sort((a, b) => a - b));
  assert.equal(isAllInterval(OP25), false);
});

test("inversion negates every interval, retrograde reverses and negates them", () => {
  const p = intervals(OP25);
  assert.deepEqual(intervals(rowForm(OP25, "I", 5)), p.map((i) => (12 - i) % 12));
  assert.deepEqual(intervals(rowForm(OP25, "R", 0)), [...p].reverse().map((i) => (12 - i) % 12));
  assert.deepEqual(intervals(rowForm(OP25, "RI", 0)), [...p].reverse());
  assert.deepEqual(intervals(rowForm(OP25, "P", 7)), p);
});

test("Berg's Lyric Suite row is all-interval; its forms stay all-interval", () => {
  assert.deepEqual(intervals(LYRIC), [11, 8, 9, 10, 7, 6, 5, 2, 3, 4, 1]);
  assert.ok(isAllInterval(LYRIC));
  for (const form of ["P", "I", "R", "RI"] as const) assert.ok(isAllInterval(rowForm(LYRIC, form, 3)), form);
  // The chromatic scale has one interval only.
  assert.equal(isAllInterval([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]), false);
});

test("Webern's Op. 24 row is derived from four (014) trichords and splits into two hexatonic hexachords", () => {
  assert.deepEqual(segments(OP24, 3).map((s) => label(primeForm(s))), ["(014)", "(014)", "(014)", "(014)"]);
  assert.deepEqual(derivedFrom(OP24), [3]);
  assert.deepEqual(segments(OP24, 6).map((s) => label(primeForm(s))), ["(014589)", "(014589)"]);
  assert.deepEqual(derivedFrom(OP25), []);
  // Six semitone dyads a major third apart: derived from dyads, and its trichords are all (014) too.
  assert.deepEqual(derivedFrom([0, 1, 4, 5, 8, 9, 2, 3, 6, 7, 10, 11]), [2, 3]);
  // Semitone dyads a tritone apart: dyads and (0167) tetrachords, but two different trichords.
  assert.deepEqual(derivedFrom([0, 1, 6, 7, 2, 3, 8, 9, 4, 5, 10, 11]), [2, 4]);
  assert.throws(() => segments(OP24, 5), /divide 12/);
});

test("the printed matrix lines up and labels the sides", () => {
  const lines = formatMatrix(OP25).split("\n");
  assert.equal(lines.length, 14);
  assert.match(lines[0]!, /^\s+I0\s+I1\s+I3\s+I9\s+I2\s+I11\s+I4\s+I10\s+I7\s+I8\s+I5\s+I6$/);
  assert.match(lines[1]!, /^\s+P0 \|\s+4\s+5\s+7\s+1\s+6\s+3\s+8\s+2\s+11\s+0\s+9\s+10\s+\| R0$/);
  assert.match(lines[2]!, /^\s+P11 \|.*\| R11$/);
  assert.match(lines[13]!, /^\s+RI0\s+RI1\s+RI3\s+RI9\s+RI2\s+RI11\s+RI4\s+RI10\s+RI7\s+RI8\s+RI5\s+RI6$/);
  // Every column of pitch classes sits in the same character positions.
  const widths = new Set(lines.slice(1, 13).map((l) => l.indexOf("|")));
  assert.equal(widths.size, 1);
});
