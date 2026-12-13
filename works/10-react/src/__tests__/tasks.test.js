import { describe, expect, it } from 'vitest'
import { countTabs, filterTasks, humanDate, isOverdue, monthGrid, seedTasks, validateTask } from '../lib/tasks.js'

const TODAY = '2026-12-10'
const tasks = seedTasks(TODAY)
const base = { tab: 'all', query: '', label: 'all', date: null, sort: 'date-asc' }

describe('task helpers', () => {
  it('counts tasks for every tab', () => {
    expect(countTabs(tasks, TODAY)).toEqual({ all: 12, today: 3, progress: 3, done: 4, overdue: 2 })
  })

  it('marks unfinished tasks with a past date as overdue', () => {
    expect(isOverdue({ status: 'todo', date: '2026-12-09' }, TODAY)).toBe(true)
    expect(isOverdue({ status: 'done', date: '2026-12-09' }, TODAY)).toBe(false)
  })

  it('filters by label, text and date together', () => {
    const list = filterTasks(tasks, { ...base, label: 'study', query: 'экзамен' }, TODAY)
    expect(list.map((t) => t.title)).toEqual(['Подготовиться к экзамену'])
    expect(filterTasks(tasks, { ...base, date: TODAY }, TODAY)).toHaveLength(3)
  })

  it('sorts by priority, high first', () => {
    const list = filterTasks(tasks, { ...base, sort: 'priority' }, TODAY)
    expect(list[0].priority).toBe('high')
    expect(list.at(-1).priority).toBe('low')
  })

  it('builds a Monday-first grid of 42 days', () => {
    const grid = monthGrid(2026, 11)
    expect(grid).toHaveLength(42)
    expect(grid[0].iso).toBe('2026-11-30')
    expect(grid[1]).toEqual({ iso: '2026-12-01', day: 1, inMonth: true })
  })

  it('validates the form', () => {
    expect(validateTask({ title: 'ok', date: '', time: '' }, TODAY)).toEqual({
      title: 'Название — не короче 3 символов.',
      date: 'Укажите дату.',
      time: 'Укажите время.',
    })
    expect(validateTask({ title: 'Задача', date: '2026-12-01', time: '10:00', status: 'todo' }, TODAY).date).toMatch(/прошла/)
  })

  it('prints relative dates', () => {
    expect(humanDate('2026-12-11', TODAY)).toBe('Завтра')
    expect(humanDate('2026-12-24', TODAY)).toBe('24 декабря')
  })
})
