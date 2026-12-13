import { useState } from 'react'
import Icon from '../Icon.jsx'
import { LABELS, PRIORITIES, STATUSES, humanDate, isOverdue } from '../../lib/tasks.js'
import styles from './TaskTable.module.css'

function statusOf(task, today) {
  if (isOverdue(task, today)) return { key: 'overdue', text: 'Просрочено' }
  return { key: task.status, text: STATUSES[task.status] }
}

// Task list. Checkbox toggles "done", the status badge moves the task to
// the next status, the pencil opens editing, the bin deletes after a
// second click.
export default function TaskTable({ tasks, today, onToggle, onCycle, onEdit, onDelete }) {
  const [confirmId, setConfirmId] = useState(null)

  if (tasks.length === 0) {
    return (
      <div className={styles.empty}>
        <Icon name="search" size={28} />
        <p>Задач с такими условиями нет.</p>
      </div>
    )
  }

  return (
    <div className={styles.wrap}>
      <ul className={styles.list}>
        {tasks.map((task) => {
          const st = statusOf(task, today)
          return (
            <li key={task.id} className={`${styles.row} ${task.status === 'done' ? styles.finished : ''}`} style={{ '--c': LABELS[task.label].color }}>
              <input
                type="checkbox"
                className={styles.check}
                checked={task.status === 'done'}
                onChange={() => onToggle(task.id)}
                aria-label={`Отметить выполненной: ${task.title}`}
              />
              <div className={styles.main}>
                <b className={styles.title}>{task.title}</b>
                {task.description && <small>{task.description}</small>}
              </div>
              <div className={styles.tags}>
                <span className={styles.label}>{LABELS[task.label].name}</span>
                {task.priority === 'high' && <span className={styles.high}>{PRIORITIES.high.name}</span>}
              </div>
              <span className={`${styles.when} ${st.key === 'overdue' ? styles.late : ''}`}>
                <Icon name="calendar" size={16} />
                {humanDate(task.date, today)}, {task.time}
              </span>
              <span className={styles.who}>
                <span className={styles.avatar} aria-hidden="true">{task.assignee[0]}</span>
                {task.assignee}
              </span>
              <button
                type="button"
                className={`${styles.status} ${styles[st.key]}`}
                title="Нажмите, чтобы перевести в следующий статус"
                onClick={() => onCycle(task.id)}
              >
                {st.text}
              </button>
              <span className={styles.actions}>
                <button type="button" aria-label={`Изменить: ${task.title}`} onClick={() => onEdit(task)}>
                  <Icon name="edit" size={18} />
                </button>
                <button
                  type="button"
                  className={confirmId === task.id ? styles.confirm : styles.del}
                  aria-label={confirmId === task.id ? `Точно удалить: ${task.title}` : `Удалить: ${task.title}`}
                  onClick={() => {
                    if (confirmId === task.id) {
                      onDelete(task.id)
                      setConfirmId(null)
                    } else setConfirmId(task.id)
                  }}
                  onBlur={() => setConfirmId(null)}
                >
                  {confirmId === task.id ? 'Удалить?' : <Icon name="trash" size={18} />}
                </button>
              </span>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
