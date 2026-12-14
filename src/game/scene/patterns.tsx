import type { ReactNode } from 'react'
import type { FloorId, WallpaperId } from '../logic/items'
import { HALF_H, HALF_W } from './iso'

/** Wallpaper and floor patterns, drawn flat and then slanted to lie on their surface. */

const INK = { stroke: '#2b2926', strokeOpacity: 0.32, fill: 'none' } as const
const TINT = { fill: '#2b2926', fillOpacity: 0.12, stroke: 'none' } as const

/** In pixels along the wall and up it. */
const WALLPAPER: Record<Exclude<WallpaperId, 'plain-wall'>, { w: number; h: number; art: ReactNode }> = {
  stripes: { w: 17, h: 17, art: <path d="M0 0h8.500v17H0z" {...TINT} /> },
  dots: { w: 15, h: 15, art: <path d="M3 4a2.500 2.500 0 105 0 2.500 2.500 0 10-5 0M10.500 11.500a2.500 2.500 0 105 0 2.500 2.500 0 10-5 0M-4.500 11.500a2.500 2.500 0 105 0 2.500 2.500 0 10-5 0" {...TINT} /> },
  checks: { w: 18, h: 18, art: <path d="M0 0h9v18H0zM0 0h18v9H0z" {...TINT} /> },
  leaves: { w: 24, h: 24, art: <path d="M4 10c0-6 6-7 8-7 0 5-3 8-8 7zM15 21c0-6 6-7 8-7 0 5-3 8-8 7z" {...INK} strokeOpacity={0.5} strokeWidth="1.2" /> },
  bricks: { w: 20, h: 14, art: <path d="M0 0h20M0 7h20M5 0v7M15 7v7" {...INK} strokeWidth="1.2" /> },
  panels: { w: 15, h: 70, art: <path d="M0 0v70M0 28h15" {...INK} strokeWidth="1.4" /> },
  stars: { w: 26, h: 26, art: <path d="M7 2l1.500 4 4 .3-3 2.700 1 4L7 10.800 3.500 13l1-4-3-2.700 4-.3zM20 15l1.200 3 3 .2-2.300 2 .8 3-2.700-1.700-2.700 1.700.8-3-2.300-2 3-.2z" {...TINT} fillOpacity={0.22} /> },
}

/** In hundredths of a tile. */
const FLOOR: Record<Exclude<FloorId, 'bare-floor'>, { w: number; h: number; art: ReactNode }> = {
  planks: { w: 200, h: 66, art: <path d="M0 0h200M0 33h200M60 0v33M150 33v33" {...INK} strokeWidth="3" /> },
  tiles: { w: 50, h: 50, art: <path d="M0 0h50v50H0z" {...INK} strokeWidth="3" /> },
  checkerboard: { w: 100, h: 100, art: <path d="M0 0h50v50H0zM50 50h50v50H50z" {...TINT} fillOpacity={0.2} /> },
  stone: { w: 150, h: 120, art: <path d="M0 0h70l12 44-30 22L0 58zM70 0h80v50l-68-6M52 66l20 54H0M82 44l68 6v70H72L52 66" {...INK} strokeWidth="3.500" /> },
  herringbone: { w: 60, h: 60, art: <path d="M0 30 30 0l30 30M0 60l30-30 30 30M15 15l30 30M45 15 15 45" {...INK} strokeWidth="3" /> },
}

/** A flat sample, for the style buttons. */
export function StyleSample({ id, color }: { id: WallpaperId | FloorId; color: string }) {
  const pattern = id in WALLPAPER ? WALLPAPER[id as keyof typeof WALLPAPER] : FLOOR[id as keyof typeof FLOOR]
  const scale = id in FLOOR ? 0.34 : 1
  return (
    <svg viewBox="0 0 48 32" className="scene h-8 w-12 shrink-0" aria-hidden="true">
      {pattern && (
        <pattern id={`sample-${id}`} width={pattern.w} height={pattern.h} patternUnits="userSpaceOnUse" patternTransform={`scale(${scale})`}>
          {pattern.art}
        </pattern>
      )}
      <path d="M2 2h44v28H2z" fill={color} />
      {pattern && <path d="M2 2h44v28H2z" fill={`url(#sample-${id})`} />}
    </svg>
  )
}

export function ShopPatterns({ wallpaper, floor }: { wallpaper: WallpaperId; floor: FloorId }) {
  const wall = wallpaper === 'plain-wall' ? null : WALLPAPER[wallpaper]
  const ground = floor === 'bare-floor' ? null : FLOOR[floor]
  return (
    <defs>
      {wall &&
        (['left', 'right'] as const).map((side) => (
          <pattern
            key={side}
            id={`wallpaper-${side}`}
            width={wall.w}
            height={wall.h}
            patternUnits="userSpaceOnUse"
            patternTransform={`matrix(1 ${side === 'right' ? 0.5 : -0.5} 0 1 0 0)`}
          >
            {wall.art}
          </pattern>
        ))}
      {ground && (
        <pattern
          id="shop-floor"
          width={ground.w}
          height={ground.h}
          patternUnits="userSpaceOnUse"
          patternTransform={`matrix(${HALF_W / 100} ${HALF_H / 100} ${-HALF_W / 100} ${HALF_H / 100} 0 0)`}
        >
          {ground.art}
        </pattern>
      )}
    </defs>
  )
}
