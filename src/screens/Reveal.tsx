import confetti from 'canvas-confetti'
import { motion, useAnimationControls, useReducedMotion } from 'framer-motion'
import { useEffect, useRef, useState } from 'react'
import { ShareCard } from '../components/ShareCard'
import { liveColor } from '../lib/color'
import { SITE_URL, copyText, renderCard, shareFile } from '../lib/share'
import { ding, drumroll, womp } from '../lib/sound'
import { ALL_STRONG_LINE, ALL_WEAK_LINE, BONUS_CONFETTI_AT, CATEGORY_LINES, LINE_THRESHOLDS } from '../quiz/config'
import type { QuizResult } from '../quiz/types'

const COUNT_MS = 2600
const COUNT_MS_REDUCED = 600
/** Ease-out quart: fast start, crawls over the last few points. */
const ease = (p: number) => 1 - Math.pow(1 - p, 4)

function fireConfetti(score: number) {
  const colors = ['#22c55e', '#ff2d95', '#9b5cff', '#facc15', '#ffffff']
  const base = { colors, disableForReducedMotion: true, zIndex: 50 }
  confetti({ ...base, particleCount: 140, spread: 80, startVelocity: 55, origin: { x: 0.15, y: 0.75 }, angle: 60 })
  confetti({ ...base, particleCount: 140, spread: 80, startVelocity: 55, origin: { x: 0.85, y: 0.75 }, angle: 120 })
  setTimeout(() => confetti({ ...base, particleCount: 120, spread: 120, origin: { y: 0.45 } }), 250)
  if (score >= BONUS_CONFETTI_AT) {
    setTimeout(
      () => confetti({ ...base, particleCount: 60, spread: 360, startVelocity: 30, shapes: ['star'], scalar: 1.4, origin: { y: 0.35 } }),
      700,
    )
  }
}

