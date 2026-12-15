import { useState, type ReactNode } from 'react'
import { SketchCard } from '../ui/SketchCard'
import { heroName } from './logic/hero'
import { QuoteLetter } from './Letter'
import { ACHIEVEMENTS, lettersOf, pinLetter, readLetter } from './logic/letters'
import { MILESTONES } from './logic/museum'
import { play } from './save'
import { count } from './text'
import { ACT_NAMES, SCENES } from './logic/story'
import type { Act, GameSave } from './logic/types'
import { StaffFigure, StickyNote } from './scene/art'
import { ItemDrawing } from './scene/items'
import { PlaneDrawing } from './scene/PlaneDrawing'

/** The museum wall: a paper diorama for every milestone reached, and the story so far. */
export function Museum({ save }: { save: GameSave }) {
  const reached = MILESTONES.filter((m) => save.museum[m.id])
  if (reached.length === 0 && lettersOf(save).length === 0) return null
  return (
    <SketchCard title={`${heroName(save)}'s museum`}>
      <Letters save={save} />
      <h3 className="text-xl">Milestones</h3>
      <p className="text-base text-pencil">
        {reached.length} of {MILESTONES.length} milestones, each kept as a little paper diorama.
      </p>
      <ul className="mt-2 grid grid-cols-3 gap-2">
        {MILESTONES.map((m) => {
          const day = save.museum[m.id]
          return (
            <li key={m.id} className="text-center">
              <svg viewBox="-40 -58 80 66" className={`scene w-full rounded-sm border border-ink/30 ${day ? 'bg-sheet' : 'bg-ink/5'}`} role="img" aria-label={day ? m.name : 'Not reached yet'}>
                <path d="M-36 2h72" strokeWidth="1.2" opacity=".5" />
                {day ? DIORAMAS[m.id] : <text y="-18" textAnchor="middle" fontSize="22" fill="currentColor" stroke="none" opacity=".35">?</text>}
              </svg>
              <p className="text-sm leading-tight">{day ? m.name : 'Not yet'}</p>
              {day && <p className="text-xs text-pencil">{dateText(day)}</p>}
            </li>
          )
        })}
      </ul>
      <Journal save={save} />
    </SketchCard>
  )
}

