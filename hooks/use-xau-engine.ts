'use client'

import { useCallback, useEffect, useState, useSyncExternalStore } from 'react'
import { acquireEngine, releaseEngine, type EngineSnapshot, type XauEngine } from '@/lib/xau/engine'
import type { TerminalSettings } from '@/lib/xau/types'

const noopSubscribe = () => () => {}
const nullSnapshot = () => null

export function useXauEngine(): {
  snapshot: EngineSnapshot | null
  updateSettings: (patch: Partial<TerminalSettings>) => void
  autoCalibrate: () => void
} {
  const [engine, setEngine] = useState<XauEngine | null>(null)
  useEffect(() => {
    setEngine(acquireEngine())
    return () => releaseEngine()
  }, [])
  const snapshot = useSyncExternalStore(engine?.subscribe ?? noopSubscribe, engine?.getSnapshot ?? nullSnapshot, nullSnapshot)
  const updateSettings = useCallback((patch: Partial<TerminalSettings>) => {
    engine?.updateSettings(patch)
  }, [engine])
  const autoCalibrate = useCallback(() => {
    engine?.autoCalibrate()
  }, [engine])
  return { snapshot, updateSettings, autoCalibrate }
}
