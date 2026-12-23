export type ReportTone = 'higher' | 'review' | 'other'

export type ReportRow = {
  name: string
  menuName: string | null
  status: string
  tone: ReportTone
  quantity: string
  menuPrice: string
  receiptPrice: string
  difference: string | null
  reason: string | null
}

export type ComparisonReport = {
  locale: string
  title: string
  summary: string
  total: { label: string; value: string }
  stats: { label: string; value: number; tone: ReportTone }[]
  extra: { label: string; value: string } | null
  rows: ReportRow[]
  labels: {
    date: string
    menu: string
    menuPrice: string
    receiptPrice: string
    quantity: string
    difference: string
    items: string
    korean: string
  }
  advice: { korean: string; translation: string | null } | null
  note: string
  scope: string
}

export type ReportAdvice = {
  key: string
  koreanMessage: string
  messageTranslation: string
}

export type AdviceItem =
  | {
      kind: 'higher'
      name: string
      menuName: string
      menuPrice: number
      receiptPrice: number
      quantity: number | null
    }
  | {
      kind: 'arithmetic'
      name: string
      quantity: number
      unitPrice: number
      expectedTotal: number
      printedTotal: number
    }
  | {
      kind: 'weight'
      name: string
      menuName: string
      menuPer100g: number | null
      receiptPer100g: number | null
    }

export function adviceRequestKey(currency: string | null, items: AdviceItem[], locale: string) {
  const base = locale.split('-')[0]
  const language = ['ko', 'en', 'ja', 'zh'].includes(base) ? base : 'en'
  return JSON.stringify({ currency, items, language })
}
