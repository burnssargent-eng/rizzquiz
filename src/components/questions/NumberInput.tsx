import { useEffect, useRef, useState } from 'react'
import type { NumberQuestion } from '../../quiz/types'
import { NextButton, type QuestionProps } from './shared'

export function NumberInput({ question, value, answers, onAnswer }: QuestionProps<NumberQuestion>) {
  const [text, setText] = useState(value === undefined ? '' : String(value))
  const [touched, setTouched] = useState(false)
  const input = useRef<HTMLInputElement>(null)

  useEffect(() => {
    // Desktop only: on phones, auto-focus pops the keyboard over the question mid-transition.
    if (window.matchMedia?.('(pointer: fine)').matches) input.current?.focus({ preventScroll: true })
  }, [])

  const linkedMax = question.maxFrom !== undefined ? Number(answers[question.maxFrom]) : NaN
  const max = Number.isFinite(linkedMax) ? Math.min(question.max, linkedMax) : question.max

  const trimmed = text.trim()
  const n = Number(trimmed)
  const error =
    trimmed === ''
      ? 'Enter a number (0 is a valid answer, no judgment).'
      : !/^\d+$/.test(trimmed)
        ? 'Whole numbers only.'
        : n < question.min
          ? `At least ${question.min}.`
          : n > max
            ? (question.tooHigh?.(n) ?? `Max is ${max}. Be honest.`)
            : null

  const submit = () => {
    setTouched(true)
    if (!error) onAnswer(n, 'now')
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        submit()
      }}
      noValidate
    >
      <label htmlFor={`q-${question.id}`} className="sr-only">
        Your answer, from {question.min} to {max}
      </label>
      <div className="flex items-center gap-3">
        <input
          ref={input}
          id={`q-${question.id}`}
          type="text"
          inputMode="numeric"
          pattern="[0-9]*"
          autoComplete="off"
          placeholder={question.placeholder ?? '0'}
          value={text}
          onChange={(e) => setText(e.target.value.replace(/[^\d]/g, '').slice(0, 6))}
          onBlur={() => trimmed !== '' && setTouched(true)}
          aria-invalid={touched && !!error}
          aria-describedby={`q-${question.id}-hint`}
          className={`w-full rounded-2xl border-2 bg-white/5 px-5 py-5 text-center font-display text-5xl font-bold tabular-nums outline-none placeholder:text-white/20 focus:border-hot ${
            touched && error ? 'border-red-400' : 'border-white/15'
          }`}
        />
        {question.unit && <span className="text-xl text-white/70">{question.unit}</span>}
      </div>
      <p id={`q-${question.id}-hint`} className={`mt-3 min-h-6 text-sm ${touched && error ? 'text-red-300' : 'text-white/55'}`} role={touched && error ? 'alert' : undefined}>
        {touched && error ? error : `${question.min}–${max}`}
      </p>
      <button type="submit" className="hidden" aria-hidden tabIndex={-1} />
      <NextButton onClick={submit} disabled={trimmed === ''} />
    </form>
  )
}
