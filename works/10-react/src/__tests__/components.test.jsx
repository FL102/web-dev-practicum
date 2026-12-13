import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import TaskTabs from '../components/TaskTabs/TaskTabs.jsx'
import Calendar from '../components/Calendar/Calendar.jsx'
import AddTaskButton from '../components/AddTaskButton/AddTaskButton.jsx'
import Sidebar from '../components/Sidebar/Sidebar.jsx'
import { TABS } from '../lib/tasks.js'

const TODAY = '2026-12-10'

describe('TaskTabs', () => {
  it('shows counters and reports the clicked tab', async () => {
    const onSelect = vi.fn()
    render(<TaskTabs tabs={TABS} active="all" counts={{ all: 12, today: 3, progress: 3, done: 4, overdue: 2 }} onSelect={onSelect} />)
    expect(screen.getByRole('tab', { name: /Просроченные/ })).toHaveTextContent('2')
    await userEvent.click(screen.getByRole('tab', { name: /Сегодня/ }))
    expect(onSelect).toHaveBeenCalledWith('today')
  })
})

describe('Sidebar', () => {
  it('highlights the active section', async () => {
    const onNavigate = vi.fn()
    render(<Sidebar active="calendar" onNavigate={onNavigate} />)
    expect(screen.getByRole('button', { name: 'Календарь' })).toHaveAttribute('aria-current', 'page')
    await userEvent.click(screen.getByRole('button', { name: 'Метки' }))
    expect(onNavigate).toHaveBeenCalledWith('labels')
  })
})

describe('Calendar', () => {
  it('selects a day and switches months', async () => {
    const onSelect = vi.fn()
    render(<Calendar tasks={[{ id: 1, date: '2026-12-15', status: 'todo' }]} today={TODAY} selected={null} onSelect={onSelect} />)
    expect(screen.getByText('Декабрь 2026')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('gridcell', { name: '15 декабря, задач: 1' }))
    expect(onSelect).toHaveBeenCalledWith('2026-12-15')
    await userEvent.click(screen.getByRole('button', { name: 'Следующий месяц' }))
    expect(screen.getByText('Январь 2027')).toBeInTheDocument()
  })
})

describe('AddTaskButton', () => {
  it('does not create a task with an empty title', async () => {
    const onCreate = vi.fn()
    render(<AddTaskButton defaultDate={TODAY} today={TODAY} onCreate={onCreate} />)
    await userEvent.click(screen.getByRole('button', { name: /Добавить задачу/ }))
    await userEvent.click(screen.getByRole('button', { name: 'Создать задачу' }))
    expect(screen.getByText('Название — не короче 3 символов.')).toBeInTheDocument()
    expect(onCreate).not.toHaveBeenCalled()
  })

  it('creates a task with the entered data', async () => {
    const onCreate = vi.fn()
    render(<AddTaskButton defaultDate={TODAY} today={TODAY} onCreate={onCreate} />)
    await userEvent.click(screen.getByRole('button', { name: /Добавить задачу/ }))
    await userEvent.type(screen.getByPlaceholderText('Что нужно сделать?'), 'Сдать отчёт')
    await userEvent.click(screen.getByRole('radio', { name: 'Проект' }))
    await userEvent.click(screen.getByRole('button', { name: 'Создать задачу' }))
    expect(onCreate).toHaveBeenCalledWith(expect.objectContaining({ title: 'Сдать отчёт', label: 'project', date: TODAY }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })
})
