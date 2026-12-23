import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Database } from 'lucide-react'
import { PRICE_REGIONS } from './region-i18n'
import './RegionPicker.css'
import { isExplicitFee, referenceUnitPrice } from './reference-unit-price'
import './home-i18n'
import {
  observationKey,
  observationRegionFor,
  selectOfficialReference,
  hasExplicitUnitConflict,
  formatReferenceMoney,
} from './reference-evidence'
import './reference-evidence-i18n'
import './ReferenceEvidence.css'
import './language-ui-i18n'
import { registeredFoodLabel, isOfficialDiningSource } from './registered-food-label'
import {
  translatedItemName,
  type ScanResult,
} from './comparison'

type ReferencePrice = {
  id: number
  item_name: string
  region: string
  serving_unit: string
  average_price: number
  currency: string
  period_start: string
  source_name: string
  source_url: string
}

type ObservationStat = {
  item_key: string
  serving_unit: string
  sample_count: number
  min_price: number
  median_price: number | null
  max_price: number
  q1: number | null
  q3: number | null
  reference_date: string
}

async function getJson<T>(
  url: string,
  options?: RequestInit
): Promise<T> {
  const controller = new AbortController()

  const timeout = setTimeout(
    () => controller.abort(),
    url.includes('/api/price-search') ? 90000 : 20000
  )

  try {
    const response = await fetch(url, {
      ...options,
      signal: controller.signal,
    })

    if (!response.ok) {
      throw new Error('Price request failed')
    }

    return await response.json()
  } finally {
    clearTimeout(timeout)
  }
}
function ObservationResults({
  rows, scopeLabel,
}: {
  rows: ObservationStat[]
  scopeLabel: string
}) {
  const { t, i18n } = useTranslation()

  function formatPrice(value: number) {
    return formatReferenceMoney(value, 'KRW', i18n.language)
  }

  function formatUnit(unit: string) {
    if (unit === '미확인') {
      return t('obsUnknownUnit')
    }

    const match = unit.match(/^(\d+(?:\.\d+)?)(개|줄|인분)$/)

    if (!match) return unit

    const [, n, suffix] = match

    if (suffix === '개') return t('obsPieces', { n })
    if (suffix === '줄') return t('obsRolls', { n })
    return t('obsServings', { n })
  }

  return (
    <div className="observation-section">
      <h3>{t('obsTitle')}</h3>
      <p className="fp-observation-caveat">{t('evidenceObservationLimit')}</p>
      <p className="fp-observation-scope">{t('evidenceObservationScope')}: {scopeLabel}</p>

      {rows.length === 0 && (
        <p className="comparison-notice">
          {t('noReference')}
        </p>
      )}

      {rows.map((row) => {
        const unknown = row.serving_unit === '미확인'

        const medianPosition =
          row.median_price !== null &&
          row.max_price > row.min_price
            ? (
                (row.median_price - row.min_price) /
                (row.max_price - row.min_price)
              ) * 100
            : 50

        return (
          <div
            className="observation-group"
            key={`${row.item_key}-${row.serving_unit}`}
          >
            <div className="observation-meta">
              <span>
                {t('evidenceObservationSamples', { n: row.sample_count })}
              </span>
              <span className="observation-unit">
                {formatUnit(row.serving_unit)}
              </span>
            </div>

            <div className="observation-values">
              <div>
                <span>{t('obsMin')}</span>
                <strong>{formatPrice(row.min_price)}</strong>
              </div>

              <div>
                <span>{t('obsMax')}</span>
                <strong>{formatPrice(row.max_price)}</strong>
              </div>
            </div>

            {row.max_price > row.min_price && (
              <div className="observation-track" aria-hidden="true">
                {row.median_price !== null && (
                  <div
                    className="observation-marker"
                    style={{ left: `${medianPosition}%` }}
                  />
                )}
              </div>
            )}

            {row.median_price !== null && (
              <p className="observation-median">
                {t('obsMedian')}: {formatPrice(row.median_price)}
              </p>
            )}

            {row.q1 !== null && row.q3 !== null && (
              <p className="observation-median">
                {t('obsMiddle')}: {formatPrice(row.q1)}
                {' ~ '}
                {formatPrice(row.q3)}
              </p>
            )}

            {unknown && (
              <p className="observation-warning">
                {t('obsUnknownNotice')}
              </p>
            )}

            {row.sample_count < 10 && (
              <p className="observation-warning">
                {t('obsSmallSample')}
              </p>
            )}

            <div className="reference-source">
              {row.reference_date}
              <a
                href="https://www.data.go.kr/data/3045247/fileData.do"
                target="_blank"
                rel="noopener noreferrer"
              >
                {t('obsSource')}
              </a>
            </div>
          </div>
        )
      })}
    </div>
  )
}

