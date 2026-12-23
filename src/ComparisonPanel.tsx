import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { AlertCircle, Check, RotateCcw, ShieldCheck, Sparkles, X } from 'lucide-react'
import {
  comparePrices,
  exactMenuIndex,
  translatedItemName,
  type ScanResult,
  type ScanItem,
} from './comparison'
import PriceAdvicePanel from './PriceAdvicePanel'
import ComparisonReportExport from './ComparisonReportExport'
import {
  adviceRequestKey,
  type AdviceItem,
  type ComparisonReport,
  type ReportAdvice,
  type ReportRow,
} from './report-types'
import { isExplicitFee } from './reference-unit-price'
import './comparison-i18n'
import './ComparisonPanel.css'
import {
  receiptArithmeticConflict,
  explicitServingConflict,
  findNamedUnitMismatch,
  weightPriceReference,
  automaticAliasIndex,
} from './comparison-review'
import './review-reasons-i18n'
import './ReviewReasons.css'

type Props = {
  menu: ScanResult | null
  receipt: ScanResult | null
  demo?: boolean
}

type Candidate = {
  menuIndex: number
  name: string
  similarity: number | null
  reason?: 'normalized' | 'alias' | 'hybrid' | 'cross_script'
}

type Suggestion = {
  receiptIndex: number
  receiptName: string
  candidates: Candidate[]
  margin: number | null
  status: 'candidate' | 'review' | 'no_match' | 'fee'
}

