import { Suspense, type ReactNode } from "react"
import { RequireAuth } from "@/app/guards"
import { LoadingState } from "@/components/shared/QueryState"

export default function ProtectedLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<LoadingState className="min-h-svh" />}>
      <RequireAuth>{children}</RequireAuth>
    </Suspense>
  )
}
