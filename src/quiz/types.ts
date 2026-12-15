export type CategoryId =
  | 'confidence'
  | 'conversation'
  | 'humor'
  | 'style'
  | 'track'
  | 'social'
  | 'redflags'

/** Categories that carry a weight in the composite (Red Flags is a penalty instead). */
export type ScoredCategoryId = Exclude<CategoryId, 'redflags'>

interface BaseQuestion {
  id: string
  category: CategoryId
  prompt: string
}

export interface MCOption {
  label: string
  /** Normalized value in [0, 1]. Ignored for questions in the 'redflags' category. */
  value: number
  /** Choosing this option counts as one red flag. */
  redFlag?: boolean
}

export interface MCQuestion extends BaseQuestion {
  type: 'mc'
  options: MCOption[]
}

export interface TFQuestion extends BaseQuestion {
  type: 'tf'
  /** Value if the user answers True (False gets 1 - this). */
  trueValue: number
  /** If set, answering this way counts as a red flag. */
  redFlagWhen?: boolean
}

export interface LikertQuestion extends BaseQuestion {
  type: 'likert'
  lowLabel: string
  highLabel: string
  /** If true, 1 is the best answer and 5 the worst. */
  invert?: boolean
}

export interface NumberQuestion extends BaseQuestion {
  type: 'number'
  min: number
  max: number
  unit?: string
  placeholder?: string
  score: (n: number) => number
}

export interface SliderQuestion extends BaseQuestion {
  type: 'slider'
  min: number
  max: number
  step: number
  minLabel: string
  maxLabel: string
  /** Formats the live value under the slider, e.g. (v) => `${v}%`. */
  format?: (v: number) => string
  score: (n: number) => number
}

export type Question = MCQuestion | TFQuestion | LikertQuestion | NumberQuestion | SliderQuestion

/**
 * mc → option index, tf → boolean, likert → 1..5, number/slider → number.
 */
export type Answer = number | boolean
export type Answers = Record<string, Answer>

export interface Tier {
  min: number
  max: number
  label: string
  subtext: string
  color: string
  /** 'big' = full confetti blast on reveal. */
  confetti: 'none' | 'big'
  /** Plays on reveal when sound is on. */
  sound: 'ding' | 'womp'
}

export interface CategoryResult {
  id: ScoredCategoryId
  name: string
  /** Mean normalized value, 0..1. */
  score: number
}

export interface QuizResult {
  score: number
  tier: Tier
  categories: CategoryResult[]
  redFlags: number
  strongest: CategoryResult
  weakest: CategoryResult
}
