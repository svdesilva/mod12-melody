/** Pitch-class set theory: interval vectors, inversion, normal form, prime form, Z-relations and Tn/TnI. */

export type PcSet = number[];

export const mod = (n: number, m: number): number => ((n % m) + m) % m;

/** Spellings used for display: one name per pitch class, sharps for black keys except Eb, Ab and Bb. */
export const NOTE_NAMES = ["C", "C#", "D", "Eb", "E", "F", "F#", "G", "Ab", "A", "Bb", "B"] as const;

const LETTERS: Record<string, number> = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };

/**
 * One pitch class from an integer ("4", "-5", "16") or a note name ("E", "Bb", "f#", "E♭").
 * Note names are case-insensitive; `#`/`♯` raise and `b`/`♭` lower by a semitone each.
 */
export const parsePc = (token: string): number => {
  if (/^[+-]?\d+$/.test(token)) return mod(Number(token), 12);
  const m = /^([a-gA-G])([#♯b♭]*)$/.exec(token);
  if (!m) throw new Error(`Not a pitch class or note name: ${token}`);
  let pc = LETTERS[m[1]!.toLowerCase()]!;
  for (const ch of m[2]!) pc += ch === "#" || ch === "♯" ? 1 : -1;
  return mod(pc, 12);
};

const LABEL_DIGITS: Record<string, number> = { t: 10, a: 10, e: 11, b: 11 };

/**
 * Parse a set from integers and note names separated by spaces or commas ("0 4 7", "C E G",
 * "C, Eb, G"), or from a prime-form label in parentheses ("(037)", "(02468t)").
 * Returns the distinct pitch classes, folded mod 12 and sorted.
 */
export const parseSet = (raw: string): PcSet => {
  const trimmed = raw.trim();
  const labelled = /^\(([0-9tTeEaAbB]*)\)$/.exec(trimmed);
  const pcs = labelled
    ? Array.from(labelled[1]!, (ch) => (/\d/.test(ch) ? Number(ch) : LABEL_DIGITS[ch.toLowerCase()]!))
    : trimmed
        .split(/[\s,]+/g)
        .filter(Boolean)
        .map((token) => {
          if (/^[+-]?\d*\.\d+$/.test(token)) throw new Error("Pitch classes must be integers.");
          return parsePc(token);
        });
  const unique = Array.from(new Set(pcs.map((n) => mod(n, 12)))).sort((a, b) => a - b);
  if (unique.length === 0) throw new Error("Provide at least one pitch class, e.g. 0 4 7");
  return unique;
};

export const intervalClass = (a: number, b: number): number => {
  const d = mod(b - a, 12);
  return Math.min(d, 12 - d);
};

export const intervalVector = (set: PcSet): [number, number, number, number, number, number] => {
  const vec: [number, number, number, number, number, number] = [0, 0, 0, 0, 0, 0];
  for (let i = 0; i < set.length; i += 1) {
    for (let j = i + 1; j < set.length; j += 1) {
      const ic = intervalClass(set[i]!, set[j]!);
      if (ic >= 1 && ic <= 6) vec[ic - 1]! += 1;
    }
  }
  return vec;
};

export const transpose = (set: PcSet, n: number): PcSet => set.map((pc) => mod(pc + n, 12));

/** I_n: reflect each pitch class around the axis n/2, then sort. */
export const invert = (set: PcSet, n = 0): PcSet =>
  Array.from(new Set(set.map((pc) => mod(n - pc, 12)))).sort((a, b) => a - b);

/**
 * Normal form (Rahn): the rotation of the sorted set with the smallest span from first to
 * last note; ties go to the smallest span from first to second-to-last, and so on, then to
 * the lowest starting pitch class.
 */
export const normalForm = (set: PcSet): PcSet => {
  const sorted = Array.from(new Set(set.map((pc) => mod(pc, 12)))).sort((a, b) => a - b);
  const n = sorted.length;
  if (n <= 1) return sorted;
  const rotations = sorted.map((_, i) => [...sorted.slice(i), ...sorted.slice(0, i)]);
  const spans = (r: PcSet): number[] => {
    const out: number[] = [];
    for (let k = n - 1; k >= 1; k -= 1) out.push(mod(r[k]! - r[0]!, 12));
    return out;
  };
  return rotations.reduce((best, r) => {
    const a = spans(r);
    const b = spans(best);
    for (let i = 0; i < a.length; i += 1) {
      if (a[i]! !== b[i]!) return a[i]! < b[i]! ? r : best;
    }
    return r[0]! < best[0]! ? r : best;
  });
};

const zeroed = (r: PcSet): PcSet => r.map((pc) => mod(pc - r[0]!, 12));

/** Prime form: the more compact of the normal forms of the set and its inversion, starting on 0. */
export const primeForm = (set: PcSet): PcSet => {
  const a = zeroed(normalForm(set));
  const b = zeroed(normalForm(invert(set)));
  // Compare from the right: the form whose intervals are packed to the left wins (Rahn).
  for (let i = a.length - 1; i >= 0; i -= 1) {
    if (a[i]! !== b[i]!) return a[i]! < b[i]! ? a : b;
  }
  return a;
};

const compareSets = (a: PcSet, b: PcSet): number => {
  if (a.length !== b.length) return a.length - b.length;
  for (let i = 0; i < a.length; i += 1) if (a[i] !== b[i]) return a[i]! - b[i]!;
  return 0;
};

let catalogue: PcSet[] | undefined;

/** Every set class (Tn/TnI-equivalence class) as a prime form, ordered by size then contents. */
const allSetClasses = (): PcSet[] => {
  if (catalogue) return catalogue;
  const seen = new Map<string, PcSet>();
  // Walk all 4096 subsets of the twelve pitch classes and keep one prime form per class.
  for (let mask = 0; mask < 1 << 12; mask += 1) {
    const set = Array.from({ length: 12 }, (_, pc) => pc).filter((pc) => mask & (1 << pc));
    const prime = set.length === 0 ? [] : primeForm(set);
    seen.set(prime.join(","), prime);
  }
  catalogue = [...seen.values()].sort(compareSets);
  return catalogue;
};

/** The set classes with exactly `cardinality` pitch classes, as prime forms (6 dyads, 12 trichords, ...). */
export const setClasses = (cardinality: number): PcSet[] => {
  if (!Number.isInteger(cardinality) || cardinality < 0 || cardinality > 12) {
    throw new Error("Cardinality must be an integer from 0 to 12.");
  }
  return allSetClasses().filter((p) => p.length === cardinality);
};

/**
 * Z-related set classes: different prime forms with exactly the same interval vector, such
 * as (0146) and (0137), the two all-interval tetrachords. Returns their prime forms, or an
 * empty list when the set's interval vector is unique.
 */
export const zPartners = (set: PcSet): PcSet[] => {
  const prime = primeForm(set);
  const vector = intervalVector(prime).join(",");
  return setClasses(prime.length).filter(
    (p) => compareSets(p, prime) !== 0 && intervalVector(p).join(",") === vector,
  );
};

/** A transposition Tn (x -> x + n) or an inversion TnI (x -> n - x), both mod 12. */
export interface Operation {
  n: number;
  inverted: boolean;
}

export const operationName = (op: Operation): string => `T${op.n}${op.inverted ? "I" : ""}`;

export const apply = (set: PcSet, op: Operation): PcSet =>
  op.inverted ? invert(set, op.n) : Array.from(new Set(transpose(set, op.n))).sort((a, b) => a - b);

/**
 * Every Tn and TnI that maps set `a` onto set `b` (as unordered pitch-class sets), transpositions
 * first. Empty when the sets are in different set classes. C major to C minor is T7I; C major to
 * A minor is T4I.
 */
export const transformations = (a: PcSet, b: PcSet): Operation[] => {
  const target = Array.from(new Set(b.map((pc) => mod(pc, 12)))).sort((x, y) => x - y).join(",");
  const out: Operation[] = [];
  for (const inverted of [false, true]) {
    for (let n = 0; n < 12; n += 1) {
      if (apply(a, { n, inverted }).join(",") === target) out.push({ n, inverted });
    }
  }
  return out;
};

/**
 * The operations that map a set onto itself (always including T0). A set with s symmetries has
 * 24 / s distinct forms: 24 for a major triad, 12 for the diatonic scale, 3 for a diminished
 * seventh chord.
 */
export const symmetryOperations = (set: PcSet): Operation[] => transformations(set, set);

export const label = (set: PcSet): string => `(${set.map((pc) => (pc === 10 ? "t" : pc === 11 ? "e" : String(pc))).join("")})`;

export const noteNames = (set: PcSet): string[] => set.map((pc) => NOTE_NAMES[mod(pc, 12)]!);

/** The pitch classes not in the set, sorted. */
export const complement = (set: PcSet): PcSet => {
  const has = new Set(set.map((pc) => mod(pc, 12)));
  return Array.from({ length: 12 }, (_, pc) => pc).filter((pc) => !has.has(pc));
};

const sameSet = (a: PcSet, b: PcSet): boolean => {
  const x = [...new Set(a.map((pc) => mod(pc, 12)))].sort((p, q) => p - q);
  const y = [...new Set(b.map((pc) => mod(pc, 12)))].sort((p, q) => p - q);
  return x.length === y.length && x.every((pc, i) => pc === y[i]);
};

/**
 * The operations that map the set onto itself: every n with T_n(set) = set and every n with
 * I_n(set) = set. T_0 is always there; a diminished seventh also has T_3, T_6 and T_9.
 */
export const symmetries = (set: PcSet): { t: number[]; i: number[] } => {
  const ns = Array.from({ length: 12 }, (_, n) => n);
  return {
    t: ns.filter((n) => sameSet(transpose(set, n), set)),
    i: ns.filter((n) => sameSet(invert(set, n), set)),
  };
};
