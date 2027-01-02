import { test } from "node:test";
import assert from "node:assert/strict";
import {
  complement,
  intervalVector,
  invert,
  label,
  normalForm,
  noteNames,
  parseSet,
  primeForm,
  setClasses,
  symmetries,
  transpose,
  zPartners,
} from "../src/pcset.js";

test("parses, folds mod 12 and dedupes", () => {
  assert.deepEqual(parseSet("12 4, 7 -5 4"), [0, 4, 7]);
  assert.throws(() => parseSet("0 1.5"));
  assert.throws(() => parseSet(""));
});

test("interval vectors of familiar chords", () => {
  assert.deepEqual(intervalVector([0, 4, 7]), [0, 0, 1, 1, 1, 0]);
  assert.deepEqual(intervalVector([0, 3, 6, 9]), [0, 0, 4, 0, 0, 2]);
  assert.deepEqual(intervalVector([0, 1, 4, 6]), [1, 1, 1, 1, 1, 1]);
});

test("normal form picks the most compact rotation", () => {
  assert.deepEqual(normalForm([0, 4, 7]), [0, 4, 7]);
  assert.deepEqual(normalForm([4, 7, 0]), [0, 4, 7]);
  assert.deepEqual(normalForm([2, 7, 11]), [7, 11, 2]);
  assert.deepEqual(normalForm([0, 3, 6, 9]), [0, 3, 6, 9]);
});

test("major and minor triads share a prime form", () => {
  assert.equal(label(primeForm([0, 4, 7])), "(037)");
  assert.equal(label(primeForm([0, 3, 7])), "(037)");
  assert.equal(label(primeForm([2, 6, 9])), "(037)");
});

test("well-known prime forms", () => {
  const cases: [number[], string][] = [
    [[0, 4, 8], "(048)"],
    [[0, 1, 6], "(016)"],
    [[0, 2, 4, 7, 9], "(02479)"],
    [[0, 1, 4, 6], "(0146)"],
    [[0, 1, 3, 7], "(0137)"],
    [[0, 2, 4, 6, 8, 10], "(02468t)"],
    [[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11], "(0123456789te)"],
  ];
  for (const [set, want] of cases) assert.equal(label(primeForm(set)), want, `${set}`);
});

test("prime form is the same under transposition and inversion", () => {
  const set = [1, 2, 5, 9];
  for (let n = 0; n < 12; n++) {
    assert.deepEqual(primeForm(transpose(set, n)), primeForm(set));
    assert.deepEqual(primeForm(invert(set, n)), primeForm(set));
  }
});

test("there are 224 set classes, with the textbook count for each size", () => {
  // Under transposition and inversion: 1, 1, 6, 12, 29, 38, 50, 38, 29, 12, 6, 1, 1.
  const counts = Array.from({ length: 13 }, (_, n) => setClasses(n).length);
  assert.deepEqual(counts, [1, 1, 6, 12, 29, 38, 50, 38, 29, 12, 6, 1, 1]);
  assert.equal(counts.reduce((a, b) => a + b, 0), 224);
  assert.deepEqual(setClasses(2).map(label), ["(01)", "(02)", "(03)", "(04)", "(05)", "(06)"]);
  assert.throws(() => setClasses(13), /Cardinality/);
});

test("the all-interval tetrachords 4-Z15 and 4-Z29 are Z-related", () => {
  assert.deepEqual(zPartners([0, 1, 4, 6]).map(label), ["(0137)"]);
  assert.deepEqual(zPartners([0, 1, 3, 7]).map(label), ["(0146)"]);
  assert.deepEqual(intervalVector([0, 1, 4, 6]), intervalVector([0, 1, 3, 7]));
  // Any transposition or inversion of the set has the same partner.
  assert.deepEqual(zPartners(invert(transpose([0, 1, 4, 6], 5), 2)).map(label), ["(0137)"]);
});

test("well-known Z-pairs among pentachords and hexachords", () => {
  const pairs: [number[], string][] = [
    [[0, 1, 3, 5, 6], "(01247)"], // 5-Z12 / 5-Z36
    [[0, 1, 3, 4, 8], "(03458)"], // 5-Z17 / 5-Z37
    [[0, 1, 2, 3, 5, 6], "(012347)"], // 6-Z3 / 6-Z36
  ];
  for (const [set, partner] of pairs) assert.deepEqual(zPartners(set).map(label), [partner], label(set));
});

test("most sets have no Z-partner", () => {
  for (const set of [[0, 4, 7], [0, 3, 6, 9], [0, 2, 4, 7, 9], [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]]) {
    assert.deepEqual(zPartners(set), [], label(set));
  }
  // No trichord or nonachord is Z-related; Z-relations come in 23 pairs from size 4 to 8.
  const pairsBySize = Array.from({ length: 13 }, (_, n) => setClasses(n).filter((p) => zPartners(p).length > 0).length / 2);
  assert.deepEqual(pairsBySize, [0, 0, 0, 0, 1, 3, 15, 3, 1, 0, 0, 0, 0]);
});

test("hexachord theorem: a hexachord and its complement share an interval vector", () => {
  for (const hexachord of setClasses(6)) {
    const other = complement(hexachord);
    assert.deepEqual(intervalVector(other), intervalVector(hexachord), label(hexachord));
    // So a Z-related hexachord's partner is exactly its complement's set class.
    const partners = zPartners(hexachord);
    if (partners.length > 0) assert.deepEqual(partners, [primeForm(other)], label(hexachord));
  }
});

test("complement", () => {
  assert.deepEqual(complement([0, 2, 4, 5, 7, 9, 11]), [1, 3, 6, 8, 10]);
  assert.deepEqual(complement([]), [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
  assert.deepEqual(complement([12, 13]), [2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
});

test("note names and prime-form labels parse to pitch classes", () => {
  assert.deepEqual(parseSet("C E G"), [0, 4, 7]);
  assert.deepEqual(parseSet("c, eb, g"), [0, 3, 7]);
  assert.deepEqual(parseSet("F B D# G#"), [3, 5, 8, 11]);
  assert.deepEqual(parseSet("E♭ B♭ Cb B#"), [0, 3, 10, 11]);
  assert.deepEqual(parseSet("bb"), [10]);
  assert.deepEqual(parseSet("(02468t)"), [0, 2, 4, 6, 8, 10]);
  assert.deepEqual(parseSet("(0e)"), [0, 11]);
  assert.throws(() => parseSet("H"), /Not a pitch class/);
  assert.throws(() => parseSet("()"));
});

test("note names, complement and symmetries", () => {
  assert.deepEqual(noteNames([0, 3, 6, 10]), ["C", "Eb", "F#", "Bb"]);
  assert.deepEqual(complement([0, 2, 4, 5, 7, 9, 11]), [1, 3, 6, 8, 10]);
  assert.deepEqual(symmetries([0, 3, 6, 9]), { t: [0, 3, 6, 9], i: [0, 3, 6, 9] });
  assert.deepEqual(symmetries([0, 4, 7]), { t: [0], i: [] });
  assert.deepEqual(symmetries([0, 4, 7]).i, []);
  assert.deepEqual(symmetries([0, 2, 7]), { t: [0], i: [2] });
});
