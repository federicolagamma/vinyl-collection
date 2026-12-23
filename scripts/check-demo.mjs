// Checks a demo build (dist/) for anything that could reach an outside service
// or leak a key. Run after `npm run build:demo`; exits 1 on any finding.
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { extname, join, relative } from 'node:path'

const root = process.argv[2] ?? 'dist'
const TEXT = new Set(['.js', '.css', '.html', '.json', '.webmanifest', '.svg', '.txt', '.map'])

/** Must never appear in the demo bundle. */
const FORBIDDEN = [
  ['Discogs domains', /discogs\.com/i],
  ['Supabase', /supabase/i],
  ['Google Fonts', /fonts\.(googleapis|gstatic)\.com/i],
  ['JWT (eyJ…)', /eyJ[A-Za-z0-9_-]{10,}/],
  ['secret key prefix sk_', /\bsk_[A-Za-z0-9]/],
  ['Supabase keys sb_', /\bsb_(publishable|secret)_/],
  ['token env names', /VITE_SUPABASE_(URL|ANON_KEY)|SUPABASE_(URL|ANON_KEY|SERVICE_ROLE)/],
  ['auth header', /Authorization|Discogs token=/],
  ['service worker', /serviceWorker/],
]

/** URLs that are only identifiers or documentation links inside libraries, never requested. */
const HARMLESS_URL = [
  /^http:\/\/www\.w3\.org\//, // XML/SVG/MathML namespaces
  /^https:\/\/react\.dev\/errors\//, // React's minified error messages
  /^https:\/\/reactrouter\.com\//, // React Router warnings
  /^https:\/\/tailwindcss\.com/, // licence banner in the CSS
  /^http:\/\/localhost/, // URL parsing base in React Router
  /^https:\/\/tinyurl\.com\/y2uuvskb$/, // Dexie: link in an error message
  /^http:\/\/bit\.ly\/2kdckMn$/, // Dexie: link in an error message
  /^https:\/\/\$\{/, // `https://${…}`: turns a shop link the user typed into a clickable link (lib/wish.ts, lib/format.ts)
]

/** Ways a page can talk to the network, and where each allowed use comes from. */
const NETWORK = [/\bfetch\(/, /XMLHttpRequest/, /WebSocket/, /sendBeacon/, /EventSource/, /importScripts/]
const ALLOWED_NETWORK = [/fetch\(\w+\.href,\w+\)/] // Vite's modulepreload polyfill: same-origin <link> hrefs

const files = (dir) => readdirSync(dir).flatMap((f) => (statSync(join(dir, f)).isDirectory() ? files(join(dir, f)) : [join(dir, f)]))

let bad = 0
const urls = new Map()
for (const file of files(root)) {
  const name = relative(root, file)
  if (!TEXT.has(extname(file))) continue
  const s = readFileSync(file, 'utf8')
  for (const [label, re] of FORBIDDEN) {
    const m = s.match(re)
    if (m) {
      bad++
      console.log(`✗ ${label} in ${name}: …${s.slice(Math.max(0, m.index - 40), m.index + 40)}…`)
    }
  }
  for (const m of s.matchAll(/https?:\/\/[^\s"'`)<>\\]+/g)) urls.set(m[0], name)
  for (const re of NETWORK)
    for (const m of s.matchAll(new RegExp(re, 'g'))) {
      const ctx = s.slice(Math.max(0, m.index - 30), m.index + 30)
      if (ALLOWED_NETWORK.some((a) => a.test(ctx))) continue
      bad++
      console.log(`✗ network call ${re} in ${name}: …${ctx}…`)
    }
}

for (const [url, file] of urls) {
  if (HARMLESS_URL.some((re) => re.test(url))) continue
  bad++
  console.log(`✗ unexpected URL in ${file}: ${url}`)
}

console.log(`\nURLs in the bundle (${urls.size}), none requested by the app:`)
for (const url of [...urls.keys()].sort()) console.log(`  ${url}`)
if (bad) {
  console.log(`\n${bad} problem(s) found.`)
  process.exit(1)
}
console.log('\n✓ No external domains, keys, token names or network calls in the demo build.')
