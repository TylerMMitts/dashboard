import { memo, type ReactNode } from 'react'
import { itemInfo, type ItemKind } from '../logic/items'
import { At, Box, Disc, Drum, Face, Legs, Line } from './shapes'

/**
 * One drawing per item. The origin is the center of its first tile, and it spreads toward +x (width)
 * and +y (depth). Turning an item mirrors the drawing, which is the same as swapping x and y.
 */

const PAPER = '#faf8f2'
const WOOD = '#c99a6c'
const DARK = '#55504a'
const LEAF = '#6f9a68'
const GLOW = '#f6d76b'

const eye = (x: number, y: number) => <circle cx={x} cy={y} r="1.3" fill="currentColor" stroke="none" />

/** Books or boxes of mixed colors along a shelf. */
const Books = ({ from, to, y, z, height = 0.26 }: { from: number; to: number; y: number; z: number; height?: number }) => {
  const colors = ['#c8674f', '#4f7393', '#f2d05c', '#5f8a6b', '#cdb9e0', '#faf8f2', '#e9a15f']
  const size = 0.13
  return Array.from({ length: Math.floor((to - from) / size) }, (_, i) => {
    const a = from + i * size
    const h = height - (i % 3) * 0.04
    return <Face key={i} width={1} fill={colors[(i * 3) % 7]!} points={[[a, y, z], [a + size, y, z], [a + size, y, z + h], [a, y, z + h]]} />
  })
}

