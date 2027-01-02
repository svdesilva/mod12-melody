import {
  type PcSet,
  intervalVector,
  invert,
  label,
  normalForm,
  operationName,
  noteNames,
  parseSet,
  primeForm,
  symmetryOperations,
  transformations,
  zPartners,
} from "./pcset.js";

const braces = (set: PcSet): string => `{ ${set.join(", ")} }`;

const describeSymmetry = (set: PcSet): string => {
  const ops = symmetryOperations(set);
  const forms = 24 / ops.length;
  if (ops.length === 1) return `none beyond T0 (${forms} distinct forms under Tn/TnI)`;
  return `${ops.map(operationName).join(", ")} (${forms} distinct form${forms === 1 ? "" : "s"} under Tn/TnI)`;
};

/** `<set> --to <set>`: which transpositions and inversions carry one set onto the other. */
const printRelation = (from: PcSet, to: PcSet): void => {
  const ops = transformations(from, to);
  const lines = [
    `From ${braces(from)} to ${braces(to)}`,
    ops.length > 0
      ? `Mapped by: ${ops.map(operationName).join(", ")}`
      : `Not related by Tn or TnI: prime forms ${label(primeForm(from))} and ${label(primeForm(to))} differ.`,
    "",
    "Tn adds n to every pitch class; TnI maps x to n - x (inversion, then transposition by n).",
  ];
  console.log(lines.join("\n"));
};

const main = (): void => {
  const args = process.argv.slice(2);
  const toAt = args.indexOf("--to");
  if (toAt >= 0) {
    printRelation(parseSet(args.slice(0, toAt).join(" ")), parseSet(args.slice(toAt + 1).join(" ")));
    return;
  }
  const raw = args.join(" ");
  const set = parseSet(raw.length ? raw : "0 4 7");
  const lines = [
    `Pitch-class set: { ${set.join(", ")} }  (${noteNames(set).join(" ")})`,
    `Cardinality: ${set.length}`,
    `Normal form: [${normalForm(set).join(", ")}]`,
    `Prime form: ${label(primeForm(set))}`,
    `Interval vector <1..6>: <${intervalVector(set).join(", ")}>`,
    `Z-related to: ${zPartners(set).map(label).join(", ") || "none (no other set class shares this interval vector)"}`,
    `Inversion about 0 as PC axis: { ${invert(set, 0).join(", ")} }`,
    `Symmetries: ${describeSymmetry(set)}`,
    "",
    "Try:",
    "  npm run start -- 0 4 7        (C major triad pitch classes)",
    "  npm run start -- 0 3 7        (C minor: same prime form as major)",
    "  npm run start -- 0 1 4 6      (an all-interval tetrachord, Z-related to 0 1 3 7)",
    "  npm run start -- 0 3 6 9      (diminished seventh chord PCs)",
    "  npm run start -- F B Eb Ab    (note names work too: the Tristan chord)",
    "  npm run start -- '(0146)'     (or paste a prime-form label)",
    "  npm run start -- 0 4 7 --to 0 3 7   (C major to C minor: T7I)",
  ];
  console.log(lines.join("\n"));
};

try {
  main();
} catch (err) {
  console.error(err instanceof Error ? err.message : String(err));
  process.exitCode = 1;
}
