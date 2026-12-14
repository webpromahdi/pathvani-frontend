"use client"

import { FlaskConicalIcon } from "lucide-react"
import { demoAccounts } from "@/data/mocks/accounts"
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion"
import type { DemoAccount } from "@/types/auth"

/** Prototype helper that fills the login form with fictional demo credentials. */
export default function DemoAccountsPanel({ onSelect }: { onSelect: (account: DemoAccount) => void }) {
  return (
    <Accordion type="single" collapsible className="border border-dashed border-input bg-surface">
      <AccordionItem value="demo">
        <AccordionTrigger className="items-center px-4 py-3 text-[13px] hover:no-underline">
          <span className="flex items-center gap-2">
            <FlaskConicalIcon className="size-4 text-primary" aria-hidden="true" />
            Prototype demo accounts
          </span>
        </AccordionTrigger>
        <AccordionContent className="px-4 pb-4">
          <p className="mb-3 text-xs text-muted-foreground">
            Mock data only. Select an account to fill the form; the role is determined by the account. Learner accounts
            open at different journey stages; once signed in, use “Dev: learner scenarios” in the workspace footer to switch.
          </p>
          <ul className="divide-y border bg-background">
            {demoAccounts.map((account) => (
              <li key={account.email}>
                <button
                  type="button"
                  onClick={() => onSelect(account)}
                  className="flex w-full items-center justify-between gap-3 px-3 py-2.5 text-left transition-colors outline-none hover:bg-secondary focus-visible:bg-secondary focus-visible:ring-1 focus-visible:ring-ring"
                >
                  <span className="min-w-0">
                    <span className="block text-[13px] font-medium text-foreground">{account.label}</span>
                    <span className="block truncate font-mono text-[11px] text-muted-foreground">{account.email}</span>
                  </span>
                  <span className="shrink-0 text-[11px] text-muted-foreground">{account.description}</span>
                </button>
              </li>
            ))}
          </ul>
        </AccordionContent>
      </AccordionItem>
    </Accordion>
  )
}
