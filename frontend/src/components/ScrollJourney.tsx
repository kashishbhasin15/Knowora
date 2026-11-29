import { Link } from 'react-router-dom'
import { useEffect, useRef } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { journey, seg, reducedMotion } from '../journey'
import VideoStage from './VideoStage'
import ParticleLayer from './ParticleLayer'

gsap.registerPlugin(ScrollTrigger)

const CAPTIONS = [
  { a: 0, b: 0.22, t: 'Every document you own, shelved in one place.' },
  { a: 0.22, b: 0.42, t: 'One table where your questions begin.' },
  { a: 0.42, b: 0.6, t: 'The document you need rises to meet you.' },
  { a: 0.6, b: 0.8, t: 'Open it, and the context unfolds.' },
]
const CHAPTERS = [['Library', 0], ['Table', 0.22], ['Book', 0.42], ['Unfold', 0.6], ['Answers', 0.82]] as const
const PANELS = [
  ['Upload your documents', 'Bring PDFs, research papers, notes and other documents into one intelligent workspace.'],
  ['Ask questions naturally', 'Ask questions about your uploaded material using everyday language.'],
  ['Discover source-backed answers', 'Find relevant information and understand the context behind every answer.'],
]

export default function ScrollJourney() {
  const root = useRef<HTMLElement>(null)
  const caps = useRef<(HTMLParagraphElement | null)[]>([])
  const panels = useRef<(HTMLElement | null)[]>([])
  const dots = useRef<(HTMLLIElement | null)[]>([])
  const elements = useRef<Record<string, HTMLElement | null>>({})

  useEffect(() => {
    const rootEl = root.current
    if (!rootEl) return

    const get = (key: string) => elements.current[key]

    const paint = (rawProgress: number) => {
      const p = Math.max(0, Math.min(1, rawProgress))

      CAPTIONS.forEach((caption, i) => {
        const el = caps.current[i]
        if (!el) return
        const opacity = seg(p, caption.a, caption.a + 0.03) *
          (1 - seg(p, caption.b - 0.03, caption.b))
        el.style.opacity = String(opacity)
        el.style.transform = `translateY(${(1 - opacity) * 18}px)`
        el.style.filter = `blur(${(1 - opacity) * 6}px)`
      })

      PANELS.forEach((_, i) => {
        const el = panels.current[i]
        if (!el) return
        const opacity = seg(p, 0.84 + i * 0.04, 0.93 + i * 0.04)
        el.style.opacity = String(opacity)
        el.style.transform =
          `translate3d(0, ${(1 - opacity) * 40}px, ${(1 - opacity) * -80}px) ` +
          `rotateX(${(1 - opacity) * 18}deg)`
      })

      const hero = get('hero')
      if (hero) {
        const opacity = seg(p, 0.82, 0.92)
        hero.style.opacity = String(opacity)
        hero.style.transform = `translateY(${(1 - opacity) * 24}px)`
        hero.style.pointerEvents = opacity > 0.8 ? 'auto' : 'none'
      }

      const hint = get('hint')
      if (hint) hint.style.opacity = String(1 - seg(p, 0, 0.04))

      const fill = get('fill')
      if (fill) fill.style.transform = `scaleY(${p})`

      const glow = get('glow')
      if (glow) glow.style.opacity = String(0.85 * Math.sin(Math.PI * seg(p, 0.5, 0.78)))

      const grade = get('grade')
      if (grade) grade.style.opacity = String(0.35 + 0.4 * seg(p, 0.4, 1))

      const scrim = get('scrim')
      if (scrim) scrim.style.opacity = String(seg(p, 0.78, 0.9))

      dots.current.forEach((dot, i) => {
        if (!dot) return
        const current = CHAPTERS[i][1]
        const next = CHAPTERS[i + 1]?.[1] ?? 1
        dot.classList.toggle('on', p >= current - 0.001 && p < next)
      })
    }

    paint(0)

    if (reducedMotion()) {
      journey.p = 1
      paint(1)
      return
    }

    const ctx = gsap.context(() => {
      gsap.to(journey, {
        p: 1,
        ease: 'none',
        onUpdate: () => paint(journey.p),
        scrollTrigger: {
          trigger: rootEl,
          start: 'top top',
          end: '+=600%',
          pin: true,
          scrub: 1,
          anticipatePin: 1,
          invalidateOnRefresh: true,
        },
      })
    }, rootEl)

    return () => ctx.revert()
  }, [])

  const setElement = (key: string) => (el: HTMLElement | null) => {
    elements.current[key] = el
  }

  return (
    <section id="home" ref={root} className="journey">
      <div className="stage"><VideoStage /></div>
      <div ref={setElement('grade')} className="layer grade" />
      <div ref={setElement('glow')} className="layer glow" />
      <div ref={setElement('scrim')} className="layer scrim" />
      <ParticleLayer />
      <div className="layer vignette" />
      <div className="layer spot" />
      <i className="brk tl" /><i className="brk tr" /><i className="brk bl" /><i className="brk br" />

      {CAPTIONS.map((caption, i) => (
        <p key={caption.t} ref={el => { caps.current[i] = el }} className="caption" style={{ opacity: 0 }}>
          {caption.t}
        </p>
      ))}

      <div ref={setElement('hint')} className="hint">
        <span className="mouse"><b /></span>Scroll to walk in
      </div>

      <ol className="rail" aria-label="Journey progress">
        <div className="rail-line"><div ref={setElement('fill')} className="rail-fill" /></div>
        {CHAPTERS.map(([name], i) => (
          <li key={name} ref={el => { dots.current[i] = el }}>
            <i />{name}
          </li>
        ))}
      </ol>

      <div ref={setElement('hero')} className="hero" style={{ opacity: 0 }}>
        <h1>Your documents. Your questions. Clear answers.</h1>
        <p>
          Transform complex documents into conversations. Find the information you need,
          understand the context and trace answers back to their sources.
        </p>
        <div className="cta-row">
          <Link className="btn primary" to="/signup">Start Exploring</Link>
          <a className="btn ghost" href="#how">Discover How It Works</a>
        </div>
      </div>

      <div className="panels">
        {PANELS.map(([title, description], i) => (
          <article key={title} ref={el => { panels.current[i] = el }} className="panel" style={{ opacity: 0 }}>
            <h3>{title}</h3><p>{description}</p>
          </article>
        ))}
      </div>
    </section>
  )
}
