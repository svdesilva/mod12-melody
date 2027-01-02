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
import { derivedFrom, formatMatrix, intervals, isAllInterval, parseRow, segments } from "./row.js";
import { describeComplementing, describeHexachord, describeLevels, hexachordCombinatoriality, rowCombinatoriality } from "./combinatoriality.js";
import { describeSimilarity, similarity } from "./similarity.js";
import { NOTE_TICKS, TICKS_PER_QUARTER, formName, parseForm, phrases, pitchName, toMidiFile } from "./melody.js";
import { writeFileSync } from "node:fs";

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

/** `<set> --compare <set>`: how alike two set classes are, by interval vector and shared subsets. */
const printSimilarity = (a: PcSet, b: PcSet): void => {
  const lines = [`Similarity of ${braces(a)} and ${braces(b)}`, ...describeSimilarity(similarity(a, b))];
  console.log(lines.join("\n"));
};

const NOTE_NAMES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];

const ROW_USAGE = "Usage: mod12-melody row <12 pitch classes> [--midi <file.mid>] [--forms P0,I5,R0] [--bpm 120]";

/** Split `--midi file --forms P0,I5 --bpm n` off the row's pitch classes. */
const parseRowArgs = (args: string[]): { raw: string; midi?: string; forms: string[]; bpm: number } => {
  const pcs: string[] = [];
  let midi: string | undefined;
  let forms = ["P0"];
  let bpm = 120;
  for (let i = 0; i < args.length; i += 1) {
    const arg = args[i]!;
    const value = args[i + 1];
    if (arg === "--midi" && value !== undefined) midi = value;
    else if (arg === "--forms" && value !== undefined) forms = value.split(",").map((f) => f.trim()).filter(Boolean);
    else if (arg === "--bpm" && value !== undefined) bpm = Number(value);
    else if (arg.startsWith("--")) throw new Error(`Bad option: ${arg}\n${ROW_USAGE}`);
    else {
      pcs.push(arg);
      continue;
    }
    i += 1;
  }
  if (!(bpm > 0) || forms.length === 0) throw new Error(ROW_USAGE);
  return { raw: pcs.join(" "), midi, forms, bpm };
};

/** `row ... --midi file`: the chosen forms as a melody, written as a MIDI file. */
const writeRowMidi = (row: number[], file: string, rawForms: string[], bpm: number): string[] => {
  const list = phrases(row, rawForms.map(parseForm));
  writeFileSync(file, toMidiFile(list, bpm));
  const bars = (list.length * 12 * NOTE_TICKS) / (3 * TICKS_PER_QUARTER);
  return [
    "",
    ...list.map((p) => `${formName(p.form).padEnd(4)}: ${p.pitches.map(pitchName).join(" ")}`),
    "",
    `Wrote ${file}: ${list.length} row form${list.length === 1 ? "" : "s"} as eighth notes in 3/4 at ${bpm} bpm, ${bars} bars, ${list.length * 12} notes. ` +
      "Each note is the nearest pitch to the one before (tritones go up), kept between C3 and C6.",
  ];
};

/** `row <12 pitch classes>`: the twelve-tone matrix and a few facts about the row. */
const printRow = (args: string[]): void => {
  const { raw, midi, forms, bpm } = parseRowArgs(args);
  const row = parseRow(raw);
  const classes = (size: number): string => segments(row, size).map((s) => label(primeForm(s))).join(" ");
  const derived = derivedFrom(row);
  const lines = [
    `Twelve-tone row P0: ${row.join(" ")}  (${row.map((pc) => NOTE_NAMES[pc]).join(" ")})`,
    `Intervals between successive notes: ${intervals(row).join(" ")}${isAllInterval(row) ? "  (all-interval row)" : ""}`,
    `Trichords: ${classes(3)}`,
    `Tetrachords: ${classes(4)}`,
    `Hexachords: ${classes(6)}${new Set(segments(row, 6).map((s) => label(primeForm(s)))).size === 1 ? "  (same set class)" : ""}`,
    `Derived row: ${derived.length > 0 ? `yes, every ${derived.map((n) => ({ 2: "dyad", 3: "trichord", 4: "tetrachord" })[n]).join(" and every ")} is in one set class` : "no"}`,
    `Combinatorial with: ${describeLevels(rowCombinatoriality(row))} (first hexachords together make an aggregate; R0 always does)`,
    `Hexachord: ${describeHexachord(hexachordCombinatoriality(row.slice(0, 6)))}`,
    "",
    formatMatrix(row),
    "",
    "Read P forms left to right, I forms top to bottom, R forms right to left and RI forms bottom to top.",
    "Labels are transpositions of the row as given (P0 is the first line, I0 the first column).",
  ];
  if (midi !== undefined) lines.push(...writeRowMidi(row, midi, forms, bpm));
  console.log(lines.join("\n"));
};

const main = (): void => {
  const args = process.argv.slice(2);
  if (args[0] === "row") {
    printRow(args.slice(1));
    return;
  }
  const compareAt = args.indexOf("--compare");
  if (compareAt >= 0) {
    printSimilarity(parseSet(args.slice(0, compareAt).join(" ")), parseSet(args.slice(compareAt + 1).join(" ")));
    return;
  }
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
    ...(set.length === 6
      ? [`Combinatoriality: ${describeHexachord(hexachordCombinatoriality(set))}${describeComplementing(hexachordCombinatoriality(set).levels)}`]
      : []),
    "",
    "Try:",
    "  npm run start -- 0 4 7        (C major triad pitch classes)",
    "  npm run start -- 0 3 7        (C minor: same prime form as major)",
    "  npm run start -- 0 1 4 6      (an all-interval tetrachord, Z-related to 0 1 3 7)",
    "  npm run start -- 0 3 6 9      (diminished seventh chord PCs)",
    "  npm run start -- F B Eb Ab    (note names work too: the Tristan chord)",
    "  npm run start -- '(0146)'     (or paste a prime-form label)",
    "  npm run start -- 0 4 7 --to 0 3 7   (C major to C minor: T7I)",
    "  npm run start -- 0 1 2 4 --compare 0 1 3 4   (Forte's R1: maximally similar tetrachords)",
    "  npm run start -- 0 1 4 5 8 9    (the hexatonic hexachord: all-combinatorial)",
    "  npm run start -- row 4 5 7 1 6 3 8 2 11 0 9 10   (Schoenberg Op. 25: the twelve-tone matrix)",
    "  npm run start -- row 10 5 0 11 9 6 1 3 7 8 2 4   (Schoenberg Op. 33a: combinatorial with I5)",
    "  npm run start -- row 4 5 7 1 6 3 8 2 11 0 9 10 --midi op25.mid --forms P0,I0,R0,RI0   (hear the row)",
  ];
  console.log(lines.join("\n"));
};

try {
  main();
} catch (err) {
  console.error(err instanceof Error ? err.message : String(err));
  process.exitCode = 1;
}
