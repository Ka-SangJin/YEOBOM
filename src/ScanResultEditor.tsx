import { useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Check, ChevronDown, Pencil, Plus, RotateCcw, Trash2, X } from 'lucide-react'
import { translatedItemName, type ScanItem, type ScanResult } from './comparison'
import './scan-editor-i18n'
import './ScanResultEditor.css'

type Props = { result: ScanResult; onSave: (result: ScanResult) => void }
type Row = {
  id: number
  source: ScanItem | null
  name: string
  quantity: string
  unitPrice: string
  lineTotal: string
}
type Field = 'name' | 'quantity' | 'unitPrice' | 'lineTotal'
type Draft = {
  documentType: ScanResult['documentType']
  currency: string
  total: string
  rows: Row[]
}

const toText = (value: number | null) => (value === null ? '' : String(value))

function parseNumber(value: string): number | null | undefined {
  const normalized = value.trim().normalize('NFKC').replace(/,/g, '')
  if (!value.trim()) return null
  if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(normalized)) return undefined
  const number = Number(normalized)
  return Number.isFinite(number) ? number : undefined
}

function makeRows(items: ScanItem[]): Row[] {
  return items.map((item, id) => ({
    id,
    source: item,
    name: item.name,
    quantity: toText(item.quantity),
    unitPrice: toText(item.unitPrice),
    lineTotal: toText(item.lineTotal),
  }))
}

