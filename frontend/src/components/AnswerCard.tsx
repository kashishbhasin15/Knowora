import { SearchX } from 'lucide-react'
import type { QuestionResponse } from '../types'

export default function AnswerCard({
  r
}: {
  r: QuestionResponse
}) {

  if (!r.answered || !r.answer) {
    return (
      <div className="glass ans none">

        <SearchX size={20} />

        <div>
          <b>No answer found in this context</b>

          <p>
            KNOWORA could not find sufficient information
            in the supplied text. Try rephrasing your
            question or adding more context.
          </p>
        </div>

      </div>
    )
  }

  const passage = r.sourcePassage
  const span = r.span

  const isGeneratedAnswer =
    r.answerOrigin === 'gemini_fallback' ||
    r.answerOrigin === 'nemo_gemini'

  const showConfidence =
    !isGeneratedAnswer &&
    typeof r.confidence === 'number' &&
    Number.isFinite(r.confidence) &&
    r.confidence >= 0 &&
    r.confidence <= 1

  const confidenceText = showConfidence
    ? `${((r.confidence ?? 0) * 100).toFixed(1)}%`
    : null

  return (
    <div className="glass ans">

      <small>Answer</small>

      <div
        className="ans-text"
        style={{
          whiteSpace: 'pre-wrap',
          overflowWrap: 'anywhere',
          lineHeight: 1.7
        }}
      >
        {r.answer}
      </div>

      {passage && (
        <>
          <small>Source passage</small>

          <p
            className="passage"
            style={{
              whiteSpace: 'pre-wrap',
              overflowWrap: 'anywhere'
            }}
          >
            {span &&
            span.start >= 0 &&
            span.end <= passage.length &&
            span.end > span.start ? (
              <>
                {passage.slice(0, span.start)}

                <mark>
                  {passage.slice(span.start, span.end)}
                </mark>

                {passage.slice(span.end)}
              </>
            ) : (
              passage
            )}
          </p>
        </>
      )}

      <div className="meta">

        {confidenceText && (
          <span>
            Model confidence {confidenceText}
          </span>
        )}

        {passage && (
          <span>
            Source passage available
          </span>
        )}

      </div>

    </div>
  )
}