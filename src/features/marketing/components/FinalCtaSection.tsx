import { ArrowRightIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import AppLink from "@/components/shared/AppLink"

export default function FinalCtaSection({ diagnosticHref }: { diagnosticHref: string }) {
  return (
    <section aria-labelledby="final-cta-title" className="pb-20 sm:pb-24 lg:pb-32">
      <div className="container-site">
        <div className="relative overflow-hidden bg-primary px-6 py-14 text-primary-foreground sm:px-12 sm:py-16 lg:px-16 lg:py-20">
          <span aria-hidden="true" className="absolute top-0 left-0 h-1 w-24 bg-highlight" />
          <div
            aria-hidden="true"
            className="absolute inset-y-0 right-0 hidden w-1/3 border-l border-white/10 bg-[linear-gradient(to_right,rgba(255,255,255,0.06)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.06)_1px,transparent_1px)] bg-[size:48px_48px] lg:block"
          />
          <div className="relative flex flex-col gap-10 lg:flex-row lg:items-end lg:justify-between">
            <div className="flex max-w-2xl flex-col gap-4">
              <h2 id="final-cta-title" className="text-section font-semibold text-balance">
                Ready to prove what you know?
              </h2>
              <p className="text-lg/relaxed text-white/80">
                Start by discovering your current skills and preparation priorities.
              </p>
            </div>
            <Button
              asChild
              size="xl"
              className="w-full bg-white px-6 text-primary hover:bg-white/90 focus-visible:ring-white sm:w-auto"
            >
              <AppLink href={diagnosticHref}>
                Start Free Diagnostic
                <ArrowRightIcon data-icon="inline-end" />
              </AppLink>
            </Button>
          </div>
        </div>
      </div>
    </section>
  )
}
