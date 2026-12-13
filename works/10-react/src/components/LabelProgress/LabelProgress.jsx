import styles from './LabelProgress.module.css'

const R = 52
const LEN = 2 * Math.PI * R

// Donut chart: ring segments show how tasks split between labels,
// the centre shows the share of finished tasks.
export default function LabelProgress({ rows, percent, onPick }) {
  const total = rows.reduce((s, r) => s + r.total, 0) || 1
  // Each segment starts where the previous ones end.
  const shown = rows.filter((r) => r.total > 0)
  const segments = shown.map((r, i) => {
    const before = shown.slice(0, i).reduce((s, x) => s + (x.total / total) * LEN, 0)
    const len = (r.total / total) * LEN
    return { ...r, dash: `${Math.max(len - 3, 0)} ${LEN}`, offset: -before }
  })

  return (
    <div className={styles.wrap}>
      <svg viewBox="0 0 140 140" className={styles.donut} role="img" aria-label={`Выполнено ${percent}% задач`}>
        <circle cx="70" cy="70" r={R} className={styles.track} />
        {segments.map((s) => (
          <circle key={s.id} cx="70" cy="70" r={R} stroke={s.color} strokeDasharray={s.dash} strokeDashoffset={s.offset} className={styles.seg} />
        ))}
        <text x="70" y="68" className={styles.value}>{percent}%</text>
        <text x="70" y="88" className={styles.caption}>выполнено</text>
      </svg>
      <ul className={styles.legend}>
        {rows.map((r) => (
          <li key={r.id}>
            <button type="button" onClick={() => onPick(r.id)}>
              <i style={{ background: r.color }} />
              {r.name}
              <b>
                {r.done}/{r.total}
              </b>
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}