function CompactObservationResults({ rows, scopeLabel }: { rows: ObservationStat[]; scopeLabel: string }) {
  const { t, i18n } = useTranslation()
  const single = rows.length === 1 ? rows[0] : null

  function unitLabel(unit: string) {
    if (unit === '미확인') return t('obsUnknownUnit')
    const match = unit.match(/^(\d+(?:\.\d+)?)(개|줄|인분)$/)
    if (!match) return unit
    const [, n, suffix] = match
    if (suffix === '개') return t('obsPieces', { n })
    if (suffix === '줄') return t('obsRolls', { n })
    return t('obsServings', { n })
  }

  return (
    <details className="compact-observation">
      <summary>
        <span className="compact-observation-title">{t('obsTitle')}</span>
        <small className="fp-observation-caveat">{t('evidenceObservationLimit')}</small>
        <small className="fp-observation-scope">{t('evidenceObservationScope')}: {scopeLabel}</small>

        {single ? (
          <>
            <strong className="compact-observation-range">
              {formatReferenceMoney(single.min_price, 'KRW', i18n.language)}
              {single.max_price !== single.min_price
                ? ` ~ ${formatReferenceMoney(single.max_price, 'KRW', i18n.language)}`
                : ''}
            </strong>
            <span className="compact-observation-meta">
              {t('evidenceObservationSamples', { n: single.sample_count })} · {unitLabel(single.serving_unit)}
            </span>
            {single.serving_unit === '미확인' && (
              <small className="compact-observation-caution">
                {t('obsUnknownNotice')}
              </small>
            )}
            {single.sample_count < 10 && (
              <small className="compact-observation-caution">
                {t('obsSmallSample')}
              </small>
            )}
          </>
        ) : (
          <span className="compact-observation-meta">
            {t('compactUnitGroups', { n: rows.length })}
          </span>
        )}

        <span className="compact-open-label">{t('compactViewDetails')}</span>
      </summary>
      <ObservationResults rows={rows} scopeLabel={scopeLabel} />
    </details>
  )
}

type PriceCandidate = {
  name: string
  key: string
  similarity: number | null
  score?: number
}

