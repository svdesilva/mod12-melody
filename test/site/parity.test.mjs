// The browser module must agree with the TypeScript library the CLI uses.
import { test } from "node:test";
import assert from "node:assert/strict";
import * as web from "../../site/pcset.js";
import * as lib from "../../src/pcset.ts";

const allSets = [];
for (let mask = 1; mask < 4096; mask += 1) {
  allSets.push(Array.from({ length: 12 }, (_, pc) => pc).filter((pc) => mask & (1 << pc)));
}

test("normal form, prime form, vector, complement and symmetries agree on every set", () => {
  for (const set of allSets) {
    assert.deepEqual(web.normalForm(set), lib.normalForm(set), `normal ${set}`);
    assert.deepEqual(web.primeForm(set), lib.primeForm(set), `prime ${set}`);
    assert.equal(web.label(web.primeForm(set)), lib.label(lib.primeForm(set)));
    assert.deepEqual(web.intervalVector(set), lib.intervalVector(set), `vector ${set}`);
    assert.deepEqual(web.complement(set), lib.complement(set));
    assert.deepEqual(web.symmetries(set), lib.symmetries(set), `symmetries ${set}`);
    assert.deepEqual(web.noteNames(set), lib.noteNames(set));
  }
});

test("transposition and inversion agree for every n", () => {
  for (const set of [[0, 4, 7], [0, 1, 4, 6], [1, 2, 5, 9], [0, 2, 4, 6, 8, 10], [11]]) {
    for (let n = -12; n <= 24; n += 1) {
      assert.deepEqual(web.transpose(set, n), lib.transpose(set, n));
      assert.deepEqual(web.invert(set, n), lib.invert(set, n));
    }
  }
});

test("parsing agrees, including the errors", () => {
  const inputs = [
    "0 4 7", "12 4, 7 -5 4", "C E G", "c, eb, g", "F B D# G#", "E♭ B♭ Cb B#", "bb", "Bbb",
    "(037)", "(02468t)", "(0e)", "  0   3 6 9 ", "0 1.5", "", "H", "()", "C E G 1.0", "x", "(01x)",
  ];
  for (const raw of inputs) {
    let want;
    try {
      want = { ok: lib.parseSet(raw) };
    } catch (e) {
      want = { err: e.message };
    }
    let got;
    try {
      got = { ok: web.parseSet(raw) };
    } catch (e) {
      got = { err: e.message };
    }
    assert.deepEqual(got, want, JSON.stringify(raw));
  }
});