const FLOOR_ITEMS: Partial<Record<ItemKind, (color: string) => ReactNode>> = {
  // ---------- Furniture ----------
  counter: (c) => (
    <>
      <Box x={[-0.4, 1.4]} y={[-0.28, 0.28]} z={[0, 0.72]} fill={c} />
      <Box x={[-0.45, 1.45]} y={[-0.34, 0.34]} z={[0.72, 0.82]} fill={PAPER} />
      <Drum x={0} z={[0.82, 0.88]} r={0.09} fill={GLOW} />
      <Box x={[0.75, 1.15]} y={[-0.15, 0.15]} z={[0.82, 0.95]} fill={PAPER} width={1.3} />
    </>
  ),
  till: (c) => (
    <>
      <Box x={[-0.35, 0.35]} y={[-0.35, 0.35]} z={[0, 0.7]} fill={WOOD} />
      <Box x={[-0.24, 0.24]} y={[-0.2, 0.24]} z={[0.7, 0.88]} fill={c} />
      <Box x={[-0.24, 0.24]} y={[-0.2, 0]} z={[0.88, 1.14]} fill={c} />
    </>
  ),
  table: (c) => (
    <>
      <Legs x={[-0.3, 0.3]} y={[-0.3, 0.3]} top={0.6} />
      <Box x={[-0.38, 0.38]} y={[-0.38, 0.38]} z={[0.58, 0.66]} fill={c} />
    </>
  ),
  'long-table': (c) => (
    <>
      <Legs x={[-0.35, 1.35]} y={[-0.3, 0.3]} top={0.6} />
      <Box x={[-0.42, 1.42]} y={[-0.38, 0.38]} z={[0.58, 0.66]} fill={c} />
      <Box x={[0.2, 0.6]} y={[-0.18, 0.14]} z={[0.66, 0.74]} fill={PAPER} width={1.3} />
    </>
  ),
  chair: (c) => (
    <>
      <Legs x={[-0.22, 0.22]} y={[-0.22, 0.22]} top={0.4} />
      <Box x={[-0.26, 0.26]} y={[-0.28, -0.2]} z={[0.38, 0.95]} fill={c} />
      <Box x={[-0.26, 0.26]} y={[-0.26, 0.26]} z={[0.36, 0.43]} fill={c} />
    </>
  ),
  stool: (c) => (
    <>
      <Legs x={[-0.15, 0.15]} y={[-0.15, 0.15]} top={0.42} />
      <Drum z={[0.4, 0.48]} r={0.24} fill={c} />
    </>
  ),
  armchair: (c) => (
    <>
      <Box x={[-0.38, 0.38]} y={[-0.4, -0.2]} z={[0.08, 0.95]} fill={c} />
      <Box x={[-0.4, -0.22]} y={[-0.25, 0.35]} z={[0.08, 0.58]} fill={c} />
      <Box x={[-0.22, 0.22]} y={[-0.2, 0.35]} z={[0.08, 0.42]} fill={c} />
      <Box x={[0.22, 0.4]} y={[-0.25, 0.35]} z={[0.08, 0.58]} fill={c} />
    </>
  ),
  sofa: (c) => (
    <>
      <Box x={[-0.4, 1.4]} y={[-0.4, -0.18]} z={[0.08, 0.92]} fill={c} />
      <Box x={[-0.42, -0.22]} y={[-0.25, 0.36]} z={[0.08, 0.58]} fill={c} />
      <Box x={[-0.22, 0.5]} y={[-0.18, 0.36]} z={[0.08, 0.42]} fill={c} />
      <Box x={[0.5, 1.22]} y={[-0.18, 0.36]} z={[0.08, 0.42]} fill={c} />
      <Box x={[1.22, 1.42]} y={[-0.25, 0.36]} z={[0.08, 0.58]} fill={c} />
    </>
  ),
  bookshelf: (c) => (
    <>
      <Box x={[-0.42, 1.42]} y={[-0.4, 0]} z={[0, 1.6]} fill={c} />
      {[0.12, 0.6, 1.08].map((z) => (
        <g key={z}>
          <Face fill={DARK} width={1.2} points={[[-0.34, 0, z], [1.34, 0, z], [1.34, 0, z + 0.38], [-0.34, 0, z + 0.38]]} />
          <Books from={-0.32} to={z === 0.6 ? 0.9 : 1.3} y={0} z={z} height={0.32} />
        </g>
      ))}
    </>
  ),
  'paper-rack': (c) => (
    <>
      <Box x={[-0.38, 0.38]} y={[-0.38, 0.1]} z={[0, 1.2]} fill={c} />
      {[0.1, 0.45, 0.8].map((z) => (
        <g key={z}>
          <Face fill={DARK} width={1.2} points={[[-0.3, 0.1, z], [0.3, 0.1, z], [0.3, 0.1, z + 0.28], [-0.3, 0.1, z + 0.28]]} />
          <Box x={[-0.26, 0.26]} y={[0, 0.2]} z={[z, z + 0.12]} fill={PAPER} width={1.1} />
        </g>
      ))}
    </>
  ),
  desk: (c) => (
    <>
      <Legs x={[-0.36, 1.36]} y={[-0.3, 0.3]} top={0.62} />
      <Box x={[0.85, 1.38]} y={[-0.3, 0.32]} z={[0.1, 0.6]} fill={c} />
      <Box x={[-0.42, 1.42]} y={[-0.36, 0.36]} z={[0.6, 0.68]} fill={c} />
      <Box x={[0, 0.4]} y={[-0.12, 0.2]} z={[0.68, 0.71]} fill={PAPER} width={1.2} />
      <At x={0.95} y={-0.1} z={0.68}>
        <path d="M-5 0H5M0 0v-12l7-6M2-22l10 7-9 4z" fill={GLOW} strokeWidth="1.6" />
      </At>
    </>
  ),
  cabinet: (c) => (
    <>
      <Box x={[-0.36, 0.36]} y={[-0.36, 0.3]} z={[0, 0.95]} fill={c} />
      {[0.32, 0.63].map((z) => <Line key={z} width={1.4} points={[[-0.36, 0.3, z], [0.36, 0.3, z]]} />)}
      {[0.16, 0.47, 0.78].map((z) => <At key={z} y={0.3} z={z}><circle r="1.7" fill={GLOW} strokeWidth="1" /></At>)}
    </>
  ),
  crate: (c) => (
    <>
      <Box x={[-0.34, 0.34]} y={[-0.34, 0.34]} z={[0, 0.56]} fill={c} />
      <Line width={1.3} points={[[-0.34, 0.34, 0.04], [0.34, 0.34, 0.52]]} />
      <Line width={1.3} points={[[0.34, 0.34, 0.04], [0.34, -0.34, 0.52]]} />
    </>
  ),
  'paper-stack': (c) => (
    <>
      <Box x={[-0.3, 0.26]} y={[-0.26, 0.28]} z={[0, 0.26]} fill={c} width={1.4} />
      <Box x={[-0.26, 0.3]} y={[-0.3, 0.24]} z={[0.26, 0.46]} fill={c} width={1.4} />
      <Line width={1} opacity={0.5} points={[[-0.3, 0.28, 0.12], [0.26, 0.28, 0.12]]} />
    </>
  ),
  'floor-lamp': (c) => (
    <>
      <Disc r={0.18} fill={DARK} />
      <At z={1.35}><circle r="24" fill={c} opacity=".22" stroke="none" /></At>
      <Line points={[[0, 0, 0], [0, 0, 1.2]]} />
      <At z={1.2}><path d="M-12 0h24L7-15H-7z" fill={c} /></At>
    </>
  ),
  plant: (c) => (
    <>
      <At z={0.35}>
        <path d="M0 0c-3-14-16-18-21-17 1 9 10 16 21 17zM0 0c3-14 16-18 21-17-1 9-10 16-21 17zM0 0c-8-13-6-28 0-34 6 6 8 21 0 34z" fill={LEAF} />
      </At>
      <At><path d="M-11-13h22L8 2H-8z" fill={c} /></At>
    </>
  ),
  globe: (c) => (
    <At>
      <path d="M-9 1H9M0 1v-12" />
      <circle cy="-23" r="12" fill={c} />
      <path d="M-7-29c5 0 5 4 9 3s4 5 0 7-7 0-8 4M8-23c-2 3 0 5 2 5" fill={LEAF} strokeWidth="1.3" />
      <path d="M-11-34c14-5 26 8 20 22" strokeWidth="1.5" />
    </At>
  ),
  stove: (c) => (
    <>
      <Line points={[[0, -0.15, 1], [0, -0.15, 2]]} width={6} />
      <Legs x={[-0.28, 0.28]} y={[-0.28, 0.28]} top={0.15} />
      <Box x={[-0.34, 0.34]} y={[-0.34, 0.34]} z={[0.12, 0.92]} fill={c} />
      <Face fill="#f2944c" width={1.4} points={[[-0.2, 0.34, 0.28], [0.2, 0.34, 0.28], [0.2, 0.34, 0.66], [-0.2, 0.34, 0.66]]} />
    </>
  ),
  clock: (c) => (
    <>
      <Box x={[-0.28, 0.28]} y={[-0.3, 0.15]} z={[0, 1.9]} fill={c} />
      <At y={0.15} z={1.52}><ellipse rx="7.500" ry="9" fill={PAPER} transform="skewY(26)" /><path d="M0 0v-5M0 0l4 3" strokeWidth="1.3" /></At>
      <Face fill={PAPER} width={1.3} points={[[-0.14, 0.15, 0.4], [0.14, 0.15, 0.4], [0.14, 0.15, 1.1], [-0.14, 0.15, 1.1]]} />
      <At y={0.15} z={0.62}><path d="M0-12V0" strokeWidth="1.3" /><circle r="2.600" fill={GLOW} strokeWidth="1" /></At>
    </>
  ),
  piano: (c) => (
    <>
      <Box x={[-0.42, 1.42]} y={[-0.4, -0.05]} z={[0, 1.15]} fill={c} />
      <Box x={[-0.42, 1.42]} y={[-0.05, 0.32]} z={[0.5, 0.64]} fill={c} />
      <Face fill={PAPER} width={1} points={[[-0.36, 0.3, 0.65], [1.36, 0.3, 0.65], [1.36, 0.05, 0.65], [-0.36, 0.05, 0.65]]} />
      {Array.from({ length: 12 }, (_, i) => -0.22 + i * 0.13).map((x) => <Line key={x} width={1.4} points={[[x, 0.05, 0.65], [x, 0.2, 0.65]]} />)}
    </>
  ),

  // ---------- Rugs ----------
  doormat: (c) => (
    <>
      <Face fill={c} points={[[-0.4, -0.28], [0.4, -0.28], [0.4, 0.28], [-0.4, 0.28]]} />
      <Line width={1.1} opacity={0.6} points={[[-0.28, 0], [0.28, 0]]} />
    </>
  ),
  runner: (c) => (
    <>
      <Face fill={c} points={[[-0.45, -0.32], [1.45, -0.32], [1.45, 0.32], [-0.45, 0.32]]} />
      <Face fill="none" width={1.2} points={[[-0.3, -0.18], [1.3, -0.18], [1.3, 0.18], [-0.3, 0.18]]} />
    </>
  ),
  'round-rug': (c) => (
    <>
      <Disc x={0.5} y={0.5} r={0.95} fill={c} />
      <Disc x={0.5} y={0.5} r={0.7} fill={PAPER} width={1.3} />
      <Disc x={0.5} y={0.5} r={0.45} fill={c} width={1.3} />
    </>
  ),
  'big-rug': (c) => (
    <>
      <Face fill={c} points={[[-0.42, -0.42], [2.42, -0.42], [2.42, 1.42], [-0.42, 1.42]]} />
      <Face fill={PAPER} width={1.3} points={[[-0.18, -0.18], [2.18, -0.18], [2.18, 1.18], [-0.18, 1.18]]} />
      <Face fill={c} width={1.3} points={[[1, -0.02], [1.9, 0.5], [1, 1.02], [0.1, 0.5]]} />
    </>
  ),

  // ---------- Garden ----------
  'flower-pot': (c) => (
    <At>
      <path d="M0-12c-1-6 1-11 0-17M0-16c-5-1-7-5-8-9M0-16c5-1 7-4 9-9" stroke="#4d8058" />
      <circle cy="-31" r="4.500" fill="#e58a76" />
      <circle cx="-9" cy="-27" r="4" fill="#f2c94c" />
      <circle cx="10" cy="-27" r="4" fill="#b99be0" />
      <path d="M-8-13l16-.5-3 15-10 .5z" fill={c} />
    </At>
  ),
  bush: (c) => <At><path d="M-18 2c-8-8-1-18 6-15 2-10 17-10 18-1 10-2 15 10 9 16z" fill={c} /><path d="M-6-6l3 3M6-9l2 3" strokeWidth="1.2" opacity=".6" /></At>,
  hedge: (c) => <Box x={[-0.5, 0.5]} y={[-0.26, 0.26]} z={[0, 0.62]} fill={c} />,
  fence: (c) => (
    <>
      <Line width={2.6} points={[[-0.5, 0, 0.2], [0.5, 0, 0.2]]} />
      <Line width={2.6} points={[[-0.5, 0, 0.45], [0.5, 0, 0.45]]} />
      {[-0.36, 0, 0.36].map((x) => (
        <Face key={x} fill={c} width={1.5} points={[[x - 0.09, 0, 0], [x + 0.09, 0, 0], [x + 0.09, 0, 0.6], [x, 0, 0.72], [x - 0.09, 0, 0.6]]} />
      ))}
    </>
  ),
  tree: (c) => (
    <At>
      <path d="M-4 2l2-32h5l2 32z" fill="#8a6040" />
      <path d="M-20-32c-13-6-8-24 4-23 2-17 29-18 32-2 14 0 16 20 3 24-6 8-32 9-39 1z" fill={c} />
      <path d="M-10-44c3 3 7 3 10 0M6-52c3 3 6 3 9 0" strokeWidth="1.3" opacity=".5" />
    </At>
  ),
  'flower-bed': (c) => (
    <>
      <Box x={[-0.42, 1.42]} y={[-0.34, 0.34]} z={[0, 0.16]} fill="#8a6040" />
      {[[-0.2, -0.12], [0.2, 0.14], [0.55, -0.14], [0.9, 0.12], [1.2, -0.08]].map(([x, y], i) => (
        <At key={x} x={x} y={y} z={0.16}>
          <path d="M0 0v-11" stroke="#4d8058" />
          <circle cy="-13" r="4.500" fill={i % 2 ? PAPER : c} strokeWidth="1.4" />
        </At>
      ))}
    </>
  ),
  'stepping-stone': (c) => <Disc r={0.32} fill={c} width={1.5} />,
  bench: (c) => (
    <>
      <Legs x={[-0.3, 1.3]} y={[-0.22, 0.25]} top={0.4} />
      <Box x={[-0.4, 1.4]} y={[-0.28, -0.2]} z={[0.55, 0.92]} fill={c} />
      <Box x={[-0.4, 1.4]} y={[-0.24, 0.28]} z={[0.36, 0.43]} fill={c} />
    </>
  ),
  'street-lamp': (c) => (
    <At>
      <circle cy="-82" r="28" fill={c} opacity=".22" stroke="none" />
      <path d="M-7 1l14-.5M0 0c1-28-1-48 .5-70" />
      <path d="M-7-72l14-.5 3-18-20 .5z" fill={c} />
      <path d="M-11-90c6-7 16-7 22 0" />
    </At>
  ),
  mailbox: (c) => (
    <>
      <Line points={[[0, 0, 0], [0, 0, 0.62]]} width={4} />
      <Box x={[-0.26, 0.26]} y={[-0.16, 0.16]} z={[0.6, 0.95]} fill={c} />
      <At x={0.26} z={0.9}><path d="M0 0v-11l8 3-8 3" fill={GLOW} strokeWidth="1.4" /></At>
    </>
  ),
  signpost: (c) => (
    <At>
      <path d="M-1.500 1v-50h4V1z" fill={WOOD} />
      <path d="M-14-46l26 3 6 5-7 4-25-3zM14-29l-26-2-6 5 7 4 25 2z" fill={c} strokeWidth="1.6" />
    </At>
  ),
  birdbath: (c) => (
    <>
      <Drum z={[0, 0.08]} r={0.2} fill={PAPER} />
      <Drum z={[0.08, 0.55]} r={0.08} fill={PAPER} />
      <Drum z={[0.55, 0.66]} r={0.32} fill={PAPER} />
      <Disc z={0.67} r={0.24} fill={c} width={1.2} />
    </>
  ),
  'picnic-table': (c) => (
    <>
      <Box x={[-0.3, 1.3]} y={[-0.4, -0.15]} z={[0.26, 0.33]} fill={c} />
      <Legs x={[-0.1, 1.1]} y={[0.2, 0.8]} top={0.6} />
      <Box x={[-0.35, 1.35]} y={[0.1, 0.9]} z={[0.58, 0.66]} fill={c} />
      <Box x={[-0.3, 1.3]} y={[1.12, 1.38]} z={[0.26, 0.33]} fill={c} />
    </>
  ),
  pond: (c) => (
    <>
      <At x={1} y={0.5}>
        <path d="M-74-6c4-24 52-32 84-20 30 8 72 20 62 36s-62 22-90 12-60-12-56-28z" fill={c} />
        <path d="M-30-4c8 4 18 4 26 0M8 8c8 4 18 4 26 0" strokeWidth="1.3" opacity=".6" />
        <path d="M-16 14c0-7 18-7 18 0s-9 5-9 1c0 4-9 6-9-1z" fill={LEAF} strokeWidth="1.4" />
      </At>
    </>
  ),
  fountain: (c) => (
    <>
      <Drum x={0.5} y={0.5} z={[0, 0.3]} r={0.92} fill={PAPER} />
      <Disc x={0.5} y={0.5} z={0.29} r={0.8} fill={c} width={1.3} />
      <Drum x={0.5} y={0.5} z={[0.28, 0.85]} r={0.12} fill={PAPER} />
      <Drum x={0.5} y={0.5} z={[0.85, 0.95]} r={0.38} fill={PAPER} />
      <At x={0.5} y={0.5} z={0.98}>
        <path className="fountain-water" d="M0 0v-20M0-18c-12-4-18 6-18 16M0-18c12-4 18 6 18 16" stroke="#5b8fb0" />
      </At>
    </>
  ),
  'crane-statue': (c) => (
    <>
      <Box x={[-0.34, 0.34]} y={[-0.34, 0.34]} z={[0, 0.5]} fill="#d8d3c8" />
      <At z={0.55}>
        <path d="M-3 0-26-26 2-14zM3 0l20-34-21 20z" fill={c} />
        <path d="M-8-4 0-18 10-4 2 4zM8-6l20-12-6 9zM-7-5l-16-9-3-9 5 5" fill={c} />
      </At>
    </>
  ),

  // ---------- Pets ----------
  cat: (c) => (
    <g className="pet">
      <path className="pet-tail" d="M9-4c9 1 9-9 5-12" />
      <path d="M-8 0c-2-10 3-14 8-14s10 5 9 14z" fill={c} />
      <path d="M-10-13l-1-11 5 4h5l5-4-1 11c-2 5-11 5-13 0z" fill={c} />
      {eye(-6, -15)}
      {eye(0, -15)}
    </g>
  ),
  dog: (c) => (
    <g className="pet">
      <path className="pet-tail" d="M12-11c5-2 5-7 4-9" />
      <path d="M-8 0v-7M-4 0v-7M8 0v-7M12 0v-7" />
      <path d="M-10-7c0-7 4-8 10-8s13 0 13 8z" fill={c} />
      <path d="M-17-13c-1-9 4-11 8-11s8 3 7 9-14 8-15 2z" fill={c} />
      <path d="M-5-23c5 0 5 6 3 9" fill="#8a6040" />
      {eye(-12, -18)}
      <circle cx="-17" cy="-14" r="1.8" fill="currentColor" />
    </g>
  ),
  rabbit: (c) => (
    <g className="pet pet-hops">
      <path d="M-4-15c-4-11-1-14 1-13s2 8 1 12M1-16c1-11 5-12 6-10s-2 8-4 11" fill={c} />
      <path d="M-9 0c-1-6 3-9 9-9s11 3 10 9z" fill={c} />
      <circle cx="-2" cy="-12" r="6.5" fill={c} />
      <circle cx="11" cy="-3" r="3" fill={c} />
      {eye(-4, -13)}
    </g>
  ),
  duck: (c) => (
    <g className="pet pet-hops">
      <path d="M-3 0v-4M3 0v-4" stroke="#d9803a" />
      <path d="M-9-9c2 6 14 7 18-2-4 1-7-1-10-2z" fill={c} />
      <circle cx="-6" cy="-14" r="5.5" fill={c} />
      <path d="M-11-14l-6 1 5 3z" fill="#d9803a" />
      {eye(-7, -15)}
    </g>
  ),
  tortoise: (c) => (
    <g className="pet">
      <path d="M-7 0v-4M7 0v-4" />
      <path d="M-11-6c-4-3-9-2-9 1s6 4 10 2" fill="#b9c98d" />
      <path d="M-12-4c0-15 24-15 24 0z" fill={c} />
      <path d="M-5-5l2-7h6l2 7" strokeWidth="1.4" />
      {eye(-16, -6)}
    </g>
  ),
  parrot: (c) => (
    <g className="pet">
      <path d="M0 0v-24M-9-24H9" />
      <path d="M2-25l5 13-6-10M-6-25c-1-14 10-16 11-6 0 4-2 6-5 6z" fill={c} />
      <path d="M-5-34c-5 0-5 4-3 6" fill="#f2c94c" />
      {eye(-1, -34)}
    </g>
  ),
  // ---------- Seasonal ----------
  'paper-tree': (c) => (
    <At>
      <path d="M-3 2v-8h6v8z" fill="#8a6040" />
      <path d="M0-74-12-52h6l-12 18h7l-14 20h50l-14-20h7l-12-18h6z" fill={c} />
      <path d="M0-80l2 5 5 .5-4 3 1.5 5-4.5-3-4.5 3 1.5-5-4-3 5-.5z" fill={GLOW} strokeWidth="1.3" />
      {[[-8, -40], [7, -28], [-12, -20], [10, -48], [2, -56]].map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r="2.6" fill={['#c65b78', GLOW, '#4f7393'][i % 3]} strokeWidth="1.1" />
      ))}
    </At>
  ),
  snowman: (c) => (
    <At>
      <ellipse cy="-9" rx="13" ry="10" fill={c} />
      <circle cy="-27" r="9" fill={c} />
      <path d="M-7-39h14l-2-8h-10z" fill={DARK} />
      <path d="M0-27l7 2-7 1z" fill="#e9a15f" strokeWidth="1.2" />
      {eye(-3, -30)}{eye(3, -30)}
      <path d="M-9-20q9 5 18 0l2 6" stroke="#c65b78" strokeWidth="2.6" fill="none" />
    </At>
  ),
  kite: (c) => (
    <At>
      <path d="M0 1v-58" />
      <path d="M0-58q14-16 22-36" strokeWidth="1.1" opacity=".7" />
      <path d="M22-112l12 14-10 18-12-16z" fill={c} />
      <path d="M22-112l2 32M12-96l22-2" strokeWidth="1.2" />
      <path d="M24-80q-4 8 2 12t-2 12" strokeWidth="1.2" />
      {[0, 1, 2].map((i) => <path key={i} d={`M${22 + (i % 2) * 2}-${74 - i * 7}l5 2-5 2z`} fill={i % 2 ? PAPER : c} strokeWidth="1" />)}
    </At>
  ),
  tulips: (c) => (
    <>
      <Drum z={[0, 0.3]} r={0.22} fill="#c8674f" />
      {([[-7, -2], [0, -6], [7, -1]] as const).map(([x, h], i) => (
        <At key={i} x={0} y={0} z={0.3}>
          <path d={`M${x} 0q1-12 ${x / 2}-${24 - h}`} stroke="#4d8058" fill="none" />
          <path d={`M${x / 2 - 4}-${24 - h}c0-8 8-8 8 0l-2-3-2 3-2-3z`} fill={i === 1 ? PAPER : c} strokeWidth="1.3" />
        </At>
      ))}
    </>
  ),
  'beach-umbrella': (c) => (
    <At>
      <path d="M2 1-4-62" />
      <path d="M-34-52q30-30 60 0q-7-4-15 0-7-4-15 0-8-4-15 0-8-4-15 0z" fill={c} />
      <path d="M-4-62-19-52M-4-62l7 10M-4-62l20 10" strokeWidth="1.2" fill="none" />
      <path d="M-24 4h30l-4-8h-22z" fill="#f3d9b1" strokeWidth="1.4" />
    </At>
  ),
  sandcastle: (c) => (
    <>
      <Box x={[-0.32, 0.32]} y={[-0.32, 0.32]} z={[0, 0.25]} fill={c} />
      <Drum z={[0.25, 0.6]} r={0.14} fill={c} />
      <Drum x={0.22} y={0.22} z={[0.25, 0.45]} r={0.08} fill={c} />
      <At z={0.6}><path d="M0 0v-14l9 4-9 3" fill="#c65b78" strokeWidth="1.3" /></At>
    </>
  ),
  pumpkins: (c) => (
    <At>
      <ellipse cx="-6" cy="-9" rx="13" ry="10" fill={c} />
      <path d="M-6-18v18M-13-17q-3 9 0 17M1-17q3 9 0 17" strokeWidth="1.2" opacity=".6" />
      <path d="M-6-19l2-6" stroke="#4d8058" strokeWidth="2.4" />
      <ellipse cx="12" cy="-6" rx="8" ry="6" fill={c} />
      <path d="M12-12l1-4" stroke="#4d8058" strokeWidth="2" />
    </At>
  ),
  'leaf-pile': (c) => (
    <At>
      <path d="M-26 2q-2-14 14-16 10-10 22-2 14 0 14 14q-24 9-50 4z" fill={c} />
      {[[-14, -6, '#e9a15f'], [2, -10, '#f2d05c'], [12, -4, '#8a6040'], [-4, -2, '#e9a15f']].map(([x, y, f], i) => (
        <path key={i} d={`M${x} ${y}q4-6 8 0q-4 4-8 0z`} fill={f as string} strokeWidth="1.1" />
      ))}
    </At>
  ),
  ball: (c) => <At><circle cy="-5" r="5.5" fill={c} /><path d="M-5-6c4 2 7 2 10-1" strokeWidth="1.4" /></At>,
  bowl: (c) => <At><path d="M-9-6H9L7 0H-7zM-6-6c2-4 10-4 12 0" fill={c} /></At>,
  cushion: (c) => <At><path d="M-19 1c-3-7 5-9 19-9s22 2 19 9-35 6-38 0z" fill={c} /></At>,
  kennel: (c) => (
    <>
      <Box x={[-0.3, 0.3]} y={[-0.34, 0.34]} z={[0, 0.48]} fill={c} />
      <Face fill={DARK} width={1.4} points={[[-0.15, 0.34, 0], [0.15, 0.34, 0], [0.15, 0.34, 0.34], [-0.15, 0.34, 0.34]]} />
      <Face fill={c} points={[[-0.3, 0.34, 0.48], [0.3, 0.34, 0.48], [0, 0.34, 0.85]]} />
      <Face fill="#c8674f" points={[[0.4, 0.42, 0.42], [0.4, -0.4, 0.42], [0, -0.4, 0.92], [0, 0.42, 0.92]]} />
    </>
  ),
}

