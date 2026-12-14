"use client"

import { useSyncExternalStore } from "react"

const emptySubscribe = () => () => {}

/** Renders the current year on the client without triggering prerender dynamic-time errors. */
export default function CopyrightYear() {
  const year = useSyncExternalStore(
    emptySubscribe,
    () => new Date().getFullYear(),
    () => 2026,
  )
  return <>{year}</>
}
