/**
 * RizzQuiz config: every question, weight, tier and joke line lives here.
 * Tune freely; the components read everything from this file.
 */
import type {
  Answer,
  Answers,
  CategoryId,
  CategoryResult,
  DerivedScore,
  Question,
  QuizResult,
  ScoredCategoryId,
  Tier,
} from './types'

// ─── Curve helpers ────────────────────────────────────────────────────────────

const clamp01 = (x: number) => Math.min(1, Math.max(0, x))

/**
 * Log curve for count questions: 0 → 0, `cap` or more → 1.
 * Early numbers matter a lot, outliers don't break the scale.
 */
export const logCurve = (cap: number) => (n: number) =>
  clamp01(Math.log1p(Math.max(0, n)) / Math.log1p(cap))

/** a / b clamped to 0..1, and 0 when b is 0. */
export const ratio = (a: number, b: number) => (b > 0 ? clamp01(a / b) : 0)

/** Peaks at `ideal`, falls off linearly to 0 at `ideal ± spread`. */
export const peakCurve = (ideal: number, spread: number) => (n: number) =>
  clamp01(1 - Math.abs(n - ideal) / spread)

// ─── Categories & weights ─────────────────────────────────────────────────────

export const CATEGORY_NAMES: Record<CategoryId, string> = {
  confidence: 'Confidence',
  conversation: 'Conversation',
  humor: 'Humor',
  style: 'Style & Presentation',
  track: 'Track Record',
  social: 'Social Game',
  inbound: 'Inbound Interest',
  redflags: 'Red Flags',
}

/** Should sum to 1. If a category has no answered questions, the rest are re-normalized. */
export const WEIGHTS: Record<ScoredCategoryId, number> = {
  inbound: 0.25,
  track: 0.2,
  confidence: 0.15,
  conversation: 0.1,
  humor: 0.1,
  style: 0.1,
  social: 0.1,
}

/** Most the composite can lose to red flags. */
export const RED_FLAG_MAX_PENALTY = 0.25
/** This many red flags (or more) costs the full penalty; fewer cost a proportional share. */
export const RED_FLAG_SATURATION = 3

/** Steepness of the logistic S-curve. 0 ≈ linear, higher spreads scores harder toward the ends. */
export const S_CURVE_STEEPNESS = 6

// ─── Questions ────────────────────────────────────────────────────────────────