/** Wall items are drawn flat: 34 pixels to a tile, origin at the floor where their first tile starts. */
const WALL_ITEMS: Partial<Record<ItemKind, (color: string) => ReactNode>> = {
  poster: (c) => <><path d="M6-60h22v30H6z" fill={c} /><path d="M11-52h12M11-46h8M11-36l6-6 6 6" strokeWidth="1.5" /></>,
  'framed-plane': (c) => <><path d="M3-60h28v24H3z" fill={c} /><path d="M7-56h20v16H7z" fill={PAPER} strokeWidth="1.3" /><path d="M10-47l14-5-6 10-3-4z" strokeWidth="1.3" /></>,
  'wall-clock': (c) => <><circle cx="17" cy="-50" r="11" fill={c} /><circle cx="17" cy="-50" r="8" fill={PAPER} strokeWidth="1.2" /><path d="M17-50v-5M17-50l4 2" strokeWidth="1.5" /></>,
  lantern: (c) => <><circle cx="17" cy="-46" r="18" fill={c} opacity=".25" stroke="none" /><path d="M17-64v6M10-58h14l-2 18H12z" fill={c} /></>,
  shelf: (c) => (
    <>
      <path d="M14-42v-12h6v12M24-42v-9h7v9M44-42c-5-9 11-9 6 0z" fill="#e9a15f" strokeWidth="1.5" />
      <path d="M4-42h60v5H4z" fill={c} />
      <path d="M12-37v6M56-37v6" />
    </>
  ),
  window: (c) => <><path d="M8-62h52v36H8z" fill={PAPER} /><path d="M12-58h44v28H12z" fill={c} strokeWidth="1.4" /><path d="M34-58v28M12-44h44" strokeWidth="1.8" /><path d="M16-36l8-10" strokeWidth="1.1" opacity=".6" /></>,
  pennants: (c) => (
    <>
      {[0, 1, 2, 3, 4].map((i) => (
        <path key={i} d={`M${5 + i * 12}-${58 - [0, 4, 5, 4, 0][i]!}h10l-5 13z`} fill={i % 2 ? PAPER : c} strokeWidth="1.5" />
      ))}
      <path d="M2-60q32 14 64 0" strokeWidth="1.4" />
    </>
  ),
  map: (c) => <><path d="M5-63h58v36H5z" fill={c} /><path d="M10-34c10-10 14 2 24-10s14-4 22-12" strokeWidth="1.6" /><path d="M18-50h6v5h-6zM40-40h7v5h-7z" fill={PAPER} strokeWidth="1.2" /><path d="M48-52l4 4M52-52l-4 4" stroke="#c8674f" /></>,
}

