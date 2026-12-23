type PriceItem = {
  unitPrice: number | null
  quantity: number | null
  lineTotal: number | null
}

// Compare against regional per-serving prices only with a known unit price.
// Never assume that an unknown purchased quantity equals one.
export function referenceUnitPrice(item: PriceItem, receipt: boolean): number | null {
  if (item.unitPrice !== null && (!Number.isFinite(item.unitPrice) || item.unitPrice < 0))
    return null
  const unit =
    item.unitPrice !== null && Number.isFinite(item.unitPrice) && item.unitPrice >= 0
      ? item.unitPrice
      : null
  if (!receipt) return unit
  const calculated =
    item.quantity !== null &&
    Number.isFinite(item.quantity) &&
    item.quantity > 0 &&
    item.lineTotal !== null &&
    Number.isFinite(item.lineTotal) &&
    item.lineTotal >= 0
      ? item.lineTotal / item.quantity
      : null
  if (unit !== null && calculated !== null && Math.abs(unit - calculated) > 0.01) return null
  return unit ?? (calculated !== null && Number.isFinite(calculated) ? calculated : null)
}

// Skip explicitly named fees when looking up food prices; retain unfamiliar
// names rather than guessing whether they are a food item.
export function isExplicitFee(name: string): boolean {
  const key = name.normalize('NFKC').trim().toLowerCase().replace(/\s+/g, '')
  return [
    '포장비',
    '포장요금',
    '포장용기비',
    '봉투값',
    '봉투비',
    '배달비',
    '배송비',
    '서비스료',
    '서비스요금',
    '부가세',
    '부가가치세',
    'vat',
    'tax',
    'servicetax',
    'servicecharge',
    'packagingfee',
    'bagfee',
    'deliveryfee',
  ].includes(key)
}