function AIObservationSearch({
  region,
  itemName,
  scopeLabel,
}: {
  region: string
  itemName: string
  scopeLabel: string
}) {
  const { t, i18n } = useTranslation()

  const [candidates, setCandidates] =
    useState<PriceCandidate[] | null>(null)

  const [status, setStatus] = useState('')
  const [selected, setSelected] = useState('')
  const [rows, setRows] =
    useState<ObservationStat[] | null>(null)

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(false)

  async function searchCandidates() {
    setLoading(true)
    setError(false)
    setCandidates(null)
    setSelected('')
    setRows(null)

    try {
      const data = await getJson<{
        results: {
          status: string
          candidates: PriceCandidate[]
        }[]
      }>('/api/price-search', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          region,
          itemNames: [itemName],
        }),
      })

      setStatus(data.results[0]?.status ?? '')
      setCandidates(data.results[0]?.candidates ?? [])
    } catch {
      setError(true)
    } finally {
      setLoading(false)
    }
  }

  async function loadCandidatePrices() {
    const candidate = candidates?.find(
      (item) => item.key === selected
    )

    if (!candidate || loading) return

    setLoading(true)
    setError(false)
    setRows(null)

    try {
      const data = await getJson<{
        results: ObservationStat[]
      }>('/api/observation-stats', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          region,
          itemNames: [candidate.key],
        }),
      })

      setRows(
        data.results.filter(
          (row) => row.item_key === candidate.key
        )
      )
    } catch {
      setError(true)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="observation-section compact-ai-search">
      <p className="comparison-notice">
        {t('evidenceNoObservation')}
      </p>

      <button
        className="analyze-button"
        disabled={loading}
        onClick={searchCandidates}
      >
        {t(loading ? 'loadingPrices' : 'aiPriceSearch')}
      </button>

      {error && (
        <div className="error-message">
          {t('failed')}
        </div>
      )}

      {candidates?.length === 0 && (
        <p className="comparison-notice">
          {t('aiPriceNoMatch')}
        </p>
      )}

      {candidates && candidates.length > 0 && (
        <div className="ai-price-match">
          <strong>{t('aiPriceCandidates')}</strong>

          <select
            value={selected}
            disabled={loading}
            onChange={(event) => {
              setSelected(event.target.value)
              setRows(null)
              setError(false)
            }}
          >
            <option value="">
              {t('aiPriceChoose')}
            </option>

            {candidates.map((candidate) => (
              <option
                key={candidate.key}
                value={candidate.key}
              >
                {registeredFoodLabel(candidate.name, i18n.language)}
                {status === 'alias'
                  ? ` (${t('aiPriceAlias')})`
                  : ''}
              </option>
            ))}

            <option value="__none__">
              {t('aiPriceNoMatch')}
            </option>
          </select>

          <p className="comparison-notice">
            {t('langRegistryOriginal')} {' '}
            {t('aiPriceConfirm')}
          </p>

          <button
            className="analyze-button"
            disabled={
              !selected ||
              selected === '__none__' ||
              loading
            }
            onClick={loadCandidatePrices}
          >
            {t('aiPriceLoad')}
          </button>
        </div>
      )}

      {rows !== null && (
        <>
          <p className="comparison-notice">
            {t('aiPriceSelected')}:{' '}
            {registeredFoodLabel(candidates?.find(
              (item) => item.key === selected
            )?.name ?? '', i18n.language)}
          </p>

          <ObservationResults rows={rows} scopeLabel={scopeLabel} />
        </>
      )}
    </div>
  )
}