export const QUESTIONS: Question[] = [
  // ── Confidence
  {
    id: 'across-the-room',
    category: 'confidence',
    type: 'mc',
    prompt: "You see someone attractive across the room. What's your move?",
    options: [
      { label: 'Walk over and say hi', value: 1 },
      { label: 'Wait for eye contact, then go', value: 0.65 },
      { label: 'Get a friend to intro me', value: 0.4 },
      { label: 'Stare at my phone until the feeling passes', value: 0 },
    ],
  },
  {
    id: 'approach-confidence',
    category: 'confidence',
    type: 'likert',
    prompt: 'How confident are you approaching someone new?',
    lowLabel: 'Frozen solid',
    highLabel: 'Built different',
  },
  // ── Track Record: shooting percentage (inputs for DERIVED_SCORES)
  {
    id: 'shots-taken',
    category: 'track',
    type: 'number',
    prompt: 'How many times did you shoot your shot in the past year? (Asked someone out or asked for their number.)',
    min: 0,
    max: 200,
    tooHigh: (n) => `${n} shots? Sure, buddy. Real number this time.`,
  },
  {
    id: 'shots-landed',
    category: 'track',
    type: 'number',
    prompt: 'And how many of those actually landed?',
    min: 0,
    max: 200,
    maxFrom: 'shots-taken',
    tooHigh: () => "You can't land more shots than you took. Nice try, though.",
    skipIf: (a) => !a['shots-taken'],
  },
  {
    id: 'first-dates',
    category: 'track',
    type: 'number',
    prompt: 'How many first dates have you been on in the past year?',
    min: 0,
    max: 100,
    tooHigh: (n) => `${n} first dates? Sure, buddy.`,
  },
  {
    id: 'second-dates',
    category: 'track',
    type: 'number',
    prompt: 'How many of those turned into a second date?',
    min: 0,
    max: 100,
    maxFrom: 'first-dates',
    tooHigh: () => "More second dates than first dates? That's not how dates work.",
    skipIf: (a) => !a['first-dates'],
  },
  // ── Track Record
  {
    id: 'numbers-in-person',
    category: 'track',
    type: 'number',
    prompt: "How many numbers have you gotten in person (not on the apps) in the past year?",
    min: 0,
    max: 100,
    tooHigh: (n) => `${n} numbers in person? Are you running for office?`,
    score: logCurve(8),
  },
  {
    id: 'last-date',
    category: 'track',
    type: 'mc',
    prompt: 'When was your last date?',
    options: [
      { label: 'This week', value: 1 },
      { label: 'This month', value: 0.7 },
      { label: 'This year', value: 0.35 },
      { label: 'Define "date"', value: 0 },
    ],
  },
  {
    id: 'friendzoned',
    category: 'track',
    type: 'slider',
    prompt: 'How many times have you been friendzoned?',
    min: 0,
    max: 10,
    step: 1,
    minLabel: 'Never',
    maxLabel: 'I live there now',
    format: (v) => (v === 10 ? '10+' : String(v)),
    score: (n) => clamp01(1 - n / 6),
  },
  {
    id: 'body-count',
    category: 'track',
    type: 'number',
    prompt: "What's your body count? Be honest. We'll know.",
    min: 0,
    max: 100,
    tooHigh: (n) => `Body count: ${n}? Sure, buddy.`,
    // Diminishing returns, capped at 15: rewards some experience, not the number itself.
    score: logCurve(15),
  },
  // ── Inbound Interest
  {
    id: 'asked-out-first',
    category: 'inbound',
    type: 'number',
    prompt: 'How many times has someone asked YOU out first?',
    min: 0,
    max: 50,
    tooHigh: (n) => `${n}? Sure, buddy. Even the main character doesn't get that.`,
    score: logCurve(5),
  },
  {
    id: 'slid-into-dms',
    category: 'inbound',
    type: 'number',
    prompt: 'How many times did someone slide into your DMs first in the past year?',
    min: 0,
    max: 100,
    tooHigh: (n) => `${n} DMs? Those are bots, king.`,
    score: logCurve(8),
  },
  {
    id: 'wyd-texts',
    category: 'inbound',
    type: 'number',
    prompt: "How many unread 'wyd' texts are sitting in your phone right now?",
    min: 0,
    max: 99,
    tooHigh: (n) => `${n} unread? Either you're him or your phone is broken.`,
    score: logCurve(5),
  },
  // ── Conversation, Humor, Style, Social
  {
    id: 'app-opener',
    category: 'conversation',
    type: 'mc',
    prompt: 'Your opener on the apps is usually...',
    options: [
      { label: 'Something specific to their profile', value: 1 },
      { label: 'A joke', value: 0.75 },
      { label: '"hey"', value: 0.2 },
      { label: "I don't message first", value: 0 },
    ],
  },
  {
    id: 'ten-minutes',
    category: 'conversation',
    type: 'tf',
    prompt: 'I can hold a conversation with a stranger for 10+ minutes without it dying.',
    trueValue: 1,
  },
  {
    id: 'told-funny',
    category: 'humor',
    type: 'tf',
    prompt: "I've been told I'm funny by someone who wasn't obligated to say so.",
    trueValue: 1,
  },
  {
    id: 'fit-game',
    category: 'style',
    type: 'likert',
    prompt: 'Rate your fit game.',
    lowLabel: 'Gym shorts to a wedding',
    highLabel: 'Strangers ask for fit checks',
  },
  {
    id: 'left-on-read',
    category: 'social',
    type: 'mc',
    prompt: 'You get left on read. You...',
    options: [
      { label: 'Move on with my day', value: 1 },
      { label: 'Double text, casually', value: 0.6 },
      { label: 'Triple text', value: 0.15, redFlag: true },
      { label: 'Write a paragraph', value: 0, redFlag: true },
    ],
  },
  // ── Red Flags: these only count toward the penalty, not a category score.
  {
    id: 'compliment',
    category: 'redflags',
    type: 'mc',
    prompt: 'Your go-to compliment is...',
    options: [
      { label: 'Something specific and genuine', value: 1 },
      { label: 'A backhanded one, to keep them humble', value: 0, redFlag: true },
      { label: '"You\'re not like other girls"', value: 0, redFlag: true },
      { label: 'I just nod respectfully', value: 0.5 },
    ],
  },
  {
    id: 'nice-guy',
    category: 'redflags',
    type: 'tf',
    prompt: "If I'm nice to someone, they kind of owe me a chance.",
    trueValue: 0,
    redFlagWhen: true,
  },
]

