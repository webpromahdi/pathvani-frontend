import { ArrowLeftIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import AppLink from "@/components/shared/AppLink"
import { ROUTES } from "@/lib/routes"

type NotFoundViewProps = {
  title?: string
  description?: string
  actionLabel?: string
  actionHref?: string
}

export default function NotFoundView({
  title = "Page not found",
  description = "The page you're looking for doesn't exist or may have moved.",
  actionLabel = "Return Home",
  actionHref = ROUTES.home,
}: NotFoundViewProps) {
  return (
    <section className="container-site flex flex-1 flex-col items-start justify-center gap-6 py-24 sm:py-32">
      <p className="font-mono text-sm font-medium text-highlight-strong">Error 404</p>
      <h1 className="text-section font-semibold text-balance">{title}</h1>
      <p className="max-w-lg text-lg/relaxed text-muted-foreground">{description}</p>
      <div className="flex flex-wrap gap-3">
        <Button asChild size="xl">
          <AppLink href={actionHref}>
            <ArrowLeftIcon data-icon="inline-start" />
            {actionLabel}
          </AppLink>
        </Button>
        <Button asChild variant="outline" size="xl">
          <AppLink href={ROUTES.careerTracks}>Explore Career Tracks</AppLink>
        </Button>
      </div>
    </section>
  )
}
