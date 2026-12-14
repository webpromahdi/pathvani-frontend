import { CheckIcon, DotIcon } from "lucide-react"
import { passwordRequirements } from "@/lib/validation"
import { cn } from "@/lib/utils"

export default function PasswordRequirements({ value, id }: { value: string; id?: string }) {
  return (
    <ul id={id} aria-label="Password requirements" className="grid grid-cols-1 gap-x-4 gap-y-1.5 pt-1 sm:grid-cols-2">
      {passwordRequirements.map((rule) => {
        const met = rule.test(value)
        return (
          <li
            key={rule.id}
            className={cn(
              "flex items-center gap-1.5 text-[13px] transition-colors",
              met ? "text-success" : "text-muted-foreground",
            )}
          >
            {met ? (
              <CheckIcon className="size-3.5 shrink-0" aria-hidden="true" />
            ) : (
              <DotIcon className="size-3.5 shrink-0" aria-hidden="true" />
            )}
            {rule.label}
            <span className="sr-only">{met ? "(met)" : "(not met)"}</span>
          </li>
        )
      })}
    </ul>
  )
}
