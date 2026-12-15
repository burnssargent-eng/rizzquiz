import type { Question } from '../../quiz/types'
import { Likert } from './Likert'
import { MultipleChoice } from './MultipleChoice'
import { NumberInput } from './NumberInput'
import type { QuestionProps } from './shared'
import { Slider } from './Slider'
import { TrueFalse } from './TrueFalse'

/** Picks the input component for a question's type. */
export function QuestionInput(props: QuestionProps<Question>) {
  const q = props.question
  switch (q.type) {
    case 'mc':
      return <MultipleChoice {...props} question={q} />
    case 'tf':
      return <TrueFalse {...props} question={q} />
    case 'likert':
      return <Likert {...props} question={q} />
    case 'number':
      return <NumberInput {...props} question={q} />
    case 'slider':
      return <Slider {...props} question={q} />
  }
}
