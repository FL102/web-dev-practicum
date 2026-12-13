import { useCallback, useEffect, useMemo, useState } from 'react'
import Sidebar from './components/Sidebar/Sidebar.jsx'
import SearchBar from './components/SearchBar/SearchBar.jsx'
import TaskTabs from './components/TaskTabs/TaskTabs.jsx'
import AddTaskButton from './components/AddTaskButton/AddTaskButton.jsx'
import Calendar from './components/Calendar/Calendar.jsx'
import TaskTable from './components/TaskTable/TaskTable.jsx'
import StatCards from './components/StatCards/StatCards.jsx'
import LabelProgress from './components/LabelProgress/LabelProgress.jsx'
import TaskModal from './components/TaskModal/TaskModal.jsx'
import Icon from './components/Icon.jsx'
import useStoredState from './hooks/useStoredState.js'
import useToday from './hooks/useToday.js'
import { LABELS, PRIORITIES, TABS, countTabs, filterTasks, humanDate, labelProgress, seedTasks } from './lib/tasks.js'
import styles from './App.module.css'

const NEXT_STATUS = { todo: 'progress', progress: 'done', done: 'todo' }
const TITLES = { tasks: 'Задачи', calendar: 'Календарь', stats: 'Статистика', labels: 'Метки' }

