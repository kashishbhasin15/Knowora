import { useEffect, useRef } from 'react'
import { journey, reducedMotion } from '../journey'

export default function VideoStage() {
  const videoRef = useRef<HTMLVideoElement>(null)

  useEffect(() => {
    const video = videoRef.current
    if (!video) return

    let raf = 0
    let last = -1
    let current = 0
    let mouseX = 0, mouseY = 0, easedX = 0, easedY = 0

    const move = (event: PointerEvent) => {
      mouseX = event.clientX / window.innerWidth - 0.5
      mouseY = event.clientY / window.innerHeight - 0.5
      document.documentElement.style.setProperty('--mx', `${event.clientX}px`)
      document.documentElement.style.setProperty('--my', `${event.clientY}px`)
    }

    const ready = () => {
      video.pause()
      if (reducedMotion() && Number.isFinite(video.duration)) {
        video.currentTime = Math.max(0, video.duration - 0.05)
      }
    }

    const tick = () => {
      if (video.duration && Number.isFinite(video.duration)) {
        const target = Math.min(journey.p, 0.999) * video.duration
        current += (target - current) * 0.2
        if (Math.abs(current - last) > 1 / 60 && video.readyState >= HTMLMediaElement.HAVE_METADATA) {
          video.currentTime = Math.min(current, Math.max(0, video.duration - 0.02))
          last = current
        }
      }

      easedX += (mouseX - easedX) * 0.05
      easedY += (mouseY - easedY) * 0.05
      const finalScene = journey.p > 0.8 ? (journey.p - 0.8) / 0.2 : 0
      video.style.transform =
        `translate3d(${easedX * -10 + finalScene * 3.5}vw,${easedY * -6}px,0) scale(1.04)`
      raf = requestAnimationFrame(tick)
    }

    window.addEventListener('pointermove', move)
    video.addEventListener('loadedmetadata', ready)
    if (video.readyState >= HTMLMediaElement.HAVE_METADATA) ready()
    raf = requestAnimationFrame(tick)

    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('pointermove', move)
      video.removeEventListener('loadedmetadata', ready)
    }
  }, [])

  return (
    <video
      ref={videoRef}
      className="video"
      src="/journey.mp4"
      poster="/poster.jpg"
      muted
      playsInline
      preload="auto"
      disablePictureInPicture
      aria-label="KNOWORA cinematic digital library walkthrough"
    />
  )
}
