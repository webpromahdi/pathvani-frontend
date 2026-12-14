import { redirect } from "next/navigation";
import { LEARNER_ROUTES } from "@/lib/routes";

export default function OnboardingIndexPage() {
	redirect(LEARNER_ROUTES.onboardingTrack);
}
