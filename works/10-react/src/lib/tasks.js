// Task model, seed data and pure helpers (filtering, counters, dates).

export const LABELS = {
  study: { name: 'Учёба', color: '#3b82f6' },
  project: { name: 'Проект', color: '#16a34a' },
  personal: { name: 'Личное', color: '#9333ea' },
  dev: { name: 'Разработка', color: '#ea580c' },
}

export const PRIORITIES = {
  high: { name: 'Высокий', weight: 3 },
  medium: { name: 'Средний', weight: 2 },
  low: { name: 'Низкий', weight: 1 },
}

export const STATUSES = {
  todo: 'Не начато',
  progress: 'В процессе',
  done: 'Выполнено',
}

export const ASSIGNEES = ['Анастасия К.', 'Иван П.', 'Анна С.', 'Мария Л.']

// Dates are kept as 'YYYY-MM-DD' strings in local time.
export function toISO(date) {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export function shiftDays(iso, days) {
  const [y, m, d] = iso.split('-').map(Number)
  return toISO(new Date(y, m - 1, d + days))
}

export const MONTHS_GEN = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря']

export function humanDate(iso, today) {
  if (iso === today) return 'Сегодня'
  if (iso === shiftDays(today, 1)) return 'Завтра'
  if (iso === shiftDays(today, -1)) return 'Вчера'
  const [y, m, d] = iso.split('-').map(Number)
  return `${d} ${MONTHS_GEN[m - 1]}${y === Number(today.slice(0, 4)) ? '' : ` ${y}`}`
}

export function isOverdue(task, today) {
  return task.status !== 'done' && task.date < today
}

// Seed tasks are placed around "today" so every tab has something to show.
export function seedTasks(today) {
  const t = (id, offset, time, title, description, label, priority, assignee, status) => ({
    id, date: shiftDays(today, offset), time, title, description, label, priority, assignee, status,
  })
  return [
    t(1, 0, '14:00', 'Подготовить презентацию', 'Тема: React-компоненты', 'study', 'high', 'Анастасия К.', 'progress'),
    t(2, 0, '12:00', 'Изучить хуки useState и useEffect', 'Практическая работа №10', 'study', 'medium', 'Анастасия К.', 'done'),
    t(3, 0, '18:30', 'Созвон с командой проекта', 'Распределить задачи на неделю', 'project', 'medium', 'Иван П.', 'todo'),
    t(4, 1, '10:00', 'Практическая работа №10', 'Сделать собственный компонент календаря', 'project', 'high', 'Анна С.', 'progress'),
    t(5, 3, '16:00', 'Прочитать документацию React', 'Разделы про состояние и эффекты', 'personal', 'low', 'Анастасия К.', 'todo'),
    t(6, 5, '11:00', 'Сверстать страницу настроек', 'Адаптив под телефон', 'dev', 'medium', 'Мария Л.', 'todo'),
    t(7, -1, '09:00', 'Отправить отчёт по практике', 'Формат PDF, до начала пары', 'study', 'high', 'Анастасия К.', 'done'),
    t(8, -2, '15:00', 'Подготовиться к экзамену', 'Повторить основные темы', 'study', 'high', 'Анастасия К.', 'progress'),
    t(9, -4, '20:00', 'Записаться в спортзал', 'Абонемент на месяц', 'personal', 'low', 'Анастасия К.', 'todo'),
    t(10, -3, '13:00', 'Исправить ошибки в форме', 'Проверка email и телефона', 'dev', 'medium', 'Иван П.', 'done'),
    t(11, -6, '10:30', 'Собрать требования к API', 'Список эндпоинтов для бэкенда', 'project', 'medium', 'Анна С.', 'done'),
    t(12, 8, '17:00', 'Подготовить демо для заказчика', 'Показать календарь и фильтры', 'project', 'high', 'Иван П.', 'todo'),
  ]
}

export const TABS = [
  { id: 'all', name: 'Все' },
  { id: 'today', name: 'Сегодня' },
  { id: 'progress', name: 'В процессе' },
  { id: 'done', name: 'Завершённые' },
  { id: 'overdue', name: 'Просроченные' },
]

const tabTest = {
  all: () => true,
  today: (task, today) => task.date === today,
  progress: (task) => task.status === 'progress',
  done: (task) => task.status === 'done',
  overdue: (task, today) => isOverdue(task, today),
}

export function countTabs(tasks, today) {
  return Object.fromEntries(TABS.map((tab) => [tab.id, tasks.filter((t) => tabTest[tab.id](t, today)).length]))
}

export function filterTasks(tasks, { tab, query, label, date, sort }, today) {
  const q = query.trim().toLowerCase()
  const list = tasks.filter(
    (t) =>
      tabTest[tab](t, today) &&
      (label === 'all' || t.label === label) &&
      (!date || t.date === date) &&
      (!q || `${t.title} ${t.description} ${LABELS[t.label].name}`.toLowerCase().includes(q)),
  )
  const byDate = (a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`)
  const sorters = {
    'date-asc': byDate,
    'date-desc': (a, b) => byDate(b, a),
    priority: (a, b) => PRIORITIES[b.priority].weight - PRIORITIES[a.priority].weight || byDate(a, b),
  }
  return list.sort(sorters[sort])
}

// Share of finished tasks per label and in total (for the donut chart).
export function labelProgress(tasks) {
  const rows = Object.entries(LABELS).map(([id, l]) => {
    const own = tasks.filter((t) => t.label === id)
    return { id, ...l, total: own.length, done: own.filter((t) => t.status === 'done').length }
  })
  const done = tasks.filter((t) => t.status === 'done').length
  return { rows, percent: tasks.length ? Math.round((done / tasks.length) * 100) : 0 }
}

export function validateTask(form, today) {
  const errors = {}
  if (form.title.trim().length < 3) errors.title = 'Название — не короче 3 символов.'
  if (form.title.trim().length > 80) errors.title = 'Название — не длиннее 80 символов.'
  if (!form.date) errors.date = 'Укажите дату.'
  else if (form.date < today && form.status !== 'done') errors.date = 'Дата уже прошла. Выберите сегодняшнюю или будущую.'
  if (!form.time) errors.time = 'Укажите время.'
  return errors
}

// 6x7 grid of dates for the month, starting on Monday.
export function monthGrid(year, month) {
  const first = new Date(year, month, 1)
  const shift = (first.getDay() + 6) % 7
  return Array.from({ length: 42 }, (_, i) => {
    const d = new Date(year, month, 1 - shift + i)
    return { iso: toISO(d), day: d.getDate(), inMonth: d.getMonth() === month }
  })
}
