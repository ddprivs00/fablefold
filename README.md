# fablefold
A single-file, local-first social reading &amp; serial writing app. Features completion-rate discovery, procedural Web Audio soundscapes, bionic/dyslexic reading modes, margin notes, a spoiler-safe Codex, word sprints, revision diffs, EPUB export, and optional Supabase sync.
# Fablefold

**A quiet place for late chapters.**  
Fablefold is a single-file, local-first social reading and serial writing web app—an indie-press reimagining of Wattpad designed for distraction-free reading and late-night drafting.

No build step, no backend required. Open `fablefold.html` in a browser and everything persists locally via `localStorage`, with JSON backup/restore and optional real-time Supabase sync.

## Highlights

* **Completion-Honest Discovery:** Ranks stories by finish rate weighted with popularity and freshness, paired with genre filters, content warnings, tag muting, and procedural SVG book covers.
* **Immersive Reader:** Paper, Sepia, and Night themes; Serif, Sans, and OpenDyslexic typefaces; Bionic reading; auto-measured personal WPM; browser TTS with sentence highlighting; auto-scroll; a focus ruler; and procedural Web Audio soundscapes (Rain, Hearth, Library, Vinyl—generated live with no audio files).
* **Social & Spoiler-Safe:** Paragraph-anchored margin notes, chapter discussions with `||spoiler||` black bars, end-of-chapter reader polls, hoverable Codex lore tooltips that unlock per chapter, and shareable PNG quote cards.
* **Writing Studio:** Manage multi-chapter serials with drag-to-reorder chapters, draft/scheduled/published states, Zen mode, timed word sprints, private beta-reader notes, word-level revision diffs (15 snapshots per chapter), a world-building Codex editor, auto-cropped WebP cover uploads, and client-side **EPUB** and **Print/PDF** export.
* **Reading Habits:** Tracks reading streaks, a 53-week reading heatmap, and 11 unlockable badges.

## Running Locally

1. Download `fablefold.html` and open it in any modern browser.
2. *(Optional)* **Offline PWA:** Save the service worker snippet from the `<head>` comment as `sw.js` beside `fablefold.html` and uncomment the registration line at the bottom of the script.
3. *(Optional)* **Cloud Sync:** Run the `fablefold_sync` SQL schema (documented next to `Cloud.connect()`) in your Supabase project, then connect via the cloud icon in the top bar.

## Built With

Vanilla HTML, CSS, and JavaScript · Fraunces & Instrument Sans · Lucide Icons · Web Audio API · Web Speech API · Canvas API · JSZip (EPUB export) · Supabase JS (optional sync)
```[cite: 1]
