import { describe, expect, it } from 'vitest'
import { QUESTIONS, computeResult, scoreAnswer, sCurve, tierFor } from './config'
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

const best = () => profile((_, s) => s[s.length - 1])
const worst = () => profile((_, s) => s[0])

/** Answer closest to 0.5 normalized, with no red flags. */
const middle = () =>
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

  it('number inputs are capped so outliers stay in range', () => {
    const q = QUESTIONS.find((x) => x.id === 'first-dates')!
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
})
