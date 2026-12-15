import { useMemo, type CSSProperties } from 'react'

const ITEMS = ['💖', '✨', '💋', '🌹', '💬', '😉', '📱', '💌', '💘', '😏', '🔥', '💅']

/** Deterministic pseudo-random so the layout is stable between renders. */
function rand(seed: number) {
  const x = Math.sin(seed * 9301 + 49297) * 233280
  return x - Math.floor(x)
}

export function FloatingBackground({ count = 18 }: { count?: number }) {
  const items = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => {
        const r = (k: number) => rand(i * 7 + k)
        const dur = 18 + r(1) * 22
        return {
          emoji: ITEMS[i % ITEMS.length],
          style: {
            left: `${r(2) * 96}%`,
            top: '105vh',
            fontSize: `${1.2 + r(3) * 1.8}rem`,
            opacity: 0.12 + r(4) * 0.16,
            '--dur': `${dur}s`,
            // negative delay so the screen is already populated on load
            '--delay': `${-r(5) * dur}s`,
            '--dx': `${(r(6) - 0.5) * 18}vw`,
            '--r0': `${(r(7) - 0.5) * 40}deg`,
            '--r1': `${(r(8) - 0.5) * 60}deg`,
            // where it sits when reduced motion turns the drift off
            '--static-top': `${r(9) * 92}vh`,
          } as CSSProperties,
        }
      }),
    [count],
  )

  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden select-none">
      {items.map((it, i) => (
        <span key={i} className="drift absolute will-change-transform" style={it.style}>
          {it.emoji}
        </span>
      ))}
    </div>
  )
}
