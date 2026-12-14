import type { DemoAccount, Invitation, MockAccountRecord } from "@/types/auth"

/*
 * Prototype-only fixtures. These identities, passwords and tokens are fictional
 * and exist solely to exercise the mock authentication flows locally.
 */

export const MOCK_OTP_CODE = "246810"
export const MOCK_EXPIRED_OTP_CODE = "111111"
export const OTP_TTL_MS = 10 * 60 * 1000
export const OTP_RESEND_SECONDS = 30

export const MOCK_RESET_TOKENS = {
  valid: "demo-reset-token",
  expired: "demo-expired-token",
} as const

export const GOOGLE_DEMO_ACCOUNT: MockAccountRecord = {
  id: "usr_google_learner",
  fullName: "Google Demo Learner",
  email: "google.learner@pathvani.test",
  password: "",
  role: "learner",
  status: "active",
  provider: "google",
  mustChangePassword: false,
  onboardingComplete: false,
}

export const seedAccounts: MockAccountRecord[] = [
  {
    id: "usr_learner",
    fullName: "Demo Learner",
    email: "learner@pathvani.test",
    password: "Learner@123",
    role: "learner",
    status: "active",
    provider: "password",
    mustChangePassword: false,
    onboardingComplete: false,
  },
  {
    id: "usr_learner_onboarding",
    fullName: "Onboarding Learner",
    email: "onboarding@pathvani.test",
    password: "Learner@123",
    role: "learner",
    status: "active",
    provider: "password",
    mustChangePassword: false,
    onboardingComplete: false,
  },
  {
    id: "usr_learner_assessing",
    fullName: "Assessing Learner",
    email: "assessing@pathvani.test",
    password: "Learner@123",
    role: "learner",
    status: "active",
    provider: "password",
    mustChangePassword: false,
    onboardingComplete: false,
  },
  {
    id: "usr_learner_diagnosed",
    fullName: "Diagnosed Learner",
    email: "diagnosed@pathvani.test",
    password: "Learner@123",
    role: "learner",
    status: "active",
    provider: "password",
    mustChangePassword: false,
    onboardingComplete: false,
  },
  {
    id: "usr_learner_paid",
    fullName: "Pass Learner",
    email: "paid@pathvani.test",
    password: "Learner@123",
    role: "learner",
    status: "active",
    provider: "password",
    mustChangePassword: false,
    onboardingComplete: false,
  },
  {
    id: "usr_mentor",
    fullName: "Demo Mentor",
    email: "mentor@pathvani.test",
    password: "Mentor@123",
    role: "mentor",
    status: "active",
    provider: "password",
    mustChangePassword: false,
    onboardingComplete: true,
  },
  {
    id: "usr_admin",
    fullName: "Demo Platform Admin",
    email: "admin@pathvani.test",
    password: "Admin@123",
    role: "platform_admin",
    status: "active",
    provider: "password",
    mustChangePassword: false,
    onboardingComplete: true,
  },
  {
    id: "usr_recruiter",
    fullName: "Demo Recruiter",
    email: "recruiter@pathvani.test",
    password: "Recruiter@123",
    role: "recruiter",
    status: "active",
    provider: "password",
    mustChangePassword: false,
    onboardingComplete: true,
  },
  {
    id: "usr_provisioned_mentor",
    fullName: "Provisioned Mentor",
    email: "provisioned.mentor@pathvani.test",
    password: "Temp@1234",
    role: "mentor",
    status: "active",
    provider: "password",
    mustChangePassword: true,
    onboardingComplete: true,
  },
  {
    id: "usr_unverified",
    fullName: "Unverified Learner",
    email: "unverified@pathvani.test",
    password: "Learner@123",
    role: "learner",
    status: "pending_verification",
    provider: "password",
    mustChangePassword: false,
    onboardingComplete: false,
  },
]

export const seedInvitations: Invitation[] = [
  {
    token: "invite-mentor-demo",
    email: "invited.mentor@pathvani.test",
    fullName: "Invited Mentor",
    role: "mentor",
    invitedBy: "Pathvani Platform Admin",
    status: "pending",
    temporaryPassword: "Invite@123",
  },
  {
    token: "invite-recruiter-demo",
    email: "invited.recruiter@pathvani.test",
    fullName: "Invited Recruiter",
    role: "recruiter",
    invitedBy: "Pathvani Platform Admin",
    status: "pending",
    temporaryPassword: "Invite@123",
  },
  {
    token: "invite-admin-demo",
    email: "invited.admin@pathvani.test",
    fullName: "Invited Platform Admin",
    role: "platform_admin",
    invitedBy: "Pathvani Platform Admin",
    status: "pending",
    temporaryPassword: "Invite@123",
  },
  {
    token: "invite-expired-demo",
    email: "expired.invite@pathvani.test",
    fullName: "Expired Invitation",
    role: "mentor",
    invitedBy: "Pathvani Platform Admin",
    status: "expired",
    temporaryPassword: "Invite@123",
  },
]

export const demoAccounts: DemoAccount[] = [
  {
    label: "Learner",
    description: "New learner, no Career Track yet",
    email: "learner@pathvani.test",
    password: "Learner@123",
    role: "learner",
  },
  {
    label: "Onboarding Learner",
    description: "Onboarding in progress",
    email: "onboarding@pathvani.test",
    password: "Learner@123",
    role: "learner",
  },
  {
    label: "Assessing Learner",
    description: "Diagnostic draft saved",
    email: "assessing@pathvani.test",
    password: "Learner@123",
    role: "learner",
  },
  {
    label: "Diagnosed Learner",
    description: "Free plan with Skill-Gap Report",
    email: "diagnosed@pathvani.test",
    password: "Learner@123",
    role: "learner",
  },
  {
    label: "Pass Learner",
    description: "3-Month Pass preview",
    email: "paid@pathvani.test",
    password: "Learner@123",
    role: "learner",
  },
  {
    label: "Mentor",
    description: "Active mentor account",
    email: "mentor@pathvani.test",
    password: "Mentor@123",
    role: "mentor",
  },
  {
    label: "Platform Admin",
    description: "Active administrator account",
    email: "admin@pathvani.test",
    password: "Admin@123",
    role: "platform_admin",
  },
  {
    label: "Recruiter",
    description: "Active recruiter account",
    email: "recruiter@pathvani.test",
    password: "Recruiter@123",
    role: "recruiter",
  },
  {
    label: "Provisioned Mentor",
    description: "Must change password on first sign-in",
    email: "provisioned.mentor@pathvani.test",
    password: "Temp@1234",
    role: "mentor",
  },
  {
    label: "Unverified Learner",
    description: "Redirects to email verification",
    email: "unverified@pathvani.test",
    password: "Learner@123",
    role: "learner",
  },
]
