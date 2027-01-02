/**
 * Similarity between set classes, by their interval vectors and shared subsets:
 * Forte's R0, R1, R2 and Rp (The Structure of Atonal Music, 1973), Morris's SIM and ASIM
 * (1979-80), and Isaacson's IcVSIM (1990).
 */

import { type PcSet, intervalVector, label, primeForm } from "./pcset.js";

export type IntervalVector = [number, number, number, number, number, number];

const SIZE = 6;

/** Every k-element combination of a set, in order. */
const combinations = (set: PcSet, k: number): PcSet[] => {
  if (k === 0) return [[]];
  if (set.length < k) return [];
  const [first, ...rest] = set;
  return [...combinations(rest, k - 1).map((c) => [first!, ...c]), ...combinations(rest, k)];
};

/** The distinct set classes (prime forms) among a set's subsets of a given size. */
export const subsetClasses = (set: PcSet, size: number): PcSet[] => {
  if (!Number.isInteger(size) || size < 1 || size > set.length) throw new Error(`Subset size must be from 1 to ${set.length}.`);
  const seen = new Map<string, PcSet>();
  for (const c of combinations(primeForm(set), size)) {
    const p = primeForm(c);
    seen.set(p.join(","), p);
  }
  return [...seen.values()].sort((a, b) => a.join(",").localeCompare(b.join(",")));
};

/** Interval classes (1..6) at which two vectors agree. */
export const sharedEntries = (a: IntervalVector, b: IntervalVector): number[] =>
  Array.from({ length: SIZE }, (_, i) => i + 1).filter((ic) => a[ic - 1] === b[ic - 1]);

export type ForteRelation = "R0" | "R1" | "R2";

/**
 * Forte's interval-vector relations between sets of the same cardinality: R1 when four entries
 * agree and the other two are interchanged, R2 when four agree and the other two are not,
 * R0 when no entry agrees ("minimal similarity"). Undefined for other vectors, and for sets
 * of different sizes.
 */
export const forteRelation = (a: PcSet, b: PcSet): ForteRelation | undefined => {
  if (a.length !== b.length) return undefined;
  const va = intervalVector(a);
  const vb = intervalVector(b);
  const shared = sharedEntries(va, vb);
  if (shared.length === 0) return "R0";
  if (shared.length !== 4) return undefined;
  const [i, j] = Array.from({ length: SIZE }, (_, k) => k).filter((k) => va[k] !== vb[k]) as [number, number];
  return va[i] === vb[j] && va[j] === vb[i] ? "R1" : "R2";
};

/**
 * Forte's Rp: two sets of the same cardinality n share at least one set class of cardinality
 * n − 1. Returns the common classes, empty when there are none or the sizes differ.
 */
export const rpCommonSubsets = (a: PcSet, b: PcSet): PcSet[] => {
  if (a.length !== b.length || a.length < 2) return [];
  const inB = new Set(subsetClasses(b, b.length - 1).map((p) => p.join(",")));
  return subsetClasses(a, a.length - 1).filter((p) => inB.has(p.join(",")));
};

/** Morris's SIM: the sum of the absolute differences of the two interval vectors. */
export const sim = (a: PcSet, b: PcSet): number => {
  const va = intervalVector(a);
  const vb = intervalVector(b);
  return va.reduce((s, x, i) => s + Math.abs(x - vb[i]!), 0);
};

/** Morris's ASIM: SIM scaled by the total number of intervals in both sets, so it runs from 0 to 1. */
export const asim = (a: PcSet, b: PcSet): number => {
  const total = [...intervalVector(a), ...intervalVector(b)].reduce((s, x) => s + x, 0);
  return total === 0 ? 0 : sim(a, b) / total;
};

/**
 * Isaacson's IcVSIM: the (population) standard deviation of the difference vector
 * ICV(b) − ICV(a). Zero for identical vectors, including Z-related sets; larger for vectors
 * whose differences are unevenly spread.
 */
export const icvsim = (a: PcSet, b: PcSet): number => {
  const va = intervalVector(a);
  const vb = intervalVector(b);
  const diff = va.map((x, i) => vb[i]! - x);
  const mean = diff.reduce((s, x) => s + x, 0) / SIZE;
  return Math.sqrt(diff.reduce((s, x) => s + (x - mean) ** 2, 0) / SIZE);
};

export interface Similarity {
  primeForms: [PcSet, PcSet];
  vectors: [IntervalVector, IntervalVector];
  shared: number[];
  forte: ForteRelation | undefined;
  rp: PcSet[];
  sim: number;
  asim: number;
  icvsim: number;
}

export const similarity = (a: PcSet, b: PcSet): Similarity => ({
  primeForms: [primeForm(a), primeForm(b)],
  vectors: [intervalVector(a), intervalVector(b)],
  shared: sharedEntries(intervalVector(a), intervalVector(b)),
  forte: forteRelation(a, b),
  rp: rpCommonSubsets(a, b),
  sim: sim(a, b),
  asim: asim(a, b),
  icvsim: icvsim(a, b),
});

const SUBSET_NAMES: Record<number, string> = { 1: "pitch classes", 2: "dyads", 3: "trichords", 4: "tetrachords", 5: "pentachords", 6: "hexachords", 7: "heptachords", 8: "octachords", 9: "nonachords", 10: "decachords", 11: "undecachords" };

/** The report printed by the CLI. */
export const describeSimilarity = (s: Similarity): string[] => {
  const [a, b] = s.primeForms;
  const vec = (v: IntervalVector): string => `<${v.join(", ")}>`;
  const forte =
    a.length !== b.length
      ? "not defined for sets of different cardinality"
      : s.shared.length === SIZE
        ? a.join(",") === b.join(",")
          ? "the same set class"
          : "the same interval vector, so Z-related (R0, R1 and R2 are for different vectors)"
        : s.forte === "R1"
        ? "R1 (four entries equal, the other two interchanged: maximum similarity)"
        : s.forte === "R2"
          ? "R2 (four entries equal, the other two not interchanged)"
          : s.forte === "R0"
            ? "R0 (no entry in common: minimum similarity)"
            : `neither R0, R1 nor R2 (${s.shared.length} of 6 entries equal)`;
  const rp =
    a.length !== b.length
      ? ""
      : s.rp.length > 0
        ? `; Rp (common ${SUBSET_NAMES[a.length - 1] ?? "subsets"}: ${s.rp.map(label).join(", ")})`
        : `; not Rp (no common ${SUBSET_NAMES[a.length - 1] ?? "subsets"})`;
  return [
    `Prime forms: ${label(a)} and ${label(b)}`,
    `Interval vectors: ${vec(s.vectors[0])} and ${vec(s.vectors[1])}`,
    `Equal entries: ${s.shared.length > 0 ? s.shared.map((ic) => `ic${ic}`).join(", ") : "none"}`,
    `Forte: ${forte}${rp}`,
    `Morris SIM: ${s.sim} (sum of differences), ASIM: ${s.asim.toFixed(3)} (0 = same vector, 1 = nothing in common)`,
    `Isaacson IcVSIM: ${s.icvsim.toFixed(3)} (standard deviation of the difference vector; 0 = same vector)`,
  ];
};
