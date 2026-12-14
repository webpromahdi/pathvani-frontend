"use client"

import { useState, type ReactNode } from "react"
import { MenuIcon } from "lucide-react"
import type { NavItem } from "@/types/content"
import { Button } from "@/components/ui/button"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet"
import { cn } from "@/lib/utils"
import AppLink from "@/components/shared/AppLink"
import BrandLogo from "@/components/shared/BrandLogo"

type MobileNavDrawerProps = {
  items?: NavItem[]
  /** Replaces the flat link list, e.g. with grouped workspace navigation. Receives `close`. */
  content?: (close: () => void) => ReactNode
  isActive?: (href: string) => boolean
  /** Rendered in the drawer footer. Receives `close` so actions can dismiss the drawer. */
  footer?: (close: () => void) => ReactNode
  title?: string
  className?: string
}

/**
 * Accessible drawer navigation shared by public and workspace headers.
 * Radix Dialog provides focus trapping, Escape/outside dismissal and scroll locking.
 */
export default function MobileNavDrawer({
  items = [],
  content,
  isActive,
  footer,
  title = "Navigation",
  className,
}: MobileNavDrawerProps) {
  const [open, setOpen] = useState(false)
  const close = () => setOpen(false)

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button variant="outline" size="icon-lg" className={cn("size-10", className)} aria-label="Open menu">
          <MenuIcon className="size-5" />
        </Button>
      </SheetTrigger>
      <SheetContent side="right" className="w-[88vw] max-w-sm gap-0 p-0 text-sm">
        <SheetHeader className="h-16 justify-center border-b px-5">
          <SheetTitle asChild>
            <div>
              <BrandLogo size="sm" />
            </div>
          </SheetTitle>
          <SheetDescription className="sr-only">{title}</SheetDescription>
        </SheetHeader>
        {content ? (
          <div className="min-h-0 flex-1 overflow-y-auto px-2 py-4">{content(close)}</div>
        ) : (
        <nav aria-label={title} className="flex flex-col px-2 py-4">
          {items.map((item) => {
            const active = isActive?.(item.href) ?? false
            return (
              <AppLink
                key={item.href}
                href={item.href}
                onClick={close}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex min-h-12 items-center border-l-2 px-4 text-base font-medium transition-colors",
                  active
                    ? "border-primary bg-secondary text-primary"
                    : "border-transparent text-foreground hover:bg-muted",
                )}
              >
                {item.label}
              </AppLink>
            )
          })}
        </nav>
        )}
        {footer ? <SheetFooter className="gap-3 border-t p-5">{footer(close)}</SheetFooter> : null}
      </SheetContent>
    </Sheet>
  )
}
