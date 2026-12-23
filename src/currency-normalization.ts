// Normalize explicitly recognizable currency labels. Do not infer KRW from
// the interface language or a missing/ambiguous currency symbol.
export function normalizeCurrency(value: string | null | undefined): string | null {
  if (!value) return null
  const text = value.normalize('NFKC').trim()
  const compact = text.toLowerCase().replace(/[\s()._-]/g, '')
  const krwAliases = new Set([
    'krw',
    '원',
    '₩',
    '원화',
    '한화',
    '한국원',
    '대한민국원',
    'koreanwon',
    'southkoreanwon',
    'krw원',
    '원krw',
    'krw₩',
    '₩krw',
  ])
  if (krwAliases.has(compact)) return 'KRW'
  return /^[A-Za-z]{3}$/.test(text) ? text.toUpperCase() : null
}