export function Reveal({ result, onRetake }: { result: QuizResult; onRetake: () => void }) {
  const reduce = !!useReducedMotion()
  const { score, tier } = result
  const [shown, setShown] = useState(0)
  const [landed, setLanded] = useState(false)
  const [toast, setToast] = useState<string | null>(null)
  const [sharing, setSharing] = useState(false)
  const numberCtl = useAnimationControls()
  const shakeCtl = useAnimationControls()
  const cardRef = useRef<HTMLDivElement>(null)
  const cardFile = useRef<Promise<File> | null>(null)

  // Count up
  useEffect(() => {
    const dur = reduce ? COUNT_MS_REDUCED : COUNT_MS
    drumroll(dur / 1000)
    let raf = 0
    const t0 = performance.now()
    const step = (now: number) => {
      const p = Math.min(1, (now - t0) / dur)
      setShown(Math.round(ease(p) * score))
      if (p < 1) raf = requestAnimationFrame(step)
      else setLanded(true)
    }
    raf = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf)
  }, [score, reduce])

  // Landing moment
  useEffect(() => {
    if (!landed) return
    if (tier.sound === 'ding') ding()
    else womp()
    if (reduce) return
    numberCtl.start({ scale: [1, 1.35, 0.95, 1], transition: { duration: 0.5, times: [0, 0.3, 0.7, 1] } })
    shakeCtl.start({ x: [0, -10, 10, -7, 7, -3, 3, 0], transition: { duration: 0.45 } })
    if (tier.confetti === 'big') fireConfetti(score)
  }, [landed, reduce, tier, score, numberCtl, shakeCtl])

  // Pre-render the share card so tapping Share opens the sheet instantly
  // (iOS drops the share permission if the user has to wait too long).
  useEffect(() => {
    if (!landed || !cardRef.current) return
    cardFile.current = renderCard(cardRef.current)
    cardFile.current.catch(() => (cardFile.current = null))
  }, [landed])

  const flash = (msg: string) => {
    setToast(msg)
    setTimeout(() => setToast(null), 2200)
  }

  const onShare = async () => {
    if (!cardRef.current || sharing) return
    setSharing(true)
    try {
      const file = await (cardFile.current ?? renderCard(cardRef.current))
      const res = await shareFile(file, `I got a ${score}/100 Rizz Score: ${tier.label} 😮‍💨 Beat that: ${SITE_URL}`)
      if (res === 'downloaded') flash('Card saved 📸')
    } catch {
      flash("Couldn't make the card. Try again?")
    } finally {
      setSharing(false)
    }
  }

  const onCopy = async () => flash((await copyText(SITE_URL)) ? 'Link copied 🔗' : 'Copy failed')

  const color = landed ? tier.color : liveColor(shown)
  const isLow = tier.min === 1

  return (
    <motion.main
      animate={shakeCtl}
      className="mx-auto flex min-h-dvh w-full max-w-md flex-col items-center px-6 pt-[max(3.5rem,env(safe-area-inset-top))] pb-10 text-center"
    >
      <p className="text-sm font-semibold tracking-[0.3em] text-white/60 uppercase">Your Rizz Score</p>

      <motion.div
        animate={numberCtl}
        className="mt-2 font-display text-[clamp(7rem,40vw,11rem)] leading-none font-extrabold tabular-nums"
        style={{ color, textShadow: `0 0 50px ${color}` }}
        aria-hidden
      >
        {shown}
      </motion.div>
      <p className="sr-only" aria-live="polite">
        {landed ? `Your Rizz Score is ${score} out of 100: ${tier.label}${/[.?!]$/.test(tier.label) ? '' : '.'} ${tier.subtext}` : 'Calculating your score'}
      </p>

      <div className="min-h-28">
        {landed && (
          <motion.div
            initial={reduce ? { opacity: 0 } : { opacity: 0, y: -60, scale: 0.8 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ type: 'spring', stiffness: 380, damping: 14, delay: reduce ? 0 : 0.15 }}
          >
            <h2 className="font-display text-4xl leading-tight font-extrabold sm:text-5xl" style={{ color: tier.color }}>
              {tier.label}
            </h2>
            <p className="mt-2 text-lg text-white/80">{tier.subtext}</p>
          </motion.div>
        )}
      </div>

      {landed && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: reduce ? 0 : 0.6, duration: 0.4 }}
          className="mt-6 w-full"
        >
          {isLow && (
            <motion.button
              type="button"
              onClick={onRetake}
              whileTap={{ scale: 0.95 }}
              className="mb-6 w-full cursor-pointer rounded-full px-6 py-5 font-display text-2xl font-bold text-ink"
              style={{ background: tier.color, boxShadow: `0 10px 40px -10px ${tier.color}` }}
            >
              Retake the quiz 🔁
            </motion.button>
          )}

          <section aria-label="Score breakdown" className="rounded-3xl border border-white/10 bg-white/5 p-5 text-left backdrop-blur">
            <ul className="space-y-3">
              {result.categories.map((c, i) => (
                <li key={c.id}>
                  <div className="flex justify-between text-sm">
                    <span className="text-white/85">{c.name}</span>
                    <span className="font-semibold tabular-nums text-white/70">{Math.round(c.score * 100)}</span>
                  </div>
                  <div className="mt-1 h-2.5 overflow-hidden rounded-full bg-white/10">
                    <motion.div
                      className="h-full rounded-full"
                      style={{ background: tier.color }}
                      initial={{ width: 0 }}
                      animate={{ width: `${Math.max(3, c.score * 100)}%` }}
                      transition={{ delay: reduce ? 0 : 0.8 + i * 0.08, duration: reduce ? 0 : 0.7, ease: 'easeOut' }}
                    />
                  </div>
                </li>
              ))}
            </ul>
            <div className="mt-5 space-y-2 border-t border-white/10 pt-4 text-sm">
              <p>
                <span aria-hidden>💪 </span>
                <strong>{result.strongest.name}:</strong>{' '}
                {result.strongest.score < LINE_THRESHOLDS.allWeakBelow ? ALL_WEAK_LINE : CATEGORY_LINES[result.strongest.id].strong}
              </p>
              <p>
                <span aria-hidden>🫠 </span>
                <strong>{result.weakest.name}:</strong>{' '}
                {result.weakest.score > LINE_THRESHOLDS.allStrongAbove ? ALL_STRONG_LINE : CATEGORY_LINES[result.weakest.id].weak}
              </p>
              {result.redFlags > 0 && (
                <p className="text-red-300">
                  <span aria-hidden>🚩 </span>
                  {result.redFlags} red flag{result.redFlags > 1 ? 's' : ''} detected. Points were deducted.
                </p>
              )}
            </div>
          </section>

          <div className="mt-6 grid grid-cols-2 gap-3">
            <motion.button
              type="button"
              whileTap={{ scale: 0.95 }}
              onClick={onShare}
              disabled={sharing}
              className="col-span-2 cursor-pointer rounded-full bg-gradient-to-r from-hot to-volt px-6 py-4 font-display text-xl font-bold disabled:opacity-60"
            >
              {sharing ? 'Making your card…' : 'Share my score 📸'}
            </motion.button>
            {!isLow && (
              <motion.button
                type="button"
                whileTap={{ scale: 0.95 }}
                onClick={onRetake}
                className="cursor-pointer rounded-full border border-white/20 bg-white/5 px-4 py-3.5 font-semibold"
              >
                Retake 🔁
              </motion.button>
            )}
            <motion.button
              type="button"
              whileTap={{ scale: 0.95 }}
              onClick={onCopy}
              className={`${isLow ? 'col-span-2' : ''} cursor-pointer rounded-full border border-white/20 bg-white/5 px-4 py-3.5 font-semibold`}
            >
              Copy link 🔗
            </motion.button>
          </div>
        </motion.div>
      )}

      {toast && (
        <div role="status" className="fixed bottom-6 left-1/2 -translate-x-1/2 rounded-full bg-white px-5 py-2.5 font-semibold text-ink shadow-xl">
          {toast}
        </div>
      )}

      {/* Off-screen share card source */}
      <div aria-hidden style={{ position: 'fixed', left: -10000, top: 0, pointerEvents: 'none' }}>
        <ShareCard ref={cardRef} result={result} />
      </div>
    </motion.main>
  )
}
