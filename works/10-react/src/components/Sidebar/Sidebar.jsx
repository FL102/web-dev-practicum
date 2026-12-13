import Icon from '../Icon.jsx'
import styles from './Sidebar.module.css'

const ITEMS = [
  { id: 'tasks', label: 'Задачи', icon: 'tasks' },
  { id: 'calendar', label: 'Календарь', icon: 'calendar' },
  { id: 'stats', label: 'Статистика', icon: 'chart' },
  { id: 'labels', label: 'Метки', icon: 'tag' },
]

// Navigation menu. Which item is active is decided by the parent (App).
export default function Sidebar({ active, onNavigate, badges = {}, open = false, onClose = () => {} }) {
  return (
    <aside className={`${styles.sidebar} ${open ? styles.open : ''}`} aria-label="Главное меню">
      <div className={styles.logo}>
        <span className={styles.mark} aria-hidden="true">
          <Icon name="check" size={22} />
        </span>
        <span>
          <b>TaskFlow</b>
          <small>Планировщик задач</small>
        </span>
      </div>
      <nav>
        <ul className={styles.list}>
          {ITEMS.map((item) => (
            <li key={item.id}>
              <button
                type="button"
                className={`${styles.item} ${active === item.id ? styles.active : ''}`}
                aria-current={active === item.id ? 'page' : undefined}
                onClick={() => {
                  onNavigate(item.id)
                  onClose()
                }}
              >
                <Icon name={item.icon} />
                {item.label}
                {badges[item.id] > 0 && <span className={styles.badge}>{badges[item.id]}</span>}
              </button>
            </li>
          ))}
        </ul>
      </nav>
      <p className={styles.tip}>Совет: отметьте задачу галочкой, и она перейдёт в «Завершённые».</p>
    </aside>
  )
}
