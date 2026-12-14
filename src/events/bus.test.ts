import { expect, it, vi } from 'vitest'
import { emit, on, type TaskCompleted } from './bus'

const payload: TaskCompleted = {
  key: 'a|once',
  taskId: 'a',
  occurrenceDate: '2026-12-14',
  title: 'Laundry',
  source: 'local',
  completedAt: 1,
}

it('delivers to every listener until it unsubscribes', () => {
  const first = vi.fn()
  const second = vi.fn()
  const off = on('task:completed', first)
  const offSecond = on('task:completed', second)
  emit('task:completed', payload)
  off()
  emit('task:completed', payload)
  offSecond()
  expect(first).toHaveBeenCalledExactlyOnceWith(payload)
  expect(second).toHaveBeenCalledTimes(2)
})

it('survives a listener that throws', () => {
  const log = vi.spyOn(console, 'error').mockImplementation(() => {})
  const healthy = vi.fn()
  const offs = [
    on('task:completed', () => {
      throw new Error('game bug')
    }),
    on('task:completed', healthy),
  ]
  expect(() => emit('task:completed', payload)).not.toThrow()
  expect(healthy).toHaveBeenCalledOnce()
  offs.forEach((off) => off())
  log.mockRestore()
})
