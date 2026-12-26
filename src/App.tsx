import { useFairPriceLanguage, setFairPriceLanguage } from './useFairPriceLanguage'
import ComparisonPanel from './ComparisonPanel'
import DemoExperience from './DemoExperience'
import ReferencePricePanel from './ReferencePricePanel'
import ScanResultEditor from './ScanResultEditor'
import WebcamCapture from './WebcamCapture'
import { normalizeCurrency } from './currency-normalization'
import type { ScanResult } from './comparison'
import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { supabase } from './supabase'
import type { User } from '@supabase/supabase-js'
import {
  ShieldCheck,
  ArrowLeft,
  ArrowRight,
  ScanLine,
  ReceiptText,
  Upload,
  Camera,
  Trash2,
  Globe,
  CheckCircle2,
  Info,
  Sparkles,
  LoaderCircle,
} from 'lucide-react'
import './i18n'
import './App.css'
import './compact-ui-i18n'
import './CompactUI.css'
import './multi-menu-i18n'
import './MultiMenu.css'
import './webcam-i18n'
import './WebcamCapture.css'
import './home-i18n'
import './HomeMenu.css'
import './FairPriceTheme.css'

type Selection = {
  file: File
  preview: string
}

const MENU_LIMIT = 5
const SUPPORTED_TYPES = ['image/jpeg', 'image/png', 'image/webp']

// Large phone photos are resized only if necessary, to keep a batch within
// the inline image request budget. Originals remain available for preview.
async function prepareImage(file: File, targetBytes: number): Promise<File> {
  if (file.size <= targetBytes) return file
  const url = URL.createObjectURL(file)
  try {
    const image = new Image()
    image.src = url
    await image.decode()
    const canvas = document.createElement('canvas')
    const context = canvas.getContext('2d')
    if (!context || !image.naturalWidth || !image.naturalHeight) {
      throw new Error('Image could not be resized')
    }
    const longest = Math.max(image.naturalWidth, image.naturalHeight)
    for (const [maxSize, quality] of [
      [3000, 0.92],
      [2600, 0.88],
      [2200, 0.84],
      [1800, 0.8],
    ]) {
      const scale = Math.min(1, maxSize / longest)
      canvas.width = Math.max(1, Math.round(image.naturalWidth * scale))
      canvas.height = Math.max(1, Math.round(image.naturalHeight * scale))
      context.fillStyle = '#fff'
      context.fillRect(0, 0, canvas.width, canvas.height)
      context.drawImage(image, 0, 0, canvas.width, canvas.height)
      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, 'image/jpeg', quality),
      )
      if (blob && blob.size <= targetBytes) {
        return new File([blob], file.name.replace(/\.[^.]+$/, '') + '.jpg', { type: 'image/jpeg' })
      }
    }
    throw new Error('Image exceeds upload limit')
  } finally {
    URL.revokeObjectURL(url)
  }
}

type UploadCardProps = {
  type: 'menu' | 'receipt'
  result: ScanResult | null
  setResult: (result: ScanResult | null) => void
  cameraOpen: boolean
  setCameraOpen: (open: boolean) => void
}

