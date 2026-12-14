import { Suspense } from "react"
import type { Metadata } from "next"
import { LoadingState } from "@/components/shared/QueryState"
import RegisterView from "./register-view"

export const metadata: Metadata = {
  title: "Create Account",
}

export default function RegisterPage() {
  return (
    <Suspense fallback={<LoadingState className="py-16" />}>
      <RegisterView />
    </Suspense>
  )
}
