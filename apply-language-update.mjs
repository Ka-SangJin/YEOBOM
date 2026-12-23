import { readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'

const file = resolve('src/App.tsx')
let text = readFileSync(file, 'utf8')
if (text.includes('useFairPriceLanguage(i18n)')) {
  console.log('FairPrice language update is already installed.')
  process.exit(0)
}
const newline = text.includes('\r\n') ? '\r\n' : '\n'
text = text.replace(/\r\n/g, '\n')
const hook = /function App\(\)\s*\{\s*\n\s*const \{ t, i18n \} = useTranslation\(\)/
const selector =
  /aria-label="Language"\s*\n\s*value=\{i18n\.language\}\s*\n\s*onChange=\{\(event\) => void i18n\.changeLanguage\(event\.target\.value\)\}/
if (!hook.test(text) || !selector.test(text)) {
  console.error(
    'App.tsx differs from the expected version. No changes made. Please send the App() and language selector code.',
  )
  process.exit(1)
}
text = text.replace(hook, (match) => match + '\n  const language = useFairPriceLanguage(i18n)')
text = text.replace(
  selector,
  "aria-label={t('langPicker')}\n              value={language}\n              onChange={(event) => setFairPriceLanguage(i18n, event.target.value)}",
)
text =
  "import { useFairPriceLanguage, setFairPriceLanguage } from './useFairPriceLanguage'\n" + text
writeFileSync(file, text.replace(/\n/g, newline), 'utf8')
console.log('FairPrice language selector updated. Existing App.tsx layout preserved.')
