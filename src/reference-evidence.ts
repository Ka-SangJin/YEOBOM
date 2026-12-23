// Keep the two data sources' geographic scopes independent.
export function observationRegionFor(region: string): string {
  return region === '광주' || region === '전남' ? '전남광주통합특별시' : region
}

export function observationKey(name: string): string {
  return name.normalize('NFKC').replace(/\s+/g, '').toLowerCase()
}

function canonicalName(name: string): string {
  const key = observationKey(name)
  return key === '짜장면' ? '자장면' : key
}

type ReferenceEvidence = {
  item_name: string
  region: string
  serving_unit: string
  average_price: number
  currency: string
  period_start: string
}

// Compare a trailing explicit unit only if it is identical to the
// official serving unit. Do not strip flavor, option or size names.
function matchesReferenceName(name: string, reference: ReferenceEvidence): boolean {
  const expectedName = canonicalName(reference.item_name)
  if (canonicalName(name) === expectedName) return true
  const normalized = name.normalize('NFKC').trim()
  const suffix = normalized.match(
    /(?:\(\s*(\d+(?:\.\d+)?\s*(?:kg|g|그램|인분|줄|개))\s*\)|(?:(\d+(?:\.\d+)?\s*(?:kg|g|그램|인분|줄|개))))$/i,
  )
  if (!suffix || suffix.index === undefined) return false
  const qualifier = suffix[1] ?? suffix[2]
  const base = normalized.slice(0, suffix.index).trim()
  if (!base || canonicalName(base) !== expectedName) return false

  const weight = weightsIn(qualifier)[0]
  const expectedWeight = weightsIn(reference.serving_unit)[0]
  const count = countsIn(qualifier)[0]
  const expectedCount = countsIn(reference.serving_unit)[0]

  const identical =
    (weight !== undefined &&
      expectedWeight !== undefined &&
      Math.abs(weight - expectedWeight) < 0.01) ||
    (count !== undefined &&
      expectedCount !== undefined &&
      count.unit === expectedCount.unit &&
      Math.abs(count.n - expectedCount.n) < 0.01)

  return identical && !hasExplicitUnitConflict(name, '', reference.serving_unit)
}

export function formatReferenceMoney(
  value: number | null,
  currency: string | null,
  locale: string,
): string {
  if (value === null || !Number.isFinite(value)) return '—'
  if (currency) {
    try {
      return new Intl.NumberFormat(locale, {
        style: 'currency',
        currency,
        maximumFractionDigits: 2,
      }).format(value)
    } catch {
      // Invalid or unsupported currency; preserve readable numeric value.
    }
  }
  return currency ? `${value.toLocaleString(locale)} ${currency}` : value.toLocaleString(locale)
}

export function selectOfficialReference<T extends ReferenceEvidence>(
  prices: readonly T[] | null,
  region: string,
  originalName: string,
  koreanTranslation?: string,
): { reference: T; method: 'name' | 'translation' } | null {
  if (!prices?.length) return null
  const candidates = prices.filter(
    (price) =>
      price.region === region &&
      Number.isFinite(price.average_price) &&
      price.average_price > 0 &&
      /^\d{4}-\d{2}-\d{2}$/.test(price.period_start),
  )
  const original = canonicalName(originalName)
  const translated = canonicalName(koreanTranslation ?? '')

  const exact = original
    ? candidates.filter((price) => matchesReferenceName(originalName, price))
    : []
  // A generated translation is only a candidate for a non-Korean source
  // name. Never turn a differently named Korean dish into a price match.
  const used = exact.length
    ? exact
    : !/[가-힣]/.test(originalName) && translated
      ? candidates.filter((price) => matchesReferenceName(koreanTranslation ?? '', price))
      : []
  if (!used.length) return null
  const latest = used.reduce(
    (best, next) => (next.period_start > best ? next.period_start : best),
    used[0].period_start,
  )
  const latestRows = used.filter((price) => price.period_start === latest)
  const first = latestRows[0]
  // Conflicting prices/units at the same date cannot safely be auto-selected.
  if (
    latestRows.some(
      (price) =>
        price.average_price !== first.average_price ||
        price.currency !== first.currency ||
        price.serving_unit !== first.serving_unit,
    )
  )
    return null
  return { reference: first, method: exact.length ? 'name' : 'translation' }
}

function weightsIn(name: string): number[] {
  return [...name.normalize('NFKC').matchAll(/(\d+(?:\.\d+)?)\s*(kg|g|그램)(?![a-z])/gi)].map(
    (match) => Number(match[1]) * (match[2].toLowerCase() === 'kg' ? 1000 : 1),
  )
}

function countsIn(name: string): Array<{ n: number; unit: string }> {
  return [...name.normalize('NFKC').matchAll(/(\d+(?:\.\d+)?)\s*(인분|줄|개)/g)].map((match) => ({
    n: Number(match[1]),
    unit: match[2],
  }))
}

// A checkbox can confirm an unspecified unit, but must not override
// a contradicting explicit weight/serving size in the scanned text.
export function hasExplicitUnitConflict(
  original: string,
  translation: string,
  servingUnit: string,
): boolean {
  const names = [original, translation]
  const weights = names.flatMap(weightsIn)
  const counts = names.flatMap(countsIn)
  const expectedWeight = weightsIn(servingUnit)[0]
  const expectedCount = countsIn(servingUnit)[0]

  if (weights.length && expectedCount) return true
  if (counts.length && expectedWeight !== undefined) return true
  if (
    expectedWeight !== undefined &&
    weights.some((weight) => Math.abs(weight - expectedWeight) > 0.01)
  )
    return true
  if (
    expectedCount &&
    counts.some(
      (count) => count.unit !== expectedCount.unit || Math.abs(count.n - expectedCount.n) > 0.01,
    )
  )
    return true

  // Official per-serving prices are for an ordinary serving. Explicitly
  // non-standard serving sizes need a genuinely comparable reference.
  if (
    expectedCount?.unit === '인분' &&
    names.some((name) =>
      /곱빼기|곱배기|특대|대용량|소용량|\((?:소|중|대|특)\)|\b(?:large|small|double|extra.large)\b/i.test(
        name,
      ),
    )
  )
    return true
  return false
}
