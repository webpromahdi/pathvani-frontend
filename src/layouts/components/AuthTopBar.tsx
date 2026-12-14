import { ArrowLeftIcon } from "lucide-react"
import AppLink from "@/components/shared/AppLink"
import BrandLogo from "@/components/shared/BrandLogo"
import { ROUTES } from "@/lib/routes"
import { cn } from "@/lib/utils"

export default function AuthTopBar({ className }: { className?: string }) {
  return (
    <div className={cn("flex items-center justify-between gap-4", className)}>
      <AppLink href={ROUTES.home} aria-label="Pathvani home">
        <BrandLogo />
      </AppLink>
      <AppLink
        href={ROUTES.home}
        className="inline-flex min-h-10 items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeftIcon className="size-4" aria-hidden="true" />
        Back to website
      </AppLink>
    </div>
  )
}
