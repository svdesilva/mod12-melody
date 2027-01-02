import { test } from "node:test";
import assert from "node:assert/strict";
import { pretty, toText, transposeSorted } from "../../site/pcset.js";

test("display helpers", () => {
  assert.equal(pretty("C#"), "C♯");
  assert.equal(pretty("Bb"), "B♭");
  assert.equal(pretty("B"), "B");
  assert.equal(toText([0, 4, 7]), "0 4 7");
  assert.deepEqual(transposeSorted([0, 4, 7], 5), [0, 5, 9]);
});

import { orbitSize, setClassName, voicing, midiToHz, primeForm, label } from "../../site/pcset.js";

test("set-class names are keyed by real prime forms", async () => {
  assert.equal(setClassName(label(primeForm([0, 3, 7]))), "major or minor triad");
  assert.equal(setClassName(label(primeForm([5, 11, 3, 8]))), "dominant seventh or half-diminished seventh");
  assert.equal(setClassName(label(primeForm([0, 2, 4, 5, 7, 9, 11]))), "diatonic scale (every church mode)");
  assert.equal(setClassName("(0124)"), null);
  // Every key must itself be a prime form, or it could never match.
  const { SET_CLASS_NAMES, parseSet } = await import("../../site/pcset.js");
  for (const key of Object.keys(SET_CLASS_NAMES)) assert.equal(label(primeForm(parseSet(key))), key, key);
});

test("orbit sizes: 24 over the number of self-maps", () => {
  assert.equal(orbitSize([0, 4, 7]), 24);
  assert.equal(orbitSize([0, 3, 6, 9]), 3);
  assert.equal(orbitSize([0, 4, 8]), 4);
  assert.equal(orbitSize([0, 2, 4, 6, 8, 10]), 2);
  assert.equal(orbitSize([0, 2, 7]), 12);
});

test("voicing rises from the normal form", () => {
  assert.deepEqual(voicing([0, 4, 7]), [60, 64, 67]);
  assert.deepEqual(voicing([2, 7, 11]), [67, 71, 74]);
  assert.deepEqual(voicing([9, 0, 4]), [57, 60, 64]);
  assert.deepEqual(voicing([]), []);
  assert.ok(Math.abs(midiToHz(60) - 261.6256) < 1e-3);
});
