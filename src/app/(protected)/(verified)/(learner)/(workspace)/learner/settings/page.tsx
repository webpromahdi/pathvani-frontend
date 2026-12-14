import { Suspense } from "react"
import type { Metadata } from "next"
import { LoadingState } from "@/components/shared/QueryState"
import LearnerSettingsView from "./learner-settings-view"

export const metadata: Metadata = {
  title: "Settings",
}

export default function LearnerSettingsPage() {
  return (
    <Suspense fallback={<LoadingState />}>
      <LearnerSettingsView />
    </Suspense>
  )
}