function UploadCard({ type, result, setResult, cameraOpen, setCameraOpen }: UploadCardProps) {
  const { t } = useTranslation()
  const inputRef = useRef<HTMLInputElement>(null)
  const cameraRef = useRef<HTMLInputElement>(null)

  const isMenu = type === 'menu'
  const limit = isMenu ? MENU_LIMIT : 1
  const [selections, setSelections] = useState<Selection[]>([])
  const selectionRef = useRef<Selection[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const Icon = isMenu ? ScanLine : ReceiptText

  useEffect(() => {
    return () => {
      selectionRef.current.forEach((selection) => URL.revokeObjectURL(selection.preview))
    }
  }, [])

  function replaceSelections(next: Selection[]) {
    selectionRef.current.forEach((selection) => {
      if (!next.includes(selection)) URL.revokeObjectURL(selection.preview)
    })
    selectionRef.current = next
    setSelections(next)
    setResult(null)
    setError(null)
  }

  function selectPhotos(files: File[]) {
    if (!files.length || loading) return
    const old = isMenu ? selectionRef.current : []
    const next = [...old]
    let unsupported = false
    let tooMany = false

    for (const file of files) {
      if (!SUPPORTED_TYPES.includes(file.type) || file.size === 0) {
        unsupported = true
        continue
      }
      if (
        next.some(
          (selection) =>
            selection.file.name === file.name &&
            selection.file.size === file.size &&
            selection.file.lastModified === file.lastModified,
        )
      ) {
        continue
      }
      if (next.length >= limit) {
        tooMany = true
        continue
      }
      next.push({ file, preview: URL.createObjectURL(file) })
    }
    if (next.length > old.length) replaceSelections(next)
    if (unsupported) setError('multiUnsupported')
    else if (tooMany) setError('multiLimitError')
  }

  async function analyzeImage() {
    if (!selections.length || loading) return
    setLoading(true)
    setError(null)
    setResult(null)
    const multi = isMenu && selections.length > 1
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), multi ? 120000 : 90000)

    try {
      const formData = new FormData()
      // Sequential encoding avoids allocating five large canvases at once.
      for (const selection of selections) {
        let file: File
        try {
          file = await prepareImage(selection.file, multi ? 2300000 : 8 * 1024 * 1024)
        } catch {
          setError('multiTooLarge')
          return
        }
        formData.append('image', file)
      }

      const response = await fetch(multi ? '/api/menu-scan' : '/api/scan', {
        method: 'POST',
        body: formData,
        signal: controller.signal,
      })

      if (!response.ok) {
        const data = await response.json().catch(() => null)
        if (data?.code === 'too_many_items') setError('multiTooManyItems')
        else if (data?.code === 'image_limit') setError('multiTooLarge')
        else if (response.status === 429) {
          setError('requestRateLimit')
        } else if ([502, 503, 504].includes(response.status)) {
          setError('requestUnavailable')
        } else {
          setError('failed')
        }
        return
      }

      const data: ScanResult = await response.json()
      setResult({ ...data, currency: normalizeCurrency(data.currency) })
    } catch {
      setError(controller.signal.aborted ? 'requestTimeout' : 'failed')
    } finally {
      clearTimeout(timer)
      setLoading(false)
    }
  }

  function renderPhotos() {
    if (!isMenu) {
      return (
        <div className="preview">
          <img src={selections[0].preview} alt={t(type)} />
        </div>
      )
    }
    return (
      <div className="multi-photo-grid">
        {selections.map((selection, index) => (
          <div className="multi-photo-tile" key={selection.preview}>
            <img src={selection.preview} alt={t('multiPhoto', { n: index + 1 })} />
            <div className="multi-photo-caption">
              <span>{t('multiPhoto', { n: index + 1 })}</span>
              <button
                type="button"
                className="multi-photo-delete"
                disabled={loading}
                aria-label={t('multiRemovePhoto', { n: index + 1 })}
                onClick={() => replaceSelections(selections.filter((value) => value !== selection))}
              >
                <Trash2 size={15} />
              </button>
            </div>
          </div>
        ))}
      </div>
    )
  }

  return (
    <section className="upload-card compact-upload">
      <div className="compact-upload-heading">
        <div className={`feature-icon ${type}`}>
          <Icon size={24} />
        </div>

        <div>
          <h2>{t(type)}</h2>
          <p>{t(`${type}Desc`)}</p>
        </div>
      </div>

      {isMenu && (
        <div className="multi-photo-count">
          <span>{t('multiMenuHint')}</span>
          <strong>
            {selections.length}/{limit}
          </strong>
        </div>
      )}

      {selections.length > 0 &&
        (result ? (
          <details className="compact-photo-details">
            <summary>
              {isMenu ? t('multiViewPhotos', { n: selections.length }) : t('compactViewPhoto')}
            </summary>
            {renderPhotos()}
          </details>
        ) : (
          <>
            {renderPhotos()}
            <div className="selected-message">
              <CheckCircle2 size={16} />
              {isMenu ? t('multiSelected', { n: selections.length }) : t('selected')}
            </div>
          </>
        ))}

      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        multiple={isMenu}
        hidden
        disabled={loading || (isMenu && selections.length >= limit)}
        onChange={(event) => {
          selectPhotos(Array.from(event.currentTarget.files ?? []))
          event.currentTarget.value = ''
        }}
      />

      <input
        ref={cameraRef}
        type="file"
        accept="image/*"
        capture="environment"
        hidden
        disabled={loading || (isMenu && selections.length >= limit)}
        onChange={(event) => {
          const file = event.currentTarget.files?.[0]
          if (file) selectPhotos([file])
        }}
      />

      <div className="photo-actions">
        <button
          className="upload-button camera-button"
          type="button"
          disabled={loading || cameraOpen || (isMenu && selections.length >= limit)}
          onClick={() => {
            // Native capture works on mobile, including local Wi-Fi HTTP.
            // Desktop uses a live camera preview rather than file selection.
            const mobile =
              /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) ||
              (/Macintosh/i.test(navigator.userAgent) && navigator.maxTouchPoints > 1)
            if (mobile) {
              if (cameraRef.current) {
                cameraRef.current.value = ''
                cameraRef.current.click()
              }
            } else {
              setCameraOpen(true)
            }
          }}
        >
          <Camera size={19} />
          {t(selections.length ? (isMenu ? 'multiTakeAnother' : 'retakePhoto') : 'takePhoto')}
        </button>

        <button
          className="upload-button gallery-button"
          type="button"
          disabled={loading || (isMenu && selections.length >= limit)}
          onClick={() => {
            setCameraOpen(false)
            inputRef.current?.click()
          }}
        >
          <Upload size={19} />
          {t(selections.length ? (isMenu ? 'multiAddGallery' : 'change') : 'chooseGallery')}
        </button>
      </div>

      {cameraOpen && (
        <WebcamCapture
          onCapture={(file) => {
            selectPhotos([file])
            setCameraOpen(false)
          }}
          onClose={() => setCameraOpen(false)}
        />
      )}

      {selections.length > 0 && (
        <div className="compact-scan-actions">
          <button
            className="analyze-button"
            type="button"
            disabled={loading || cameraOpen}
            onClick={analyzeImage}
          >
            {loading ? <LoaderCircle size={19} className="spinner" /> : <Sparkles size={19} />}

            {t(
              loading
                ? 'analyzing'
                : result
                  ? 'compactReanalyze'
                  : isMenu && selections.length > 1
                    ? 'multiAnalyze'
                    : 'analyze',
              { n: selections.length },
            )}
          </button>

          <button
            className="remove-button"
            type="button"
            disabled={loading || cameraOpen}
            onClick={() => {
              replaceSelections([])
            }}
          >
            <Trash2 size={16} />
            {t(isMenu ? 'multiClear' : 'remove')}
          </button>
        </div>
      )}

      {error && (
        <div className="error-message" role="alert">
          {t(error)}
        </div>
      )}

      {result && (
        <div className="compact-scan-result">
          <div className="compact-scan-status">
            <CheckCircle2 size={20} />
            <strong>{t('compactRecognized', { n: result.items.length })}</strong>
          </div>

          {result.documentType !== type && <div className="warning-message">{t('mismatch')}</div>}

          <ScanResultEditor result={result} onSave={setResult} />

          <p className="compact-verify-notice">{t('verify')}</p>
        </div>
      )}
    </section>
  )
}