function ReferenceResults({ scan, kind }: { scan: ScanResult; kind: 'menu' | 'receipt' }) {
  const { t, i18n } = useTranslation()
  const isReceipt = kind === 'receipt'
  const items = isReceipt ? scan.items.filter((item) =>
    !isExplicitFee(item.name) && !isExplicitFee(item.translations?.ko ?? '')
  ) : scan.items

  const [region, setRegion] = useState('')
  const observationRegion = observationRegionFor(region)
  const scopeLabel = observationRegion !== region
    ? t('regionGwangjuJeonnam')
    : t(PRICE_REGIONS.find((entry) => entry.value === region)?.label ?? region)
  const [prices, setPrices] = useState<ReferencePrice[] | null>(null)
  const [observations, setObservations] =
    useState<ObservationStat[] | null>(null)

  const [confirmed, setConfirmed] =
    useState<Record<number, boolean>>({})

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(false)
  const [observationError, setObservationError] = useState(false)

  async function loadPrices() {
    if (!region || loading) return

    setLoading(true)
    setError(false)
    setObservationError(false)
    setPrices(null)
    setObservations(null)
    setConfirmed({})

    const itemNames = Array.from(
      new Set(
        items
          .map((item) => observationKey(item.name))
          .filter(Boolean)
      )
    ).slice(0, 60)

    try {
      const [referenceResult, observationResult] =
        await Promise.allSettled([
          getJson<{ prices: ReferencePrice[] }>(
            `/api/reference-prices?region=${encodeURIComponent(region)}`
          ),

          getJson<{ results: ObservationStat[] }>(
            '/api/observation-stats',
            {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
              },
              body: JSON.stringify({ region: observationRegion, itemNames }),
            }
          ),
        ])

      if (referenceResult.status === 'fulfilled') {
        setPrices(referenceResult.value.prices)
      } else {
        setError(true)
      }

      if (observationResult.status === 'fulfilled') {
        setObservations(observationResult.value.results)
      } else {
        setObservationError(true)
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      <div className="region-picker fp-region-picker">
        <label htmlFor={`fairprice-region-${kind}`}>{t('regionPickerLabel')}</label>

        <select
          id={`fairprice-region-${kind}`}
          value={region}
          disabled={loading}
          onChange={(event) => {
            setRegion(event.target.value)
            setPrices(null)
            setObservations(null)
            setConfirmed({})
            setError(false)
            setObservationError(false)
          }}
        >
          <option value="">{t('chooseRegion')}</option>
          {PRICE_REGIONS.map(({ value, label }) => (
            <option key={value} value={value}>{t(label)}</option>
          ))}
        </select>
      </div>

      <button
        type="button"
        className="analyze-button"
        disabled={!region || loading || items.length === 0}
        onClick={loadPrices}
      >
        <Database size={18} />
        {t(loading ? 'loadingPrices' : 'compareReference')}
      </button>

      {isReceipt && (
        <p className="fp-region-note">{t('homeReceiptReferenceNotice')}</p>
      )}

      {items.length === 0 && <p className="fp-region-note">{t('noItems')}</p>}

      {prices !== null && prices.length === 0 && (
        <div className="fp-reference-availability">
          <strong>{t('regionAverageUnavailable')}</strong>
          <span>{t('regionUseObservations')}</span>
        </div>
      )}

      {region && observationRegion !== region && (
        <p className="fp-region-note">{t('regionCombinedNotice')}</p>
      )}

      {error && (
        <div className="error-message">
          {t('averagePrice')}: {t('failed')}
        </div>
      )}

      {observationError && (
        <div className="error-message">
          {t('obsTitle')}: {t('failed')}
        </div>
      )}

      {(prices !== null || observations !== null) &&
        items.map((item, index) => {
          const paidPrice = referenceUnitPrice(item, isReceipt)
          const referenceMatch = selectOfficialReference(
            prices, region, item.name, item.translations?.ko ?? undefined
          )
          const reference = referenceMatch?.reference
          const unitConflict = reference
            ? hasExplicitUnitConflict(item.name, item.translations?.ko ?? '', reference.serving_unit)
            : false

          const unitMatch = reference?.serving_unit.match(/^(\d+(?:\.\d+)?)(개|줄|인분)$/)
          const unitText = unitMatch
            ? t(unitMatch[2] === '개' ? 'obsPieces' : unitMatch[2] === '줄' ? 'obsRolls' : 'obsServings', { n: unitMatch[1] })
            : reference?.serving_unit

          const itemObservations = observations?.filter(
            (row) =>
              row.item_key === observationKey(item.name)
          ) ?? []

          const canCompare =
            reference !== undefined &&
            Number.isFinite(reference.average_price) &&
            reference.average_price > 0 &&
            !unitConflict &&
            paidPrice !== null &&
            scan.currency === reference.currency

          const difference =
            confirmed[index] &&
            canCompare &&
            reference &&
            paidPrice !== null
              ? (
                  (paidPrice - reference.average_price) /
                  reference.average_price
                ) * 100
              : null

          return (
            <div className="comparison-item" key={index}>
              <div className="comparison-heading">
                <div className="item-display-name">
  <strong>
    {translatedItemName(item, i18n.language)}
  </strong>

  {translatedItemName(item, i18n.language) !== item.name && (
    <small>{item.name}</small>
  )}
</div>
              </div>

              <div className="comparison-prices">
                <div>
                  <span>{t(isReceipt ? 'receiptPrice' : 'menuPrice')}</span>
                  <strong>
                    {formatReferenceMoney(paidPrice, scan.currency, i18n.language)}
                  </strong>
                </div>

                {prices !== null && (
                  <div>
                    <span>{t('evidenceOfficial')}</span>
                    <strong>
                      {reference
                        ? formatReferenceMoney(reference.average_price, reference.currency, i18n.language)
                        : '-'}
                    </strong>
                  </div>
                )}
              </div>

              {reference ? (
                <div className="fp-evidence-source">
                  <div className="fp-evidence-tags">
                    <span className="fp-evidence-tag">
                      {t(referenceMatch?.method === 'translation' ? 'evidenceTranslationMatch' : 'evidenceNameMatch')}
                    </span>
                    {canCompare && (
                      <span className={`fp-evidence-tag ${confirmed[index] ? '' : 'pending'}`}>
                        {t(confirmed[index] ? 'evidenceCompareReady' : 'evidenceUnitPending')}
                      </span>
                    )}
                  </div>
                  <p className="fp-evidence-item">
                    {t('evidenceOfficialItem')}: {registeredFoodLabel(reference.item_name, i18n.language)} · {unitText}
                  </p>
                  <div className="reference-source">
                    {t(PRICE_REGIONS.find((option) => option.value === reference.region)?.label ?? reference.region)}
                    {' · '}{reference.period_start.slice(0, 7)}
                    <a
                      href={reference.source_url}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      {isOfficialDiningSource(reference.source_name) ? t('langOfficialSource') : reference.source_name}
                    </a>
                  </div>
                  <p className="fp-evidence-note">{t('evidenceOfficialLimit')}</p>
                  {canCompare ? (
                    <label className="unit-confirmation">
                      <input
                        type="checkbox"
                        checked={confirmed[index] ?? false}
                        onChange={(event) =>
                          setConfirmed((previous) => ({
                            ...previous,
                            [index]: event.target.checked,
                          }))
                        }
                      />
                      {t('evidenceConfirm')}
                    </label>
                  ) : (
                    <p className="fp-evidence-note">
                      {t(unitConflict ? 'evidenceUnitConflict' :
                        paidPrice === null ? 'evidencePriceMissing' : 'evidenceCurrencyMismatch')}
                    </p>
                  )}
                </div>
              ) : prices !== null ? (
                <p className="fp-evidence-missing">{t('evidenceNoOfficial')}</p>
              ) : null}

              {difference !== null && (
                <div className="fp-average-delta">
                  <span>{t('evidenceDelta')}</span>
                  <strong>{difference > 0 ? '+' : ''}{difference.toFixed(1)}%</strong>
                </div>
              )}

              {observations !== null && (
  itemObservations.length > 0 ? (
    <CompactObservationResults rows={itemObservations} scopeLabel={scopeLabel} />
  ) : (
    <AIObservationSearch
      key={`${region}-${index}-${item.name}`}
      region={observationRegion}
      scopeLabel={scopeLabel}
      itemName={item.translations?.ko?.trim() || item.name}
    />
  )
)}
            </div>
          )
        })}

      <p className="comparison-notice">
        {t('referenceNotice')}
      </p>

      {observations !== null && (
        <p className="comparison-notice">
          {t('obsNotice')}
        </p>
      )}
    </>
  )
}

export default function ReferencePricePanel({
  result,
  kind,
}: {
  result: ScanResult | null
  kind: 'menu' | 'receipt'
}) {
  const { t } = useTranslation()

  return (
    <section className="comparison-panel compact-reference">
      <div className="comparison-title">
        <Database size={23} />
        <h2>{t('referenceTitle')}</h2>
      </div>

      {result?.documentType === kind ? (
        <ReferenceResults
          key={JSON.stringify(result)}
          scan={result}
          kind={kind}
        />
      ) : (
        <p>{t(kind === 'receipt' ? 'homeReceiptWaiting' : 'referenceWaiting')}</p>
      )}
    </section>
  )
}
