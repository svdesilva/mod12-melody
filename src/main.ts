import { intervalVector, invert, label, normalForm, parseSet, primeForm } from "./pcset.js";

const main = (): void => {
  const raw = process.argv.slice(2).join(" ");
  const set = parseSet(raw.length ? raw : "0 4 7");
  const lines = [
    `Pitch-class set: { ${set.join(", ")} }`,
    `Cardinality: ${set.length}`,
    `Normal form: [${normalForm(set).join(", ")}]`,
    `Prime form: ${label(primeForm(set))}`,
    `Interval vector <1..6>: <${intervalVector(set).join(", ")}>`,
    `Inversion about 0 as PC axis: { ${invert(set, 0).join(", ")} }`,
    "",
    "Try:",
    "  npm run start -- 0 4 7        (C major triad pitch classes)",
    "  npm run start -- 0 3 7        (C minor: same prime form as major)",
    "  npm run start -- 0 1 4 6      (the all-interval tetrachord)",
    "  npm run start -- 0 3 6 9      (diminished seventh chord PCs)",
  ];
  console.log(lines.join("\n"));
};

main();
