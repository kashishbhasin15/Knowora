import { useEffect, useRef } from 'react'
import { journey, seg } from '../journey'

export default function ParticleLayer() {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    const context = canvas?.getContext('2d')
    if (!canvas || !context) return

    let dpr = Math.min(window.devicePixelRatio || 1, 1.5)
    const count = window.innerWidth < 768 ? 45 : 110
    const fit = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 1.5)
      canvas.width = Math.floor(window.innerWidth * dpr)
      canvas.height = Math.floor(window.innerHeight * dpr)
    }
    fit()
    window.addEventListener('resize', fit)

    const particles = Array.from({ length: count }, () => ({
      x: Math.random(), y: Math.random(), z: 0.3 + Math.random(),
      velocity: 0.0002 + Math.random() * 0.0004,
      color: Math.random() < 0.7 ? '88,234,255' : '169,107,255',
    }))

    let raf = 0
    let last = journey.p
    let velocity = 0

    const draw = () => {
      velocity += (Math.abs(journey.p - last) * 60 - velocity) * 0.1
      last = journey.p
      const boost = 1 + velocity * 30
      const swell = 0.35 + 0.65 * seg(journey.p, 0.5, 0.8)
      context.clearRect(0, 0, canvas.width, canvas.height)

      particles.forEach((particle, i) => {
        particle.y -= particle.velocity * particle.z * boost
        particle.x += Math.sin(particle.y * 9 + i) * 0.0003
        if (particle.y < -0.02) { particle.y = 1.02; particle.x = Math.random() }

        const radius = (1 + particle.z * 2.2) * dpr
        const alpha = (0.25 + 0.5 * particle.z) * swell
        const x = particle.x * canvas.width
        const y = particle.y * canvas.height
        const gradient = context.createRadialGradient(x, y, 0, x, y, radius * 4)
        gradient.addColorStop(0, `rgba(${particle.color},${alpha})`)
        gradient.addColorStop(1, `rgba(${particle.color},0)`)
        context.fillStyle = gradient
        context.beginPath()
        context.arc(x, y, radius * 4, 0, Math.PI * 2)
        context.fill()
      })
      raf = requestAnimationFrame(draw)
    }

    draw()
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', fit)
    }
  }, [])

  return <canvas ref={canvasRef} className="motes" aria-hidden="true" />
}