export default function App() {
  const today = useToday()
  const [tasks, setTasks] = useStoredState('taskflow-tasks', () => seedTasks(today))
  const [page, setPage] = useState('tasks')
  const [tab, setTab] = useState('all')
  const [query, setQuery] = useState('')
  const [label, setLabel] = useState('all')
  const [date, setDate] = useState(null)
  const [sort, setSort] = useState('date-asc')
  const [editing, setEditing] = useState(null)
  const [menu, setMenu] = useState(false)
  const [notice, setNotice] = useState(null)

  const counts = useMemo(() => countTabs(tasks, today), [tasks, today])
  const visible = useMemo(
    () => filterTasks(tasks, { tab, query, label, date, sort }, today),
    [tasks, tab, query, label, date, sort, today],
  )
  const progress = useMemo(() => labelProgress(tasks), [tasks])

  // Browser tab title shows how many tasks are overdue.
  useEffect(() => {
    document.title = counts.overdue ? `(${counts.overdue}) TaskFlow — ${TITLES[page]}` : `TaskFlow — ${TITLES[page]}`
  }, [counts.overdue, page])

  // Notices disappear on their own.
  useEffect(() => {
    if (!notice) return
    const timer = setTimeout(() => setNotice(null), 2800)
    return () => clearTimeout(timer)
  }, [notice])

  const update = (id, change) => setTasks((list) => list.map((t) => (t.id === id ? { ...t, ...change(t) } : t)))

  const createTask = (data) => {
    setTasks((list) => [...list, { ...data, id: Math.max(0, ...list.map((t) => t.id)) + 1 }])
    setNotice(`Задача «${data.title}» добавлена на ${humanDate(data.date, today).toLowerCase()}`)
  }
  const saveTask = (data) => {
    update(data.id, () => data)
    setEditing(null)
    setNotice('Изменения сохранены')
  }
  const deleteTask = (id) => {
    setTasks((list) => list.filter((t) => t.id !== id))
    setNotice('Задача удалена')
  }
  const toggleTask = (id) => update(id, (t) => ({ status: t.status === 'done' ? 'todo' : 'done' }))
  const cycleStatus = (id) => update(id, (t) => ({ status: NEXT_STATUS[t.status] }))
  const closeEdit = useCallback(() => setEditing(null), [])

  const openTab = (id) => {
    setPage('tasks')
    setTab(id)
    setDate(null)
  }
  const openLabel = (id) => {
    setPage('tasks')
    setTab('all')
    setLabel(id)
    setDate(null)
  }

  const tableProps = { today, onToggle: toggleTask, onCycle: cycleStatus, onEdit: setEditing, onDelete: deleteTask }
  const dayTasks = filterTasks(tasks, { tab: 'all', query: '', label: 'all', date: date || today, sort: 'date-asc' }, today)

  return (
    <div className={styles.app}>
      <Sidebar active={page} onNavigate={setPage} badges={{ tasks: counts.overdue }} open={menu} onClose={() => setMenu(false)} />
      {menu && <div className={styles.shade} onClick={() => setMenu(false)} />}

      <div className={styles.main}>
        <header className={styles.top}>
          <button type="button" className={styles.burger} aria-label="Открыть меню" onClick={() => setMenu(true)}>
            <Icon name="menu" />
          </button>
          <SearchBar
            query={query}
            label={label}
            onQueryChange={(value) => {
              setQuery(value)
              setPage('tasks')
            }}
            onLabelChange={(value) => {
              setLabel(value)
              setPage('tasks')
            }}
          />
          <AddTaskButton defaultDate={date && date >= today ? date : today} today={today} onCreate={createTask} />
        </header>

        <h1 className={styles.heading}>{TITLES[page]}</h1>

        {page === 'tasks' && (
          <div className={styles.columns}>
            <div className={styles.stack}>
              <StatCards counts={counts} total={tasks.length} onPick={openTab} />
              <section className={styles.panel}>
                <div className={styles.toolbar}>
                  <TaskTabs tabs={TABS} active={tab} counts={counts} onSelect={setTab} />
                  <label className={styles.sort}>
                    <Icon name="sort" size={16} />
                    <select aria-label="Сортировка" value={sort} onChange={(e) => setSort(e.target.value)}>
                      <option value="date-asc">По дате: сначала ближайшие</option>
                      <option value="date-desc">По дате: сначала поздние</option>
                      <option value="priority">По приоритету</option>
                    </select>
                  </label>
                </div>
                {(date || label !== 'all') && (
                  <div className={styles.filters}>
                    {date && (
                      <button type="button" onClick={() => setDate(null)}>
                        {humanDate(date, today)} <Icon name="close" size={14} />
                      </button>
                    )}
                    {label !== 'all' && (
                      <button type="button" onClick={() => setLabel('all')}>
                        {LABELS[label].name} <Icon name="close" size={14} />
                      </button>
                    )}
                  </div>
                )}
                <TaskTable tasks={visible} {...tableProps} />
              </section>
            </div>
            <aside className={styles.stack}>
              <section className={styles.panel}>
                <h2>Календарь</h2>
                <Calendar tasks={tasks} today={today} selected={date} onSelect={setDate} />
              </section>
              <section className={styles.panel}>
                <h2>Прогресс по меткам</h2>
                <LabelProgress rows={progress.rows} percent={progress.percent} onPick={openLabel} />
              </section>
            </aside>
          </div>
        )}

        {page === 'calendar' && (
          <div className={styles.calendarPage}>
            <section className={styles.panel}>
              <Calendar tasks={tasks} today={today} selected={date} onSelect={setDate} large />
            </section>
            <section className={styles.panel}>
              <h2>{humanDate(date || today, today)}</h2>
              <TaskTable tasks={dayTasks} {...tableProps} />
            </section>
          </div>
        )}

        {page === 'stats' && (
          <div className={styles.stack}>
            <StatCards counts={counts} total={tasks.length} onPick={openTab} />
            <div className={styles.twoCols}>
              <section className={styles.panel}>
                <h2>Прогресс по меткам</h2>
                <LabelProgress rows={progress.rows} percent={progress.percent} onPick={openLabel} />
              </section>
              <section className={styles.panel}>
                <h2>По приоритету</h2>
                <ul className={styles.bars}>
                  {Object.entries(PRIORITIES).map(([id, p]) => {
                    const n = tasks.filter((t) => t.priority === id).length
                    return (
                      <li key={id}>
                        <span>{p.name}</span>
                        <span className={styles.track}>
                          <span className={styles[id]} style={{ width: `${tasks.length ? (n / tasks.length) * 100 : 0}%` }} />
                        </span>
                        <b>{n}</b>
                      </li>
                    )
                  })}
                </ul>
              </section>
            </div>
          </div>
        )}

        {page === 'labels' && (
          <div className={styles.labels}>
            {progress.rows.map((r) => (
              <button key={r.id} type="button" className={styles.labelCard} style={{ '--c': r.color }} onClick={() => openLabel(r.id)}>
                <Icon name="tag" size={26} />
                <b>{r.name}</b>
                <span>
                  {r.total} задач, выполнено {r.done}
                </span>
              </button>
            ))}
          </div>
        )}
      </div>

      {editing && <TaskModal task={editing} today={today} onSave={saveTask} onClose={closeEdit} />}
      {notice && (
        <div className={styles.notice} role="status">
          {notice}
        </div>
      )}
    </div>
  )
}
