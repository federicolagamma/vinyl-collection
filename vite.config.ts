import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig, type Plugin } from 'vite'

/*
 * Demo build (VITE_DEMO=true): a static copy for GitHub Pages with sample data,
 * no account, no Supabase and no Discogs calls. BASE_PATH is the folder the
 * site is served from, e.g. /vinyl-collection/.
 */
const demo = process.env.VITE_DEMO === 'true'
const base = demo ? process.env.BASE_PATH || '/' : '/'

/** In the demo, nothing is loaded from other sites and paths follow the base. */
function demoHtml(): Plugin {
  return {
    name: 'demo-html',
    transformIndexHtml(html) {
      return html
        .replace(/\s*<link rel="preconnect"[^>]*>/g, '')
        .replace(/\s*<link href="https:\/\/fonts\.googleapis\.com[^>]*>/g, '')
        .replace(/\s*<link rel="manifest"[^>]*>/g, '')
        .replace('<meta name="robots" content="noindex, nofollow" />', '<meta name="robots" content="noindex, nofollow" />\n    <meta name="description" content="Vinyl Collection demo: sample data, stored only in your browser." />')
        .replace('<title>Vinyl Collection</title>', '<title>Vinyl Collection · Demo</title>')
    },
  }
}

export default defineConfig({
  base,
  plugins: [react(), tailwindcss(), ...(demo ? [demoHtml()] : [])],
  define: {
    __DEMO__: JSON.stringify(demo),
    // A demo build never carries the Supabase project, even if a local .env has one.
    ...(demo ? { 'import.meta.env.VITE_SUPABASE_URL': 'undefined', 'import.meta.env.VITE_SUPABASE_ANON_KEY': 'undefined' } : {}),
  },
  // Reachable from the phone on the same Wi-Fi
  server: { host: true, port: 5287 },
  preview: { host: true, port: 5287 },
})
