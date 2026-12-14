import AppLink from "@/components/shared/AppLink"
import CopyrightYear from "@/components/shared/CopyrightYear"
import { ROUTES } from "@/lib/routes"

export default function AuthFooterLinks() {
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
      <span>© <CopyrightYear /> Pathvani</span>
      <AppLink href={ROUTES.terms} className="hover:text-foreground">
        Terms
      </AppLink>
      <AppLink href={ROUTES.privacy} className="hover:text-foreground">
        Privacy
      </AppLink>
      <AppLink href={ROUTES.contact} className="hover:text-foreground">
        Contact
      </AppLink>
    </div>
  )
}
