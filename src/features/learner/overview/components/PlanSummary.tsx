import type { LearnerJourney } from "@/api/contracts/learner/learner";
import AppLink from "@/components/shared/AppLink";
import { LEARNER_ROUTES, ROUTES } from "@/config/routes";
import { formatIsoTimestampInDhaka } from "@/lib/dhaka-date";

export default function PlanSummary({ journey }: { journey: LearnerJourney }) {
	const enrollment = journey.enrollment;
	const activePaid = journey.subscription?.hasActivePaidPass ?? false;
	const expiredPaid = journey.subscription?.isPassExpired ?? false;
	const expires = enrollment?.passExpiresAt;

	return (
		<dl className="flex flex-col divide-y border-y text-sm">
			<div className="flex items-center justify-between gap-4 py-3">
				<dt className="text-muted-foreground">Career Track</dt>
				<dd>
					<AppLink
						href={LEARNER_ROUTES.careerTrack}
						className="font-medium text-primary underline-offset-4 hover:underline"
					>
						{journey.careerTrack?.title}
					</AppLink>
				</dd>
			</div>
			<div className="flex items-center justify-between gap-4 py-3">
				<dt className="text-muted-foreground">Plan</dt>
				<dd className="font-medium text-foreground">
					{activePaid
						? "3-Month Pass"
						: expiredPaid
							? "3-Month Pass (Expired)"
							: "Free · Skill Check"}
				</dd>
			</div>
			{(activePaid || expiredPaid) && expires ? (
				<div className="flex items-center justify-between gap-4 py-3">
					<dt className="text-muted-foreground">
						{expiredPaid ? "Pass ended" : "Pass ends"}
					</dt>
					<dd className="font-mono text-foreground">
						{formatIsoTimestampInDhaka(expires)}
					</dd>
				</div>
			) : (
				<div className="flex items-center justify-between gap-4 py-3">
					<dt className="text-muted-foreground">Includes</dt>
					<dd className="text-right text-foreground">
						1 Skill Test and Skill-Gap Report ·{" "}
						<AppLink
							href={ROUTES.pricing}
							className="text-primary underline-offset-4 hover:underline"
						>
							Compare plans
						</AppLink>
					</dd>
				</div>
			)}
		</dl>
	);
}
