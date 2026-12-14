import type { ReactNode } from 'react'
import type { PetItemId } from '../logic/catalog'

/** Pets and their things, each drawn with its feet at the origin. */

const eye = (x: number, y: number) => <circle cx={x} cy={y} r="1.3" fill="currentColor" stroke="none" />

const DRAWINGS: Record<PetItemId, ReactNode> = {
  cat: (
    <>
      <path className="pet-tail" d="M9-4c9 1 9-9 5-12" />
      <path d="M-8 0c-2-10 3-14 8-14s10 5 9 14z" fill="#e9a15f" />
      <path d="M-10-13l-1-11 5 4h5l5-4-1 11c-2 5-11 5-13 0z" fill="#e9a15f" />
      {eye(-6, -15)}
      {eye(0, -15)}
    </>
  ),
  dog: (
    <>
      <path className="pet-tail" d="M12-11c5-2 5-7 4-9" />
      <path d="M-8 0v-7M-4 0v-7M8 0v-7M12 0v-7" />
      <path d="M-10-7c0-7 4-8 10-8s13 0 13 8z" fill="#b98a5e" />
      <path d="M-17-13c-1-9 4-11 8-11s8 3 7 9-14 8-15 2z" fill="#b98a5e" />
      <path d="M-5-23c5 0 5 6 3 9" fill="#8a6040" />
      {eye(-12, -18)}
      <circle cx="-17" cy="-14" r="1.8" fill="currentColor" />
    </>
  ),
  rabbit: (
    <>
      <path d="M-4-15c-4-11-1-14 1-13s2 8 1 12M1-16c1-11 5-12 6-10s-2 8-4 11" fill="#f4efe6" />
      <path d="M-9 0c-1-6 3-9 9-9s11 3 10 9z" fill="#f4efe6" />
      <circle cx="-2" cy="-12" r="6.5" fill="#f4efe6" />
      <circle cx="11" cy="-3" r="3" fill="#f4efe6" />
      {eye(-4, -13)}
    </>
  ),
  duck: (
    <>
      <path d="M-3 0v-4M3 0v-4" stroke="#d9803a" />
      <path d="M-9-9c2 6 14 7 18-2-4 1-7-1-10-2z" fill="#f2d05c" />
      <circle cx="-6" cy="-14" r="5.5" fill="#f2d05c" />
      <path d="M-11-14l-6 1 5 3z" fill="#d9803a" />
      {eye(-7, -15)}
    </>
  ),
  tortoise: (
    <>
      <path d="M-7 0v-4M7 0v-4" />
      <path d="M-11-6c-4-3-9-2-9 1s6 4 10 2" fill="#b9c98d" />
      <path d="M-12-4c0-15 24-15 24 0z" fill="#7f9c62" />
      <path d="M-5-5l2-7h6l2 7" strokeWidth="1.4" />
      {eye(-16, -6)}
    </>
  ),
  parrot: (
    <>
      <path d="M0 0v-24M-9-24H9" />
      <path d="M2-25l5 13-6-10" fill="#4f9a6b" />
      <path d="M-6-25c-1-14 10-16 11-6 0 4-2 6-5 6z" fill="#5cb27c" />
      <path d="M-5-34c-5 0-5 4-3 6" fill="#f2c94c" />
      {eye(-1, -34)}
    </>
  ),
  ball: (
    <>
      <circle cy="-5" r="5.5" fill="#d9634c" />
      <path d="M-5-6c4 2 7 2 10-1" strokeWidth="1.4" />
    </>
  ),
  bowl: <path d="M-9-6H9L7 0H-7zM-6-6c2-4 10-4 12 0" fill="#8fb3d1" />,
  cushion: <path d="M-17 0c-3-6 4-8 17-8s20 2 17 8-31 6-34 0z" fill="#b99be0" />,
  kennel: (
    <>
      <path d="M-13 0v-14L0-25l13 11V0z" fill="#c99a6c" />
      <path d="M-17-12 0-27l17 15" />
      <path d="M-6 0v-7c0-7 12-7 12 0v7z" fill="currentColor" fillOpacity=".75" />
    </>
  ),
}

const ANIMATED: PetItemId[] = ['cat', 'dog', 'rabbit', 'duck', 'parrot', 'tortoise']

export const PetDrawing = ({ id }: { id: PetItemId }) => (
  <g className={ANIMATED.includes(id) ? `pet pet-${id}` : undefined} strokeWidth="1.9">
    {DRAWINGS[id]}
  </g>
)
