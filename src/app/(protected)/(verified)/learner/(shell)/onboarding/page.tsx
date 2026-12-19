import { redirect } from "next/navigation";
import { LEARNER_ROUTES } from "@/config/routes";

export default function OnboardingIndexPage() {
	redirect(LEARNER_ROUTES.onboardingTrack);
}
