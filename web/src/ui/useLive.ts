import { liveQuery } from 'dexie'
import { useEffect, useState } from 'react'

/** Runs a Dexie query and re-runs it whenever the tables it read change. Undefined until the first result. */
export function useLive<T>(query: () => Promise<T>, deps: readonly unknown[]): T | undefined {
  const [value, setValue] = useState<T>()
  useEffect(() => {
    const sub = liveQuery(query).subscribe({ next: setValue, error: (e) => console.error('live query failed', e) })
    return () => sub.unsubscribe()
  }, deps) // eslint-disable-line react-hooks/exhaustive-deps
  return value
}
