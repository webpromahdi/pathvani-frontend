"use client"

import { useCallback, useEffect, useRef, useState } from "react"

/** Animates upload progress locally. File bytes are never read or transmitted. */
export function useSimulatedUpload(durationMs = 1600) {
  const [progress, setProgress] = useState<number | null>(null)
  const timer = useRef<ReturnType<typeof setInterval> | null>(null)

  const stop = useCallback(() => {
    if (timer.current) clearInterval(timer.current)
    timer.current = null
  }, [])

  const start = useCallback(
    () =>
      new Promise<void>((resolve) => {
        stop()
        setProgress(0)
        const step = 100 / (durationMs / 80)
        timer.current = setInterval(() => {
          setProgress((value) => {
            const next = Math.min(100, (value ?? 0) + step)
            if (next >= 100) {
              stop()
              resolve()
            }
            return next
          })
        }, 80)
      }),
    [durationMs, stop],
  )

  const reset = useCallback(() => {
    stop()
    setProgress(null)
  }, [stop])

  useEffect(() => stop, [stop])

  return { progress, start, reset }
}
