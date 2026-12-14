import { expect, it } from 'vitest'
import { drawingOrder } from './order'

it('draws wide things in the right order, where a single depth number would not', () => {
  const thing = (key: string, x0: number, y0: number, x1: number, y1: number) => ({ key, rect: { x0, y0, x1, y1 }, draw: null })
  const things = [thing('front', 11, 4, 12, 5), thing('shop', 3, 3, 10, 10), thing('hedge', 0, 2, 10, 3), thing('far', 1, 0, 2, 1)]
  const order = drawingOrder(things).map((t) => t.key)
  for (const [a, b] of [['far', 'hedge'], ['hedge', 'shop'], ['shop', 'front']]) {
    expect(order.indexOf(a!), `${a} before ${b}`).toBeLessThan(order.indexOf(b!))
  }
})
