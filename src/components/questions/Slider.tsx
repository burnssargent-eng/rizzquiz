import { useState, type CSSProperties } from 'react'
import type { SliderQuestion } from '../../quiz/types'
import { NextButton, type QuestionProps } from './shared'

export function Slider({ question, value, onAnswer }: QuestionProps<SliderQuestion>) {
  const mid = question.min + Math.round((question.max - question.min) / 2 / question.step) * question.step
  const [v, setV] = useState<number>(typeof value === 'number' ? value : mid)
  const fmt = question.format ?? String
  const pct = ((v - question.min) / (question.max - question.min)) * 100

  return (
    <div>
      <output htmlFor={`q-${question.id}`} className="block text-center font-display text-6xl font-extrabold tabular-nums" aria-live="polite">
        {fmt(v)}
      </output>
      <label htmlFor={`q-${question.id}`} className="sr-only">
        From {question.minLabel} to {question.maxLabel}
      </label>
      <input
        id={`q-${question.id}`}
        type="range"
        min={question.min}
        max={question.max}
        step={question.step}
        value={v}
        aria-valuetext={fmt(v)}
        onChange={(e) => setV(Number(e.target.value))}
        className="rizz-range mt-8 w-full"
        style={{ '--pct': `${pct}%` } as CSSProperties}
      />
      <div className="mt-3 flex justify-between gap-4 text-sm text-white/65" aria-hidden>
        <span>{question.minLabel}</span>
        <span className="text-right">{question.maxLabel}</span>
      </div>
      <NextButton onClick={() => onAnswer(v, 'now')} />
    </div>
  )
}
