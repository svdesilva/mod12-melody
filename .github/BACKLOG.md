# Backlog

Bigger upgrades, roughly in order. Small fixes go straight to issues.

1. **Forte names.** Show the Forte number (3-11 for (037), 4-Z15 for (0146)) next to the prime form, in the CLI and on the site, from a generated table checked against the prime-form code, and flag Z-related pairs (same interval vector, different set class).
2. **Twelve-tone rows.** Accept a 12-note row and print its 48-form matrix (P, R, I, RI); on the site, step through the row on the clock and highlight combinatorial hexachords.
3. **Web MIDI input.** Hold a chord on a MIDI keyboard and see it on the clock live (pitch classes only, octaves folded), behind an explicit "Connect MIDI" button.
4. **MIDI out and export.** Send the chord or arpeggio to a MIDI output, and download it as a `.mid` file, so a set can go straight into a DAW.
5. **Voice leading.** Given two sets of the same size, find the smoothest voice leading (smallest total semitone motion) and animate it on the clock.
6. **Set-class browser.** All 224 set classes (T/I), filterable by size and interval content, with the complement relation and subset/superset links.
7. **Shareable sets.** The URL already carries the set (`#0-4-7`); add the operation and n, and an "open in the CLI" copy button.
