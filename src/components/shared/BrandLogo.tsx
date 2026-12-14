import { cn } from "@/lib/utils"
import LogoPlaceholder from "@/components/shared/LogoPlaceholder"

type BrandLogoProps = {
  size?: "sm" | "md" | "lg"
  inverse?: boolean
  className?: string
}

const sizes = {
  sm: { mark: 22, text: "text-base" },
  md: { mark: 28, text: "text-lg" },
  lg: { mark: 34, text: "text-xl" },
}

export default function BrandLogo({ size = "md", inverse = false, className }: BrandLogoProps) {
  const config = sizes[size]
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <LogoPlaceholder width={config.mark} variant={inverse ? "inverse" : "brand"} />
      <span
        className={cn(
          "font-semibold tracking-tight",
          config.text,
          inverse ? "text-white" : "text-primary",
        )}
      >
        Pathvani
      </span>
    </span>
  )
}
