import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Download, Image as ImageIcon, LoaderCircle, Share2, X } from 'lucide-react'
import type { ComparisonReport } from './report-types'
import { createReportImage } from './report-image'
import './report-i18n'
import './ReportExport.css'

type Prepared = { key: string; file: File; url: string }

export default function ComparisonReportExport({ report }: { report: ComparisonReport }) {
  const { t } = useTranslation()
  const key = JSON.stringify(report)
  const [prepared, setPrepared] = useState<Prepared | null>(null)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<{ key: string; message: string } | null>(null)
  const active = useRef(false)

  useEffect(() => {
    active.current = true
    return () => {
      active.current = false
    }
  }, [])

  useEffect(() => {
    const url = prepared?.url
    return () => {
      if (url) URL.revokeObjectURL(url)
    }
  }, [prepared])

  const current = prepared?.key === key ? prepared : null
  let shareAvailable = false
  if (
    current &&
    typeof navigator.share === 'function' &&
    typeof navigator.canShare === 'function'
  ) {
    try {
      shareAvailable = navigator.canShare({ files: [current.file] })
    } catch {
      /* download remains available */
    }
  }

  async function prepare() {
    if (pending) return
    setPending(true)
    setError(null)
    setPrepared(null)
    try {
      const image = await createReportImage(report)
      if (!active.current) return
      const file = new File([image.blob], image.filename, { type: 'image/png' })
      setPrepared({ key, file, url: URL.createObjectURL(file) })
    } catch {
      if (active.current) setError({ key, message: 'exportFailure' })
    } finally {
      if (active.current) setPending(false)
    }
  }

  async function share() {
    if (!current || !shareAvailable) return
    try {
      await navigator.share({ files: [current.file], title: 'YEOBOM' })
    } catch (reason) {
      if (active.current && !(reason instanceof DOMException && reason.name === 'AbortError')) {
        setError({ key, message: 'exportShareFailure' })
      }
    }
  }

  return (
    <section className="fp-report-export">
      {current ? (
        <>
          <div className="fp-report-title">
            <h3>{t('exportTitle')}</h3>
            <button
              type="button"
              className="fp-report-close"
              aria-label={t('exportClose')}
              onClick={() => {
                setPrepared(null)
                setError(null)
              }}
            >
              <X size={20} />
            </button>
          </div>
          <p>{t('exportScope')}</p>
          <div className="fp-report-preview">
            <img src={current.url} alt={t('exportPreview')} />
          </div>
          <div className="fp-report-actions">
            <a className="fp-report-primary" download={current.file.name} href={current.url}>
              <Download size={18} />
              {t('exportSave')}
            </a>
            {shareAvailable && (
              <button type="button" className="fp-report-secondary" onClick={() => void share()}>
                <Share2 size={18} />
                {t('exportShare')}
              </button>
            )}
          </div>
        </>
      ) : (
        <>
          <button
            type="button"
            className="fp-report-primary"
            disabled={pending}
            onClick={() => void prepare()}
          >
            {pending ? <LoaderCircle size={18} className="spinner" /> : <ImageIcon size={18} />}
            {t(pending ? 'exportCreating' : 'exportCreate')}
          </button>
          {report.stats.some((stat) => stat.tone === 'higher' && stat.value > 0) &&
            !report.advice && <p role="status">{t('exportAdviceMissing')}</p>}
        </>
      )}
      {error?.key === key && (
        <p className="fp-report-error" role="alert">
          {t(error.message)}
        </p>
      )}
    </section>
  )
}
