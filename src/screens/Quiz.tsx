import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { useEffect, useRef, useState } from 'react'
import { QuestionInput } from '../components/questions'
import { blip } from '../lib/sound'
import { QUESTIONS, progressLabel } from '../quiz/config'
import type { Answer, Answers } from '../quiz/types'

/** Pause after a tap so the user sees their pick before the slide. */
const AUTO_ADVANCE_MS = 380

export function Quiz({ onComplete, onExit }: { onComplete: (a: Answers) => void; onExit: () => void }) {
  const reduce = useReducedMotion()
  const [index, setIndex] = useState(0)
  const [dir, setDir] = useState(1)
  const [answers, setAnswers] = useState<Answers>({})
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const heading = useRef<HTMLHeadingElement>(null)

  const q = QUESTIONS[index]
  const total = QUESTIONS.length

  /** Next/previous index that isn't skipped given these answers, or -1 / total at the ends. */
  const step = (from: number, delta: 1 | -1, a: Answers) => {
    let i = from + delta
    while (i >= 0 && i < total && QUESTIONS[i].skipIf?.(a)) i += delta
    return i
  }
  const pct = Math.round((index / total) * 100)

  useEffect(() => () => clearTimeout(timer.current ?? undefined), [])

  // Move focus to the new question for keyboard / screen-reader users.
  useEffect(() => {
    heading.current?.focus({ preventScroll: true })
  }, [index])

  const goNext = (next: Answers) => {
    timer.current = null
    const target = step(index, 1, next)
    if (target >= total) {
      // Drop answers to questions that ended up skipped (e.g. changed 5 first dates to 0).
      onComplete(Object.fromEntries(Object.entries(next).filter(([id]) => !QUESTIONS.find((x) => x.id === id)?.skipIf?.(next))))
      return
    }
    setDir(1)
    setIndex(target)
  }

  const onAnswer = (a: Answer, advance: 'auto' | 'now') => {
    blip()
    const next = { ...answers, [q.id]: a }
    setAnswers(next)
    clearTimeout(timer.current ?? undefined)
    // Re-tapping a different option during the pause restarts the timer with the new pick.
    if (advance === 'now') goNext(next)
    else timer.current = setTimeout(() => goNext(next), AUTO_ADVANCE_MS)
  }

  const back = () => {
    clearTimeout(timer.current ?? undefined)
    timer.current = null
    const target = step(index, -1, answers)
    if (target < 0) return onExit()
    setDir(-1)
    setIndex(target)
  }

  const shift = reduce ? 0 : 80
  const variants = {
    enter: (d: number) => ({ opacity: 0, x: d * shift }),
    center: { opacity: 1, x: 0 },
    exit: (d: number) => ({ opacity: 0, x: d * -shift }),
  }

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-lg flex-col px-5 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))]">
      <header className="pr-14">
        <div className="flex items-center justify-between text-sm">
          <button
            type="button"
            onClick={back}
            className="-ml-2 flex min-h-11 cursor-pointer items-center gap-1 rounded-full px-3 font-semibold text-white/80 hover:text-white"
          >
            <span aria-hidden>←</span> {index === 0 ? 'Home' : 'Back'}
          </button>
          <span className="text-white/55 tabular-nums">
            {index + 1} / {total}
          </span>
        </div>
        <div
          className="mt-2 h-3 overflow-hidden rounded-full bg-white/10"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={pct}
          aria-label="Quiz progress"
        >
          <motion.div
            className="h-full rounded-full bg-gradient-to-r from-hot to-volt"
            initial={false}
            animate={{ width: `${Math.max(4, pct)}%` }}
            transition={{ type: 'spring', stiffness: 120, damping: 20 }}
          />
        </div>
        <p className="mt-2 text-xs font-semibold tracking-wide text-hot">{progressLabel(pct)}</p>
      </header>

      <div className="relative flex flex-1 flex-col justify-center py-8">
        <AnimatePresence mode="wait" custom={dir} initial={false}>
          <motion.section
            key={q.id}
            custom={dir}
            variants={variants}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ duration: reduce ? 0.15 : 0.28, ease: [0.3, 0, 0.2, 1] }}
          >
            <h1
              id="question-prompt"
              ref={heading}
              tabIndex={-1}
              className="mb-8 font-display text-[clamp(1.6rem,6.5vw,2.25rem)] leading-tight font-bold text-balance outline-none"
            >
              {q.prompt}
            </h1>
            <QuestionInput question={q} value={answers[q.id]} answers={answers} onAnswer={onAnswer} />
          </motion.section>
        </AnimatePresence>
      </div>
    </main>
  )
}
