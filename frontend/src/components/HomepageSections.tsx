import { Link } from 'react-router-dom'
import { useEffect, useRef } from 'react'

const steps = [
  ['Upload', 'Add PDFs, papers and notes. Each file becomes part of one searchable workspace.'],
  ['Ask', 'Write your question the way you would ask a colleague.'],
  ['Verify', 'Read the answer next to the passage it came from.'],
]
const caps = [
  ['Questions in plain language', 'No query syntax. Ask about a figure, a clause or a finding.'],
  ['Answers that cite their source', 'Every answer links to the passage that supports it.'],
  ['Many documents, one place', 'Ask across everything you have uploaded, and keep your history.'],
]
const TYPES = ['PDF', 'Research papers', 'Notes', 'Reports', 'Contracts', 'Manuals', 'Transcripts', 'Articles']

export default function HomepageSections() {
  const root = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const element = root.current
    if (!element) return

    const io = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('in')
          io.unobserve(entry.target)
        }
      })
    }, { threshold: 0.15 })

    element.querySelectorAll('.rv').forEach(el => io.observe(el))

    const handlePointerMove = (event: PointerEvent) => {
      const target = (event.target as HTMLElement).closest('.card') as HTMLElement | null
      if (!target) return
      const rect = target.getBoundingClientRect()
      target.style.setProperty('--cx', `${event.clientX - rect.left}px`)
      target.style.setProperty('--cy', `${event.clientY - rect.top}px`)
    }

    element.addEventListener('pointermove', handlePointerMove)
    return () => {
      io.disconnect()
      element.removeEventListener('pointermove', handlePointerMove)
    }
  }, [])

  return (
    <div className="below" ref={root}>
      <div className="marquee" aria-hidden="true">
        <div>{[...TYPES, ...TYPES, ...TYPES].map((type, i) => <span key={i}>{type}</span>)}</div>
      </div>

      <section id="about" className="sec">
        <h2 className="rv">Documents answer back.</h2>
        <p className="lead rv">
          KNOWORA turns a pile of files into something you can question. It reads what you upload,
          finds the relevant passages and shows where each answer comes from.
        </p>
        <div className="grid3">
          {caps.map(([title, description]) => (
            <article key={title} className="card rv">
              <h3>{title}</h3><p>{description}</p>
            </article>
          ))}
        </div>
      </section>

      <section id="how" className="sec">
        <h2 className="rv">From upload to answer in three steps</h2>
        <ol className="steps">
          {steps.map(([title, description], i) => (
            <li key={title} className="card rv">
              <span className="n">{i + 1}</span><h3>{title}</h3><p>{description}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="sec">
        <div className="rv">
          <h2>Answers you can check</h2>
          <p className="lead">
            An answer is only useful if you can trust it. KNOWORA puts each answer beside the
            original text so you can read the context and decide for yourself.
          </p>
        </div>
      </section>

      <section className="sec final">
        <h2 className="rv">Ask your first question today.</h2>
        <Link className="btn primary rv" to="/signup">Start Exploring</Link>
      </section>

      <footer className="foot">
        <span className="brand">KNOWORA</span>
        <span>© {new Date().getFullYear()} KNOWORA</span>
        <span><Link to="/login">Login</Link><Link to="/signup">Get Started</Link></span>
      </footer>
    </div>
  )
}
