/**
 * Twelve-tone rows: the four classical transformations (P, I, R, RI), the 12 × 12 matrix
 * that holds all 48 forms, the interval succession, and the set classes of a row's segments.
 *
 * Labels follow the row-relative convention: P0 is the row as given, Pn is P0 transposed up
 * n semitones, In is the inversion of P0 starting on the same note transposed by n, and Rn
 * and RIn are Pn and In read backwards.
 */

import { type PcSet, label, mod, primeForm } from "./pcset.js";

export type Row = number[];

const token = (x: string): number => {
  const lower = x.toLowerCase();
  if (lower === "t") return 10;
  if (lower === "e") return 11;
  return Number(x);
};

/** Parse twelve pitch classes (integers, or `t`/`e` for 10/11) into a row; each must appear exactly once. */
export const parseRow = (raw: string): Row => {
  const pcs = raw.split(/[\s,]+/g).filter(Boolean).map(token);
  if (pcs.some((n) => !Number.isInteger(n))) throw new Error("Pitch classes must be integers (or t and e for 10 and 11).");
  return checkRow(pcs.map((n) => mod(n, 12)));
};

/** A twelve-tone row must state every pitch class exactly once. */
export const checkRow = (row: number[]): Row => {
  if (row.length !== 12) throw new Error(`A twelve-tone row needs 12 pitch classes, got ${row.length}.`);
  const seen = new Set(row.map((pc) => mod(pc, 12)));
  if (seen.size !== 12) {
    const missing = Array.from({ length: 12 }, (_, pc) => pc).filter((pc) => !seen.has(pc));
    throw new Error(`A twelve-tone row uses every pitch class once; missing ${missing.join(", ")}.`);
  }
  return row.map((pc) => mod(pc, 12));
};

export type Form = "P" | "I" | "R" | "RI";

/** The form of a row at transposition n: Pn, In, Rn or RIn, relative to the row as P0. */
export const rowForm = (row: Row, form: Form, n: number): Row => {
  const p0 = checkRow(row);
  const first = p0[0]!;
  const prime = p0.map((pc) => mod(pc + n, 12));
  const inverted = p0.map((pc) => mod(2 * first - pc + n, 12));
  switch (form) {
    case "P": return prime;
    case "I": return inverted;
    case "R": return prime.reverse();
    case "RI": return inverted.reverse();
  }
};

/**
 * The twelve-tone matrix: row i is the P form starting on the i-th note of I0, so every
 * P form reads left to right, every I form top to bottom, R forms right to left and RI
 * forms bottom to top. Entry (i, j) is P0[j] − P0[i] + P0[0].
 */
export const matrix = (row: Row): number[][] => {
  const p0 = checkRow(row);
  return p0.map((pi) => p0.map((pj) => mod(pj - pi + p0[0]!, 12)));
};

/** Transposition numbers of the P forms down the left (equal to the R forms on the right). */
export const rowLabels = (row: Row): number[] => checkRow(row).map((pc, _, p0) => mod(p0[0]! - pc, 12));

/** Transposition numbers of the I forms across the top (equal to the RI forms along the bottom). */
export const columnLabels = (row: Row): number[] => checkRow(row).map((pc, _, p0) => mod(pc - p0[0]!, 12));

/** The eleven ordered pitch-class intervals between successive notes, 0..11 (upwards). */
export const intervals = (row: Row): number[] => {
  const r = checkRow(row);
  return r.slice(1).map((pc, i) => mod(pc - r[i]!, 12));
};

/** An all-interval row states each of the eleven ordered intervals 1..11 exactly once. */
export const isAllInterval = (row: Row): boolean => new Set(intervals(row)).size === 11;

/** The row cut into consecutive segments of `size` notes (3 for trichords, 4, 6), each as a sorted set. */
export const segments = (row: Row, size: number): PcSet[] => {
  const r = checkRow(row);
  if (!Number.isInteger(size) || size < 1 || 12 % size !== 0) throw new Error("Segment size must divide 12.");
  return Array.from({ length: 12 / size }, (_, i) => [...r.slice(i * size, (i + 1) * size)].sort((a, b) => a - b));
};

/**
 * A derived row (Webern's favourite) builds every segment of one size from a single set
 * class: the Op. 24 Concerto row is four (014) trichords. Returns the sizes for which that
 * holds: any of 2, 3 or 4. (Hexachords are not counted: the two always share an interval
 * vector, and sharing a set class is the separate matter of combinatoriality.)
 */
export const derivedFrom = (row: Row): number[] =>
  [2, 3, 4].filter((size) => new Set(segments(row, size).map((s) => label(primeForm(s)))).size === 1);

const cell = (pc: number): string => String(pc).padStart(2, " ");

/** The matrix as text, with P/R labels down the sides and I/RI labels across the top and bottom. */
export const formatMatrix = (row: Row): string => {
  const m = matrix(row);
  const tops = columnLabels(row);
  const sides = rowLabels(row);
  const pad = (s: string): string => s.padStart(5, " ");
  const lines = [`${" ".repeat(6)}${tops.map((n) => pad(`I${n}`)).join("")}`];
  m.forEach((r, i) => {
    lines.push(`${`P${sides[i]}`.padStart(4, " ")} |${r.map((pc) => `   ${cell(pc)}`).join("")}  | R${sides[i]}`);
  });
  lines.push(`${" ".repeat(6)}${tops.map((n) => pad(`RI${n}`)).join("")}`);
  return lines.join("\n");
};
