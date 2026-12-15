/**
 * RizzQuiz config: every question, weight, tier and joke line lives here.
 * Tune freely; the components read everything from this file.
 */
import type {
  Answer,
  Answers,
  CategoryId,
  CategoryResult,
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
  redflags: 'Red Flags',
}

/** Should sum to 1. If a category has no answered questions, the rest are re-normalized. */
export const WEIGHTS: Record<ScoredCategoryId, number> = {
  confidence: 0.2,
  conversation: 0.2,
  humor: 0.15,
  style: 0.15,
  track: 0.15,
  social: 0.15,
}

/** Most the composite can lose to red flags. */
export const RED_FLAG_MAX_PENALTY = 0.25
/** This many red flags (or more) costs the full penalty; fewer cost a proportional share. */
export const RED_FLAG_SATURATION = 3

/** Steepness of the logistic S-curve. 0 ≈ linear, higher spreads scores harder toward the ends. */
export const S_CURVE_STEEPNESS = 6

// ─── Questions ────────────────────────────────────────────────────────────────

export const QUESTIONS: Question[] = [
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
    id: 'ten-minutes',
    category: 'conversation',
    type: 'tf',
    prompt: 'I can hold a conversation with a stranger for 10+ minutes without it dying.',
    trueValue: 1,
  },
  {
    id: 'approach-confidence',
    category: 'confidence',
    type: 'likert',
    prompt: 'How confident are you approaching someone new?',
    lowLabel: 'Frozen solid',
    highLabel: 'Built different',
  },
  {
    id: 'first-dates',
    category: 'track',
    type: 'number',
    prompt: 'How many first dates have you been on in the past year?',
    min: 0,
    max: 100,
    placeholder: '0',
    score: logCurve(12),
  },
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
    id: 'wyd-texts',
    category: 'track',
    type: 'number',
    prompt: "How many unread 'wyd' texts are sitting in your phone right now?",
    min: 0,
    max: 99,
    placeholder: '0',
    score: logCurve(5),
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
  {
    id: 'small-details',
    category: 'conversation',
    type: 'tf',
    prompt: 'I remember small details people tell me and bring them up later.',
    trueValue: 1,
  },
  {
    id: 'advice-hotline',
    category: 'social',
    type: 'likert',
    prompt: 'How often do your friends ask YOU for dating advice?',
    lowLabel: 'Never. Ever.',
    highLabel: "I'm basically a hotline",
  },
  {
    id: 'jokes-land',
    category: 'humor',
    type: 'likert',
    prompt: 'How often do your jokes land in the group chat?',
    lowLabel: 'Crickets',
    highLabel: 'Pinned message',
  },
  {
    id: 'talk-ratio',
    category: 'conversation',
    type: 'slider',
    prompt: "In a typical conversation, how much of the time are you the one talking?",
    min: 0,
    max: 100,
    step: 5,
    minLabel: 'Silent observer',
    maxLabel: 'One-man podcast',
    format: (v) => `${v}%`,
    score: peakCurve(45, 55),
  },
  {
    id: 'roasted',
    category: 'humor',
    type: 'mc',
    prompt: 'Someone roasts you in front of the group. You...',
    options: [
      { label: 'Roast back, with a smile', value: 1 },
      { label: 'Laugh it off', value: 0.75 },
      { label: 'Go quiet for the rest of the night', value: 0.2 },
      { label: 'Get visibly heated', value: 0 },
    ],
  },
  {
    id: 'cologne',
    category: 'style',
    type: 'mc',
    prompt: 'Your cologne situation:',
    options: [
      { label: 'Signature scent, people notice', value: 1 },
      { label: 'One bottle I bought in 2019', value: 0.5 },
      { label: 'Body spray, generously applied', value: 0.15 },
      { label: "What's cologne?", value: 0 },
    ],
  },
  {
    id: 'asked-out',
    category: 'track',
    type: 'mc',
    prompt: 'The last time you asked someone out, they...',
    options: [
      { label: 'Said yes', value: 1 },
      { label: 'Said "maybe, let me check"', value: 0.55 },
      { label: 'Said "haha you\'re sweet"', value: 0.25 },
      { label: "I've never asked anyone out", value: 0 },
    ],
  },
  {
    id: 'party-location',
    category: 'social',
    type: 'mc',
    prompt: "You're at a party. Where are you?",
    options: [
      { label: 'Introducing people to each other', value: 1 },
      { label: 'Holding down a solid group', value: 0.7 },
      { label: 'In the kitchen, talking to the dog', value: 0.3 },
      { label: 'Still at home deciding whether to go', value: 0 },
    ],
  },
  // Red Flags: these only count toward the penalty, not a category score.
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
    id: 'love-bomb',
    category: 'redflags',
    type: 'tf',
    prompt: "By the third date, I've usually already planned a trip for the two of us.",
    trueValue: 0,
    redFlagWhen: true,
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

export function computeResult(answers: Answers, questions: Question[] = QUESTIONS): QuizResult {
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
