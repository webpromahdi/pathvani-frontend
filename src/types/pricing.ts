export type PlanId = "free" | "three-month-pass"

export interface PricingPlan {
  id: PlanId
  name: string
  label: string
  description: string
  price: number
  currency: "BDT"
  billingNote: string
  /** True while the commercial price is unapproved. */
  isIllustrative: boolean
  featured: boolean
  features: { text: string; note?: string }[]
  ctaLabel: string
}

export interface PricingPolicy {
  title: string
  description: string
}