type Mode = 'menu' | 'receipt' | 'compare'

const homeModes = [
  { id: 'menu', Icon: ScanLine, title: 'homeMenuTitle', description: 'homeMenuDesc' },
  { id: 'receipt', Icon: ReceiptText, title: 'homeReceiptTitle', description: 'homeReceiptDesc' },
  { id: 'compare', Icon: ShieldCheck, title: 'homeCompareTitle', description: 'homeCompareDesc' },
] as const

const AUTH_TEXT = {
  ko: {
    login: 'Google 로그인',
    logout: '로그아웃',
    account: '내 계정',
    error: '인증에 실패했습니다. 다시 시도해 주세요.',
  },
  en: {
    login: 'Sign in with Google',
    logout: 'Sign out',
    account: 'My account',
    error: 'Authentication failed. Please try again.',
  },
  ja: {
    login: 'Googleでログイン',
    logout: 'ログアウト',
    account: 'マイアカウント',
    error: '認証に失敗しました。もう一度お試しください。',
  },
  zh: {
    login: '使用 Google 登录',
    logout: '退出登录',
    account: '我的账户',
    error: '身份验证失败，请重试。',
  },
}

function App() {
  const { t, i18n } = useTranslation()
  const language = useFairPriceLanguage(i18n)
  const [menuResult, setMenuResult] = useState<ScanResult | null>(null)
  const [receiptResult, setReceiptResult] = useState<ScanResult | null>(null)
  const [activeCamera, setActiveCamera] = useState<'menu' | 'receipt' | null>(null)
  const [home, setHome] = useState(true)
  const [mode, setMode] = useState<Mode>('menu')
  const [openedCompare, setOpenedCompare] = useState(false)
  const [comparisonView, setComparisonView] = useState<'comparison' | 'region'>('comparison')
  const [demoOpen, setDemoOpen] = useState(false)

  const [user, setUser] = useState<User | null>(null)
  const [authReady, setAuthReady] = useState(false)
  const [authBusy, setAuthBusy] = useState(false)
  const [authError, setAuthError] = useState(false)

  const authText = AUTH_TEXT[language as keyof typeof AUTH_TEXT] ?? AUTH_TEXT.en

  const fullName = user?.user_metadata?.full_name

  const displayName =
    typeof fullName === 'string' && fullName.trim() ? fullName : (user?.email ?? authText.account)

  useEffect(() => {
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null)
      setAuthReady(true)
    })

    return () => subscription.unsubscribe()
  }, [])

  async function loginWithGoogle() {
    setAuthBusy(true)
    setAuthError(false)

    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: window.location.origin,
        },
      })

      if (error) throw error
    } catch (error) {
      console.error('Google login failed:', error)
      setAuthError(true)
    } finally {
      setAuthBusy(false)
    }
  }

  async function logout() {
    setAuthBusy(true)
    setAuthError(false)

    try {
      const { error } = await supabase.auth.signOut({
        scope: 'local',
      })

      if (error) throw error
    } catch (error) {
      console.error('Logout failed:', error)
      setAuthError(true)
    } finally {
      setAuthBusy(false)
    }
  }
  function openMode(next: Mode) {
    if (next !== mode || home) setActiveCamera(null)
    setMode(next)
    if (next === 'compare') setOpenedCompare(true)
    setHome(false)
    window.scrollTo({ top: 0, behavior: 'auto' })
  }

  function goHome() {
    setActiveCamera(null)
    setHome(true)
    window.scrollTo({ top: 0, behavior: 'auto' })
    setDemoOpen(false)
  }

  const page = homeModes.find((entry) => entry.id === mode) ?? homeModes[0]

  return (
    <div className="app compact-app fp-home-app">
      <header className="header">
        <div className="header-inner">
          <button
            type="button"
            className="logo fp-logo-home"
            onClick={goHome}
            aria-label={t('homeBack')}
          >
            <ShieldCheck size={31} />
            <div className="fp-brand-copy">
              <span>{language === 'ko' ? '여봄' : 'YEOBOM'}</span>

              <small className="fp-brand-meaning">
                {language === 'ko'
                  ? '여행하며 가격을 살펴봄'
                  : language === 'ja'
                    ? '旅先の価格を確かめる'
                    : language === 'zh'
                      ? '旅途中看清价格'
                      : 'Travel with price clarity'}
              </small>
            </div>
          </button>

          <div className="fp-header-actions">
            <div className="language-selector">
              <Globe size={19} />
              <select
                aria-label={t('langPicker')}
                value={language}
                onChange={(event) => setFairPriceLanguage(i18n, event.target.value)}
              >
                <option value="ko">한국어</option>
                <option value="en">English</option>
                <option value="ja">日本語</option>
                <option value="zh">简体中文</option>
              </select>
            </div>

            {authReady && (
              <div className="fp-auth">
                {user ? (
                  <>
                    <span className="fp-auth-name" title={displayName}>
                      {displayName}
                    </span>
                    <button
                      type="button"
                      className="fp-auth-button"
                      onClick={logout}
                      disabled={authBusy}
                    >
                      {authText.logout}
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    className="fp-auth-button"
                    onClick={loginWithGoogle}
                    disabled={authBusy}
                  >
                    {authText.login}
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </header>

      <main className="main">
        {authError && (
          <p className="fp-auth-error" role="alert">
            {authText.error}
          </p>
        )}
        {authError && (
          <p className="fp-auth-error" role="alert">
            {authText.error}
          </p>
        )}
        {home && !demoOpen && (
          <div className="fp-home">
            <section className="hero fp-home-hero">
              <h1>{t('hero')}</h1>
              <p>{t('description')}</p>
            </section>
            <button
              type="button"
              className="fp-demo-start"
              onClick={() => {
                setActiveCamera(null)
                setDemoOpen(true)
                window.scrollTo({ top: 0, behavior: 'auto' })
              }}
            >
              <Sparkles size={20} />
              {t('demoStart')}
            </button>
            <div className="fp-home-menu">
              {homeModes.map(({ id, Icon, title, description }) => (
                <button
                  type="button"
                  key={id}
                  className={`fp-home-card fp-home-card-${id}`}
                  onClick={() => openMode(id)}
                >
                  <span className="fp-home-icon">
                    <Icon size={24} />
                  </span>
                  <span className="fp-home-card-content">
                    <strong>{t(title)}</strong>
                    <span>{t(description)}</span>
                  </span>
                  <ArrowRight size={20} className="fp-home-arrow" />
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Keep upload cards mounted: selections, previews and edits survive navigation. */}
        {demoOpen && <DemoExperience onExit={goHome} />}
        <div className="fp-workspace" hidden={home}>
          <nav className="fp-workspace-nav" aria-label={t('homeNavigation')}>
            <button type="button" className="fp-back-home" onClick={goHome}>
              <ArrowLeft size={17} />
              {t('homeBack')}
            </button>
            <div className="fp-mode-switch">
              {homeModes.map(({ id, title }) => (
                <button
                  key={id}
                  type="button"
                  aria-pressed={mode === id}
                  className={mode === id ? 'fp-mode-selected' : ''}
                  onClick={() => openMode(id)}
                >
                  {t(title)}
                </button>
              ))}
            </div>
          </nav>
          <section className="hero fp-workspace-hero">
            <h1>{t(page.title)}</h1>
            <p>{t(page.description)}</p>
          </section>

          <div
            className={`feature-grid compact-feature-grid ${mode !== 'compare' ? 'fp-single-upload' : ''}`}
          >
            <div className="fp-upload-slot" hidden={mode === 'receipt'}>
              <UploadCard
                type="menu"
                result={menuResult}
                setResult={setMenuResult}
                cameraOpen={activeCamera === 'menu'}
                setCameraOpen={(open) =>
                  setActiveCamera((previous) =>
                    open ? 'menu' : previous === 'menu' ? null : previous,
                  )
                }
              />
            </div>
            <div className="fp-upload-slot" hidden={mode === 'menu'}>
              <UploadCard
                type="receipt"
                result={receiptResult}
                setResult={setReceiptResult}
                cameraOpen={activeCamera === 'receipt'}
                setCameraOpen={(open) =>
                  setActiveCamera((previous) =>
                    open ? 'receipt' : previous === 'receipt' ? null : previous,
                  )
                }
              />
            </div>
          </div>

          {mode !== 'compare' && (
            <button
              type="button"
              className="fp-open-comparison"
              onClick={() => openMode('compare')}
            >
              <ShieldCheck size={19} />
              {t(mode === 'menu' ? 'homeCompareReceipt' : 'homeCompareMenu')}
              <ArrowRight size={17} />
            </button>
          )}
          {mode === 'compare' && (
            <div className="fp-mode-switch fp-result-tabs">
              <button
                type="button"
                aria-pressed={comparisonView === 'comparison'}
                className={comparisonView === 'comparison' ? 'fp-mode-selected' : ''}
                onClick={() => setComparisonView('comparison')}
              >
                {t('comparisonTitle')}
              </button>

              <button
                type="button"
                aria-pressed={comparisonView === 'region'}
                className={comparisonView === 'region' ? 'fp-mode-selected' : ''}
                onClick={() => setComparisonView('region')}
              >
                {t('referenceTitle')}
              </button>
            </div>
          )}
          <div
            className={`fairprice-comparison-grid ${mode !== 'compare' ? 'fp-single-comparison' : ''}`}
          >
            {openedCompare && (
              <div
                hidden={mode !== 'compare' || comparisonView !== 'comparison'}
                className="fp-panel-slot"
              >
                <ComparisonPanel menu={menuResult} receipt={receiptResult} />
              </div>
            )}
            <div
              className="fp-panel-slot"
              hidden={mode === 'receipt' || (mode === 'compare' && comparisonView !== 'region')}
            >
              <ReferencePricePanel result={menuResult} kind="menu" />
            </div>
            <div className="fp-panel-slot" hidden={mode !== 'receipt'}>
              <ReferencePricePanel result={receiptResult} kind="receipt" />
            </div>
          </div>
        </div>

        <div className="privacy-notice">
          <Info size={18} />
          <span>{t('privacy')}</span>
        </div>
        <footer
          className="yeobom-copyright"
          style={{
            padding: '20px 12px',
            textAlign: 'center',
            fontSize: '12px',
            opacity: 0.65,
          }}
        >
          © 2026 YEOBOM · Ka Sang Jin. All rights reserved.
        </footer>
      </main>
    </div>
  )
}

export default App
