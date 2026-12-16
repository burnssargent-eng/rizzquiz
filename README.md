# RizzQuiz

20 questions. One number. No lies. A static, mobile-first quiz that ends in an animated "Rizz Score" reveal (1–100).

No backend, no accounts, no tracking: answers live in React state and never leave the browser.

## Commands

```bash
npm install
npm run dev      # local dev server
npm test         # scoring unit tests (Vitest)
npm run build    # type-check + production build into dist/
npm run preview  # serve the built dist/ locally
```

## Deploying

**GitHub Pages (current setup):** every push to `main` runs `.github/workflows/deploy.yml`, which tests, builds and publishes to `https://<user>.github.io/<repo>/`. The workflow sets `BASE_PATH=/<repo>/` so asset links work under that folder. Progress shows in the repo's **Actions** tab.

**Vercel / Netlify:** point either at the repo with build command `npm run build` and output folder `dist`. Leave `BASE_PATH` unset (the site is served from `/`).

Optional: set `VITE_SITE_URL` (e.g. `https://rizzquiz.app`) at build time to control the URL printed on the share card and copied by "Copy link". Without it, the site's own address is used.

## Editing the quiz: `src/quiz/config.ts`

Everything tunable lives in this one file. Components read from it, so you never need to touch them to change content or scoring.

### Questions (`QUESTIONS`)

Each question has an `id` (unique, never shown), a `category`, a `prompt`, and a `type`:

| type | What the user sees | Scoring |
|---|---|---|
| `mc` | Tap one option (auto-advances) | Each option has a `value` from 0 (worst) to 1 (best) |
| `tf` | True / False (auto-advances) | `trueValue` is the score for True; False gets `1 - trueValue` |
| `likert` | 1–5 scale with `lowLabel` / `highLabel` (auto-advances) | 1 → 0, 5 → 1. Set `invert: true` if 1 is the good end |
| `number` | Number box with `min` / `max` validation + Next | `score: (n) => 0..1` |
| `slider` | Slider with `minLabel` / `maxLabel` + Next | `score: (n) => 0..1` |

Two helpers cover most number/slider needs:

- `logCurve(cap)`: 0 scores 0, `cap` or more scores 1, and early numbers count most. `logCurve(12)` on first dates means 3 dates ≈ 0.54, 12+ = 1. Outliers can't break the scale.
- `peakCurve(ideal, spread)`: best at `ideal`, dropping to 0 at `ideal ± spread`. Used for "how much of the conversation is you talking" (ideal 45%).

Questions appear in the order they're listed. Adding or removing one needs no other change. If the count stops being 20, update the "20 questions" line in `LANDING_SUBTITLES`.

### Red flags

Any answer can be marked as a red flag:

- `mc`: add `redFlag: true` to an option
- `tf`: set `redFlagWhen: true` (or `false`)

Questions in the `redflags` category only count toward the penalty (they have no category score). Red-flag options on other questions do both: they score low in their category *and* count as a flag.

### Weights and formula

```
category score = average of that category's question values (0..1)
raw            = Σ WEIGHTS[category] × category score
penalty        = RED_FLAG_MAX_PENALTY × min(1, flags / RED_FLAG_SATURATION)
final          = round(1 + 99 × sCurve(raw − penalty)), clamped to 1..100
```

| Setting | Default | What it does |
|---|---|---|
| `WEIGHTS` | Confidence .20, Conversation .20, Humor/Style/Track/Social .15 each | Should sum to 1 |
| `RED_FLAG_MAX_PENALTY` | 0.25 | The most red flags can subtract from `raw` |
| `RED_FLAG_SATURATION` | 3 | Flags needed for the full penalty (1 flag ≈ −0.083) |
| `S_CURVE_STEEPNESS` | 6 | 0 = linear. Higher pushes scores away from the middle |

After changing anything here, run `npm test`. The tests check that all-best answers land 95–100, all-worst land 1–5, and a middle profile lands 40–60.

### Tiers (`TIERS`)

Each tier sets `min`/`max` score, `label`, `subtext`, `color`, `confetti` (`'big'` or `'none'`) and reveal `sound` (`'ding'` or `'womp'`). The first tier (the one starting at 1) gets the big Retake button. `BONUS_CONFETTI_AT` (90) adds an extra star burst. The count-up color blends between tier colors automatically.

### Copy

- `CATEGORY_LINES`: the joke for your strongest and weakest category
- `ALL_STRONG_LINE` / `ALL_WEAK_LINE` and `LINE_THRESHOLDS`: replace those jokes when even the weakest category is strong, or the strongest is weak
- `LANDING_SUBTITLES`, `CALCULATING_LINES`, `progressLabel`

## Project layout

```
src/
  quiz/config.ts         questions, weights, tiers, copy, scoring
  quiz/config.test.ts    scoring tests
  quiz/types.ts
  screens/               Landing, Quiz, Calculating, Reveal
  components/questions/  one component per question type
  components/            FloatingBackground, ShareCard
  lib/                   sound (synthesized, no audio files), share, color
```

Accessibility: respects `prefers-reduced-motion` (no shake or confetti, shorter count-up, fades instead of slides), full keyboard support (Tab, plus number keys 1–5 and T/F to answer), visible focus rings.
