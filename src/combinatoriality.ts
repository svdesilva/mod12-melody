/**
 * Hexachordal combinatoriality (Babbitt): a row form whose first hexachord is the complement
 * of P0's first hexachord can be played against P0 so that each pair of hexachords, one
 * from each row, is an aggregate of all twelve pitch classes. Schoenberg built rows this way
 * from Op. 29 on; the hexachord of Op. 33a pairs P0 with I5.
 */

import { type PcSet, complement, label, mod, primeForm, setClasses, symmetryOperations, transformations } from "./pcset.js";
import { type Form, type Row, checkRow } from "./row.js";

const FORMS: Form[] = ["P", "I", "R", "RI"];

/** For each form, the transposition levels n at which that form is combinatorial. */
export type Levels = Record<Form, number[]>;

const checkHexachord = (h: PcSet): PcSet => {
  const set = Array.from(new Set(h.map((pc) => mod(pc, 12)))).sort((a, b) => a - b);
  if (set.length !== 6) throw new Error(`A hexachord needs 6 distinct pitch classes, got ${set.length}.`);
  return set;
};

/**
 * The levels at which a hexachord is combinatorial, independent of any row: P at n when
 * Tn maps it onto its complement, I at n when TnI does, R at n when Tn maps it onto itself
 * (so R0 is always there) and RI at n when TnI maps it onto itself.
 */
export const hexachordLevels = (hexachord: PcSet): Levels => {
  const h = checkHexachord(hexachord);
  const toComplement = transformations(h, complement(h));
  const toSelf = symmetryOperations(h);
  return {
    P: toComplement.filter((op) => !op.inverted).map((op) => op.n),
    I: toComplement.filter((op) => op.inverted).map((op) => op.n),
    R: toSelf.filter((op) => !op.inverted).map((op) => op.n),
    RI: toSelf.filter((op) => op.inverted).map((op) => op.n),
  };
};

export type Kind = "all-combinatorial" | "semi-combinatorial" | "not combinatorial";

export interface HexachordCombinatoriality {
  /** The hexachord's prime form. */
  primeForm: PcSet;
  levels: Levels;
  kind: Kind;
  /** Which of P and I work: both for all-combinatorial hexachords, one for semi-combinatorial. */
  by: ("transposition" | "inversion")[];
  /** For all-combinatorial hexachords, Babbitt's order: how many transpositions give the complement (1, 2, 3 or 6). */
  order?: number;
}

/**
 * Classify a hexachord: all-combinatorial when some transposition and some inversion both
 * give its complement (Babbitt's six: (012345), (023457), (024579), (012678), (014589),
 * (02468t)), semi-combinatorial when only one kind does, otherwise only the trivial R0.
 */
export const hexachordCombinatoriality = (hexachord: PcSet): HexachordCombinatoriality => {
  const levels = hexachordLevels(hexachord);
  const by: ("transposition" | "inversion")[] = [];
  if (levels.P.length > 0) by.push("transposition");
  if (levels.I.length > 0) by.push("inversion");
  const kind: Kind = by.length === 2 ? "all-combinatorial" : by.length === 1 ? "semi-combinatorial" : "not combinatorial";
  const out: HexachordCombinatoriality = { primeForm: primeForm(hexachord), levels, kind, by };
  if (kind === "all-combinatorial") out.order = levels.P.length;
  return out;
};

/** Prime forms of the all-combinatorial hexachords, in order of their order (1, 1, 1, 2, 3, 6). */
export const allCombinatorialHexachords = (): PcSet[] =>
  setClasses(6)
    .map((p) => hexachordCombinatoriality(p))
    .filter((c) => c.kind === "all-combinatorial")
    .sort((a, b) => a.order! - b.order!)
    .map((c) => c.primeForm);

const firstHexachord = (row: Row): string => [...row.slice(0, 6)].sort((a, b) => a - b).join(",");

/**
 * The row forms (in the matrix's labelling, P0 = the row as given) whose first hexachord
 * completes the first hexachord of P0 to an aggregate. R0 is always among them.
 */
export const rowCombinatoriality = (row: Row): Levels => {
  const p0 = checkRow(row);
  const target = complement(p0.slice(0, 6)).join(",");
  const out: Levels = { P: [], I: [], R: [], RI: [] };
  for (const form of FORMS) {
    for (let n = 0; n < 12; n += 1) {
      // Inline rowForm to keep the import graph one-directional (row.ts does not know about this module).
      const first = p0[0]!;
      const prime = p0.map((pc) => mod(pc + n, 12));
      const inverted = p0.map((pc) => mod(2 * first - pc + n, 12));
      const f = form === "P" ? prime : form === "I" ? inverted : form === "R" ? [...prime].reverse() : [...inverted].reverse();
      if (firstHexachord(f) === target) out[form].push(n);
    }
  }
  return out;
};

/** "P6, I11, R0, RI5" style summary of combinatorial levels. */
export const describeLevels = (levels: Levels): string =>
  FORMS.flatMap((form) => levels[form].map((n) => `${form}${n}`)).join(", ");

/** The operations that map a hexachord onto its complement, e.g. " (complement under T6, T11I)". */
export const describeComplementing = (levels: Levels): string => {
  const ops = [...levels.P.map((n) => `T${n}`), ...levels.I.map((n) => `T${n}I`)];
  return ops.length > 0 ? ` (complement under ${ops.join(", ")})` : "";
};

/** One line on a hexachord's combinatorial kind, e.g. "all-combinatorial, order 3". */
export const describeHexachord = (c: HexachordCombinatoriality): string => {
  if (c.kind === "all-combinatorial") return `${label(c.primeForm)} is all-combinatorial, order ${c.order}`;
  if (c.kind === "semi-combinatorial") return `${label(c.primeForm)} is semi-combinatorial (by ${c.by[0]} only)`;
  return `${label(c.primeForm)} is not combinatorial (only the trivial R0)`;
};
