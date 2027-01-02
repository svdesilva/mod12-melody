import { test } from "node:test";
import assert from "node:assert/strict";
import {
  allCombinatorialHexachords,
  describeComplementing,
  describeHexachord,
  describeLevels,
  hexachordCombinatoriality,
  hexachordLevels,
  rowCombinatoriality,
} from "../src/combinatoriality.js";
import { complement, invert, label, setClasses, transpose, zPartners } from "../src/pcset.js";
import { rowForm } from "../src/row.js";

// Schoenberg, Klavierstück Op. 33a: Bb F C B A F# C# D# G Ab D E.
const OP33A = [10, 5, 0, 11, 9, 6, 1, 3, 7, 8, 2, 4];
// Webern, Concerto Op. 24, whose hexachords are both (014589).
const OP24 = [11, 10, 2, 3, 7, 6, 8, 4, 5, 0, 1, 9];
// Berg, Lyric Suite: two diatonic hexachords a tritone apart.
const LYRIC = [5, 4, 0, 9, 7, 2, 8, 1, 3, 6, 10, 11];
// Schoenberg, Suite Op. 25.
const OP25 = [4, 5, 7, 1, 6, 3, 8, 2, 11, 0, 9, 10];

const sorted = (xs: number[]): number[] => [...xs].sort((a, b) => a - b);

test("Babbitt's six all-combinatorial hexachords, with their orders", () => {
  const expected: [string, number][] = [
    ["(012345)", 1], // A: chromatic
    ["(023457)", 1], // B
    ["(024579)", 1], // C: diatonic
    ["(012678)", 2], // D
    ["(014589)", 3], // E: hexatonic
    ["(02468t)", 6], // F: whole-tone
  ];
  assert.deepEqual(allCombinatorialHexachords().map(label), expected.map(([p]) => p));
  for (const [prime, order] of expected) {
    const pcs = [...prime.slice(1, -1)].map((c) => (c === "t" ? 10 : c === "e" ? 11 : Number(c)));
    const c = hexachordCombinatoriality(pcs);
    assert.equal(c.kind, "all-combinatorial", prime);
    assert.equal(c.order, order, prime);
    assert.deepEqual(c.by, ["transposition", "inversion"]);
  }
});

test("the levels say exactly which operations give the complement or the hexachord itself", () => {
  const chromatic = hexachordLevels([0, 1, 2, 3, 4, 5]);
  assert.deepEqual(chromatic, { P: [6], I: [11], R: [0], RI: [5] });
  assert.deepEqual(transpose([0, 1, 2, 3, 4, 5], 6), [6, 7, 8, 9, 10, 11]);
  assert.deepEqual(invert([0, 1, 2, 3, 4, 5], 11), [6, 7, 8, 9, 10, 11]);
  assert.deepEqual(invert([0, 1, 2, 3, 4, 5], 5), [0, 1, 2, 3, 4, 5]);
  assert.deepEqual(hexachordLevels([0, 2, 4, 6, 8, 10]), {
    P: [1, 3, 5, 7, 9, 11],
    I: [1, 3, 5, 7, 9, 11],
    R: [0, 2, 4, 6, 8, 10],
    RI: [0, 2, 4, 6, 8, 10],
  });
  assert.deepEqual(hexachordLevels([0, 1, 4, 5, 8, 9]).P, [2, 6, 10]);
  // Levels depend on the actual pitch classes, not just the set class.
  assert.deepEqual(hexachordLevels([1, 2, 3, 4, 5, 6]).P, [6]);
  assert.deepEqual(hexachordLevels([1, 2, 3, 4, 5, 6]).I, [1]);
});

test("of the 50 hexachord classes, 6 are all-combinatorial, 13 semi by inversion and one (6-14) by transposition only", () => {
  const all = setClasses(6).map((p) => hexachordCombinatoriality(p));
  const kinds = (k: string): typeof all => all.filter((c) => c.kind === k);
  assert.equal(kinds("all-combinatorial").length, 6);
  assert.equal(kinds("semi-combinatorial").length, 14);
  assert.equal(kinds("not combinatorial").length, 30);
  const byTransposition = kinds("semi-combinatorial").filter((c) => c.by[0] === "transposition");
  assert.deepEqual(byTransposition.map((c) => label(c.primeForm)), ["(013458)"]);
  for (const c of all) {
    assert.deepEqual(c.levels.R.slice(0, 1), [0], "R0 is always there");
    if (c.kind === "not combinatorial") assert.equal(c.order, undefined);
  }
  // A Z-related hexachord can never be combinatorial: its complement lies in the other class.
  for (const c of all) if (zPartners(c.primeForm).length > 0) assert.equal(c.kind, "not combinatorial", label(c.primeForm));
});

