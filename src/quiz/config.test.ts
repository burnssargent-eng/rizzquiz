import { describe, expect, it } from 'vitest'
import { DERIVED_SCORES, QUESTIONS, WEIGHTS, computeResult, scoreAnswer, sCurve, tierFor } from './config'
import type { Answer, Answers, Question } from './types'

/** Every answer a question accepts, sampled for number/slider. */
function candidates(q: Question): Answer[] {
  switch (q.type) {
    case 'mc':
      return q.options.map((_, i) => i)
    case 'tf':
      return [true, false]
    case 'likert':
      return [1, 2, 3, 4, 5]
    case 'number':
    case 'slider': {
      const out: number[] = []
      for (let n = q.min; n <= q.max; n++) out.push(n)
      return out
    }
  }
}

/** Ranks an answer: flags are worst, then by normalized value. */
function rank(q: Question, a: Answer) {
  const s = scoreAnswer(q, a)
  return (s.redFlag ? -10 : 0) + (s.value ?? (s.redFlag ? 0 : 1))
}

function profile(pick: (q: Question, sorted: Answer[]) => Answer): Answers {
  return Object.fromEntries(
    QUESTIONS.map((q) => {
      const sorted = [...candidates(q)].sort((a, b) => rank(q, a) - rank(q, b))
      return [q.id, pick(q, sorted)]
    }),
  )
}

const best = () => ({
  ...profile((_, s) => s[s.length - 1]),
  'shots-taken': 20,
  'shots-landed': 20,
  'first-dates': 12,
  'second-dates': 12,
})
const worst = () => ({
  ...profile((_, s) => s[0]),
  'shots-taken': 0,
  'shots-landed': 0,
  'first-dates': 0,
  'second-dates': 0,
})

/** Answer closest to 0.5 normalized, with no red flags. Ratio inputs: 50% hit rate on modest volume. */
const middle = () => ({
  ...middleScored(),
  'shots-taken': 6,
  'shots-landed': 3,
  'first-dates': 4,
  'second-dates': 2,
})
const middleScored = () =>
  profile((q, s) => {
    const clean = s.filter((a) => !scoreAnswer(q, a).redFlag)
    return clean.reduce((bestA, a) => {
      const d = (x: Answer) => Math.abs((scoreAnswer(q, x).value ?? 0.5) - 0.5)
      return d(a) < d(bestA) ? a : bestA
    })
  })

describe('scoring', () => {
  it('has about 20 questions with unique ids', () => {
    expect(QUESTIONS.length).toBeGreaterThanOrEqual(18)
    expect(new Set(QUESTIONS.map((q) => q.id)).size).toBe(QUESTIONS.length)
  })

  it('all-best answers land 95–100', () => {
    const r = computeResult(best())
    expect(r.redFlags).toBe(0)
    expect(r.score).toBeGreaterThanOrEqual(95)
    expect(r.score).toBeLessThanOrEqual(100)
  })

  it('all-worst answers land 1–5', () => {
    const r = computeResult(worst())
    expect(r.redFlags).toBeGreaterThan(0)
    expect(r.score).toBeGreaterThanOrEqual(1)
    expect(r.score).toBeLessThanOrEqual(5)
  })

  it('a middle profile lands 40–60', () => {
    const r = computeResult(middle())
    expect(r.score).toBeGreaterThanOrEqual(40)
    expect(r.score).toBeLessThanOrEqual(60)
  })

  it('red flags cost points', () => {
    const clean = best()
    const flagged = { ...clean, 'nice-guy': true, 'love-bomb': true }
    expect(computeResult(flagged).score).toBeLessThan(computeResult(clean).score)
  })

  it('ratios beat raw counts: 3 for 4 outscores 3 for 60', () => {
    const shooting = DERIVED_SCORES.find((d) => d.id === 'shooting-percentage')!
    expect(shooting.score(3, 4)).toBeGreaterThan(shooting.score(3, 60) * 5)
    // tiny samples are discounted: 1 for 1 is not a perfect shooter
    expect(shooting.score(1, 1)).toBeLessThan(0.5)
    expect(shooting.score(0, 0)).toBe(0)
  })

  it('a 3-for-4 shooter scores higher than a 3-for-60 shooter overall', () => {
    const base = middle()
    const sniper = computeResult({ ...base, 'shots-taken': 4, 'shots-landed': 3 })
    const spammer = computeResult({ ...base, 'shots-taken': 60, 'shots-landed': 3 })
    expect(sniper.score).toBeGreaterThan(spammer.score)
  })

  it('follow-up questions are skipped after a zero', () => {
    const q = QUESTIONS.find((x) => x.id === 'second-dates')!
    expect(q.skipIf?.({ 'first-dates': 0 })).toBe(true)
    expect(q.skipIf?.({ 'first-dates': 3 })).toBe(false)
  })

  it('every derived score points at real number questions', () => {
    for (const d of DERIVED_SCORES)
      for (const id of d.inputs) expect(QUESTIONS.find((q) => q.id === id)?.type).toBe('number')
  })

  it('number inputs are capped so outliers stay in range', () => {
    const q = QUESTIONS.find((x) => x.id === 'numbers-in-person')!
    expect(scoreAnswer(q, 0).value).toBe(0)
    expect(scoreAnswer(q, 100).value).toBe(1)
    expect(scoreAnswer(q, 1e9).value).toBe(1)
  })

  it('S-curve is anchored and monotonic', () => {
    expect(sCurve(0)).toBeCloseTo(0)
    expect(sCurve(1)).toBeCloseTo(1)
    expect(sCurve(0.5)).toBeCloseTo(0.5)
    for (let x = 0; x < 1; x += 0.05) expect(sCurve(x + 0.05)).toBeGreaterThan(sCurve(x))
  })

  it('tiers cover 1–100 with no gaps', () => {
    for (let s = 1; s <= 100; s++) expect(tierFor(s).min).toBeLessThanOrEqual(s)
    expect(tierFor(25).label).not.toBe(tierFor(26).label)
    expect(tierFor(76).confetti).toBe('big')
  })

  it('weights sum to 1', () => {
    expect(Object.values(WEIGHTS).reduce((a, b) => a + b, 0)).toBeCloseTo(1)
  })
})
