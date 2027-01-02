# Mod‑12 melody

**[Try it in your browser →](https://mod12-melody.netlify.app/)** An interactive pitch-class clock: tap notes or type a set, read its normal form, prime form and interval vector, watch T<sub>n</sub> rotate it and I<sub>n</sub> mirror it, and hear it as a chord or an arpeggio. *(Suggested Netlify address; it may differ if the name was taken.)*

Pitch-class arithmetic is the **same** object whether the task is:

- spelling a **Beethoven cadence**,
- counting semitones in a **Chopin chromatic voice**,
- or studying **12-tone rows** (where the mod‑12 group shows up loud and proud).

This repo is a toy CLI: feed integers `0..11` or note names, get a sorted pitch-class set, an **interval vector**, and a simple **inversion** orbit sample.

---

## Run

```bash
npm install
npm run start -- 0 4 7
npm run start -- F B Eb Ab      # note names work too
npm run start -- '(0146)'       # so does a prime-form label
```

Integers fold mod 12 (`14` is 2, `-1` is 11). Note names are case-insensitive with `#`/`♯` and `b`/`♭`. The output also lists every T<sub>n</sub> and I<sub>n</sub> that maps the set onto itself.

---

## Why interval vectors?

An interval vector counts how many times each **interval class** (1…6 semitones, modulo inversion) appears between distinct pitch classes in a set. It is a compact fingerprint—useful for comparing sets when you do not care about transposition yet.

---

## Normal form and prime form

The CLI also prints the set's **normal form** (its most compact rotation) and **prime form** (the most compact of the set and its inversion, moved to start on 0), following Rahn's convention. Major and minor triads both reduce to (037); the all-interval tetrachord is (0146). `t` and `e` stand for 10 and 11. Run `npm test` for the checks.

---

## Z-relations

Two sets are **Z-related** when they have the same interval vector but are not transpositions or inversions of each other. The CLI names any Z-partner of the input by searching all 224 set classes (every one of the 4096 subsets of the twelve pitch classes, reduced to prime form):

```text
$ npm run start -- 0 1 4 6
Pitch-class set: { 0, 1, 4, 6 }
Cardinality: 4
Normal form: [0, 1, 4, 6]
Prime form: (0146)
Interval vector <1..6>: <1, 1, 1, 1, 1, 1>
Z-related to: (0137)
```

(0146) and (0137) (Forte's 4-Z15 and 4-Z29) are the two all-interval tetrachords, the smallest Z-pair. There are 23 pairs in all: 1 among tetrachords, 3 among pentachords, 15 among hexachords, 3 among heptachords and 1 among octachords. For hexachords the partner is always the set class of the complement, by Babbitt's hexachord theorem. `setClasses(n)`, `zPartners(set)` and `complement(set)` are exported from `src/pcset.ts`.

---

## Transpositions, inversions and symmetry

Two sets are in the same set class when some **Tn** (add n to every pitch class) or **TnI** (x ↦ n − x) carries one onto the other. `--to` names those operations:

```text
$ npm run start -- 0 4 7 --to 0 3 7
From { 0, 4, 7 } to { 0, 3, 7 }
Mapped by: T7I
```

C major to C minor is T7I, to A minor T4I, to E minor T11I: the neo-Riemannian P, R and L moves, starting from C major. Sets in different classes, including Z-related ones, report that no operation works.

Every analysis also lists the set's **symmetries**, the operations that map it onto itself. A set with *s* symmetries has 24 / *s* distinct forms, which is why there are 12 diatonic collections but only 3 diminished seventh chords:

```text
$ npm run start -- 0 2 4 5 7 9 11
...
Symmetries: T0, T4I (12 distinct forms under Tn/TnI)
```

---

## Website

The site in [`site/`](site/) is plain HTML, CSS and JavaScript with no build step. [`site/pcset.js`](site/pcset.js) is a browser port of [`src/pcset.ts`](src/pcset.ts); `npm run test:site` checks the two agree, including on all 4,095 non-empty pitch-class sets.

```bash
npm run site        # serves site/ on http://localhost:8080
npm run test:site
```

Sound is synthesized with Web Audio (no samples) and starts only when you press something. Where supported the page declares an *ambient* audio session, so it mixes with music you are already playing instead of pausing it. Netlify deploys it from [`netlify.toml`](netlify.toml): publish directory `site`, no build command.

---

## License

MIT.
