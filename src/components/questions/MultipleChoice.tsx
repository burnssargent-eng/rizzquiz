import type { MCQuestion } from '../../quiz/types'
import { Choice, type QuestionProps } from './shared'
import { useDigitKeys } from './useDigitKeys'

export function MultipleChoice({ question, value, onAnswer }: QuestionProps<MCQuestion>) {
  useDigitKeys(question.options.length, (i) => onAnswer(i, 'auto'))
  return (
    <div role="radiogroup" aria-labelledby="question-prompt" className="space-y-3">
      {question.options.map((o, i) => (
        <Choice key={o.label} selected={value === i} hint={String(i + 1)} onClick={() => onAnswer(i, 'auto')}>
          {o.label}
        </Choice>
      ))}
    </div>
  )
}
