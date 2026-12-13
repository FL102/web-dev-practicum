import { useEffect, useState } from 'react'
import { toISO } from '../lib/tasks.js'

// Current date as 'YYYY-MM-DD'. Checked every minute, so after midnight
// the "Today" and "Overdue" tabs recalculate without a page reload.
export default function useToday() {
  const [today, setToday] = useState(() => toISO(new Date()))

  useEffect(() => {
    const id = setInterval(() => setToday(toISO(new Date())), 60_000)
    return () => clearInterval(id)
  }, [])

  return today
}
