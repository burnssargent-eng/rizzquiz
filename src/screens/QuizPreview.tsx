/**
 * CHECKPOINT STAND-IN for the real quiz (question components come next).
 * Lets you jump to the reveal with random answers or an exact score.
 */
import { useState } from 'react'
import { QUESTIONS, TIERS, computeResult, tierFor, CATEGORY_NAMES, WEIGHTS } from '../quiz/config'
import type { Answers, QuizResult, ScoredCategoryId } from '../quiz/types'

function randomAnswers(): Answers {
  const r = (n: number) => Math.floor(Math.random() * n)
  return Object.fromEntries(
    QUESTIONS.map((q) => {
      switch (q.type) {
        case 'mc':
          return [q.id, r(q.options.length)]
        case 'tf':
          return [q.id, Math.random() < 0.5]
        case 'likert':
          return [q.id, 1 + r(5)]
        case 'number':
          return [q.id, r(15)]
        case 'slider':
          return [q.id, q.min + r((q.max - q.min) / q.step + 1) * q.step]
      }
    }),
  )
}

/** Fake result pinned to an exact score, with plausible-looking sub-scores. */
export function previewResult(score: number): QuizResult {
  const categories = (Object.keys(WEIGHTS) as ScoredCategoryId[]).map((id) => ({
    id,
    name: CATEGORY_NAMES[id],
    score: Math.min(1, Math.max(0.02, score / 100 + (Math.random() - 0.5) * 0.4)),
  }))
  const sorted = [...categories].sort((a, b) => b.score - a.score)
  return {
    score,
    tier: tierFor(score),
    categories,
    redFlags: score < 40 ? 2 : 0,
    strongest: sorted[0],
    weakest: sorted[sorted.length - 1],
  }
}

export function QuizPreview({ onResult }: { onResult: (r: QuizResult) => void }) {
  const [score, setScore] = useState(87)
  const tier = tierFor(score)
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-6 px-6">
      <div className="rounded-3xl border border-dashed border-white/25 bg-white/5 p-6">
        <p className="text-xs font-semibold tracking-widest text-hot uppercase">Checkpoint preview</p>
        <h1 className="mt-2 font-display text-3xl font-bold">Quiz screens coming next</h1>
        <p className="mt-2 text-white/70">
          {QUESTIONS.length} questions are written in <code>config.ts</code>. For now, jump to the reveal:
        </p>

        <button
          type="button"
          onClick={() => onResult(computeResult(randomAnswers()))}
          className="mt-6 w-full cursor-pointer rounded-full bg-gradient-to-r from-hot to-volt px-6 py-4 font-display text-xl font-bold"
        >
          Random answers (real scoring) 🎲
        </button>

        <label htmlFor="score" className="mt-8 block text-sm text-white/70">
          Or pick an exact score: <strong style={{ color: tier.color }}>{score}</strong> ({tier.label})
        </label>
        <input
          id="score"
          type="range"
          min={1}
          max={100}
          value={score}
          onChange={(e) => setScore(Number(e.target.value))}
          className="mt-2 w-full accent-hot"
        />
        <div className="mt-3 flex flex-wrap gap-2">
          {[12, 38, 63, 82, 97].map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setScore(s)}
              className="cursor-pointer rounded-full border border-white/20 px-3 py-1 text-sm"
              style={{ color: tierFor(s).color }}
            >
              {s}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() => onResult(previewResult(score))}
          className="mt-4 w-full cursor-pointer rounded-full border border-white/25 px-6 py-3.5 font-semibold"
        >
          Reveal {score} →
        </button>
        <p className="mt-4 text-xs text-white/45">Tiers: {TIERS.map((t) => `${t.min}–${t.max}`).join(' · ')}</p>
      </div>
    </main>
  )
}
