import type { NavItem } from "@/types/content"
import { ROUTES } from "@/lib/routes"

export const siteConfig = {
  name: "Pathvani",
  tagline: "Train with AI. Get verified by experts. Prove you're job-ready.",
  description:
    "AI-powered career preparation, professional skill assessment and verified opportunities for technology job seekers.",
}

export const primaryNav: NavItem[] = [
  { label: "How It Works", href: ROUTES.howItWorks },
  { label: "Career Tracks", href: ROUTES.careerTracks },
  { label: "Pricing", href: ROUTES.pricing },
]

export const footerNav: { title: string; items: NavItem[] }[] = [
  {
    title: "Product",
    items: [
      { label: "How It Works", href: ROUTES.howItWorks },
      { label: "Career Tracks", href: ROUTES.careerTracks },
      { label: "Pricing", href: ROUTES.pricing },
    ],
  },
  {
    title: "Account",
    items: [
      { label: "Log In", href: ROUTES.login },
      { label: "Create Account", href: ROUTES.register },
      { label: "Activate Invitation", href: ROUTES.acceptInvite },
    ],
  },
  {
    title: "Company",
    items: [
      { label: "Contact", href: ROUTES.contact },
      { label: "Terms of Service", href: ROUTES.terms },
      { label: "Privacy Policy", href: ROUTES.privacy },
    ],
  },
]
