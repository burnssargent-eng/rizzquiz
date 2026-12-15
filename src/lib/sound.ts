/**
 * Tiny synthesized sound effects (no audio files). Every function is a no-op
 * unless sound is enabled, and the AudioContext is only created on first use
 * after a user gesture.
 */
let ctx: AudioContext | null = null
let enabled = false

export const setSoundEnabled = (on: boolean) => {
  enabled = on
  if (on) audio()?.resume()
}

function audio(): AudioContext | null {
  if (typeof window === 'undefined') return null
  if (!ctx) {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!AC) return null
    ctx = new AC()
  }
  return ctx
}

function tone(freq: number, start: number, dur: number, type: OscillatorType = 'sine', gain = 0.2, slideTo?: number) {
  const a = audio()
  if (!a) return
  const t0 = a.currentTime + start
  const osc = a.createOscillator()
  const g = a.createGain()
  osc.type = type
  osc.frequency.setValueAtTime(freq, t0)
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur)
  g.gain.setValueAtTime(0.0001, t0)
  g.gain.exponentialRampToValueAtTime(gain, t0 + 0.02)
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur)
  osc.connect(g).connect(a.destination)
  osc.start(t0)
  osc.stop(t0 + dur + 0.05)
}

/** Snare-ish roll that speeds up, for `seconds`. */
export function drumroll(seconds: number) {
  const a = audio()
  if (!enabled || !a) return
  const buf = a.createBuffer(1, a.sampleRate * 0.06, a.sampleRate)
  const data = buf.getChannelData(0)
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length)
  let t = 0
  let gap = 0.11
  while (t < seconds) {
    const src = a.createBufferSource()
    const g = a.createGain()
    src.buffer = buf
    g.gain.value = 0.12 + 0.18 * (t / seconds)
    src.connect(g).connect(a.destination)
    src.start(a.currentTime + t)
    t += gap
    gap = Math.max(0.04, gap * 0.97)
  }
}

export function ding() {
  if (!enabled) return
  tone(880, 0, 0.9, 'sine', 0.25)
  tone(1318.5, 0.08, 1.1, 'sine', 0.18)
  tone(1760, 0.16, 1.3, 'triangle', 0.08)
}

export function womp() {
  if (!enabled) return
  tone(392, 0, 0.45, 'sawtooth', 0.09, 370)
  tone(370, 0.5, 0.45, 'sawtooth', 0.09, 349)
  tone(349, 1.0, 1.1, 'sawtooth', 0.09, 262)
}

export function blip() {
  if (!enabled) return
  tone(660, 0, 0.08, 'square', 0.04)
}
