import { useEffect, useRef, useState } from 'react'
import Icon from '../Icon.jsx'
import { ASSIGNEES, LABELS, PRIORITIES, STATUSES, validateTask } from '../../lib/tasks.js'
import styles from './TaskModal.module.css'

const blank = (date) => ({
  title: '', description: '', label: 'study', priority: 'medium',
  date, time: '12:00', assignee: ASSIGNEES[0], status: 'todo',
})

// Form window for creating and editing a task. With `task` it edits,
// without it creates; the result goes to onSave.
export default function TaskModal({ task, defaultDate, today, onSave, onClose }) {
  const [form, setForm] = useState(() => (task ? { ...task } : blank(defaultDate)))
  const [errors, setErrors] = useState({})
  const titleRef = useRef(null)

  // Focus on open, close on Escape.
  useEffect(() => {
    titleRef.current?.focus()
    const onKey = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const set = (field, value) => {
    setForm((f) => ({ ...f, [field]: value }))
    setErrors((e) => ({ ...e, [field]: undefined }))
  }

  const submit = (e) => {
    e.preventDefault()
    const found = validateTask(form, today)
    if (Object.keys(found).length) {
      setErrors(found)
      return
    }
    onSave({ ...form, title: form.title.trim(), description: form.description.trim() })
  }

  return (
    <div className={styles.backdrop} onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <form className={styles.dialog} role="dialog" aria-modal="true" aria-labelledby="task-modal-title" onSubmit={submit} noValidate>
        <div className={styles.head}>
          <h2 id="task-modal-title">{task ? 'Изменить задачу' : 'Новая задача'}</h2>
          <button type="button" className={styles.close} aria-label="Закрыть окно" onClick={onClose}>
            <Icon name="close" />
          </button>
        </div>

        <label className={styles.field}>
          Название
          <input ref={titleRef} value={form.title} onChange={(e) => set('title', e.target.value)} aria-invalid={!!errors.title} placeholder="Что нужно сделать?" />
          {errors.title && <span className={styles.error}>{errors.title}</span>}
        </label>

        <label className={styles.field}>
          Описание
          <textarea rows="2" value={form.description} onChange={(e) => set('description', e.target.value)} placeholder="Подробности, ссылка, тема" />
        </label>

        <div className={styles.row}>
          <label className={styles.field}>
            Дата
            <input type="date" value={form.date} onChange={(e) => set('date', e.target.value)} aria-invalid={!!errors.date} />
            {errors.date && <span className={styles.error}>{errors.date}</span>}
          </label>
          <label className={styles.field}>
            Время
            <input type="time" value={form.time} onChange={(e) => set('time', e.target.value)} aria-invalid={!!errors.time} />
            {errors.time && <span className={styles.error}>{errors.time}</span>}
          </label>
        </div>

        <fieldset className={styles.chips}>
          <legend>Метка</legend>
          {Object.entries(LABELS).map(([id, l]) => (
            <label key={id} className={form.label === id ? styles.chipOn : styles.chip} style={{ '--c': l.color }}>
              <input type="radio" name="label" value={id} checked={form.label === id} onChange={() => set('label', id)} />
              {l.name}
            </label>
          ))}
        </fieldset>

        <div className={styles.row}>
          <label className={styles.field}>
            Приоритет
            <select value={form.priority} onChange={(e) => set('priority', e.target.value)}>
              {Object.entries(PRIORITIES).map(([id, p]) => (
                <option key={id} value={id}>{p.name}</option>
              ))}
            </select>
          </label>
          <label className={styles.field}>
            Исполнитель
            <select value={form.assignee} onChange={(e) => set('assignee', e.target.value)}>
              {ASSIGNEES.map((a) => (
                <option key={a}>{a}</option>
              ))}
            </select>
          </label>
        </div>

        {task && (
          <label className={styles.field}>
            Статус
            <select value={form.status} onChange={(e) => set('status', e.target.value)}>
              {Object.entries(STATUSES).map(([id, s]) => (
                <option key={id} value={id}>{s}</option>
              ))}
            </select>
          </label>
        )}

        <div className={styles.actions}>
          <button type="button" className="btn btn-light" onClick={onClose}>Отмена</button>
          <button type="submit" className="btn btn-main">{task ? 'Сохранить' : 'Создать задачу'}</button>
        </div>
      </form>
    </div>
  )
}
