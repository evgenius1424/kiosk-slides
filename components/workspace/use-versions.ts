import { useEffect, useRef } from 'react'
import {
  addVersion,
  forgetVersions,
  heardHistory,
  HISTORY_KEY,
  loadHistory,
  saveHistory,
  takeVersion,
  withVersions,
  type History,
} from '@/lib/history'

export type Versions = ReturnType<typeof useVersions>

export function useVersions() {
  const historyRef = useRef<History>({})
  const seenRef = useRef<History>({})
  const redoRef = useRef<Record<string, Redo[]>>({})
  const setRedo = (id: string, redo: Redo[]) => {
    redoRef.current = { ...redoRef.current, [id]: redo }
  }
  useEffect(() => {
    historyRef.current = loadHistory()
    seenRef.current = historyRef.current
    const sync = (event: StorageEvent) => {
      if (event.key !== HISTORY_KEY) return
      const stored = loadHistory()
      const heard = heardHistory(historyRef.current, seenRef.current, stored)
      historyRef.current = heard.history
      seenRef.current = stored
      for (const id of heard.changed) setRedo(id, [])
    }
    window.addEventListener('storage', sync)
    return () => window.removeEventListener('storage', sync)
  }, [])
  const keep = (history: History, id: string) => {
    historyRef.current = history
    seenRef.current = withVersions(seenRef.current, id, saveHistory(history, id)[id])
  }
  return {
    remember: (id: string, source: string) => {
      setRedo(id, [])
      keep(addVersion(historyRef.current, id, source), id)
    },
    forget: (id: string) => {
      const forgotten = historyRef.current[id]
      setRedo(id, [])
      keep(forgetVersions(historyRef.current, id), id)
      return () => keep(withVersions(historyRef.current, id, forgotten), id)
    },
    undo: (id: string, source: string) => {
      let taken = takeVersion(historyRef.current, id)
      while (taken && taken.source === source) taken = takeVersion(taken.history, id)
      if (!taken) return null
      keep(taken.history, id)
      setRedo(id, [...(redoRef.current[id] ?? []), { source, from: taken.source }])
      return taken.source
    },
    redo: (id: string, source: string) => {
      const redo = redoRef.current[id] ?? []
      const next = redo.at(-1)
      if (!next || next.from !== source) {
        setRedo(id, [])
        return null
      }
      setRedo(id, redo.slice(0, -1))
      keep(addVersion(historyRef.current, id, source), id)
      return next.source
    },
  }
}

type Redo = { source: string; from: string }
