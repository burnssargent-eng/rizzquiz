import { useEffect, useRef } from 'react'

/**
 * Keyboard shortcuts: digits 1..count pick an option (index 0-based).
 * `letters` maps extra keys (e.g. t/f) to indexes.
 */
export function useDigitKeys(count: number, onPick: (index: number) => void, letters: Record<string, number> = {}) {
  const pick = useRef(onPick)
  const map = useRef(letters)
  useEffect(() => {
    pick.current = onPick
    map.current = letters
  })

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return
      if ((e.target as HTMLElement)?.tagName === 'INPUT') return
      const n = Number(e.key)
      if (Number.isInteger(n) && n >= 1 && n <= count) pick.current(n - 1)
      else if (e.key.toLowerCase() in map.current) pick.current(map.current[e.key.toLowerCase()])
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [count])
}
