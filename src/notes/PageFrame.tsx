import { useLayoutEffect, useRef, useState, type ReactNode } from 'react'

/**
 * Fits a page to the space available. With `layoutWidth`, the page is laid out at exactly that width and
 * then scaled, so nothing on it reflows. Without it, the page simply fills the space.
 */
export function PageFrame({
  maxWidth,
  layoutWidth,
  children,
}: {
  maxWidth: string
  layoutWidth: number | null
  children: ReactNode
}) {
  const outer = useRef<HTMLDivElement>(null)
  const inner = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState({ available: 0, height: 0 })

  useLayoutEffect(() => {
    const measure = () =>
      setSize((old) => {
        const available = outer.current!.offsetWidth
        const height = inner.current!.offsetHeight // layout height: transforms don't affect it
        return old.available === available && old.height === height ? old : { available, height }
      })
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(outer.current!)
    observer.observe(inner.current!)
    return () => observer.disconnect()
  }, [])

  const scale = layoutWidth && size.available ? size.available / layoutWidth : 1
  return (
    <div
      ref={outer}
      className="mx-auto w-full"
      style={{ maxWidth, height: layoutWidth ? size.height * scale : undefined }}
    >
      <div
        ref={inner}
        style={layoutWidth ? { width: layoutWidth, transform: `scale(${scale})`, transformOrigin: '0 0' } : undefined}
      >
        {children}
      </div>
    </div>
  )
}
