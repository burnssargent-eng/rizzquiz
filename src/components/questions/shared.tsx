import { motion } from 'framer-motion'
import type { ReactNode } from 'react'
import type { Answer, Answers } from '../../quiz/types'

export interface QuestionProps<Q> {
  question: Q
  value: Answer | undefined
  /** All answers so far (for questions that depend on earlier ones). */
  answers: Answers
  /** `advance` = move to the next question (after a short delay for taps). */
  onAnswer: (a: Answer, advance: 'auto' | 'now') => void
}

/** Big tappable choice used by multiple choice, true/false and Likert. */
export function Choice({
  selected,
  onClick,
  children,
  hint,
  className = '',
}: {
  selected: boolean
  onClick: () => void
  children: ReactNode
  hint?: string
  className?: string
}) {
  return (
    <motion.button
      type="button"
      role="radio"
      aria-checked={selected}
      onClick={onClick}
      whileTap={{ scale: 0.96 }}
      animate={selected ? { scale: [1, 1.04, 1] } : { scale: 1 }}
      transition={{ duration: 0.25 }}
      className={`flex w-full cursor-pointer items-center gap-3 rounded-2xl border-2 px-5 py-4 text-left text-lg font-semibold transition-colors ${
        selected
          ? 'border-hot bg-hot/20 text-white shadow-[0_0_30px_-8px_var(--color-hot)]'
          : 'border-white/12 bg-white/5 text-white/90 hover:border-white/30 hover:bg-white/10'
      } ${className}`}
    >
      {hint && (
        <span
          aria-hidden
          className={`grid size-7 shrink-0 place-items-center rounded-lg text-sm ${selected ? 'bg-hot text-white' : 'bg-white/10 text-white/60'}`}
        >
          {hint}
        </span>
      )}
      <span className="flex-1">{children}</span>
    </motion.button>
  )
}

export function NextButton({ onClick, disabled, label = 'Next' }: { onClick: () => void; disabled?: boolean; label?: string }) {
  return (
    <motion.button
      type="button"
      onClick={onClick}
      disabled={disabled}
      whileTap={disabled ? undefined : { scale: 0.95 }}
      className="mt-8 w-full cursor-pointer rounded-full bg-gradient-to-r from-hot to-volt px-6 py-4 font-display text-xl font-bold disabled:cursor-not-allowed disabled:opacity-40"
    >
      {label} →
    </motion.button>
  )
}
