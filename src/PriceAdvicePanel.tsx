import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Copy, LoaderCircle, Sparkles } from 'lucide-react'
import KoreanSpeechButton from './KoreanSpeechButton'

import { adviceRequestKey, type AdviceItem, type ReportAdvice } from './report-types'

type Advice = {
  summary: string
  checks: string[]
  koreanMessage: string
  messageTranslation: string
  nextStep: string
}

type AdviceState =
  | { key: string; status: 'loading' }
  | { key: string; status: 'error' }
  | { key: string; status: 'done'; advice: Advice }

function isAdvice(value: unknown): value is Advice {
  if (!value || typeof value !== 'object') return false
  const data = value as Record<string, unknown>
  return (
    typeof data.summary === 'string' &&
    Array.isArray(data.checks) &&
    data.checks.every((check) => typeof check === 'string') &&
    typeof data.koreanMessage === 'string' &&
    typeof data.messageTranslation === 'string' &&
    typeof data.nextStep === 'string'
  )
}

export default function PriceAdvicePanel({
  currency,
  items,
  onAdviceReady,
}: {
  currency: string | null
  items: AdviceItem[]
  onAdviceReady?: (advice: ReportAdvice) => void
}) {
  const { t, i18n } = useTranslation()
  const locale = i18n.language.split('-')[0]
  const language = ['ko', 'en', 'ja', 'zh'].includes(locale) ? locale : 'en'
  const request = adviceRequestKey(currency, items, i18n.language)
  const cache = useRef(new Map<string, Advice>())
  const [state, setState] = useState<AdviceState>({ key: '', status: 'loading' })
  const [retry, setRetry] = useState(0)
  const [copyStatus, setCopyStatus] = useState<{ key: string; ok: boolean } | null>(null)

  useEffect(() => {
    const payload = JSON.parse(request)
    if (!payload.items.length || !payload.currency) return
    const controller = new AbortController()
    let active = true
    let timeout: ReturnType<typeof setTimeout> | undefined
    // A short debounce avoids calls while the user confirms several dishes.
    const timer = setTimeout(async () => {
      const cached = cache.current.get(request)
      if (cached) {
        setState({ key: request, status: 'done', advice: cached })
        onAdviceReady?.({
          key: request,
          koreanMessage: cached.koreanMessage,
          messageTranslation: cached.messageTranslation,
        })
        return
      }
      setState({ key: request, status: 'loading' })
      timeout = setTimeout(() => controller.abort(), 35000)
      try {
        const response = await fetch('/api/price-advice', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: request,
          signal: controller.signal,
        })
        if (!response.ok) throw new Error('Advice unavailable')
        const data: unknown = await response.json()
        if (!isAdvice(data)) throw new Error('Invalid advice')
        if (!active) return
        cache.current.set(request, data)
        setState({ key: request, status: 'done', advice: data })
        onAdviceReady?.({
          key: request,
          koreanMessage: data.koreanMessage,
          messageTranslation: data.messageTranslation,
        })
      } catch {
        if (active) setState({ key: request, status: 'error' })
      } finally {
        if (timeout !== undefined) clearTimeout(timeout)
      }
    }, 800)
    return () => {
      active = false
      clearTimeout(timer)
      if (timeout !== undefined) clearTimeout(timeout)
      controller.abort()
    }
  }, [request, retry, onAdviceReady])

  if (!currency || items.length === 0) return null

  const current = state.key === request ? state : null
  const advice = current?.status === 'done' ? current.advice : null

  async function copyMessage(message: string) {
    try {
      await navigator.clipboard.writeText(message)
      setCopyStatus({ key: request, ok: true })
    } catch {
      setCopyStatus({ key: request, ok: false })
    }
  }

  return (
    <section className="fp-advice">
      <h3>
        <Sparkles size={19} />
        {t('adviceTitle')}
      </h3>
      {advice ? (
        <>
          <p className="fp-advice-summary">{advice.summary}</p>
          <strong className="fp-advice-label">{t('adviceChecks')}</strong>
          <ul>
            {advice.checks.map((check, index) => (
              <li key={index}>{check}</li>
            ))}
          </ul>
          <div className="fp-advice-message">
            <strong>{t('adviceShowStaff')}</strong>
            <p className="fp-korean-message" lang="ko">
              {advice.koreanMessage}
            </p>
            <KoreanSpeechButton key={advice.koreanMessage} text={advice.koreanMessage} />
            {language !== 'ko' && <p>{advice.messageTranslation}</p>}
            <button
              type="button"
              className="fp-reset-match"
              onClick={() => void copyMessage(advice.koreanMessage)}
            >
              <Copy size={15} />
              {t('adviceCopy')}
            </button>
            {copyStatus?.key === request && (
              <small role="status">{t(copyStatus.ok ? 'adviceCopied' : 'adviceCopyFailed')}</small>
            )}
          </div>
          <strong className="fp-advice-label">{t('adviceNext')}</strong>
          <p>{advice.nextStep}</p>
        </>
      ) : current?.status === 'error' ? (
        <div className="fp-advice-fallback">
          <p>{t('adviceUnavailable')}</p>
          <p>{t('adviceFallback')}</p>
          <button
            type="button"
            className="fp-reset-match"
            onClick={() => {
              setState({ key: request, status: 'loading' })
              setRetry((value) => value + 1)
            }}
          >
            {t('cmpRetry')}
          </button>
        </div>
      ) : (
        <div className="fp-advice-loading" role="status">
          <LoaderCircle size={17} className="spinner" />
          {t('adviceLoading')}
        </div>
      )}
      <small className="fp-advice-caution">{t('adviceCaution')}</small>
    </section>
  )
}
