import { describe, expect, it } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import App from '../App.jsx'

describe('App', () => {
  it('moves a task to the finished tab after the checkbox click', async () => {
    render(<App />)
    const doneTab = screen.getByRole('tab', { name: /Завершённые/ })
    const before = Number(within(doneTab).getByText(/\d+/).textContent)
    await userEvent.click(screen.getByRole('checkbox', { name: 'Отметить выполненной: Подготовить презентацию' }))
    expect(within(doneTab).getByText(String(before + 1))).toBeInTheDocument()
  })

  it('deletes a task only after confirmation', async () => {
    render(<App />)
    await userEvent.click(screen.getByRole('button', { name: 'Удалить: Записаться в спортзал' }))
    expect(screen.getByText('Записаться в спортзал')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Точно удалить: Записаться в спортзал' }))
    expect(screen.queryByText('Записаться в спортзал')).not.toBeInTheDocument()
  })
})
