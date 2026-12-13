import { useEffect, useState } from 'react'

// useState that keeps its value in localStorage between visits.
export default function useStoredState(key, initial) {
  const [value, setValue] = useState(() => {
    try {
      const saved = localStorage.getItem(key)
      if (saved !== null) return JSON.parse(saved)
    } catch {
      // unreadable value: fall back to the initial one
    }
    return typeof initial === 'function' ? initial() : initial
  })

  useEffect(() => {
    localStorage.setItem(key, JSON.stringify(value))
  }, [key, value])

  return [value, setValue]
}
