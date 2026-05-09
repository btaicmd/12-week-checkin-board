import { useState } from 'react'

export function useLocalStorage(key, initialValue) {
  const [storedValue, setStoredValue] = useState(() => {
    try {
      const item = window.localStorage.getItem(key)
      return item ? JSON.parse(item) : initialValue
    } catch {
      return initialValue
    }
  })

  const setValue = (value) => {
    setStoredValue(prevState => {
      const newValue = typeof value === 'function' ? value(prevState) : value
      try {
        window.localStorage.setItem(key, JSON.stringify(newValue))
      } catch (err) {
        console.error('localStorage error:', err)
      }
      return newValue
    })
  }

  return [storedValue, setValue]
}
