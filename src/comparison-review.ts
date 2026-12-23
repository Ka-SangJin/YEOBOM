// Explain why the existing comparison cannot establish a price difference.
type ReceiptNumbers = {
  quantity: number | null
  unitPrice: number | null
  lineTotal: number | null
}

export function receiptArithmeticConflict(item: ReceiptNumbers) {
  const { quantity, unitPrice, lineTotal } = item
  if (
    quantity === null ||
    quantity <= 0 ||
    !Number.isFinite(quantity) ||
    unitPrice === null ||
    !Number.isFinite(unitPrice) ||
    lineTotal === null ||
    !Number.isFinite(lineTotal)
  )
    return null

  // Match comparePrices' per-unit tolerance. Never silently correct a price.
  if (Math.abs(unitPrice - lineTotal / quantity) <= 0.01) return null
  return { quantity, unitPrice, expected: quantity * unitPrice, printed: lineTotal }
}

type Unit = { kind: 'weight' | 'count' | 'size'; value: string; base: string }

function normalizeBase(name: string) {
  return name.normalize('NFKC').toLowerCase().replace(/\s+/g, '').replace(/모듬/g, '모둠')
}

// Only explicit trailing serving descriptors are used. An item with no
// stated unit is not assumed to have a different serving size.
export function explicitServingUnit(name: string): Unit | null {
  const source = name.normalize('NFKC').trim()
  const match = source.match(
    /(?:\(\s*(\d+(?:\.\d+)?\s*(?:kg|g|그램|인분|줄|개))\s*\)|\s*(\d+(?:\.\d+)?\s*(?:kg|g|그램|인분|줄|개)))$/i,
  )
  if (match && match.index !== undefined) {
    const token = (match[1] ?? match[2]).match(/^(\d+(?:\.\d+)?)\s*(kg|g|그램|인분|줄|개)$/i)
    const base = normalizeBase(source.slice(0, match.index))
    if (!token || !base) return null
    const n = Number(token[1])
    const unit = token[2].toLowerCase()
    if (!Number.isFinite(n) || n <= 0) return null
    if (unit === 'kg' || unit === 'g' || unit === '그램') {
      return { kind: 'weight', value: String(n * (unit === 'kg' ? 1000 : 1)), base }
    }
    return { kind: 'count', value: `${n}:${unit}`, base }
  }

  // Korean 소/중/대 require whitespace or parentheses to avoid 순대 etc.
  const size = source.match(/(?:\(\s*(소|중|대)\s*\)|\s+(소|중|대)|\s+\b(small|medium|large))$/i)
  if (!size || size.index === undefined) return null
  const base = normalizeBase(source.slice(0, size.index))
  const raw = (size[1] ?? size[2] ?? size[3]).toLowerCase()
  const value = ({ 소: 'small', 중: 'medium', 대: 'large' } as Record<string, string>)[raw] ?? raw
  return base ? { kind: 'size', value, base } : null
}

export function explicitServingConflict(a: string, b: string): boolean {
  const left = explicitServingUnit(a)
  const right = explicitServingUnit(b)
  if (!left || !right) return false
  // Different explicit units for the same type of serving descriptor are
  // not interchangeable; do not block on unspecified or unlike descriptors.
  return left.kind === right.kind && left.value !== right.value
}

export function findNamedUnitMismatch<T extends { name: string }>(
  receiptName: string,
  menus: readonly T[],
): T | null {
  const left = explicitServingUnit(receiptName)
  if (!left) return null
  return (
    menus.find((menu) => {
      const right = explicitServingUnit(menu.name)
      return right?.base === left.base && explicitServingConflict(receiptName, menu.name)
    }) ?? null
  )
}

export function weightPriceReference(
  receiptName: string,
  receiptPrice: number | null,
  menus: readonly { name: string; unitPrice: number | null }[],
  menuCurrency: string | null,
  receiptCurrency: string | null,
) {
  if (
    !menuCurrency ||
    menuCurrency !== receiptCurrency ||
    receiptPrice === null ||
    !Number.isFinite(receiptPrice) ||
    receiptPrice < 0
  )
    return null

  const left = explicitServingUnit(receiptName)

  if (!left || left.kind !== 'weight') return null

  const candidates = menus.filter((menu) => {
    const right = explicitServingUnit(menu.name)

    return right?.kind === 'weight' && right.base === left.base
  })

  // 비교 후보가 여러 개라면 임의로 선택하지 않음
  if (candidates.length !== 1) return null

  const menu = candidates[0]
  const right = explicitServingUnit(menu.name)

  if (
    !right ||
    right.value === left.value ||
    menu.unitPrice === null ||
    !Number.isFinite(menu.unitPrice) ||
    menu.unitPrice <= 0
  )
    return null

  const menuGrams = Number(right.value)
  const receiptGrams = Number(left.value)

  if (
    !Number.isFinite(menuGrams) ||
    !Number.isFinite(receiptGrams) ||
    menuGrams <= 0 ||
    receiptGrams <= 0
  )
    return null

  const menuPer100g = (menu.unitPrice / menuGrams) * 100
  const receiptPer100g = (receiptPrice / receiptGrams) * 100
  const difference = receiptPer100g - menuPer100g
  const percent = (difference / menuPer100g) * 100

  if (![menuPer100g, receiptPer100g, difference, percent].every(Number.isFinite)) return null

  return {
    menuPer100g,
    receiptPer100g,
    difference,
    percent,
  }
}

export function automaticAliasIndex(
  receiptName: string,
  menus: readonly { name: string }[],
): number | null {
  function canonical(name: string) {
    const key = normalizeBase(name)

    const aliases: Record<string, string> = {
      짜장면: '자장면',
      모둠해물전: '해물모둠전',
      tteokbokki: '떡볶이',
      'tteok-bokki': '떡볶이',
      gimbap: '김밥',
      kimbap: '김밥',
      bibimbap: '비빔밥',
    }

    return aliases[key] ?? key
  }

  const candidates = menus
    .map((menu, index) => ({ menu, index }))
    .filter(
      ({ menu }) =>
        canonical(menu.name) === canonical(receiptName) &&
        !explicitServingConflict(receiptName, menu.name),
    )

  return candidates.length === 1 ? candidates[0].index : null
}
