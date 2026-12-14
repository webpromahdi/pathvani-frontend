import { Suspense } from "react"
import type { Metadata } from "next"
import { LoadingState } from "@/components/shared/QueryState"
import LoginView from "./login-view"

export const metadata: Metadata = {
  title: "Log In",
}

export default function LoginPage() {
  return (
    <Suspense fallback={<LoadingState className="py-16" />}>
      <LoginView />
    </Suspense>
  )
}
