import { forwardRef } from 'react'
import type { QuizResult } from '../quiz/types'
import { SITE_URL, prettyUrl } from '../lib/share'

/**
 * The PNG share card. Rendered off-screen at 540×675 (4:5) and exported at 2×.
 * Uses inline styles only so html-to-image reproduces it exactly.
 */
export const ShareCard = forwardRef<HTMLDivElement, { result: QuizResult }>(({ result }, ref) => {
  const { score, tier } = result
  return (
    <div
      ref={ref}
      style={{
        width: 540,
        height: 675,
        position: 'relative',
        overflow: 'hidden',
        background: `radial-gradient(420px 420px at 50% 42%, ${tier.color}40, transparent 70%), #0c0614`,
        color: '#fff',
        fontFamily: "'Inter Variable', system-ui, sans-serif",
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '44px 36px 36px',
        boxSizing: 'border-box',
        borderRadius: 0,
      }}
    >
      {['💖 12% 14%', '✨ 84% 12%', '💋 10% 70%', '🌹 88% 66%', '💬 80% 88%', '😉 16% 90%'].map((s) => {
        const [e, left, top] = s.split(' ')
        return (
          <span key={s} style={{ position: 'absolute', left, top, fontSize: 30, opacity: 0.22 }}>
            {e}
          </span>
        )
      })}

      <div style={{ fontFamily: "'Bricolage Grotesque Variable', sans-serif", fontWeight: 800, fontSize: 34, letterSpacing: -1 }}>
        Rizz<span style={{ color: '#ff2d95' }}>Quiz</span>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
        <div style={{ fontSize: 18, textTransform: 'uppercase', letterSpacing: 4, opacity: 0.7 }}>My Rizz Score</div>
        <div
          style={{
            fontFamily: "'Bricolage Grotesque Variable', sans-serif",
            fontWeight: 800,
            fontSize: 210,
            lineHeight: 1,
            color: tier.color,
            textShadow: `0 0 60px ${tier.color}88`,
            marginTop: 6,
          }}
        >
          {score}
        </div>
        <div
          style={{
            marginTop: 18,
            padding: '10px 22px',
            borderRadius: 999,
            background: tier.color,
            color: '#0c0614',
            fontFamily: "'Bricolage Grotesque Variable', sans-serif",
            fontWeight: 800,
            fontSize: 26,
            textAlign: 'center',
            maxWidth: 440,
          }}
        >
          {tier.label}
        </div>
      </div>

      <div style={{ textAlign: 'center' }}>
        <div style={{ fontSize: 20, fontWeight: 600 }}>Think you can beat it?</div>
        <div style={{ fontSize: 18, opacity: 0.7, marginTop: 4 }}>{prettyUrl(SITE_URL)}</div>
      </div>
    </div>
  )
})
ShareCard.displayName = 'ShareCard'
