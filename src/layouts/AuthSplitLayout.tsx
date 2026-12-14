import type { ReactNode } from "react"
import Eyebrow from "@/components/shared/Eyebrow"
import ImagePlaceholder from "@/components/shared/ImagePlaceholder"
import ScrollToHash from "@/components/shared/ScrollToHash"
import { journeyStages } from "@/data/mocks/site-content"
import AuthFooterLinks from "./components/AuthFooterLinks"
import AuthTopBar from "./components/AuthTopBar"

export default function AuthSplitLayout({ children }: { children: ReactNode }) {
  return (
    <div className="grid min-h-svh lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <ScrollToHash />
      <div className="flex min-w-0 flex-col px-5 py-5 sm:px-10 sm:py-8 lg:px-14 xl:px-20">
        <AuthTopBar />
        <main id="main" className="flex flex-1 justify-center py-12 sm:items-center lg:py-16">
          <div className="w-full max-w-[420px]">{children}</div>
        </main>
        <AuthFooterLinks />
      </div>

      <aside
        aria-label="About Pathvani"
        className="relative hidden overflow-hidden bg-primary text-white lg:sticky lg:top-0 lg:flex lg:h-svh lg:flex-col lg:justify-center lg:gap-10 lg:p-14 xl:p-20"
      >
        <div aria-hidden="true" className="absolute top-0 right-0 h-1 w-24 bg-highlight" />
        <div className="relative flex max-w-xl flex-col gap-5">
          <Eyebrow inverse>Career readiness</Eyebrow>
          <h2 className="text-section font-semibold text-balance">Your path to job readiness</h2>
          <ol className="flex flex-wrap items-center gap-x-3 gap-y-2 font-mono text-sm text-white/75">
            {journeyStages.map((stage, index) => (
              <li key={stage.id} className="flex items-center gap-3">
                <span>{stage.title}</span>
                {index < journeyStages.length - 1 ? (
                  <span aria-hidden="true" className="size-1 bg-highlight" />
                ) : null}
              </li>
            ))}
          </ol>
        </div>
        <ImagePlaceholder variant="inverse" label="Career journey visual" aspectRatio="4 / 3" className="relative max-w-xl" />
        <p className="relative max-w-md text-[15px]/relaxed text-white/75">
          Practice with AI, rehearse with real people and earn a professionally assessed record of what you can do.
        </p>
      </aside>
    </div>
  )
}
