import type { ReactNode } from "react"
import ScrollToHash from "@/components/shared/ScrollToHash"
import AuthFooterLinks from "./components/AuthFooterLinks"
import AuthTopBar from "./components/AuthTopBar"

export default function AuthCenteredLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-svh flex-col bg-surface">
      <ScrollToHash />
      <div className="container-site py-5 sm:py-8">
        <AuthTopBar />
      </div>
      <main id="main" className="flex flex-1 justify-center px-4 pb-12 sm:items-center sm:px-6">
        <div className="relative w-full max-w-[480px] border bg-background px-5 py-8 sm:px-10 sm:py-10">
          <span aria-hidden="true" className="absolute -top-px left-0 h-0.5 w-16 bg-primary" />
          {children}
        </div>
      </main>
      <div className="container-site py-6">
        <AuthFooterLinks />
      </div>
    </div>
  )
}
