"use client"

import { useEffect } from "react"
import AppLink from "@/components/shared/AppLink"
import BrandLogo from "@/components/shared/BrandLogo"
import { Button } from "@/components/ui/button"
import { ROUTES } from "@/lib/routes"

export default function GlobalError({
  error,
  retry,
}: {
  error: unknown
  retry: () => void
}) {
  useEffect(() => {
    console.error(error)
  }, [error])

  return (
    <div role="alert" className="flex min-h-svh flex-col items-center justify-center gap-4 px-6 text-center">
      <BrandLogo />
      <h1 className="text-page font-semibold">Something went wrong</h1>
      <p className="max-w-md text-muted-foreground">An unexpected error occurred. Refresh the page or return home.</p>
      <div className="flex flex-wrap items-center justify-center gap-3">
        <Button variant="outline" size="xl" onClick={() => retry()}>
          Try Again
        </Button>
        <Button asChild size="xl">
          <AppLink href={ROUTES.home}>Return Home</AppLink>
        </Button>
      </div>
    </div>
  )
}
