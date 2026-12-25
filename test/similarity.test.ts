import { test } from "node:test";
import assert from "node:assert/strict";
import { asim, describeSimilarity, forteRelation, icvsim, rpCommonSubsets, sharedEntries, sim, similarity, subsetClasses } from "../src/similarity.js";
import { intervalVector, setClasses } from "../src/pcset.js";

const near = (actual: number, expected: number, tol = 0.001): void =>
  assert.ok(Math.abs(actual - expected) < tol, `expected ${expected}, got ${actual}`);

// Forte's numbers: 4-1 (0123), 4-2 (0124), 4-3 (0134), 4-4 (0125), 4-13 (0136), 4-Z15 (0146), 4-Z29 (0137).
const t42 = [0, 1, 2, 4];
const t43 = [0, 1, 3, 4];
const t44 = [0, 1, 2, 5];
const t413 = [0, 1, 3, 6];

test("R1: 4-2 and 4-3 agree in four entries and swap the other two", () => {
  assert.deepEqual(intervalVector(t42), [2, 2, 1, 1, 0, 0]);
  assert.deepEqual(intervalVector(t43), [2, 1, 2, 1, 0, 0]);
  assert.deepEqual(sharedEntries(intervalVector(t42), intervalVector(t43)), [1, 4, 5, 6]);
  assert.equal(forteRelation(t42, t43), "R1");
  assert.equal(forteRelation(t43, t42), "R1");
});

test("R2: 4-2 and 4-4 agree in four entries without swapping; R0: 4-2 and 4-13 agree in none", () => {
  assert.deepEqual(intervalVector(t44), [2, 1, 1, 1, 1, 0]);
  assert.equal(forteRelation(t42, t44), "R2");
  assert.deepEqual(intervalVector(t413), [1, 1, 2, 0, 1, 1]);
  assert.equal(forteRelation(t42, t413), "R0");
});

test("the R relations are undefined for other vectors, for Z-pairs and across cardinalities", () => {
  assert.equal(forteRelation([0, 1, 2, 3], [0, 3, 6, 9]), undefined); // <321000> vs <004002>: only ic4 and ic5 agree
  assert.equal(forteRelation([0, 1, 4, 6], [0, 1, 3, 7]), undefined); // same vector
  assert.equal(forteRelation([0, 4, 7], [0, 4, 7]), undefined);
  assert.equal(forteRelation([0, 4, 7], [0, 1, 2, 4]), undefined);
  assert.equal(forteRelation([0, 1, 2], [0, 4, 8]), undefined); // <210000> vs <000300>: ic3, ic5, ic6 agree
});

test("Rp: sets sharing a set class one note smaller", () => {
  assert.deepEqual(rpCommonSubsets(t42, t43).map((p) => p.join("")), ["013", "014"]);
  assert.deepEqual(rpCommonSubsets(t42, t44).map((p) => p.join("")), ["012", "014"]);
  assert.deepEqual(rpCommonSubsets([0, 1, 2], [0, 4, 8]), []); // (01), (02) against (04)
  assert.deepEqual(rpCommonSubsets([0, 4, 7], [0, 3, 7]).map((p) => p.join("")), ["03", "04", "05"]);
  assert.deepEqual(rpCommonSubsets([0, 4, 7], [0, 1, 2, 4]), [], "different cardinalities");
  assert.deepEqual(rpCommonSubsets([0], [1]), []);
});

test("subset classes: the four trichords of (0124) are three set classes", () => {
  assert.deepEqual(subsetClasses(t42, 3).map((p) => p.join("")), ["012", "013", "014", "024"]);
  // The nine trichord classes inside the diatonic set.
  assert.deepEqual(subsetClasses([0, 2, 4, 5, 7, 9, 11], 3).map((p) => p.join("")), ["013", "015", "016", "024", "025", "026", "027", "036", "037"]);
  assert.deepEqual(subsetClasses([0, 3, 6, 9], 2).map((p) => p.join("")), ["03", "06"]);
  assert.throws(() => subsetClasses([0, 1], 3), /Subset size/);
  assert.throws(() => subsetClasses([0, 1], 0), /Subset size/);
});

test("Morris SIM and ASIM", () => {
  assert.equal(sim(t42, t43), 2);
  near(asim(t42, t43), 2 / 12);
  assert.equal(sim([0, 1, 2], [0, 4, 8]), 6);
  assert.equal(asim([0, 1, 2], [0, 4, 8]), 1, "nothing in common at all");
  assert.equal(sim([0, 1, 4, 6], [0, 1, 3, 7]), 0);
  assert.equal(asim([0], [1]), 0, "no intervals to compare");
  assert.equal(sim([0, 4, 7], [0, 2, 4, 5, 7, 9, 11]), 18);
});

test("Isaacson IcVSIM is the standard deviation of the difference vector", () => {
  // <210000> vs <000300>: differences <-2,-1,0,3,0,0>, mean 0, variance 14/6.
  near(icvsim([0, 1, 2], [0, 4, 8]), Math.sqrt(14 / 6));
  near(icvsim([0, 1, 2], [0, 4, 8]), 1.528);
  // <221100> vs <212100>: differences <0,-1,1,0,0,0>, variance 2/6.
  near(icvsim(t42, t43), Math.sqrt(1 / 3));
  near(icvsim(t42, t413), 1);
  assert.equal(icvsim([0, 1, 4, 6], [0, 1, 3, 7]), 0, "Z-related sets are maximally similar by vector");
  assert.equal(icvsim([0, 4, 7], [0, 3, 7]), 0);
});

test("every measure is symmetric and zero only for identical vectors", () => {
  const classes = [...setClasses(3), ...setClasses(4)];
  for (const a of classes) {
    for (const b of classes) {
      assert.equal(sim(a, b), sim(b, a));
      near(icvsim(a, b), icvsim(b, a), 1e-12);
      assert.equal(forteRelation(a, b), forteRelation(b, a));
      const same = intervalVector(a).join() === intervalVector(b).join();
      assert.equal(sim(a, b) === 0, same);
      assert.equal(icvsim(a, b) === 0, same);
    }
  }
});

test("the report reads the way the textbooks put it", () => {
  const lines = describeSimilarity(similarity(t42, t43));
  assert.equal(lines[0], "Prime forms: (0124) and (0134)");
  assert.equal(lines[1], "Interval vectors: <2, 2, 1, 1, 0, 0> and <2, 1, 2, 1, 0, 0>");
  assert.equal(lines[2], "Equal entries: ic1, ic4, ic5, ic6");
  assert.match(lines[3]!, /^Forte: R1 .*Rp \(common trichords: \(013\), \(014\)\)$/);
  assert.match(lines[4]!, /^Morris SIM: 2 .*ASIM: 0\.167/);
  assert.match(lines[5]!, /^Isaacson IcVSIM: 0\.577/);
  assert.match(describeSimilarity(similarity([0, 1, 4, 6], [0, 1, 3, 7]))[3]!, /Z-related/);
  assert.match(describeSimilarity(similarity([0, 4, 7], [0, 3, 7]))[3]!, /same set class/);
  assert.match(describeSimilarity(similarity([0, 4, 7], t42))[3]!, /different cardinality/);
  assert.match(describeSimilarity(similarity([0, 1, 2], [0, 4, 8]))[3]!, /neither R0, R1 nor R2 \(3 of 6 entries equal\); not Rp/);
});
