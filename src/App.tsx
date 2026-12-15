import { AnimatePresence, motion } from 'framer-motion'
import { useCallback, useState } from 'react'
import { FloatingBackground } from './components/FloatingBackground'
import { setSoundEnabled } from './lib/sound'
import { computeResult } from './quiz/config'
import type { QuizResult } from './quiz/types'
import { Calculating } from './screens/Calculating'
import { Landing } from './screens/Landing'
import { Quiz } from './screens/Quiz'
import { Reveal } from './screens/Reveal'

type Phase = 'landing' | 'quiz' | 'calculating' | 'reveal'

export default function App() {
  const [phase, setPhase] = useState<Phase>('landing')
  const [result, setResult] = useState<QuizResult | null>(null)
  const [sound, setSound] = useState(false)

  const toggleSound = () => {
    setSoundEnabled(!sound)
    setSound(!sound)
  }

  const onCalculated = useCallback(() => setPhase('reveal'), [])

  return (
    <>
      <FloatingBackground count={phase === 'reveal' ? 10 : 18} />

      <button
        type="button"
        onClick={toggleSound}
        aria-pressed={sound}
        aria-label={sound ? 'Mute sound effects' : 'Turn on sound effects'}
        className="fixed top-[max(0.75rem,env(safe-area-inset-top))] right-3 z-40 grid size-11 cursor-pointer place-items-center rounded-full border border-white/15 bg-ink/60 text-lg backdrop-blur"
      >
        <span aria-hidden>{sound ? '🔊' : '🔇'}</span>
      </button>

      <AnimatePresence mode="wait">
        <motion.div
          key={phase}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25 }}
        >
          {phase === 'landing' && <Landing onStart={() => setPhase('quiz')} />}
          {phase === 'quiz' && (
            <Quiz
              onExit={() => setPhase('landing')}
              onComplete={(answers) => {
                setResult(computeResult(answers))
                setPhase('calculating')
              }}
            />
          )}
          {phase === 'calculating' && <Calculating onDone={onCalculated} />}
          {phase === 'reveal' && result && (
            <Reveal
              result={result}
              onRetake={() => {
                setResult(null)
                setPhase('quiz')
              }}
            />
          )}
        </motion.div>
      </AnimatePresence>
    </>
  )
}
