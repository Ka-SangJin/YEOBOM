import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Volume2, Square } from 'lucide-react'

const labels = {
  ko: ['한국어 음성 재생', '재생 중지', '음성을 재생할 수 없어요.'],
  en: ['Play Korean audio', 'Stop audio', 'Audio unavailable.'],
  ja: ['韓国語音声を再生', '再生停止', '音声を再生できません。'],
  zh: ['播放韩语语音', '停止播放', '无法播放语音。'],
}

export default function KoreanSpeechButton({
  text,
}: {
  text: string
}) {
  const { i18n } = useTranslation()
  const language = i18n.language.split('-')[0]
  const words = labels[language as keyof typeof labels] ?? labels.en

  const [playing, setPlaying] = useState(false)
  const [error, setError] = useState(false)
  const speechRef = useRef<SpeechSynthesisUtterance | null>(null)

  const supported =
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    'SpeechSynthesisUtterance' in window

  useEffect(() => {
    return () => {
      if (speechRef.current) {
        speechRef.current = null
        window.speechSynthesis.cancel()
      }
    }
  }, [])

  function speak() {
    if (!supported || !text.trim()) return

    if (speechRef.current) {
      speechRef.current = null
      window.speechSynthesis.cancel()
      setPlaying(false)
      return
    }

    setError(false)

    try {
      const utterance = new SpeechSynthesisUtterance(text)
      utterance.lang = 'ko-KR'
      utterance.rate = 0.9

      const voices = window.speechSynthesis.getVoices()
      const koreanVoices = voices.filter(
        (voice) => voice.lang.toLowerCase().startsWith('ko')
      )

      const voice =
        koreanVoices.find((voice) => voice.localService) ??
        koreanVoices[0]

      if (voice) utterance.voice = voice

      utterance.onend = () => {
        if (speechRef.current !== utterance) return
        speechRef.current = null
        setPlaying(false)
      }

      utterance.onerror = () => {
        if (speechRef.current !== utterance) return
        speechRef.current = null
        setPlaying(false)
        setError(true)
      }

      speechRef.current = utterance
      setPlaying(true)
      window.speechSynthesis.speak(utterance)
    } catch {
      speechRef.current = null
      setPlaying(false)
      setError(true)
    }
  }

  if (!supported) return null

  return (
    <>
      <button
        type="button"
        className="fp-tts-button"
        onClick={speak}
      >
        {playing ? <Square size={17} /> : <Volume2 size={19} />}
        {playing ? words[1] : words[0]}
      </button>
      {error && <small role="alert">{words[2]}</small>}
    </>
  )
}