function ReadyComparison({
  menu,
  receipt,
  demo = false,
}: {
  menu: ScanResult
  receipt: ScanResult
  demo?: boolean
}) {
  const { t, i18n } = useTranslation()
  const [suggestions, setSuggestions] = useState<Record<number, Suggestion>>({})
  const [choices, setChoices] = useState<Record<number, number | null>>({})
  const [rejected, setRejected] = useState<Record<number, number[]>>({})
  const [manualChoices, setManualChoices] = useState<Record<number, string>>({})
  const [loading, setLoading] = useState(
    () =>
      menu.items.length > 0 && receipt.items.some((item) => exactMenuIndex(menu, item) === null),
  )
  const [retry, setRetry] = useState(0)
  const [error, setError] = useState(false)
  const [reportAdvice, setReportAdvice] = useState<ReportAdvice | null>(null)
  const [manualOnly, setManualOnly] = useState<Record<number, boolean>>({})

  function formatItemName(item: ScanItem) {
    const translated = translatedItemName(item, i18n.language)
    return translated === item.name ? item.name : `${translated} (${item.name})`
  }

  function matchingName(item: ScanItem) {
    return item.translations?.ko?.trim() || item.name
  }

  const isFee = (item: ScanItem) =>
    isExplicitFee(item.name) || isExplicitFee(item.translations?.ko ?? '')

  const automaticMatches: Record<number, number> = {}

  receipt.items.forEach((item, index) => {
    if (manualOnly[index] || isFee(item) || exactMenuIndex(menu, item) !== null) return

    const matched = automaticAliasIndex(item.name, menu.items)

    if (matched !== null) {
      automaticMatches[index] = matched
    }
  })

  const effectiveChoices = {
    ...automaticMatches,
    ...choices,
  }

  function selectedMenuIndex(index: number) {
    return index in effectiveChoices
      ? effectiveChoices[index]
      : exactMenuIndex(menu, receipt.items[index])
  }

  const results = comparePrices(menu, receipt, effectiveChoices)

  function getWeightReference(index: number) {
    const item = receipt.items[index]

    if (
      results[index].status !== 'unknown' ||
      index in effectiveChoices ||
      selectedMenuIndex(index) !== null ||
      receiptArithmeticConflict(item)
    )
      return null

    return weightPriceReference(
      item.name,
      results[index].receiptPrice,
      menu.items,
      menu.currency,
      receipt.currency,
    )
  }

  const unmatched = receipt.items
    .map((item, index) => ({ item, index }))
    .filter(
      ({ item, index }) =>
        exactMenuIndex(menu, item) === null &&
        !(index in automaticMatches) &&
        !isFee(item) &&
        !getWeightReference(index),
    )

  const unresolved = unmatched.filter(({ index }) => !(index in choices))
  const matchRequest = JSON.stringify({
    menuNames: menu.items.map(matchingName),
    receiptNames: unmatched.map(({ item }) => matchingName(item)),
    receiptIndices: unmatched.map(({ index }) => index),
  })

  // Once both images are ready, search automatically. Only explicit user
  // confirmations are applied to comparePrices; suggestions never set choices.
  useEffect(() => {
    const request: {
      menuNames: string[]
      receiptNames: string[]
      receiptIndices: number[]
    } = JSON.parse(matchRequest)
    if (!request.menuNames.length || !request.receiptNames.length) return

    const controller = new AbortController()
    let active = true
    let timeout: ReturnType<typeof setTimeout> | undefined
    const timer = setTimeout(async () => {
      setLoading(true)
      setError(false)
      timeout = setTimeout(() => controller.abort(), 90000)
      try {
        const response = await fetch('/api/match', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            menuNames: request.menuNames,
            receiptNames: request.receiptNames,
          }),
          signal: controller.signal,
        })
        if (!response.ok) throw new Error('Matching failed')
        const data: { results: Suggestion[] } = await response.json()
        const mapped: Record<number, Suggestion> = {}
        data.results.forEach((result) => {
          const index = request.receiptIndices[result.receiptIndex]
          if (index !== undefined) mapped[index] = result
        })
        if (active) {
          setSuggestions(mapped)
          setRejected({})
        }
      } catch {
        if (active) setError(true)
      } finally {
        if (timeout !== undefined) clearTimeout(timeout)
        if (active) setLoading(false)
      }
    }, 100)

    return () => {
      active = false
      clearTimeout(timer)
      if (timeout !== undefined) clearTimeout(timeout)
      controller.abort()
    }
  }, [matchRequest, retry])

  function formatPrice(value: number | null, currency: string | null) {
    if (value === null) return '—'

    if (currency) {
      try {
        return new Intl.NumberFormat(i18n.language, {
          style: 'currency',
          currency,
          maximumFractionDigits: 2,
        }).format(value)
      } catch {
        return `${value.toLocaleString(i18n.language)} ${currency}`
      }
    }

    return value.toLocaleString(i18n.language)
  }

  function selectMatch(index: number, menuIndex: number | null) {
    if (
      menuIndex !== null &&
      (!Number.isInteger(menuIndex) ||
        !menu.items[menuIndex] ||
        explicitServingConflict(receipt.items[index].name, menu.items[menuIndex].name))
    )
      return
    setChoices((previous) => ({ ...previous, [index]: menuIndex }))
    setManualChoices((previous) => ({ ...previous, [index]: '' }))
  }

  function resetMatch(index: number) {
    setManualOnly((previous) => ({
      ...previous,
      [index]: true,
    }))
    setChoices((previous) => {
      const next = { ...previous }
      delete next[index]
      return next
    })
    setRejected((previous) => ({ ...previous, [index]: [] }))
    setManualChoices((previous) => ({ ...previous, [index]: '' }))
  }

  function rejectCandidate(index: number, menuIndex: number) {
    setRejected((previous) => ({
      ...previous,
      [index]: [...new Set([...(previous[index] ?? []), menuIndex])],
    }))
  }

  const groups = results.map((result, index) => ({ result, index }))
  const higher = groups.filter(({ result }) => result.status === 'higher')
  const review = groups.filter(({ result }) => result.status === 'unknown')
  const weightRows = review.filter(({ index }) => getWeightReference(index) !== null)

  const feeRows = review.filter(
    ({ index }) =>
      selectedMenuIndex(index) === null &&
      (isFee(receipt.items[index]) || suggestions[index]?.status === 'fee'),
  )

  const actionReview = review.filter(
    ({ index }) =>
      !weightRows.some((row) => row.index === index) && !feeRows.some((row) => row.index === index),
  )
  const separateSummary = [
    weightRows.length > 0 ? `${t('weightReferenceTitle')} (${weightRows.length})` : '',
    feeRows.length > 0 ? `${t('cmpFeeLabel')} (${feeRows.length})` : '',
  ]
    .filter(Boolean)
    .join(' · ')
  const other = groups.filter(
    ({ result }) => result.status === 'match' || result.status === 'lower',
  )

  // Sum only positive differences with known quantities. Never treat unknown
  // items or possible discounts as proof of an overcharge.
  const extraTotal =
    higher.length > 0 &&
    higher.every(({ result, index }) => {
      const quantity = receipt.items[index].quantity
      return (
        quantity !== null &&
        Number.isFinite(quantity) &&
        quantity > 0 &&
        result.difference !== null &&
        Number.isFinite(result.difference)
      )
    })
      ? higher.reduce(
          (sum, { result, index }) =>
            sum + (result.difference ?? 0) * (receipt.items[index].quantity ?? 0),
          0,
        )
      : null

  function renderItem(index: number) {
    const item = results[index]
    const receiptItem = receipt.items[index]
    const exactIndex = exactMenuIndex(menu, receiptItem)
    const needsMatching = exactIndex === null
    const selectedIndex = selectedMenuIndex(index)
    const selectedMenu = selectedIndex !== null ? menu.items[selectedIndex] : null
    const displayName = translatedItemName(receiptItem, i18n.language)
    const suggestion = suggestions[index]
    const hasChoice = index in effectiveChoices
    const notOnMenu = hasChoice && choices[index] === null
    const additionalFee = isFee(receiptItem) || suggestion?.status === 'fee'
    const candidates =
      suggestion?.candidates.filter((candidate) => {
        const menuItem = menu.items[candidate.menuIndex]
        return (
          Number.isInteger(candidate.menuIndex) &&
          Boolean(menuItem) &&
          !explicitServingConflict(receiptItem.name, menuItem.name) &&
          (!additionalFee || candidate.reason === 'normalized' || candidate.reason === 'alias')
        )
      }) ?? []
    const availableCandidates = candidates.filter(
      (candidate) => !(rejected[index] ?? []).includes(candidate.menuIndex),
    )
    const candidate = availableCandidates[0]
    const candidateItem = candidate ? menu.items[candidate.menuIndex] : null
    const manualMenuOptions = menu.items
      .map((menuItem, menuIndex) => ({ menuItem, menuIndex }))
      .filter(
        ({ menuItem }) =>
          (!additionalFee || isFee(menuItem)) &&
          !explicitServingConflict(receiptItem.name, menuItem.name),
      )
    const manualValue = manualChoices[index] ?? ''
    const manualItem = manualValue !== '' ? menu.items[Number(manualValue)] : null
    const arithmeticConflict = receiptArithmeticConflict(receiptItem)
    const weightReference = getWeightReference(index)

    const mismatchedUnitMenu =
      !selectedMenu && (!candidate || weightReference) && !hasChoice && !additionalFee
        ? findNamedUnitMismatch(receiptItem.name, menu.items)
        : null

    const missingReason =
      selectedMenu && item.status === 'unknown' && !arithmeticConflict
        ? item.menuPrice === null
          ? 'reviewMenuMissing'
          : item.receiptPrice === null
            ? 'reviewReceiptMissing'
            : !menu.currency || !receipt.currency || menu.currency !== receipt.currency
              ? 'reviewCurrency'
              : 'reviewUnknown'
        : null

    return (
      <div className={`comparison-item fp-compare-item fp-${item.status}`} key={index}>
        <div className="comparison-heading">
          <div className="item-display-name">
            <strong>{displayName}</strong>
            {displayName !== receiptItem.name && <small>{receiptItem.name}</small>}
          </div>

          <span className={`status ${item.status}`}>
            {t(
              weightReference
                ? 'weightReferenceTitle'
                : additionalFee && !selectedMenu
                  ? 'cmpFeeLabel'
                  : item.status,
            )}
          </span>
        </div>

        {selectedMenu && (
          <div className="fp-matched-name">
            {t('selectedMenu')}: {formatItemName(selectedMenu)}
          </div>
        )}

        <div className="fp-price-pair">
          <div>
            <span>{t('menuPrice')}</span>
            <strong>{formatPrice(item.menuPrice, menu.currency)}</strong>
          </div>
          <div>
            <span>{t('receiptPrice')}</span>
            <strong>{formatPrice(item.receiptPrice, receipt.currency)}</strong>
          </div>
        </div>

        {item.status === 'unknown' && arithmeticConflict && (
          <div className="fp-review-reason">
            <strong>
              <AlertCircle size={17} />
              {t('reviewMathTitle')}
            </strong>
            <div className="fp-reason-values">
              <div>
                <span>{t('reviewCalculated')}</span>
                <small>
                  {arithmeticConflict.quantity.toLocaleString(i18n.language)} ×{' '}
                  {formatPrice(arithmeticConflict.unitPrice, receipt.currency)}
                </small>
                <strong>{formatPrice(arithmeticConflict.expected, receipt.currency)}</strong>
              </div>
              <div>
                <span>{t('reviewPrinted')}</span>
                <strong>{formatPrice(arithmeticConflict.printed, receipt.currency)}</strong>
              </div>
            </div>
            <p>{t('reviewMathAction')}</p>
          </div>
        )}

        {missingReason && (
          <div className="fp-review-reason">
            <strong>
              <AlertCircle size={17} />
              {t(missingReason)}
            </strong>
            <p>
              {t(missingReason === 'reviewCurrency' ? 'reviewCurrencyAction' : 'reviewPriceAction')}
            </p>
          </div>
        )}

        {mismatchedUnitMenu && (
          <div className="fp-review-reason">
            <strong>
              <AlertCircle size={17} />
              {t('reviewUnitsTitle')}
            </strong>
            <div className="fp-reason-values">
              <div>
                <span>{t('menu')}</span>
                <strong>{formatItemName(mismatchedUnitMenu)}</strong>
              </div>
              <div>
                <span>{t('receipt')}</span>
                <strong>{formatItemName(receiptItem)}</strong>
              </div>
            </div>
            <p>{t('reviewUnitsAction')}</p>
            {weightReference && (
              <>
                <div className="fp-reason-values">
                  <div>
                    <span>{t('weightMenu')}</span>
                    <strong>{formatPrice(weightReference.menuPer100g, menu.currency)}</strong>
                  </div>

                  <div>
                    <span>{t('weightReceipt')}</span>
                    <strong>{formatPrice(weightReference.receiptPer100g, receipt.currency)}</strong>
                  </div>
                </div>

                <p>
                  <strong>
                    {t('weightDifference')}: {weightReference.difference > 0 ? '+' : ''}
                    {formatPrice(weightReference.difference, receipt.currency)} (
                    {weightReference.percent > 0 ? '+' : ''}
                    {weightReference.percent.toFixed(1)}%)
                  </strong>
                </p>

                <p>{t('weightNotice')}</p>
              </>
            )}
          </div>
        )}

        {item.difference !== null && (
          <div className={`fp-item-delta fp-delta-${item.status}`}>
            <span>{t('cmpUnitDifference')}</span>
            <strong>
              {item.difference > 0 ? '+' : ''}
              {formatPrice(item.difference, receipt.currency)}
            </strong>
          </div>
        )}

        {needsMatching && !weightReference && (
          <div className="fp-match-tools">
            {hasChoice ? (
              <div className="fp-match-decision">
                <span>{notOnMenu ? t('notOnMenu') : t('cmpConfirmed')}</span>
                <button type="button" className="fp-reset-match" onClick={() => resetMatch(index)}>
                  <RotateCcw size={15} />
                  {t('cmpUndoMatch')}
                </button>
              </div>
            ) : (
              <>
                {candidate && candidateItem ? (
                  <div className="fp-suggestions">
                    <div className="fp-guide-heading">
                      <strong>{t('cmpSameQuestion')}</strong>
                      <small>
                        {candidates.length - availableCandidates.length + 1}/{candidates.length}
                      </small>
                    </div>
                    <div className="fp-guide-pair">
                      <div>
                        <span>{t('receipt')}</span>
                        <strong>{formatItemName(receiptItem)}</strong>
                      </div>
                      <div>
                        <span>
                          <Sparkles size={13} /> {t('cmpSuggestedMenu')}
                        </span>
                        <strong>{formatItemName(candidateItem)}</strong>
                        <small>{formatPrice(candidateItem.unitPrice, menu.currency)}</small>
                      </div>
                    </div>
                    {(candidate.reason === 'normalized' || candidate.reason === 'alias') && (
                      <p>{t('cmpNameEvidence')}</p>
                    )}
                    <p>
                      {t('reviewNameTitle')} {t('reviewNameAction')}
                    </p>
                    <div className="fp-guide-buttons">
                      <button
                        type="button"
                        className="fp-guide-yes"
                        onClick={() => selectMatch(index, candidate.menuIndex)}
                      >
                        <Check size={17} />
                        {t('cmpYesSame')}
                      </button>
                      <button
                        type="button"
                        className="fp-guide-no"
                        onClick={() => rejectCandidate(index, candidate.menuIndex)}
                      >
                        <X size={17} />
                        {t('cmpNoDifferent')}
                      </button>
                    </div>
                  </div>
                ) : additionalFee ? (
                  <p className="fp-guide-notice">{t('cmpAdditionalFee')}</p>
                ) : mismatchedUnitMenu ? null : suggestion?.status === 'no_match' ? (
                  <p className="fp-guide-notice">{t('cmpSafeNoMatch')}</p>
                ) : suggestion ? (
                  <p className="fp-guide-notice">{t('cmpNoCandidates')}</p>
                ) : (
                  <p className="fp-guide-notice">
                    {t(loading ? 'cmpAutoMatching' : 'cmpFindHint')}
                  </p>
                )}

                {manualMenuOptions.length > 0 && (
                  <details className="fp-manual-match">
                    <summary>{t('cmpManualSelect')}</summary>
                    <label className="fp-match-label">
                      <span>{t('chooseMatch')}</span>
                      <select
                        value={manualValue}
                        onChange={(event) =>
                          setManualChoices((previous) => ({
                            ...previous,
                            [index]: event.target.value,
                          }))
                        }
                      >
                        <option value="">{t('chooseMatch')}</option>
                        {manualMenuOptions.map(({ menuItem, menuIndex }) => (
                          <option key={menuIndex} value={menuIndex}>
                            {formatItemName(menuItem)} —{' '}
                            {formatPrice(menuItem.unitPrice, menu.currency)}
                          </option>
                        ))}
                      </select>
                    </label>
                    {manualItem && (
                      <>
                        <p className="fp-guide-notice">
                          {formatItemName(receiptItem)} ↔ {formatItemName(manualItem)}
                        </p>
                        <button
                          type="button"
                          className="fp-guide-yes"
                          onClick={() => selectMatch(index, Number(manualValue))}
                        >
                          <Check size={17} />
                          {t('cmpYesSame')}
                        </button>
                      </>
                    )}
                  </details>
                )}

                {!additionalFee && (
                  <button
                    type="button"
                    className="fp-not-on-menu"
                    onClick={() => selectMatch(index, null)}
                  >
                    {t('cmpNoMenuItem')}
                  </button>
                )}
              </>
            )}
          </div>
        )}
      </div>
    )
  }

  const adviceItems: AdviceItem[] = [
    ...higher.flatMap<AdviceItem>(({ result, index }) => {
      if (result.menuPrice === null || result.receiptPrice === null) {
        return []
      }

      const selectedIndex = selectedMenuIndex(index)
      const menuItem = selectedIndex === null ? null : menu.items[selectedIndex]

      if (!menuItem) return []

      return [
        {
          kind: 'higher',
          name: receipt.items[index].name,
          menuName: menuItem.name,
          menuPrice: result.menuPrice,
          receiptPrice: result.receiptPrice,
          quantity: (receipt.items[index].quantity ?? 0) > 0 ? receipt.items[index].quantity : null,
        },
      ]
    }),

    ...review.flatMap<AdviceItem>(({ index }) => {
      const receiptItem = receipt.items[index]
      const arithmetic = receiptArithmeticConflict(receiptItem)

      if (arithmetic) {
        return [
          {
            kind: 'arithmetic',
            name: receiptItem.name,
            quantity: arithmetic.quantity,
            unitPrice: arithmetic.unitPrice,
            expectedTotal: arithmetic.expected,
            printedTotal: arithmetic.printed,
          },
        ]
      }

      if (
        feeRows.some((row) => row.index === index) ||
        selectedMenuIndex(index) !== null ||
        index in effectiveChoices
      ) {
        return []
      }

      const menuItem = findNamedUnitMismatch(receiptItem.name, menu.items)

      if (!menuItem) return []

      const weight = getWeightReference(index)

      return [
        {
          kind: 'weight',
          name: receiptItem.name,
          menuName: menuItem.name,
          menuPer100g: weight?.menuPer100g ?? null,
          receiptPer100g: weight?.receiptPer100g ?? null,
        },
      ]
    }),
  ]

  // Export only the advice generated for the SAME prices, choices and language.
  // Old or still-loading advice is not included in a saved report.
  const adviceKey = adviceRequestKey(receipt.currency, adviceItems, i18n.language)
  const currentAdvice = adviceItems.length && reportAdvice?.key === adviceKey ? reportAdvice : null
  const report: ComparisonReport = {
    locale: i18n.language,
    title: demo ? `${t('demoLabel')} · ${t('comparisonTitle')}` : t('comparisonTitle'),
    summary: t(
      higher.length
        ? 'cmpHeadlineHigher'
        : review.length
          ? 'cmpHeadlineReview'
          : 'cmpHeadlineClear',
    ),
    total: { label: t('total'), value: formatPrice(receipt.total, receipt.currency) },
    stats: [
      { label: t('cmpHigher'), value: higher.length, tone: 'higher' },
      { label: t('cmpReview'), value: actionReview.length, tone: 'review' },
      { label: t('cmpOther'), value: other.length, tone: 'other' },
    ],
    extra:
      extraTotal === null
        ? null
        : { label: t('cmpExtraTotal'), value: '+' + formatPrice(extraTotal, receipt.currency) },
    rows: [...higher, ...review, ...other].map<ReportRow>(({ result, index }) => {
      const item = receipt.items[index]
      const selectedIndex = selectedMenuIndex(index)
      const selected = selectedIndex !== null ? menu.items[selectedIndex] : null
      const fee = !selected && (isFee(item) || suggestions[index]?.status === 'fee')
      const arithmetic = receiptArithmeticConflict(item)
      const unitMismatch = !selected && !fee ? findNamedUnitMismatch(item.name, menu.items) : null
      let reason: string | null = null
      if (result.status === 'unknown') {
        reason = arithmetic
          ? `${t('reviewMathTitle')}: ${formatPrice(arithmetic.expected, receipt.currency)} / ${formatPrice(arithmetic.printed, receipt.currency)}`
          : unitMismatch
            ? `${t('reviewUnitsTitle')}: ${formatItemName(unitMismatch)}`
            : fee
              ? t('cmpAdditionalFee')
              : selected &&
                  (!menu.currency || !receipt.currency || menu.currency !== receipt.currency)
                ? t('reviewCurrency')
                : selected && result.menuPrice === null
                  ? t('reviewMenuMissing')
                  : selected && result.receiptPrice === null
                    ? t('reviewReceiptMissing')
                    : index in choices && choices[index] === null
                      ? t('notOnMenu')
                      : t('reviewUnknown')
      }
      return {
        name: formatItemName(item),
        menuName: selected ? formatItemName(selected) : null,
        status: t(fee ? 'cmpFeeLabel' : result.status),
        tone:
          result.status === 'higher' ? 'higher' : result.status === 'unknown' ? 'review' : 'other',
        quantity: item.quantity === null ? '—' : item.quantity.toLocaleString(i18n.language),
        menuPrice: formatPrice(result.menuPrice, menu.currency),
        receiptPrice: formatPrice(result.receiptPrice, receipt.currency),
        difference:
          result.difference === null
            ? null
            : (result.difference > 0 ? '+' : '') + formatPrice(result.difference, receipt.currency),
        reason,
      }
    }),
    labels: {
      date: t('exportDate'),
      menu: t('selectedMenu'),
      menuPrice: t('menuPrice'),
      receiptPrice: t('receiptPrice'),
      quantity: t('quantity'),
      difference: t('cmpUnitDifference'),
      items: t('exportItems'),
      korean: t('exportKorean'),
    },
    advice: currentAdvice
      ? {
          korean: currentAdvice.koreanMessage,
          translation:
            i18n.language.split('-')[0] === 'ko' ? null : currentAdvice.messageTranslation,
        }
      : null,
    note: [separateSummary, t('comparisonNotice')].filter(Boolean).join(' / '),
    scope: t('exportScope'),
  }

  if (results.length === 0) return <p>{t('noItems')}</p>

  return (
    <>
      <div className="fp-summary">
        <div className="fp-summary-header">
          <div>
            <p className="fp-summary-kicker">{t('cmpSummary')}</p>
            <h3>
              {t(
                higher.length > 0
                  ? 'cmpHeadlineHigher'
                  : review.length > 0
                    ? 'cmpHeadlineReview'
                    : 'cmpHeadlineClear',
              )}
            </h3>
          </div>
          {receipt.total !== null && (
            <div className="fp-summary-total">
              <span>{t('total')}</span>
              <strong>{formatPrice(receipt.total, receipt.currency)}</strong>
            </div>
          )}
        </div>

        <div className="fp-summary-grid">
          <div className="fp-stat fp-stat-higher">
            <strong>{higher.length}</strong>
            <span>{t('cmpHigher')}</span>
          </div>
          <div className="fp-stat fp-stat-review">
            <strong>{actionReview.length}</strong>
            <span>{t('cmpReview')}</span>
          </div>
          <div className="fp-stat fp-stat-other">
            <strong>{other.length}</strong>
            <span>{t('cmpOther')}</span>
          </div>
        </div>

        {extraTotal !== null && (
          <div className="fp-summary-extra">
            <span>{t('cmpExtraTotal')}</span>
            <strong>+{formatPrice(extraTotal, receipt.currency)}</strong>
          </div>
        )}
        {separateSummary && <div className="fp-separate-summary">{separateSummary}</div>}
        <p className="fp-summary-note">{t('comparisonNotice')}</p>
      </div>

      {adviceItems.length > 0 && (
        <PriceAdvicePanel
          currency={receipt.currency}
          items={adviceItems}
          onAdviceReady={setReportAdvice}
        />
      )}

      <ComparisonReportExport key={JSON.stringify(report)} report={report} />

      {higher.length > 0 && (
        <div className="fp-result-group">
          <h3>
            {t('cmpHigher')} ({higher.length})
          </h3>
          {higher.map(({ index }) => renderItem(index))}
        </div>
      )}

      {actionReview.length > 0 && (
        <div className="fp-result-group fp-review-group">
          <h3>
            {t('cmpReview')} ({actionReview.length})
          </h3>

          {unresolved.length > 0 && (
            <div className="fp-auto-match-status" role="status">
              <Sparkles size={18} />
              <span>
                {t(loading ? 'cmpAutoMatching' : error ? 'cmpMatchFailed' : 'reviewRemainingTitle')}
              </span>
              {error && (
                <button
                  type="button"
                  className="fp-reset-match"
                  onClick={() => setRetry((value) => value + 1)}
                >
                  {t('cmpRetry')}
                </button>
              )}
            </div>
          )}

          {actionReview.map(({ index }) => renderItem(index))}
        </div>
      )}
      {weightRows.length > 0 && (
        <div className="fp-result-group fp-review-group">
          <h3>
            {t('weightReferenceTitle')} ({weightRows.length})
          </h3>
          {weightRows.map(({ index }) => renderItem(index))}
        </div>
      )}

      {feeRows.length > 0 && (
        <div className="fp-result-group fp-review-group">
          <h3>
            {t('cmpFeeLabel')} ({feeRows.length})
          </h3>
          {feeRows.map(({ index }) => renderItem(index))}
        </div>
      )}
      {other.length > 0 && (
        <details className="fp-result-archive">
          <summary>
            {t('cmpOther')} ({other.length})
          </summary>
          <div className="fp-archive-body">{other.map(({ index }) => renderItem(index))}</div>
        </details>
      )}
    </>
  )
}

export default function ComparisonPanel({ menu, receipt, demo = false }: Props) {
  const { t } = useTranslation()
  const ready = menu?.documentType === 'menu' && receipt?.documentType === 'receipt'

  return (
    <section className="comparison-panel comparison-readable">
      <div className="comparison-title">
        <ShieldCheck size={25} />
        <h2>{t('comparisonTitle')}</h2>
      </div>

      {ready && menu && receipt ? (
        <ReadyComparison
          key={JSON.stringify([menu, receipt])}
          menu={menu}
          receipt={receipt}
          demo={demo}
        />
      ) : (
        <p>{t('comparisonWaiting')}</p>
      )}
    </section>
  )
}
