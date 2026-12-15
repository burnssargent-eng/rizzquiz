import { motion } from 'framer-motion'
import type { LikertQuestion } from '../../quiz/types'
import type { QuestionProps } from './shared'
import { useDigitKeys } from './useDigitKeys'

export function Likert({ question, value, onAnswer }: QuestionProps<LikertQuestion>) {
  useDigitKeys(5, (i) => onAnswer(i + 1, 'auto'))
  return (
    <div>
      <div role="radiogroup" aria-labelledby="question-prompt" className="grid grid-cols-5 gap-2 sm:gap-3">
        {[1, 2, 3, 4, 5].map((n) => {
          const selected = value === n
          const label = n === 1 ? question.lowLabel : n === 5 ? question.highLabel : String(n)
          return (
            <motion.button
              key={n}
              type="button"
              role="radio"
              aria-checked={selected}
              aria-label={n === 1 || n === 5 ? `${n}: ${label}` : String(n)}
              onClick={() => onAnswer(n, 'auto')}
              whileTap={{ scale: 0.9 }}
              animate={selected ? { scale: [1, 1.12, 1] } : { scale: 1 }}
              className={`aspect-square cursor-pointer rounded-2xl border-2 font-display text-2xl font-bold transition-colors ${
                selected
                  ? 'border-hot bg-hot text-white shadow-[0_0_30px_-6px_var(--color-hot)]'
                  : 'border-white/12 bg-white/5 text-white/85 hover:border-white/30 hover:bg-white/10'
              }`}
            >
              {n}
            </motion.button>
          )
        })}
      </div>
      <div className="mt-3 flex justify-between gap-4 text-sm text-white/65" aria-hidden>
        <span className="max-w-[45%]">{question.lowLabel}</span>
        <span className="max-w-[45%] text-right">{question.highLabel}</span>
      </div>
    </div>
  )
}
