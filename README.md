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

## Similarity relations

How alike are two set classes that are not related by Tn or TnI? `--compare` answers with the classic measures, all computed from the interval vectors and the shared subsets:

```text
$ npm run start -- 0 1 2 4 --compare 0 1 3 4
Similarity of { 0, 1, 2, 4 } and { 0, 1, 3, 4 }
Prime forms: (0124) and (0134)
Interval vectors: <2, 2, 1, 1, 0, 0> and <2, 1, 2, 1, 0, 0>
Equal entries: ic1, ic4, ic5, ic6
Forte: R1 (four entries equal, the other two interchanged: maximum similarity); Rp (common trichords: (013), (014))
Morris SIM: 2 (sum of differences), ASIM: 0.167 (0 = same vector, 1 = nothing in common)
Isaacson IcVSIM: 0.577 (standard deviation of the difference vector; 0 = same vector)
```

- **Forte's R0, R1, R2** (*The Structure of Atonal Music*, 1973) compare the interval vectors of two sets of the same size: R1 when four entries agree and the other two are interchanged (4-2 and 4-3 above), R2 when four agree and the other two are not (4-2 and 4-4, `0 1 2 5`), R0 when no entry agrees (4-2 and 4-13, `0 1 3 6`). **Rp** holds when the sets share a set class one note smaller; the common classes are listed.
- **Morris's SIM** is the sum of the absolute differences of the two vectors and **ASIM** divides it by the number of intervals in both sets, so it runs from 0 to 1 and works across cardinalities.
- **Isaacson's IcVSIM** is the standard deviation of the difference vector, which rewards differences that are spread evenly over the six interval classes.

Z-related sets, which share a vector, score 0 on every vector measure; (012) against (048) scores the maximum ASIM of 1. `forteRelation`, `rpCommonSubsets`, `subsetClasses`, `sim`, `asim`, `icvsim` and `similarity(a, b)` are exported from `src/similarity.ts`.

---

## Twelve-tone rows

`row` takes all twelve pitch classes in order and prints the **twelve-tone matrix**: the 48 forms of the row, with P forms left to right, I forms top to bottom, R forms right to left and RI forms bottom to top. Labels are transpositions of the row as given, so the first line is P0 and the first column I0.

```text
$ npm run start -- row 4 5 7 1 6 3 8 2 11 0 9 10
Twelve-tone row P0: 4 5 7 1 6 3 8 2 11 0 9 10  (E F G C# F# D# G# D B C A A#)
Intervals between successive notes: 1 2 6 5 9 5 6 9 1 9 1
Trichords: (013) (025) (036) (013)
Tetrachords: (0236) (0146) (0123)
Hexachords: (012346) (012346)  (same set class)
Derived row: no

         I0   I1   I3   I9   I2  I11   I4  I10   I7   I8   I5   I6
  P0 |    4    5    7    1    6    3    8    2   11    0    9   10  | R0
 P11 |    3    4    6    0    5    2    7    1   10   11    8    9  | R11
  P9 |    1    2    4   10    3    0    5   11    8    9    6    7  | R9
...
  P6 |   10   11    1    7    0    9    2    8    5    6    3    4  | R6
        RI0  RI1  RI3  RI9  RI2 RI11  RI4 RI10  RI7  RI8  RI5  RI6
```

That is the row of Schoenberg's Suite for Piano Op. 25, which opens and closes with the tritone E–B♭ and ends on the B-A-C-H tetrachord. Above the matrix come the ordered intervals between successive notes (an **all-interval row** such as Berg's Lyric Suite row, `5 4 0 9 7 2 8 1 3 6 t e`, uses each of the eleven once) and the set classes of the trichords, tetrachords and hexachords. A **derived row** builds every segment of one size from a single set class: Webern's Op. 24 Concerto row, `11 10 2 3 7 6 8 4 5 0 1 9`, is four (014) trichords. `rowForm(row, "RI", 7)`, `matrix(row)`, `intervals(row)` and `segments(row, 3)` are exported from `src/row.ts`.

---

## Hear the row

`row ... --midi <file>` writes the row as a melody in a Standard MIDI File, ready for a DAW. `--forms` picks which forms to play, one after another, and `--bpm` the tempo:

```bash
npm run start -- row 4 5 7 1 6 3 8 2 11 0 9 10 --midi op25.mid --forms P0,I0,R0,RI0 --bpm 96
```

```text
P0  : E4 F4 G4 C#5 F#5 D#5 G#5 D5 B4 C5 A4 A#4
I0  : E5 D#5 C#5 G5 D5 F5 C5 F#5 A5 G#5 B5 A#5
R0  : A#5 A5 C6 B5 D5 G#5 D#5 F#5 C#5 G5 F5 E5
RI0 : A#5 B5 G#5 A5 F#5 C6 F5 D5 G5 C#5 D#5 E5

Wrote op25.mid: 4 row forms as eighth notes in 3/4 at 96 bpm, 8 bars, 48 notes. Each note is the nearest pitch to the one before (tritones go up), kept between C3 and C6.
```

A row is pitch classes, so turning it into pitches needs a rule: here the first note sits in the octave of middle C and every later one is the nearest pitch with its class (at most five semitones either way, a tritone going up), folded by an octave if the line leaves C3–C6. Each form carries on from the last note of the one before. Notes are eighth notes, so one row is two bars of 3/4, and the first note of each form is accented. The writer in `src/midi.ts` is a format 0 file built by hand (tempo, time signature, note on/off, variable-length quantities), with `readMidi` to read it back for the tests; `realize(pcs)`, `phrases(row, forms)` and `toMidiFile(phrases, bpm)` are in `src/melody.ts`.

---

## Hexachordal combinatoriality

Two row forms are **combinatorial** when their first hexachords together make an aggregate, all twelve pitch classes, so they can be played against each other without doubling a note (Schoenberg's practice from Op. 29 onwards, named and catalogued by Babbitt). `row` lists the forms that do this with P0, and classifies the hexachord:

```text
$ npm run start -- row 10 5 0 11 9 6 1 3 7 8 2 4
Twelve-tone row P0: 10 5 0 11 9 6 1 3 7 8 2 4  (A# F C B A F# C# D# G G# D E)
...
Combinatorial with: I5, R0 (first hexachords together make an aggregate; R0 always does)
Hexachord: (012367) is semi-combinatorial (by inversion only)
```

That is the row of Schoenberg's Op. 33a, the textbook P0/I5 pair. A hexachord is **all-combinatorial** when both some transposition and some inversion map it onto its complement; Babbitt's six are (012345), (023457), (024579), (012678), (014589) and (02468t), of orders 1, 1, 1, 2, 3 and 6 (how many transpositions work). Webern's Op. 24 row is built on the order-3 hexatonic hexachord, Berg's Lyric Suite row on the diatonic one. Of the 50 hexachord classes, 13 more are semi-combinatorial by inversion and one, (013458), by transposition alone.

Any six-note set gets the same verdict in the ordinary analysis, with the operations spelled out as Tn/TnI:

```text
$ npm run start -- 0 1 4 5 8 9
...
Combinatoriality: (014589) is all-combinatorial, order 3 (complement under T2, T6, T10, T3I, T7I, T11I)
```

`hexachordLevels(set)`, `hexachordCombinatoriality(set)`, `rowCombinatoriality(row)` and `allCombinatorialHexachords()` are exported from `src/combinatoriality.ts`.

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
