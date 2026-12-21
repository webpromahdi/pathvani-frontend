import { redirect } from "next/navigation";
import { LEARNER_ROUTES } from "@/config/routes";

export default function LearnerSprintScheduleRedirectPage() {
	redirect(LEARNER_ROUTES.sprint);
}
