import type { FaqItem, JourneyStage } from "@/types/content"

export const journeyStages: JourneyStage[] = [
  {
    id: "diagnose",
    title: "Diagnose",
    description: "Take a free diagnostic to map your current skills against your chosen Career Track.",
    icon: "scan-search",
  },
  {
    id: "train",
    title: "Train",
    description: "Follow weekly Sprints and daily practice built around your personal skill gaps.",
    icon: "dumbbell",
  },
  {
    id: "verify",
    title: "Verify",
    description: "Practice with peers and earn professional mock interviews with industry experts.",
    icon: "badge-check",
  },
  {
    id: "prove",
    title: "Prove",
    description: "Earn a Readiness Passport that documents your professionally assessed skills.",
    icon: "file-check",
  },
  {
    id: "place",
    title: "Place",
    description: "Access verified employment opportunities once your readiness is approved.",
    icon: "briefcase",
  },
]

export const homeFaqs: FaqItem[] = [
  {
    id: "what",
    question: "What is Pathvani?",
    answer:
      "Pathvani is a career preparation platform for technology roles. It combines AI-powered practice, human mock interviews and professional skill assessment to help you become, and prove you are, job-ready.",
  },
  {
    id: "free",
    question: "Can I start for free?",
    answer:
      "Yes. Every learner can create an account, choose a Career Track, upload a CV and take one diagnostic assessment for free, including an AI-generated Skill-Gap Report.",
  },
  {
    id: "pass",
    question: "What does the 3-Month Pass include?",
    answer:
      "Personalized weekly Sprints, Career Quests and Checkpoints, Daily Quests, peer mock interviews, the AI Coach and CV Studio, plus eligibility for Professional Mock Interviews and the Readiness Passport.",
  },
  {
    id: "interviews",
    question: "How do professional Mock Interviews unlock?",
    answer:
      "They are earned through consistent progress. Eligible learners can unlock up to one qualifying ten-minute professional interview per eligible week, with a maximum of 13 during the pass.",
  },
  {
    id: "passport",
    question: "What is the Readiness Passport?",
    answer:
      "A verified record of your professionally assessed skills. It is issued only after assessment and approval, and it is what unlocks access to Verified Jobs.",
  },
  {
    id: "guarantee",
    question: "Does Pathvani guarantee employment?",
    answer:
      "No. Pathvani helps you prepare, practice and prove your skills, but hiring decisions are made by employers and employment is not guaranteed.",
  },
]

export const whyPathvaniBenefits = [
  {
    title: "Personalized AI-powered preparation",
    description: "Practice plans adapt to the gaps your diagnostic reveals, week by week.",
    icon: "sparkles",
  },
  {
    title: "Real human interview practice",
    description: "Rehearse with peers, then earn time with professional interviewers.",
    icon: "users",
  },
  {
    title: "Professional skill verification",
    description: "Experts assess your readiness, so your skills carry real weight.",
    icon: "shield-check",
  },
] as const