/** Letters for real-life achievements. A new one waits sealed until it's opened. */
function Letters({ save }: { save: GameSave }) {
  const letters = lettersOf(save)
  const [picked, setPicked] = useState<string | null>(null)
  const firstUnread = letters.find((l) => l.quote && !l.read)
  const shown = letters.find((l) => l.achievement.id === picked) ?? null
  const shownId = shown?.achievement.id
  const open = (id: string | null) => {
    setPicked(id)
    if (id) void play((s) => readLetter(s, id))
  }

  return (
    <div id="museum-letters" className="mb-4 scroll-mt-4">
      <h3 className="text-xl">Letters</h3>
      <p className="text-base text-pencil">
        {letters.length === 0
          ? 'Finishing real tasks earns letters: the first task, 10 tasks, a day with everything done, and more. Each has a quote on it.'
          : `${count(letters.length, 'letter')} so far, for finished tasks and days with everything done. ${
              ACHIEVEMENTS.length > letters.length ? `Next: ${ACHIEVEMENTS.find((a) => !save.achievements[a.id])!.name.toLowerCase()}.` : 'That is all of them.'
            }`}
      </p>
      {letters.length > 0 && (
        <ul className="mt-2 flex flex-wrap gap-2">
          {letters.map((l) => (
            <li key={l.achievement.id}>
              <button className="chip px-3" aria-pressed={l.achievement.id === shownId} onClick={() => open(l.achievement.id === shownId ? null : l.achievement.id)}>
                {l.quote && !l.read ? '✉ New: ' : ''}
                {l.achievement.name}
              </button>
            </li>
          ))}
        </ul>
      )}
      {!shown && firstUnread && (
        <button className="btn btn-main mt-3" onClick={() => open(firstUnread.achievement.id)}>
          ✉ Open the new letter
        </button>
      )}
      {shown && (
        <div className="mt-3">
          <QuoteLetter letter={shown} />
          {shown.quote && (
            <div className="mt-2 flex flex-wrap gap-2">
              {save.pinnedLetter === shownId ? (
                <button className="btn" onClick={() => void play((s) => pinLetter(s, null))}>
                  Unpin from the Dashboard
                </button>
              ) : (
                <button className="btn btn-main" onClick={() => void play((s) => pinLetter(s, shownId!))}>
                  Pin to the Dashboard
                </button>
              )}
              <button className="btn" onClick={() => open(null)}>
                Put it away
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

/** "Dec 14, 2026". Parsed by hand: `new Date('YYYY-MM-DD')` would be UTC. */
const dateText = (day: string) => {
  const [y, m, d] = day.split('-').map(Number)
  return new Date(y!, m! - 1, d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}

/** The scenes already seen, to read again. */
function Journal({ save }: { save: GameSave }) {
  const hero = heroName(save)
  const acts = ([1, 2, 3, 4] as Act[]).filter((act) => SCENES.some((s) => s.act === act && save.story.seen.includes(s.id)))
  if (acts.length === 0) return null
  return (
    <div className="mt-3">
      <h3 className="text-xl">The story so far</h3>
      {acts.map((act) => (
        <details key={act} className="border-t border-ink/15 py-1">
          <summary className="min-h-11 cursor-pointer content-center">
            Act {act}: {ACT_NAMES[act]}
          </summary>
          {SCENES.filter((s) => s.act === act && save.story.seen.includes(s.id)).map((scene) => (
            <div key={scene.id} className="mb-2 text-base">
              {scene.lines.map(([speaker, line], i) => (
                <p key={i}>
                  {speaker ? <span className="font-brush">{speaker === 'Hero' ? hero : speaker}: </span> : null}
                  <span className={speaker ? '' : 'italic'}>{line}</span>
                </p>
              ))}
            </div>
          ))}
        </details>
      ))}
    </div>
  )
}

const plain = { body: '#faf8f2', trim: '#c8674f', mark: 'None' } as const
const plane = (level: number) => ({
  parts: { capacity: level, lift: level, range: level, speed: level, fuel: level, landing: level },
  paint: plain,
})
const House = ({ roof, children }: { roof: string; children?: ReactNode }) => (
  <>
    <path d="M-20 0v-22h40V0z" fill="#faf8f2" />
    <path d="M-25-21 0-40l25 19z" fill={roof} />
    {children}
  </>
)

/** Little scenes, drawn on an 80 × 66 card with the ground at y = 0. */
const DIORAMAS: Record<string, ReactNode> = {
  'first-note': <g transform="translate(0 -12) scale(1.6)"><StickyNote color={0} /></g>,
  'open-sign': (
    <>
      <path d="M-14 0v-26M14 0v-26" />
      <path d="M-20-44h40v18h-40z" fill="#c8674f" />
      <text y="-31" textAnchor="middle" fontSize="11" fill="#faf8f2" stroke="none" fontFamily="var(--font-brush)">OPEN</text>
    </>
  ),
  'first-plane': <g transform="translate(0 -22) scale(0.9)"><PlaneDrawing plane={plane(0)} /></g>,
  crane: <g transform="translate(0 2) scale(1.1)"><ItemDrawing kind="crane-statue" color="#faf8f2" /></g>,
  'plane-workshop': (
    <House roof="#b9cbd6">
      <path d="M-6 0v-12h12V0z" fill="#c99a6c" />
      <path d="M8-50l18-6-8 12-3-4z" fill="#faf8f2" strokeWidth="1.4" />
    </House>
  ),
  'second-counter': (
    <>
      <path d="M-22 0v-16h44V0z" fill="#c99a6c" />
      {[0, 1, 2, 3].map((i) => <path key={i} d={`M${-24 + i * 12}-30h12v8h-12z`} fill={i % 2 ? '#faf8f2' : '#7fa8b8'} strokeWidth="1.3" />)}
      <path d="M-22-22v6M22-22v6" />
    </>
  ),
  school: (
    <>
      {[0, 1, 2, 3, 4].map((i) => (
        <path key={i} d={`M${-28 + i * 12}-${6 + (i % 2) * 8}l10-3-4 6-2-2z`} fill="#faf8f2" strokeWidth="1.2" />
      ))}
      <path d="M-14-30h28v14h-28z" fill="#f2d05c" />
      <text y="-20" textAnchor="middle" fontSize="8" fill="currentColor" stroke="none">× 50</text>
    </>
  ),
  'first-hire': <StaffFigure job="runner" color="#e9a15f" mood="working" />,
  'paint-shop': (
    <>
      {['#c8674f', '#f2d05c', '#5f8a6b', '#4f7393'].map((c, i) => (
        <g key={c} transform={`translate(${-24 + i * 16} 0)`}>
          <path d="M-6 0v-12h12V0z" fill={c} />
          <ellipse cy="-12" rx="6" ry="2" fill={c} />
        </g>
      ))}
      <path d="M10-20l12-24" strokeWidth="2.4" />
      <path d="M20-44l3 1c2-4 2-7 0-10-2 3-3 6-3 9z" fill="#c65b78" strokeWidth="1.3" />
    </>
  ),
  hangar: (
    <>
      <path d="M-28 0c0-34 56-34 56 0z" fill="#cfd9c9" />
      <path d="M-10 0v-16h20V0z" fill="#55504a" />
    </>
  ),
  'big-order': (
    <>
      {[[-14, 0], [6, 0], [-4, -14]].map(([x, y], i) => (
        <g key={i} transform={`translate(${x} ${y})`}>
          <path d="M-10 0v-14h20V0z" fill="#c99a6c" />
          <path d="M0-14V0M-10-7h20" strokeWidth="1.2" />
        </g>
      ))}
      <path d="M18-42l3 6 6 1-5 4 1 6-5-3-5 3 1-6-5-4 6-1z" fill="#f2d05c" strokeWidth="1.2" />
    </>
  ),
  'factory-floor': (
    <>
      <path d="M-28 0v-26h56V0z" fill="#eed9c4" />
      <path d="M-30-26h60v-4h-60z" fill="#d98e73" />
      <path d="M-18-30v-14h6v14M6-30v-12h6v12" fill="#faf8f2" />
      <circle cx="-14" cy="-50" r="4" fill="#faf8f2" strokeWidth="1.2" />
      <circle cx="-9" cy="-56" r="3" fill="#faf8f2" strokeWidth="1.2" />
    </>
  ),
  'first-line': (
    <>
      <path d="M-32-4h64v6h-64z" fill="#8f8a80" />
      {[-20, 0, 20].map((x) => <path key={x} d={`M${x - 8}-6l14-5-5 6-2-2z`} fill="#faf8f2" strokeWidth="1.2" />)}
      <circle cx="-28" cy="2" r="3" fill="#55504a" />
      <circle cx="28" cy="2" r="3" fill="#55504a" />
    </>
  ),
  vip: (
    <>
      <path d="M-8 0v-14h16V0z" fill="#c99a6c" />
      <path d="M-11-14h22l-3-4h-16z" fill="#c65b78" strokeWidth="1.3" />
      <path d="M0-50l4 8 9 1-7 6 2 9-8-5-8 5 2-9-7-6 9-1z" fill="#f2d05c" />
    </>
  ),
  'event-item': <g transform="translate(0 2) scale(0.75)"><ItemDrawing kind="paper-tree" color="#5f8a6b" /></g>,
}
