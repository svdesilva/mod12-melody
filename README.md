# Mod‑12 melody

Pitch-class arithmetic is the **same** object whether the task is:

- spelling a **Beethoven cadence**,
- counting semitones in a **Chopin chromatic voice**,
- or studying **12-tone rows** (where the mod‑12 group shows up loud and proud).

This repo is a toy CLI: feed integers `0..11`, get a sorted pitch-class set, an **interval vector**, and a simple **inversion** orbit sample.

---

## Run

```bash
npm install
npm run start -- 0 4 7
```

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

## License

MIT.
