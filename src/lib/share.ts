import { toPng } from 'html-to-image'

/** Public URL shown on the card and copied by "Copy Link". Override with VITE_SITE_URL at build time. */
export const SITE_URL: string =
  (import.meta.env.VITE_SITE_URL as string | undefined) ??
  (typeof window !== 'undefined' ? window.location.origin + import.meta.env.BASE_URL : 'https://rizzquiz.app')

export const prettyUrl = (u: string) => u.replace(/^https?:\/\//, '').replace(/\/$/, '')

export async function renderCard(node: HTMLElement): Promise<File> {
  // Fonts must be ready or the card falls back to system fonts.
  await document.fonts?.ready
  const dataUrl = await toPng(node, { pixelRatio: 2, cacheBust: true })
  const blob = await (await fetch(dataUrl)).blob()
  return new File([blob], 'my-rizz-score.png', { type: 'image/png' })
}

const isTouchDevice = () => window.matchMedia?.('(pointer: coarse)').matches ?? false

/** Native share sheet on phones; download on desktop. Returns what happened. */
export async function shareFile(file: File, text: string): Promise<'shared' | 'downloaded' | 'cancelled'> {
  if (isTouchDevice() && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], text, title: 'My Rizz Score' })
      return 'shared'
    } catch (e) {
      if ((e as Error).name === 'AbortError') return 'cancelled'
      // fall through to download
    }
  }
  const url = URL.createObjectURL(file)
  const a = document.createElement('a')
  a.href = url
  a.download = file.name
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
  return 'downloaded'
}

export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    const ta = document.createElement('textarea')
    ta.value = text
    ta.style.position = 'fixed'
    ta.style.opacity = '0'
    document.body.appendChild(ta)
    ta.select()
    const ok = document.execCommand('copy')
    ta.remove()
    return ok
  }
}
