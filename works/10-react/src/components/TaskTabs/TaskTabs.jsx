import styles from './TaskTabs.module.css'

// Category tabs with live counters taken from App state.
export default function TaskTabs({ tabs, active, counts, onSelect }) {
  return (
    <div className={styles.tabs} role="tablist" aria-label="Категории задач">
      {tabs.map((tab) => (
        <button
          key={tab.id}
          type="button"
          role="tab"
          aria-selected={tab.id === active}
          className={`${styles.tab} ${tab.id === active ? styles.current : ''} ${tab.id === 'overdue' && counts.overdue > 0 ? styles.warn : ''}`}
          onClick={() => onSelect(tab.id)}
        >
          {tab.name}
          <span className={styles.count}>{counts[tab.id]}</span>
        </button>
      ))}
    </div>
  )
}