test("Schoenberg's Op. 33a row is I-combinatorial at I5, and only trivially R-combinatorial", () => {
  assert.deepEqual(rowCombinatoriality(OP33A), { P: [], I: [5], R: [0], RI: [] });
  const i5 = rowForm(OP33A, "I", 5);
  assert.deepEqual(sorted(i5.slice(0, 6)), complement(OP33A.slice(0, 6)));
  assert.deepEqual(sorted([...OP33A.slice(6), ...i5.slice(6)]), [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
  assert.equal(describeHexachord(hexachordCombinatoriality(OP33A.slice(0, 6))), "(012367) is semi-combinatorial (by inversion only)");
  assert.equal(describeLevels(rowCombinatoriality(OP33A)), "I5, R0");
});

test("Webern's Op. 24 and Berg's Lyric Suite rows are built on all-combinatorial hexachords", () => {
  assert.deepEqual(rowCombinatoriality(OP24), { P: [2, 6, 10], I: [1, 5, 9], R: [0, 4, 8], RI: [3, 7, 11] });
  assert.equal(describeHexachord(hexachordCombinatoriality(OP24.slice(0, 6))), "(014589) is all-combinatorial, order 3");
  assert.deepEqual(rowCombinatoriality(LYRIC), { P: [6], I: [5], R: [0], RI: [11] });
  assert.equal(hexachordCombinatoriality(LYRIC.slice(0, 6)).order, 1);
  assert.deepEqual(rowCombinatoriality(OP25), { P: [], I: [7], R: [0], RI: [] });
});

test("every listed form really completes the aggregate, and no other form does", () => {
  for (const row of [OP33A, OP24, LYRIC, OP25, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]]) {
    const levels = rowCombinatoriality(row);
    const target = complement(row.slice(0, 6)).join(",");
    for (const form of ["P", "I", "R", "RI"] as const) {
      for (let n = 0; n < 12; n++) {
        const completes = sorted(rowForm(row, form, n).slice(0, 6)).join(",") === target;
        assert.equal(levels[form].includes(n), completes, `${form}${n} of ${row.join(" ")}`);
      }
    }
  }
});

test("row levels follow from the hexachord's: R levels are its transpositional symmetries", () => {
  for (const row of [OP33A, OP24, LYRIC, OP25]) {
    const fromRow = rowCombinatoriality(row);
    const fromHex = hexachordLevels(row.slice(0, 6));
    assert.deepEqual(fromRow.P, fromHex.P);
    assert.deepEqual(fromRow.R, fromHex.R);
    // In levels are relative to the row (In starts where Pn starts): TnI on pitch classes is I(n - 2·first).
    const first = row[0]!;
    assert.deepEqual(fromRow.I, sorted(fromHex.I.map((n) => (((n - 2 * first) % 12) + 12) % 12)));
    assert.deepEqual(fromRow.RI, sorted(fromHex.RI.map((n) => (((n - 2 * first) % 12) + 12) % 12)));
  }
});

test("descriptions and input checks", () => {
  assert.equal(describeComplementing(hexachordLevels([0, 1, 2, 3, 4, 5])), " (complement under T6, T11I)");
  assert.equal(describeComplementing(hexachordLevels([0, 1, 2, 3, 4, 7])), "");
  assert.equal(describeHexachord(hexachordCombinatoriality([0, 1, 2, 3, 4, 7])), "(012347) is not combinatorial (only the trivial R0)");
  assert.throws(() => hexachordLevels([0, 1, 2]), /6 distinct pitch classes, got 3/);
  assert.throws(() => hexachordLevels([0, 0, 1, 2, 3, 4]), /got 5/);
  assert.throws(() => rowCombinatoriality([0, 1, 2]), /12 pitch classes/);
});
