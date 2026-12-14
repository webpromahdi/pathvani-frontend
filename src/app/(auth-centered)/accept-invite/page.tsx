import { Suspense } from "react"
import type { Metadata } from "next"
import { LoadingState } from "@/components/shared/QueryState"
import AcceptInviteView from "./accept-invite-view"

export const metadata: Metadata = {
  title: "Activate Invitation",
}

export default function AcceptInvitePage() {
  return (
    <Suspense fallback={<LoadingState label="Checking invitation" className="py-16" />}>
      <AcceptInviteView />
    </Suspense>
  )
}
