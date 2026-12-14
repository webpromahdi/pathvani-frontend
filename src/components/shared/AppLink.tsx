import * as React from "react"
import Link from "next/link"

/**
 * The single routing adapter for in-app links backed by `next/link`.
 */
export type AppLinkProps = Omit<React.ComponentProps<"a">, "href"> & {
  href: string
  replace?: boolean
}

export default function AppLink({ href, replace, ...props }: AppLinkProps) {
  const isExternal = /^(https?:|mailto:|tel:)/.test(href)
  if (isExternal) return <a href={href} {...props} />
  return <Link href={href} replace={replace} {...props} />
}
