import { Button } from "@/components/ui/button"
import AppLink from "@/components/shared/AppLink"
import BrandLogo from "@/components/shared/BrandLogo"
import MobileNavDrawer from "@/components/shared/MobileNavDrawer"
import { ROUTES, getPostAuthDestination } from "@/lib/routes"
import { primaryNav } from "@/lib/site-config"
import { cn } from "@/lib/utils"
import type { UserAccount } from "@/types/auth"
import UserMenu from "./UserMenu"

type SiteHeaderProps = {
  pathname: string
  user: UserAccount | null
  onLogout: () => void
}

export default function SiteHeader({ pathname, user, onLogout }: SiteHeaderProps) {
  const isActive = (href: string) => !href.includes("#") && href !== "/" && pathname.startsWith(href)

  return (
    <header className="sticky top-0 z-40 border-b bg-background/95 supports-backdrop-filter:bg-background/85 supports-backdrop-filter:backdrop-blur">
      <div className="container-site flex h-(--header-height) items-center justify-between gap-6">
        <AppLink href={ROUTES.home} aria-label="Pathvani home" className="shrink-0">
          <BrandLogo />
        </AppLink>

        <nav aria-label="Primary" className="hidden items-center gap-1 md:flex">
          {primaryNav.map((item) => {
            const active = isActive(item.href)
            return (
              <AppLink
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "relative px-3 py-2 text-sm font-medium transition-colors",
                  active ? "text-primary" : "text-muted-foreground hover:text-foreground",
                )}
              >
                {item.label}
                {active ? <span aria-hidden="true" className="absolute inset-x-3 -bottom-[13px] h-0.5 bg-primary" /> : null}
              </AppLink>
            )
          })}
        </nav>

        <div className="hidden items-center gap-2 md:flex">
          {user ? (
            <>
              <Button asChild variant="ghost" size="lg" className="h-10 px-3 text-sm">
                <AppLink href={getPostAuthDestination(user)}>Workspace</AppLink>
              </Button>
              <UserMenu user={user} onLogout={onLogout} />
            </>
          ) : (
            <>
              <Button asChild variant="ghost" size="lg" className="h-10 px-4 text-sm">
                <AppLink href={ROUTES.login}>Log In</AppLink>
              </Button>
              <Button asChild size="lg" className="h-10 px-4 text-sm font-semibold">
                <AppLink href={ROUTES.register}>Get Started</AppLink>
              </Button>
            </>
          )}
        </div>

        <div className="md:hidden">
          <MobileNavDrawer
            items={primaryNav}
            isActive={isActive}
            title="Main navigation"
            footer={(close) =>
              user ? (
                <>
                  <p className="truncate text-sm text-muted-foreground">
                    Signed in as <span className="font-medium text-foreground">{user.fullName}</span>
                  </p>
                  <Button asChild size="xl" className="w-full">
                    <AppLink href={getPostAuthDestination(user)} onClick={close}>
                      Go to Workspace
                    </AppLink>
                  </Button>
                  <Button
                    variant="outline"
                    size="xl"
                    className="w-full"
                    onClick={() => {
                      close()
                      onLogout()
                    }}
                  >
                    Log Out
                  </Button>
                </>
              ) : (
                <>
                  <Button asChild size="xl" className="w-full">
                    <AppLink href={ROUTES.register} onClick={close}>
                      Get Started
                    </AppLink>
                  </Button>
                  <Button asChild variant="outline" size="xl" className="w-full">
                    <AppLink href={ROUTES.login} onClick={close}>
                      Log In
                    </AppLink>
                  </Button>
                </>
              )
            }
          />
        </div>
      </div>
    </header>
  )
}
