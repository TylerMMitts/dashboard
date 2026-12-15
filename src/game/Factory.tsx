import { SketchCard } from '../ui/SketchCard'
import { PART_IDS, PARTS, type PartId } from './logic/catalog'
import {
  buyLine,
  buyStation,
  canBuyLine,
  canBuyStation,
  changeLine,
  hasLines,
  hasStations,
  linePlanePrice,
  lineName,
  lineState,
  MAX_LEVEL,
  nextLinePrice,
  setStation,
  STATION_PRICE,
} from './logic/factory'
import { isHired } from './logic/staff'
import type { FactoryLine, GameSave } from './logic/types'
import { play } from './save'
import { priceText } from './text'

const LEVELS = Array.from({ length: MAX_LEVEL + 1 }, (_, i) => i)
/** "Level 2: 3 parcels" */
const levelText = (part: PartId, level: number) => `Level ${level}: ${PARTS[part].describe(PARTS[part].levels[level]!)}`

/** Where the machines are. They're run from the game window. */
export function Factory({ save }: { save: GameSave }) {
  if (!hasStations(save)) return null
  return (
    <SketchCard title="Machines">
      <ul className="list-disc pl-5 text-base text-pencil">
        <li>Part stations: the Stations tab at the workbench inside the Plane Workshop.</li>
        <li>{hasLines(save) ? 'Factory lines: tap the Factory Floor across the side street.' : 'Factory lines come with the Factory Floor.'}</li>
        <li>Notes and coins the staff and machines leave for you: the HIRING board.</li>
      </ul>
    </SketchCard>
  )
}

/** Part stations, for the workbench window. */
export function Stations({ save }: { save: GameSave }) {
  const maker = save.employees.find((e) => e.job === 'maker')
  return (
    <div>
      <p className="text-base text-pencil">
        Each one keeps one part of every plane up to a level, at the usual price. Your plane maker runs them once every space has a plane.
      </p>
      {!isHired(save, 'maker') && <p className="bg-sticky px-1 text-base">Hire a plane maker to run them.</p>}
      {maker && !maker.on && <p className="bg-sticky px-1 text-base">{maker.name} has the day off, so the stations are idle.</p>}
      <ul className="divide-y divide-ink/15">
        {PART_IDS.map((part) => {
          const station = save.stations[part]
          return (
            <li key={part} className="flex min-h-11 flex-wrap items-center gap-x-2 py-1">
              <span className="flex-1">{PARTS[part].name}</span>
              {station ? (
                <>
                  <label className="flex min-h-11 items-center gap-1">
                    <input
                      type="checkbox"
                      className="check"
                      checked={station.on}
                      aria-label={`${PARTS[part].name} station on`}
                      onChange={(e) => {
                        const on = e.target.checked
                        void play((s) => setStation(s, part, { on }))
                      }}
                    />
                    On
                  </label>
                  <label className="field basis-full">
                    <span className="sr-only">{PARTS[part].name} station: upgrade planes to</span>
                    <select
                      value={station.target}
                      onChange={(e) => {
                        const target = Number(e.target.value)
                        void play((s) => setStation(s, part, { target }))
                      }}
                    >
                      {LEVELS.map((n) => (
                        <option key={n} value={n}>
                          {levelText(part, n)}
                        </option>
                      ))}
                    </select>
                  </label>
                </>
              ) : (
                <button
                  className="btn"
                  disabled={!canBuyStation(save, part)}
                  aria-label={`Buy a ${PARTS[part].name.toLowerCase()} station`}
                  onClick={() => void play((s) => buyStation(s, part))}
                >
                  Buy, {priceText(STATION_PRICE)}
                </button>
              )}
            </li>
          )
        })}
      </ul>
    </div>
  )
}

/** Factory lines, for the window over the Factory Floor. */
export function Lines({ save }: { save: GameSave }) {
  const linePrice = nextLinePrice(save)
  return (
    <div>
      <p className="text-base text-pencil">Lines fold planes to a design and keep them up to it, for a quarter less than upgrading by hand.</p>
      {save.lines.map((line) => (
        <Line key={line.id} save={save} line={line} />
      ))}
      {linePrice && (
        <button className="btn mt-2" disabled={!canBuyLine(save)} onClick={() => void play(buyLine)}>
          Build {save.lines.length === 0 ? 'a line' : 'another line'}, {priceText(linePrice)}
        </button>
      )}
    </div>
  )
}

function Line({ save, line }: { save: GameSave; line: FactoryLine }) {
  const name = lineName(line)
  const update = (change: Parameters<typeof changeLine>[2]) => void play((s) => changeLine(s, line.id, change))
  const { working, text } = lineState(save, line)
  return (
    <section className="mt-2 border-t border-ink/15 pt-2" aria-label={name}>
      <div className="flex items-center gap-2">
        <h4 className="flex-1 text-lg">{name}</h4>
        <label className="flex min-h-11 items-center gap-1">
          <input type="checkbox" className="check" checked={line.on} onChange={(e) => update({ on: e.target.checked })} />
          On
        </label>
      </div>
      <p className={`text-base ${working ? '' : 'text-pencil'}`}>{text}</p>
      <div className="mt-1 grid gap-1">
        {PART_IDS.map((part) => (
          <label key={part} className="field">
            <span>{PARTS[part].name}</span>
            <select
              value={line.design[part]}
              onChange={(e) =>
                update({
                  design: { ...line.design, [part]: Number(e.target.value) },
                })
              }
            >
              {LEVELS.map((n) => (
                <option key={n} value={n}>
                  {levelText(part, n)}
                </option>
              ))}
            </select>
          </label>
        ))}
      </div>
      <p className="mt-1 text-base">A new plane like this: {priceText(linePlanePrice(line))}</p>
      <label className="flex min-h-11 items-center gap-2">
        <input type="checkbox" className="check" checked={line.fold} onChange={(e) => update({ fold: e.target.checked })} />
        Fold new planes into empty spaces
      </label>
      <label className="field">
        <span>Planes it upgrades</span>
        <select value={line.which} onChange={(e) => update({ which: e.target.value as FactoryLine['which'] })}>
          <option value="own">Only the ones it folded</option>
          <option value="all">Every plane</option>
        </select>
      </label>
    </section>
  )
}
