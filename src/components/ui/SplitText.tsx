import { Fragment, type ReactNode } from 'react'

/**
 * Splits text into masked units for staggered reveals.
 * - `chars`: each character slides up inside its own mask; screen readers get
 *   the whole string from a visually hidden copy.
 * - `words`: each word is masked; the text stays naturally readable.
 * Animate the inner `[data-split-unit]` spans.
 */
export function SplitText({
  text,
  by = 'words',
  className,
  unitClassName,
  renderWord,
}: {
  text: string
  by?: 'words' | 'chars'
  className?: string
  unitClassName?: string
  /** Optional per-word wrapper, e.g. to style accent words. */
  renderWord?: (word: string, index: number) => ReactNode
}) {
  if (by === 'chars') {
    return (
      <span className={className}>
        <span className="sr-only">{text}</span>
        <span aria-hidden="true">
          {Array.from(text).map((ch, i) => (
            <span key={i} className="mask-line">
              <span data-split-unit className={unitClassName}>
                {ch === ' ' ? '\u00A0' : ch}
              </span>
            </span>
          ))}
        </span>
      </span>
    )
  }

  const words = text.split(' ')
  return (
    <span className={className}>
      {words.map((word, i) => (
        <Fragment key={i}>
          <span className="mask-line">
            <span data-split-unit className={unitClassName}>
              {renderWord ? renderWord(word, i) : word}
            </span>
          </span>
          {i < words.length - 1 ? ' ' : null}
        </Fragment>
      ))}
    </span>
  )
}
