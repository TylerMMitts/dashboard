import type { Letter } from './logic/letters'

/** "December 14, 2026". Parsed by hand: `new Date('YYYY-MM-DD')` would be UTC. */
export const longDate = (day: string) => {
  const [y, m, d] = day.split('-').map(Number)
  return new Date(y!, m! - 1, d).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })
}

/** A museum letter: stationery with a stamp, a postmark and a wax seal, and its quote. */
export function QuoteLetter({ letter }: { letter: Letter }) {
  const { achievement, day, quote } = letter
  return (
    <figure className="quote-letter">
      <svg viewBox="0 0 120 52" className="quote-letter-stamp" aria-hidden="true">
        {/* Postmark: a ring and wavy cancel lines */}
        <circle cx="32" cy="26" r="20" fill="none" strokeWidth="1.4" opacity=".55" />
        <circle cx="32" cy="26" r="15" fill="none" strokeWidth=".9" opacity=".4" />
        {[16, 24, 32].map((y) => (
          <path key={y} d={`M2 ${y}c6-4 10 4 16 0s10 4 16 0 10 4 16 0 10 4 16 0`} fill="none" strokeWidth="1.1" opacity=".45" />
        ))}
        {/* Stamp, with a paper plane on it */}
        <path d="M78 4h38v44H78z" fill="#f3b6c0" strokeWidth="1.4" strokeDasharray="2.2 1.6" />
        <path d="M84 34l26-14-10 20-4-6z" fill="#faf8f2" strokeWidth="1.3" strokeLinejoin="round" />
        <path d="M96 34l14-14" strokeWidth="1" />
      </svg>
      {quote ? (
        <>
          <blockquote className="quote-letter-text">“{quote.text}”</blockquote>
          <figcaption className="quote-letter-author">— {quote.author}</figcaption>
        </>
      ) : (
        <p className="quote-letter-text text-pencil">This letter is still waiting for its quote. It will fill in when one is added.</p>
      )}
      <div className="quote-letter-foot">
        <svg viewBox="-16 -16 32 32" className="size-10 shrink-0" aria-hidden="true">
          <path d="M0-13c5 0 6 3 9 4s4 5 3 9 1 7-3 9-6 4-9 4-5-3-9-4-4-5-3-9-1-7 3-9 4-4 9-4z" fill="#b8473a" strokeWidth="1.2" />
          <path d="M0-6l2 4 4.5.6-3.3 3 .8 4.4L0 3.8-4 6l.8-4.4-3.3-3L-2-2z" fill="#d9634c" stroke="#7a2c22" strokeWidth=".8" />
        </svg>
        <p className="text-sm text-pencil">
          For {achievement.name.charAt(0).toLowerCase() + achievement.name.slice(1)}, {longDate(day)}
        </p>
      </div>
    </figure>
  )
}
