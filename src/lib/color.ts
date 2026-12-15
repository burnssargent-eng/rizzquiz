import { TIERS } from '../quiz/config'

const hex = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16))

/** How many points before each tier threshold the color starts blending. */
const BLEND = 5

/**
 * Color for a live score while it counts up. Holds each tier's color, then
 * blends into the next tier over the last few points before its threshold,
 * so it lands exactly on the new color as it crosses.
 */
export function liveColor(score: number): string {
  const stops: [number, string][] = []
  TIERS.forEach((t, i) => {
    stops.push([i === 0 ? 0 : t.min, t.color])
    const next = TIERS[i + 1]
    stops.push([next ? next.min - BLEND : 100, t.color])
  })
  for (let i = 0; i < stops.length - 1; i++) {
    const [s0, c0] = stops[i]
    const [s1, c1] = stops[i + 1]
    if (score >= s0 && score <= s1) {
      const f = s1 === s0 ? 0 : (score - s0) / (s1 - s0)
      const [a, b] = [hex(c0), hex(c1)]
      const mix = a.map((v, k) => Math.round(v + (b[k] - v) * f))
      return `rgb(${mix.join(',')})`
    }
  }
  return TIERS[TIERS.length - 1].color
}
