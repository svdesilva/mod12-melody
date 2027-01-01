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