/** A floor item at its own origin. */
export const ItemDrawing = memo(function ItemDrawing({ kind, color, turned = false }: { kind: ItemKind; color: string; turned?: boolean }) {
  return (
    <g transform={turned ? 'scale(-1 1)' : undefined} strokeWidth="1.9">
      {(FLOOR_ITEMS[kind] ?? WALL_ITEMS[kind])?.(color)}
    </g>
  )
})

/** The right size of window for showing an item on its own, in shops and trays. */
export function ItemIcon({ kind, color }: { kind: ItemKind; color: string }) {
  const { group, w, d } = itemInfo(kind)
  const box =
    group === 'walls'
      ? `-3 -70 ${w * 34 + 6} 50`
      : group === 'pets'
        ? '-24 -44 48 48'
        : kind === 'street-lamp'
          ? '-40 -112 80 118'
          : `${-d * 34} ${kind === 'tree' || kind === 'paper-tree' || kind === 'beach-umbrella' ? -84 : kind === 'kite' ? -118 : kind === 'clock' ? -72 : kind === 'stove' ? -70 : -58} ${(w + d) * 34} ${(w + d) * 17 + 60}`
  return (
    <svg viewBox={box} className="scene h-12 w-14 shrink-0" aria-hidden="true">
      <ItemDrawing kind={kind} color={color} />
    </svg>
  )
}
