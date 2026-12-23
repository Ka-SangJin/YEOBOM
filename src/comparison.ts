export type ItemTranslations = {
  ko: string | null
  en: string | null
  ja: string | null
  zh: string | null
}

export type ScanItem = {
  name: string
  translations?: ItemTranslations
  quantity: number | null
  unitPrice: number | null
  lineTotal: number | null
}

export type ScanResult = {
  documentType: 'menu' | 'receipt' | 'unknown'
  currency: string | null
  items: ScanItem[]
  total: number | null
}

export type ComparisonResult = {
  name: string
  menuName: string | null
  menuPrice: number | null
  receiptPrice: number | null
  difference: number | null
  status: 'match' | 'higher' | 'lower' | 'unknown'
}

function normalizeName(name: string): string {
  return name
    .normalize('NFKC')
    .toLowerCase()
    .replace(/\s+/g, '')
}

export function exactMenuIndex(
  menu: ScanResult,
  receiptItem: ScanItem
): number | null {
  const name = normalizeName(receiptItem.name)

  if (!name) return null

  const candidates = menu.items
    .map((item, index) => ({
      item,
      index,
    }))
    .filter(({ item }) =>
      normalizeName(item.name) === name
    )

  return candidates.length === 1
    ? candidates[0].index
    : null
}

function getReceiptPrice(item: ScanItem): number | null {
  const calculatedPrice =
    item.quantity !== null &&
    item.quantity > 0 &&
    item.lineTotal !== null
      ? item.lineTotal / item.quantity
      : null

  if (item.unitPrice !== null) {
    if (
      calculatedPrice !== null &&
      Math.abs(item.unitPrice - calculatedPrice) > 0.01
    ) {
      return null
    }

    return item.unitPrice
  }

  return calculatedPrice
}

export function comparePrices(
  menu: ScanResult,
  receipt: ScanResult,
  choices: Record<number, number | null> = {}
): ComparisonResult[] {
  return receipt.items.map((receiptItem, index) => {
    const menuIndex =
      index in choices
        ? choices[index]
        : exactMenuIndex(menu, receiptItem)

    const menuItem =
      menuIndex !== null
        ? menu.items[menuIndex]
        : null

    const menuPrice = menuItem?.unitPrice ?? null
    const receiptPrice = getReceiptPrice(receiptItem)

    const base = {
      name: receiptItem.name,
      menuName: menuItem?.name ?? null,
      menuPrice,
      receiptPrice,
    }

    if (
      menuPrice === null ||
      receiptPrice === null ||
      !menu.currency ||
      menu.currency !== receipt.currency
    ) {
      return {
        ...base,
        difference: null,
        status: 'unknown',
      }
    }

    const difference = receiptPrice - menuPrice

    return {
      ...base,
      difference,
      status:
        Math.abs(difference) < 0.01
          ? 'match'
          : difference > 0
            ? 'higher'
            : 'lower',
    }
  })
}

export function translatedItemName(
  item: Pick<ScanItem, 'name' | 'translations'>,
  language: string
): string {
  const code = language
    .toLowerCase()
    .split('-')[0]

  if (
    code !== 'ko' &&
    code !== 'en' &&
    code !== 'ja' &&
    code !== 'zh'
  ) {
    return item.name
  }

  return item.translations?.[code]?.trim()
    || item.name
}