import { SearchX } from 'lucide-react'
import type { QuestionResponse } from '../types'
export default function AnswerCard({ r }: { r: QuestionResponse }) {
  if (!r.answered || !r.answer) return <div className="glass ans none"><SearchX size={20} /><div><b>No answer found in this context</b><p>The model could not find an answer in the text you supplied. Try rephrasing, or add more context.</p></div></div>
  const p = r.sourcePassage, sp = r.span
  return <div className="glass ans"><small>Answer</small><p className="ans-text">{r.answer}</p>
    {p && <><small>Source passage</small><p className="passage">{sp && sp.start >= 0 && sp.end <= p.length && sp.end > sp.start
      ? <>{p.slice(0, sp.start)}<mark>{p.slice(sp.start, sp.end)}</mark>{p.slice(sp.end)}</> : p}</p></>}
    {(typeof r.confidence === 'number' || r.status) && <div className="meta">{typeof r.confidence === 'number' && <span>Confidence {(r.confidence * 100).toFixed(1)}%</span>}{r.status && <span>{r.status}</span>}</div>}</div>
}
