import Icon from '../Icon.jsx'
import { LABELS } from '../../lib/tasks.js'
import styles from './SearchBar.module.css'

// Search by text and filter by label. Both values are controlled by App.
export default function SearchBar({ query, label, onQueryChange, onLabelChange }) {
  return (
    <div className={styles.bar} role="search">
      <label className={styles.search}>
        <Icon name="search" />
        <input
          type="search"
          aria-label="Поиск задач"
          placeholder="Поиск задач, меток, описаний…"
          value={query}
          onChange={(e) => onQueryChange(e.target.value)}
        />
      </label>
      <label className={styles.select}>
        <Icon name="tag" size={18} />
        <select aria-label="Фильтр по метке" value={label} onChange={(e) => onLabelChange(e.target.value)}>
          <option value="all">Все метки</option>
          {Object.entries(LABELS).map(([id, l]) => (
            <option key={id} value={id}>
              {l.name}
            </option>
          ))}
        </select>
      </label>
    </div>
  )
}
