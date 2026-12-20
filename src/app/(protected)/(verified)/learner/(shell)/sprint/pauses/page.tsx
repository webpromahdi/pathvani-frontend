import { redirect } from "next/navigation";
import { LEARNER_ROUTES } from "@/config/routes";

export default function LearnerSprintPausesRedirectPage() {
	redirect(LEARNER_ROUTES.sprint);
}
