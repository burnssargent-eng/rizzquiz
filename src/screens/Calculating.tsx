import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { useEffect, useMemo, useState } from 'react'
import { CALCULATING_LINES } from '../quiz/config'

const shuffle = <T,>(xs: T[]) => [...xs].sort(() => Math.random() - 0.5)

export function Calculating({ onDone }: { onDone: () => void }) {
  const reduce = useReducedMotion()
  const lines = useMemo(() => shuffle(CALCULATING_LINES), [])
  const [i, setI] = useState(0)
  const duration = useMemo(() => 2500 + Math.random() * 1000, [])

  useEffect(() => {
    const tick = setInterval(() => setI((n) => (n + 1) % lines.length), 520)
    const done = setTimeout(onDone, duration)
    return () => {
      clearInterval(tick)
      clearTimeout(done)
    }
  }, [lines.length, duration, onDone])

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center px-6 text-center" aria-busy="true">
      <motion.div
        aria-hidden
        className="text-7xl"
        animate={reduce ? undefined : { scale: [1, 1.18, 1], rotate: [0, -8, 8, 0] }}
        transition={{ duration: 0.9, repeat: Infinity }}
      >
        🧮
      </motion.div>

      <div className="mt-8 h-16" aria-live="polite">
        <AnimatePresence mode="wait">
          <motion.p
            key={i}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.18 }}
            className="font-display text-xl font-semibold text-white/90 sm:text-2xl"
          >
            {lines[i]}
          </motion.p>
        </AnimatePresence>
      </div>

      <div className="mt-6 h-2 w-64 overflow-hidden rounded-full bg-white/10">
        <motion.div
          className="h-full rounded-full bg-gradient-to-r from-hot to-volt"
          initial={{ width: '0%' }}
          animate={{ width: '100%' }}
          transition={{ duration: duration / 1000, ease: [0.3, 0, 0.2, 1] }}
        />
      </div>
    </main>
  )
}
