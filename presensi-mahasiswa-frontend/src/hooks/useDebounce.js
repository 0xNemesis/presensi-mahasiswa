import { useEffect, useState } from 'react'

/**
 * Menunda pembaruan nilai sampai pengguna berhenti mengetik selama `delay` ms.
 * Digunakan untuk mencegah komputasi filter & re-render di setiap ketikan.
 */
export function useDebounce(value, delay = 300) {
  const [debouncedValue, setDebouncedValue] = useState(value)

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedValue(value)
    }, delay)

    return () => clearTimeout(timer)
  }, [value, delay])

  return debouncedValue
}
