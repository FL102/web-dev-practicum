import { useState } from 'react'
import Icon from '../Icon.jsx'
import { MONTHS_GEN, isOverdue, monthGrid } from '../../lib/tasks.js'
import styles from './Calendar.module.css'

const MONTHS = ['Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь', 'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь']
const WEEK = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс']

// Month calendar. Days with tasks get coloured dots (one per status);
// a click selects the day, a second click on it clears the selection.
export default function Calendar({ tasks, today, selected, onSelect, large = false }) {
  const [view, setView] = useState(() => {
    const [y, m] = (selected || today).split('-').map(Number)
    return { year: y, month: m - 1 }
  })

  const move = (step) =>
    setView(({ year, month }) => {
      const d = new Date(year, month + step, 1)
      return { year: d.getFullYear(), month: d.getMonth() }
    })

  const byDay = {}
  for (const t of tasks) (byDay[t.date] ||= []).push(t)

  const dots = (list) => {
    const kinds = new Set(list.map((t) => (isOverdue(t, today) ? 'overdue' : t.status)))
    return ['overdue', 'progress', 'todo', 'done'].filter((k) => kinds.has(k))
  }

  return (
    <section className={`${styles.calendar} ${large ? styles.large : ''}`} aria-label="Календарь">
      <div className={styles.head}>
        <button type="button" aria-label="Предыдущий месяц" onClick={() => move(-1)}>
          <Icon name="left" size={18} />
        </button>
        <h3 aria-live="polite">
          {MONTHS[view.month]} {view.year}
        </h3>
        <button type="button" aria-label="Следующий месяц" onClick={() => move(1)}>
          <Icon name="right" size={18} />
        </button>
      </div>
      <div className={styles.grid} role="grid">
        {WEEK.map((w) => (
          <span key={w} className={styles.week} role="columnheader">
            {w}
          </span>
        ))}
        {monthGrid(view.year, view.month).map((cell) => {
          const list = byDay[cell.iso] || []
          const classes = [styles.day]
          if (!cell.inMonth) classes.push(styles.outside)
          if (cell.iso === today) classes.push(styles.today)
          if (cell.iso === selected) classes.push(styles.selected)
          return (
            <button
              key={cell.iso}
              type="button"
              role="gridcell"
              className={classes.join(' ')}
              aria-pressed={cell.iso === selected}
              aria-label={`${cell.day} ${MONTHS_GEN[Number(cell.iso.slice(5, 7)) - 1]}, задач: ${list.length}`}
              onClick={() => onSelect(cell.iso === selected ? null : cell.iso)}
            >
              {cell.day}
              {list.length > 0 && (
                <span className={styles.dots}>
                  {dots(list).map((k) => (
                    <i key={k} className={styles[k]} />
                  ))}
                </span>
              )}
            </button>
          )
        })}
      </div>
      <div className={styles.legend}>
        <span><i className={styles.todo} />не начато</span>
        <span><i className={styles.progress} />в процессе</span>
        <span><i className={styles.done} />выполнено</span>
        <span><i className={styles.overdue} />просрочено</span>
      </div>
    </section>
  )
}
