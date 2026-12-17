"use client";

import { ShieldCheckIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { getErrorMessage } from "@/api/errors";
import ClientRedirect from "@/components/shared/ClientRedirect";
import PrototypeNote from "@/components/shared/PrototypeNote";
import { ErrorState, LoadingState } from "@/components/shared/QueryState";
import WorkspacePageHeader from "@/components/shells/components/WorkspacePageHeader";
import { cvUploadConfig } from "@/config/learner";
import { LEARNER_ROUTES } from "@/config/routes";
import CvDropzone from "@/features/learner/onboarding/components/CvDropzone";
import OnboardingActions from "@/features/learner/onboarding/components/OnboardingActions";
import { useSimulatedUpload } from "@/features/learner/onboarding/hooks/use-simulated-upload";
import {
	useRemoveCv,
	useUploadCv,
} from "@/features/learner/shared/hooks/use-learner-mutations";
import { useLearnerJourney } from "@/features/learner/shared/hooks/use-learner-queries";
import type { CvUploadInput } from "@/lib/cv-validation";

export default function OnboardingCvView() {
	const router = useRouter();
	const journey = useLearnerJourney();
	const upload = useUploadCv();
	const remove = useRemoveCv();
	const simulated = useSimulatedUpload();
	const [error, setError] = useState<string | null>(null);
	const [lastFile, setLastFile] = useState<CvUploadInput | null>(null);

	if (journey.isPending) return <LoadingState />;
	if (journey.isError) return <ErrorState onRetry={() => journey.refetch()} />;

	const enrollment = journey.data.enrollment;
	if (!enrollment)
		return <ClientRedirect to={LEARNER_ROUTES.onboardingTrack} />;
	if (!enrollment.onboarding.profileCompletedAt)
		return <ClientRedirect to={LEARNER_ROUTES.onboardingProfile} />;

	const startUpload = async (file: CvUploadInput) => {
		setError(null);
		setLastFile(file);
		await simulated.start();
		upload.mutate(file, {
			onSuccess: () => {
				simulated.reset();
				toast.success("CV uploaded.");
			},
			onError: (err) => {
				simulated.reset();
				setError(getErrorMessage(err));
			},
		});
	};

	const retention =
		cvUploadConfig.retentionDays === null
			? "Uploaded CVs are stored temporarily and removed automatically under Pathvani's data retention policy."
			: `Uploaded CVs are stored temporarily and removed automatically after ${cvUploadConfig.retentionDays} days.`;

	return (
		<div className="flex flex-col gap-10">
			<WorkspacePageHeader
				eyebrow="Step 3 · CV"
				title="Upload your CV"
				description="Your CV helps us understand your experience so the Skill Test and preparation recommendations fit you."
			/>
			<CvDropzone
				uploaded={enrollment.cv}
				progress={simulated.progress ?? (upload.isPending ? 100 : null)}
				error={error}
				removing={remove.isPending}
				onFileSelected={startUpload}
				onRemove={() =>
					remove.mutate(undefined, {
						onSuccess: () => toast.success("CV removed."),
						onError: (err) => toast.error(getErrorMessage(err)),
					})
				}
				onRetry={lastFile ? () => startUpload(lastFile) : undefined}
			/>
			<div className="flex items-start gap-3 text-[13px]/relaxed text-muted-foreground">
				<ShieldCheckIcon
					className="mt-0.5 size-4 shrink-0 text-primary"
					aria-hidden="true"
				/>
				<p>
					Your CV is used only to support skill assessment and preparation
					recommendations. {retention}
				</p>
			</div>
			<PrototypeNote>
				<p>
					Uploads are simulated. Only the file name, size and type are stored
					locally; file contents are never read or sent. Include{" "}
					<code>fail</code> in a file name to preview the upload failure state.
				</p>
			</PrototypeNote>
			<OnboardingActions
				onBack={() => router.push(LEARNER_ROUTES.onboardingProfile)}
				continueLabel="Complete Setup"
				onContinue={() => router.push(LEARNER_ROUTES.diagnose)}
				disabled={
					!enrollment.cv || simulated.progress !== null || upload.isPending
				}
			/>
		</div>
	);
}
