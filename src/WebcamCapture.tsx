import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Camera, LoaderCircle, X } from 'lucide-react'

type Props = {
  onCapture: (file: File) => void
  onClose: () => void
}

export default function WebcamCapture({ onCapture, onClose }: Props) {
  const { t } = useTranslation()
  const videoRef = useRef<HTMLVideoElement>(null)
  const [ready, setReady] = useState(false)
  const [capturing, setCapturing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [retry, setRetry] = useState(0)
  const activeRef = useRef(true)

  useEffect(() => {
    activeRef.current = true
    let active = true
    let stream: MediaStream | null = null
    const mountedVideo = videoRef.current
    // Defer until the current mount is retained, avoiding duplicate opening
    // of a camera during React development StrictMode's effect replay.
    const timer = setTimeout(async () => {
      setReady(false)
      setError(null)
      if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
        if (active) setError('webcamSecureRequired')
        return
      }
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { width: { ideal: 1920 }, height: { ideal: 1080 } },
          audio: false,
        })
        if (!active || !videoRef.current) {
          stream.getTracks().forEach((track) => track.stop())
          return
        }
        const video = videoRef.current
        video.srcObject = stream
        await video.play()
        if (active && video.videoWidth > 0) setReady(true)
      } catch (err) {
        stream?.getTracks().forEach((track) => track.stop())
        if (!active) return
        const name = err instanceof DOMException ? err.name : ''
        setError(
          name === 'NotAllowedError'
            ? 'webcamPermission'
            : name === 'NotFoundError'
              ? 'webcamNotFound'
              : 'webcamUnavailable',
        )
      }
    }, 0)

    return () => {
      active = false
      activeRef.current = false
      clearTimeout(timer)
      stream?.getTracks().forEach((track) => track.stop())
      if (mountedVideo) mountedVideo.srcObject = null
    }
  }, [retry])

  async function capture() {
    const video = videoRef.current
    if (!ready || capturing || !video?.videoWidth || !video.videoHeight) return
    setCapturing(true)
    try {
      const canvas = document.createElement('canvas')
      canvas.width = video.videoWidth
      canvas.height = video.videoHeight
      const ctx = canvas.getContext('2d')
      if (!ctx) throw new Error('Canvas unavailable')
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height)
      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, 'image/jpeg', 0.93),
      )
      if (!blob) throw new Error('Photo failed')
      if (activeRef.current) {
        onCapture(new File([blob], `webcam-${Date.now()}.jpg`, { type: 'image/jpeg' }))
      }
    } catch {
      if (activeRef.current) {
        if (video.srcObject instanceof MediaStream)
          video.srcObject.getTracks().forEach((track) => track.stop())
        setReady(false)
        setError('webcamCaptureFailed')
      }
    } finally {
      if (activeRef.current) setCapturing(false)
    }
  }

  return (
    <div className="fp-webcam">
      <div className="fp-webcam-heading">
        <strong>{t('webcamTitle')}</strong>
        <button
          type="button"
          className="fp-webcam-close"
          onClick={onClose}
          aria-label={t('webcamClose')}
        >
          <X size={20} />
        </button>
      </div>
      <video
        ref={videoRef}
        autoPlay
        muted
        playsInline
        className={error ? 'fp-webcam-hidden' : ''}
        onLoadedData={() => {
          if (videoRef.current?.videoWidth) setReady(true)
        }}
      />
      {error ? (
        <div className="fp-webcam-error" role="alert">
          <p>{t(error)}</p>
          <p>{t('webcamGalleryHint')}</p>
          <button
            type="button"
            className="fp-webcam-secondary"
            onClick={() => {
              setReady(false)
              setError(null)
              setRetry((value) => value + 1)
            }}
          >
            {t('webcamRetry')}
          </button>
        </div>
      ) : (
        <>
          {!ready && (
            <p className="fp-webcam-wait" role="status">
              <LoaderCircle size={16} className="spinner" />
              {t('webcamLoading')}
            </p>
          )}
          <button
            type="button"
            className="fp-webcam-shutter"
            disabled={!ready || capturing}
            onClick={() => void capture()}
          >
            <Camera size={19} />
            {t('webcamCapture')}
          </button>
        </>
      )}
    </div>
  )
}
