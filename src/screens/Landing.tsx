import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { useEffect, useState } from 'react'
import { LANDING_SUBTITLES } from '../quiz/config'

export function Landing({ onStart }: { onStart: () => void }) {
  const [i, setI] = useState(0)
  const reduce = useReducedMotion()
  const [gate, setGate] = useState<'start' | 'ask' | 'under'>('start')

  useEffect(() => {
    const t = setInterval(() => setI((n) => (n + 1) % LANDING_SUBTITLES.length), 3200)
    return () => clearInterval(t)
  }, [])

  return (
    <main className="flex min-h-dvh flex-col items-center justify-between px-6 pt-[max(2rem,env(safe-area-inset-top))] pb-[max(1.25rem,env(safe-area-inset-bottom))]">
      <div />

      <div className="flex w-full max-w-xl flex-col items-center text-center">
        <motion.h1
          initial={reduce ? false : { opacity: 0, y: 24, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ type: 'spring', stiffness: 220, damping: 18 }}
          className="font-display text-[clamp(3.5rem,17vw,7.5rem)] leading-[0.9] font-extrabold tracking-tight"
        >
          Rizz
          <span className="bg-gradient-to-r from-hot to-volt bg-clip-text text-transparent">Quiz</span>
        </motion.h1>

        <div className="mt-5 flex h-16 items-center justify-center sm:h-12" aria-live="polite">
          <AnimatePresence mode="wait">
            <motion.p
              key={i}
              initial={reduce ? { opacity: 0 } : { opacity: 0, y: 12, filter: 'blur(4px)' }}
              animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
              exit={reduce ? { opacity: 0 } : { opacity: 0, y: -12, filter: 'blur(4px)' }}
              transition={{ duration: 0.35 }}
              className="max-w-md text-lg text-balance text-white/75 sm:text-xl"
            >
              {LANDING_SUBTITLES[i]}
            </motion.p>
          </AnimatePresence>
        </div>

        <div className="mt-10 flex min-h-[10rem] w-full max-w-sm flex-col items-center justify-start">
          <AnimatePresence mode="wait" initial={false}>
            {gate === 'start' && (
              <motion.button
                key="start"
                type="button"
                onClick={() => setGate('ask')}
                initial={reduce ? false : { opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                transition={{ delay: 0.25, type: 'spring', stiffness: 260, damping: 16 }}
                whileHover={reduce ? undefined : { scale: 1.05, rotate: -1 }}
                whileTap={{ scale: 0.94 }}
                className="glow w-full cursor-pointer rounded-full bg-gradient-to-r from-hot to-volt px-8 py-6 font-display text-2xl font-bold text-white sm:text-3xl"
              >
                Take the RizzQuiz <span aria-hidden>💘</span>
              </motion.button>
            )}
            {gate === 'ask' && (
              <motion.div
                key="ask"
                role="group"
                aria-labelledby="age-q"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
                className="w-full"
              >
                <p id="age-q" className="font-display text-2xl font-bold">
                  Quick check: are you 18 or older?
                </p>
                <div className="mt-4 grid grid-cols-2 gap-3">
                  <motion.button
                    type="button"
                    autoFocus
                    whileTap={{ scale: 0.95 }}
                    onClick={onStart}
                    className="cursor-pointer rounded-full bg-gradient-to-r from-hot to-volt px-4 py-4 font-display text-xl font-bold"
                  >
                    Yes, I'm 18+
                  </motion.button>
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.95 }}
                    onClick={() => setGate('under')}
                    className="cursor-pointer rounded-full border border-white/20 bg-white/5 px-4 py-4 font-display text-xl font-bold"
                  >
                    No
                  </motion.button>
                </div>
              </motion.div>
            )}
            {gate === 'under' && (
              <motion.p
                key="under"
                role="status"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                className="text-lg text-white/80"
              >
                This one's for 18+ only. Your rizz will still be here when you're older. <span aria-hidden>✌️</span>
              </motion.p>
            )}
          </AnimatePresence>
        </div>

        <p className="mt-2 text-sm text-white/50">Takes about 2 minutes. Your answers never leave your phone.</p>
      </div>

      <footer className="text-center text-xs text-white/45">
        For entertainment only. Results not legally binding.
      </footer>
    </main>
  )
}
