import {
  intervalVector,
  invert,
  label,
  normalForm,
  noteNames,
  parseSet,
  primeForm,
  symmetries,
  zPartners,
} from "./pcset.js";

const main = (): void => {
  const raw = process.argv.slice(2).join(" ");
  const set = parseSet(raw.length ? raw : "0 4 7");
  const sym = symmetries(set);
  const lines = [
    `Pitch-class set: { ${set.join(", ")} }  (${noteNames(set).join(" ")})`,
    `Cardinality: ${set.length}`,
    `Normal form: [${normalForm(set).join(", ")}]`,
    `Prime form: ${label(primeForm(set))}`,
    `Interval vector <1..6>: <${intervalVector(set).join(", ")}>`,
    `Z-related to: ${zPartners(set).map(label).join(", ") || "none (no other set class shares this interval vector)"}`,
    `Inversion about 0 as PC axis: { ${invert(set, 0).join(", ")} }`,
    `Maps onto itself under: ${[...sym.t.map((n) => `T${n}`), ...sym.i.map((n) => `I${n}`)].join(", ")}`,
    "",
    "Try:",
    "  npm run start -- 0 4 7        (C major triad pitch classes)",
    "  npm run start -- 0 3 7        (C minor: same prime form as major)",
    "  npm run start -- 0 1 4 6      (an all-interval tetrachord, Z-related to 0 1 3 7)",
    "  npm run start -- 0 3 6 9      (diminished seventh chord PCs)",
    "  npm run start -- F B Eb Ab    (note names work too: the Tristan chord)",
    "  npm run start -- '(0146)'     (or paste a prime-form label)",
  ];
  console.log(lines.join("\n"));
};

main();
