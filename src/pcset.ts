/** Pitch-class set theory: interval vectors, inversion, normal form and prime form. */

export type PcSet = number[];

export const mod = (n: number, m: number): number => ((n % m) + m) % m;

export const parseSet = (raw: string): PcSet => {
  const pcs = raw
    .split(/[\s,]+/g)
    .map((x) => x.trim())
    .filter(Boolean)
    .map((x) => Number(x));
  if (pcs.some((n) => !Number.isInteger(n))) throw new Error("Pitch classes must be integers.");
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

export const label = (set: PcSet): string => `(${set.map((pc) => (pc === 10 ? "t" : pc === 11 ? "e" : String(pc))).join("")})`;
