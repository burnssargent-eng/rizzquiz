import type { TFQuestion } from '../../quiz/types'
import { Choice, type QuestionProps } from './shared'
import { useDigitKeys } from './useDigitKeys'

export function TrueFalse({ value, onAnswer }: QuestionProps<TFQuestion>) {
  useDigitKeys(2, (i) => onAnswer(i === 0, 'auto'), { t: 0, f: 1 })
  return (
    <div role="radiogroup" aria-labelledby="question-prompt" className="grid grid-cols-2 gap-3">
      <Choice selected={value === true} onClick={() => onAnswer(true, 'auto')} className="justify-center py-8 text-center text-2xl">
        <span aria-hidden>✅</span> True
      </Choice>
      <Choice selected={value === false} onClick={() => onAnswer(false, 'auto')} className="justify-center py-8 text-center text-2xl">
        <span aria-hidden>❌</span> False
      </Choice>
    </div>
  )
}