/**
 * Scores built from two answers. The raw inputs above have no `score` of their
 * own, so 3-for-4 beats 3-for-60 and volume alone isn't rewarded.
 */
export const DERIVED_SCORES: DerivedScore[] = [
  {
    id: 'shooting-percentage',
    category: 'track',
    inputs: ['shots-landed', 'shots-taken'],
    // Hit rate, discounted when the sample is tiny (1 for 1 isn't a 100% shooter).
    score: (landed, taken) => ratio(landed, taken) * logCurve(10)(taken),
  },
  {
    id: 'second-date-rate',
    category: 'track',
    inputs: ['second-dates', 'first-dates'],
    score: (seconds, firsts) => ratio(seconds, firsts) * logCurve(6)(firsts),
  },
]

// ─── Tiers ────────────────────────────────────────────────────────────────────

export const TIERS: Tier[] = [
  {
    min: 1,
    max: 25,
    label: 'Incel Level',
    subtext: 'Try again?',
    color: '#ef4444',
    confetti: 'none',
    sound: 'womp',
  },
  {
    min: 26,
    max: 50,
    label: 'Charis-meh',
    subtext: 'Maybe one day?',
    color: '#f97316',
    confetti: 'none',
    sound: 'womp',
  },
  {
    min: 51,
    max: 75,
    label: "So you're saying there's a chance?",
    subtext: 'The potential is real. Mostly.',
    color: '#facc15',
    confetti: 'none',
    sound: 'ding',
  },
  {
    min: 76,
    max: 100,
    label: 'Certified Rizzler',
    subtext: "He's him. It's official.",
    color: '#22c55e',
    confetti: 'big',
    sound: 'ding',
  },
]

/** Scores at or above this get an extra confetti burst on top of the tier's. */
export const BONUS_CONFETTI_AT = 90

export const tierFor = (score: number): Tier =>
  TIERS.find((t) => score >= t.min && score <= t.max) ?? TIERS[0]

// ─── Tailored lines for strongest / weakest category ─────────────────────────

export const CATEGORY_LINES: Record<ScoredCategoryId, { strong: string; weak: string }> = {
  confidence: {
    strong: 'You walk into rooms like you pay rent there.',
    weak: 'Your inner monologue needs a hype man.',
  },
  conversation: {
    strong: 'Small talk? You turn it into a TED Talk people actually like.',
    weak: 'Your texts have the energy of a terms-of-service update.',
  },
  humor: {
    strong: 'Certified funny. Group chats fear your screenshots.',
    weak: 'Your jokes are... a vibe. Just not a funny one.',
  },
  style: {
    strong: 'The fit is doing half the talking. Respect.',
    weak: 'Your closet is begging for an intervention.',
  },
  track: {
    strong: 'The receipts are in, and they are impressive.',
    weak: 'Your track record is still loading. Buffering, even.',
  },
  social: {
    strong: "You're the reason the group chat makes plans.",
    weak: "You're on the guest list as a plus-one's plus-one.",
  },
  inbound: {
    strong: 'They come to you. Must be nice.',
    weak: 'Your inbox is a quiet place. Peaceful, even.',
  },
}

/** Sub-score thresholds for when the per-category lines don't fit. */
export const LINE_THRESHOLDS = { allStrongAbove: 0.7, allWeakBelow: 0.3 }
/** Shown instead of the weakest line when even the weakest category is above `allStrongAbove`. */
export const ALL_STRONG_LINE = "Even your 'worst' category is solid. Honestly annoying."
/** Shown instead of the strongest line when even the strongest category is below `allWeakBelow`. */
export const ALL_WEAK_LINE = "Your best category is... let's call it 'a starting point.'"

// ─── Scoring ──────────────────────────────────────────────────────────────────

