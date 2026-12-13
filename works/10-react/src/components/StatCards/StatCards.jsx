import Icon from '../Icon.jsx'
import styles from './StatCards.module.css'

// Four counters above the list; a click opens the matching tab.
export default function StatCards({ counts, total, onPick }) {
  const cards = [
    { id: 'all', icon: 'tasks', value: total, text: 'Всего задач', tone: styles.violet },
    { id: 'done', icon: 'check', value: counts.done, text: 'Выполнено', tone: styles.green },
    { id: 'progress', icon: 'clock', value: counts.progress, text: 'В процессе', tone: styles.amber },
    { id: 'overdue', icon: 'alert', value: counts.overdue, text: 'Просрочено', tone: styles.red },
  ]
  return (
    <div className={styles.cards}>
      {cards.map((c) => (
        <button key={c.id} type="button" className={styles.card} onClick={() => onPick(c.id)}>
          <span className={`${styles.icon} ${c.tone}`}>
            <Icon name={c.icon} size={22} />
          </span>
          <span>
            <b>{c.value}</b>
            <small>{c.text}</small>
          </span>
        </button>
      ))}
    </div>
  )
}
