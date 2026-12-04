// Regenerates public/Shubash-Ravichandran-Resume.pdf from scripts/resume.html
// using a locally installed Chrome/Chromium in headless mode.
// Usage: npm run resume   (set CHROME_PATH if Chrome lives somewhere unusual)
import { execFileSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { dirname, resolve } from 'node:path'

const here = dirname(fileURLToPath(import.meta.url))
const input = resolve(here, 'resume.html')
const output = resolve(here, '../public/Shubash-Ravichandran-Resume.pdf')

const candidates = [
  process.env.CHROME_PATH,
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/Applications/Chromium.app/Contents/MacOS/Chromium',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
  '/usr/bin/chromium-browser',
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
].filter(Boolean)

const chrome = candidates.find((p) => existsSync(p))
if (!chrome) {
  console.error('Chrome not found. Set CHROME_PATH to your Chrome/Chromium binary.')
  process.exit(1)
}

execFileSync(
  chrome,
  ['--headless=new', '--disable-gpu', '--no-pdf-header-footer', `--print-to-pdf=${output}`, pathToFileURL(input).href],
  { stdio: 'inherit' },
)
console.log(`Wrote ${output}`)