export interface ScoredAnswer {
  /** Normalized 0..1, or null for penalty-only questions. */
  value: number | null
  redFlag: boolean
}

export function scoreAnswer(q: Question, a: Answer): ScoredAnswer {
  let value: number
  let redFlag = false
  switch (q.type) {
    case 'mc': {
      const opt = q.options[a as number]
      value = opt?.value ?? 0
      redFlag = !!opt?.redFlag
      break
    }
    case 'tf':
      value = a ? q.trueValue : 1 - q.trueValue
      redFlag = q.redFlagWhen !== undefined && a === q.redFlagWhen
      break
    case 'likert': {
      const v = (Number(a) - 1) / 4
      value = q.invert ? 1 - v : v
      break
    }
    case 'number':
    case 'slider':
      if (!q.score) return { value: null, redFlag }
      value = q.score(Number(a))
      break
  }
  return { value: q.category === 'redflags' ? null : clamp01(value), redFlag }
}

/** Logistic S-curve rescaled so 0 → 0 and 1 → 1. */
export function sCurve(x: number, k = S_CURVE_STEEPNESS): number {
  if (k === 0) return clamp01(x)
  const f = (t: number) => 1 / (1 + Math.exp(-k * (t - 0.5)))
  return clamp01((f(x) - f(0)) / (f(1) - f(0)))
}

export function computeResult(
  answers: Answers,
  questions: Question[] = QUESTIONS,
  derived: DerivedScore[] = DERIVED_SCORES,
): QuizResult {
  const buckets = new Map<ScoredCategoryId, number[]>()
  let redFlags = 0

  for (const q of questions) {
    if (!(q.id in answers)) continue
    const { value, redFlag } = scoreAnswer(q, answers[q.id])
    if (redFlag) redFlags++
    if (value !== null && q.category !== 'redflags') {
      const list = buckets.get(q.category) ?? []
      list.push(value)
      buckets.set(q.category, list)
    }
  }

  for (const d of derived) {
    const [num, den] = d.inputs
    // Only count it once the denominator question was actually answered.
    if (!(den in answers)) continue
    const list = buckets.get(d.category) ?? []
    list.push(clamp01(d.score(Number(answers[num] ?? 0), Number(answers[den]))))
    buckets.set(d.category, list)
  }

  const categories: CategoryResult[] = (Object.keys(WEIGHTS) as ScoredCategoryId[])
    .filter((id) => buckets.has(id))
    .map((id) => {
      const vals = buckets.get(id)!
      return { id, name: CATEGORY_NAMES[id], score: vals.reduce((s, v) => s + v, 0) / vals.length }
    })

  const totalWeight = categories.reduce((s, c) => s + WEIGHTS[c.id], 0)
  const raw = totalWeight
    ? categories.reduce((s, c) => s + WEIGHTS[c.id] * c.score, 0) / totalWeight
    : 0
  const penalty = RED_FLAG_MAX_PENALTY * Math.min(1, redFlags / RED_FLAG_SATURATION)
  const curved = sCurve(clamp01(raw - penalty))
  const score = Math.min(100, Math.max(1, Math.round(1 + curved * 99)))

  const sorted = [...categories].sort((a, b) => b.score - a.score)
  const fallback: CategoryResult = { id: 'confidence', name: CATEGORY_NAMES.confidence, score: 0 }

  return {
    score,
    tier: tierFor(score),
    categories,
    redFlags,
    strongest: sorted[0] ?? fallback,
    weakest: sorted[sorted.length - 1] ?? fallback,
  }
}

// ─── Fun copy ─────────────────────────────────────────────────────────────────

export const LANDING_SUBTITLES = [
  'See how your skills with the ladies stack up',
  'Are you him? Let’s find out.',
  'Your rizz, quantified.',
  '20 questions. One number. No lies.',
]

export const CALCULATING_LINES = [
  'Consulting the Rizz Council...',
  'Reviewing your DMs...',
  'Cross-referencing with Drake lyrics...',
  'Calculating aura points...',
  'Checking your Spotify Wrapped...',
  'Asking your ex (she declined to comment)...',
  'Measuring eye-contact stamina...',
  'Deducting points for that one text...',
]

/** Progress bar label: receives 0..100. */
export const progressLabel = (pct: number) => `Rizz levels loading... ${pct}%`