export default function ScanResultEditor({ result, onSave }: Props) {
  const { t, i18n } = useTranslation()
  const [original] = useState(result)
  const [draft, setDraft] = useState<Draft | null>(null)
  const [expanded, setExpanded] = useState(false)
  const [error, setError] = useState(false)
  const nextId = useRef(result.items.length)
  const editing = draft !== null
  const changed =
    original.documentType !== result.documentType ||
    original.currency !== result.currency ||
    original.total !== result.total ||
    original.items.length !== result.items.length ||
    original.items.some((item, index) => {
      const current = result.items[index]
      return (
        !current ||
        item.name !== current.name ||
        item.quantity !== current.quantity ||
        item.unitPrice !== current.unitPrice ||
        item.lineTotal !== current.lineTotal
      )
    })
  const rows = draft?.rows ?? makeRows(result.items)
  const showReceiptFields = (draft?.documentType ?? result.documentType) !== 'menu'
  const currency = draft?.currency ?? result.currency ?? ''

  function money(value: number) {
    if (result.currency) {
      try {
        return new Intl.NumberFormat(i18n.language, {
          style: 'currency',
          currency: result.currency,
        }).format(value)
      } catch {
        return value.toLocaleString(i18n.language) + ' ' + result.currency
      }
    }
    return value.toLocaleString(i18n.language)
  }

  function startEditing() {
    nextId.current = result.items.length
    setDraft({
      documentType: result.documentType,
      currency: result.currency ?? '',
      total: toText(result.total),
      rows: makeRows(result.items),
    })
    setExpanded(true)
    setError(false)
  }

  function updateDraft(patch: Partial<Draft>) {
    setDraft((previous) => (previous ? { ...previous, ...patch } : previous))
    setError(false)
  }

  function updateRow(id: number, field: Field, value: string) {
    setDraft((previous) =>
      previous
        ? {
            ...previous,
            rows: previous.rows.map((row) => (row.id === id ? { ...row, [field]: value } : row)),
          }
        : previous,
    )
    setError(false)
  }

  function addRow() {
    if (!draft || draft.rows.length >= 60) return
    updateDraft({
      rows: [
        ...draft.rows,
        {
          id: nextId.current++,
          source: null,
          name: '',
          quantity: '',
          unitPrice: '',
          lineTotal: '',
        },
      ],
    })
  }

  function save() {
    if (!draft) return
    const currencyCode = draft.currency.trim().toUpperCase()
    const total = showReceiptFields ? parseNumber(draft.total) : null
    if (
      (currencyCode && !/^[A-Z]{3}$/.test(currencyCode)) ||
      total === undefined ||
      draft.rows.length > 60
    ) {
      setError(true)
      return
    }
    const items: ScanItem[] = []
    for (const row of draft.rows) {
      const name = row.name.trim()
      const quantity = showReceiptFields ? parseNumber(row.quantity) : null
      const unitPrice = parseNumber(row.unitPrice)
      const lineTotal = showReceiptFields ? parseNumber(row.lineTotal) : null
      if (
        !name ||
        name.length > 200 ||
        quantity === undefined ||
        unitPrice === undefined ||
        lineTotal === undefined
      ) {
        setError(true)
        return
      }
      const item: ScanItem = { name, quantity, unitPrice, lineTotal }
      if (row.source && row.source.name.trim() === name && row.source.translations) {
        item.translations = row.source.translations
      }
      items.push(item)
    }
    onSave({ documentType: draft.documentType, currency: currencyCode || null, items, total })
    setDraft(null)
    setError(false)
  }

  const warnings = rows.map((row) => {
    const quantity = parseNumber(row.quantity)
    const unitPrice = parseNumber(row.unitPrice)
    const lineTotal = parseNumber(row.lineTotal)
    return (
      showReceiptFields &&
      typeof quantity === 'number' &&
      typeof unitPrice === 'number' &&
      typeof lineTotal === 'number' &&
      Math.abs(quantity * unitPrice - lineTotal) > 0.01
    )
  })

  return (
    <div className={`scan-editor inline-scan-editor ${editing ? 'is-editing' : ''}`}>
      {(editing ? showReceiptFields : result.total !== null) && (
        <div className="compact-scan-total">
          <span>{t('total')}</span>
          {draft ? (
            <input
              className="inline-number"
              aria-label={t('total')}
              type="text"
              inputMode="decimal"
              value={draft.total}
              onChange={(event) => updateDraft({ total: event.target.value })}
            />
          ) : (
            result.total !== null && <strong>{money(result.total)}</strong>
          )}
        </div>
      )}

      {changed && !editing && <span className="scan-editor-modified">{t('editChanged')}</span>}
      <div className="scan-editor-actions">
        {editing ? (
          <>
            <button
              type="button"
              className="scan-editor-secondary"
              onClick={() => {
                setDraft(null)
                setError(false)
              }}
            >
              <X size={16} />
              {t('editCancel')}
            </button>
            <button type="button" className="scan-editor-primary" onClick={save}>
              <Check size={16} />
              {t('editSave')}
            </button>
          </>
        ) : (
          <>
            <button type="button" className="scan-editor-secondary" onClick={startEditing}>
              <Pencil size={16} />
              {t('editScan')}
            </button>
            {changed && (
              <button
                type="button"
                className="scan-editor-secondary"
                onClick={() => onSave(original)}
              >
                <RotateCcw size={16} />
                {t('editRestore')}
              </button>
            )}
          </>
        )}
      </div>

      {editing && <p className="scan-editor-hint">{t('editHint')}</p>}
      {error && (
        <div className="error-message" role="alert">
          {t('editInvalid')}
        </div>
      )}

      {!editing && rows.length === 0 ? (
        <p>{t('noItems')}</p>
      ) : (
        <div className="compact-scan-details">
          <button
            type="button"
            className="inline-scan-toggle"
            aria-expanded={editing || expanded}
            disabled={editing}
            onClick={() => setExpanded((value) => !value)}
          >
            {t('compactViewScan')}
            <ChevronDown size={16} className={editing || expanded ? 'inline-chevron-open' : ''} />
          </button>

          {(editing || expanded) && (
            <div className="analysis-result">
              {rows.map((row, index) => {
                const displayName = row.source
                  ? translatedItemName(row.source, i18n.language)
                  : row.name
                const fields: Array<'quantity' | 'unitPrice' | 'lineTotal'> =
                  editing && !showReceiptFields
                    ? ['unitPrice']
                    : ['quantity', 'unitPrice', 'lineTotal']
                return (
                  <div className="result-item" key={row.id}>
                    {editing ? (
                      <div className="inline-name-row">
                        <input
                          className="inline-name"
                          type="text"
                          aria-label={t('editOriginalName') + ' ' + (index + 1)}
                          placeholder={t('editItem', { n: index + 1 })}
                          value={row.name}
                          maxLength={200}
                          onChange={(event) => updateRow(row.id, 'name', event.target.value)}
                        />
                        <button
                          type="button"
                          className="scan-editor-icon-button"
                          aria-label={t('editDeleteItem') + ' ' + (index + 1)}
                          onClick={() =>
                            draft &&
                            updateDraft({ rows: draft.rows.filter((item) => item.id !== row.id) })
                          }
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    ) : (
                      <div className="item-display-name">
                        <strong>{displayName}</strong>
                        {displayName !== row.name && <small>{row.name}</small>}
                      </div>
                    )}
                    {fields.map((field) => {
                      const value = parseNumber(row[field])
                      if (!editing && typeof value !== 'number') return null
                      return (
                        <div className="inline-value-row" key={field}>
                          <span>{t(field)}</span>
                          {editing ? (
                            <input
                              className="inline-number"
                              type="text"
                              inputMode="decimal"
                              aria-label={row.name + ' ' + t(field)}
                              value={row[field]}
                              onChange={(event) => updateRow(row.id, field, event.target.value)}
                            />
                          ) : (
                            typeof value === 'number' && (
                              <strong>{field === 'quantity' ? value : money(value)}</strong>
                            )
                          )}
                        </div>
                      )
                    })}
                    {editing && warnings[index] && (
                      <p className="scan-editor-warning">{t('editLineWarning')}</p>
                    )}
                  </div>
                )
              })}
              {editing && (
                <button
                  type="button"
                  className="scan-editor-add"
                  onClick={addRow}
                  disabled={rows.length >= 60}
                >
                  <Plus size={16} />
                  {t('editAddItem')}
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {draft && (
        <details className="inline-document-settings">
          <summary>
            {t('editDocumentType')} · {t('editCurrency')} ({currency || '—'})
          </summary>
          <label>
            <span>{t('editDocumentType')}</span>
            <select
              value={draft.documentType}
              onChange={(event) =>
                updateDraft({ documentType: event.target.value as ScanResult['documentType'] })
              }
            >
              <option value="menu">{t('menu')}</option>
              <option value="receipt">{t('receipt')}</option>
              <option value="unknown">{t('editUnknown')}</option>
            </select>
          </label>
          <label>
            <span>{t('editCurrency')}</span>
            <input
              type="text"
              maxLength={3}
              placeholder="KRW"
              autoCapitalize="characters"
              value={draft.currency}
              onChange={(event) => updateDraft({ currency: event.target.value.toUpperCase() })}
            />
          </label>
        </details>
      )}
    </div>
  )
}
