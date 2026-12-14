"use client"

import { Loader2Icon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { getErrorMessage } from "@/features/auth/lib/errors"
import { useGoogleSignInMutation } from "@/features/auth/hooks/use-auth-mutations"
import type { Session } from "@/types/auth"

type GoogleSignInButtonProps = {
  onSuccess: (session: Session) => void
  onError?: (message: string) => void
  disabled?: boolean
}

/** Simulated Google OAuth. No request leaves the browser. */
export default function GoogleSignInButton({ onSuccess, onError, disabled }: GoogleSignInButtonProps) {
  const mutation = useGoogleSignInMutation()

  return (
    <Button
      type="button"
      variant="outline"
      size="xl"
      className="w-full font-medium"
      disabled={disabled || mutation.isPending}
      onClick={() =>
        mutation.mutate(undefined, {
          onSuccess,
          onError: (error) => onError?.(getErrorMessage(error)),
        })
      }
    >
      {mutation.isPending ? (
        <Loader2Icon className="animate-spin" aria-hidden="true" />
      ) : (
        <span
          aria-hidden="true"
          className="flex size-5 items-center justify-center border border-input font-mono text-[11px] font-semibold text-foreground"
        >
          G
        </span>
      )}
      {mutation.isPending ? "Connecting to Google…" : "Continue with Google"}
    </Button>
  )
}
