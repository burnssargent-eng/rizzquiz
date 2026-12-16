import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig, type Plugin } from 'vite'

// GitHub Pages serves from /<repo>/; the deploy workflow sets BASE_PATH. Local dev stays at /.
const base = process.env.BASE_PATH ?? '/'

/** Absolute site URL, needed for link-preview tags. Set by the deploy workflow. */
const siteUrl = (process.env.VITE_SITE_URL ?? 'http://localhost:5173/').replace(/\/?$/, '/')

/** Cloudflare Web Analytics token (public, it ends up in the page). No token, no analytics. */
const analyticsToken = process.env.CF_ANALYTICS_TOKEN?.trim()

function htmlMeta(): Plugin {
  return {
    name: 'rizzquiz-html-meta',
    transformIndexHtml(html) {
      const analytics = analyticsToken
        ? `<script type="module" src="https://static.cloudflareinsights.com/beacon.min.js" data-cf-beacon='{"token": "${analyticsToken}"}'></script>`
        : ''
      return html.replaceAll('__SITE_URL__', siteUrl).replace('<!-- analytics -->', analytics)
    },
  }
}

export default defineConfig({
  base,
  plugins: [react(), tailwindcss(), htmlMeta()],
})
