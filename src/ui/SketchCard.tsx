import type { ReactNode } from 'react'

/** A sheet of paper with a wobbly double outline. The basic container for every tab. */
export function SketchCard({
  title,
  className = '',
  children,
}: {
  title: string
  className?: string
  children: ReactNode
}) {
  return (
    <section className={`sketch bg-sheet p-5 sm:p-6 ${className}`}>
      <h2 className="mb-3 text-2xl">{title}</h2>
      {children}
    </section>
  )
}
