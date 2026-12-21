"use client";

import {
	ArrowRightIcon,
	CompassIcon,
	InfoIcon,
	LockIcon,
	PencilIcon,
	SearchIcon,
	XIcon,
} from "lucide-react";
import { type FormEvent, useEffect, useState } from "react";
import { toast } from "sonner";
import type { CareerTrackSearchItem } from "@/api/contracts/career-track";
import { getErrorMessage } from "@/api/errors";
import FormErrorAlert from "@/components/shared/FormErrorAlert";
import { ErrorState, LoadingState } from "@/components/shared/QueryState";
import { Button } from "@/components/ui/button";
import TrackIcon from "@/features/career-tracks/components/TrackIcon";
import { useCareerTrackSearch } from "@/features/career-tracks/hooks/use-career-tracks";
import { useSelectCareerTrack } from "@/features/learner/shared/hooks/use-learner-mutations";
import { cn } from "@/lib/utils";

type CareerTrackSearchStepProps = {
	enrollmentId?: string | null;
	savedSlug: string | null;
	savedTrack?: CareerTrackSearchItem | null;
	locked?: boolean;
	onConfirmed: (slug: string) => void;
};

/**
 * Step 01 of 03: Search-first Career Track selection with 300ms debounced search
 * and an inline Selected Career Track confirmation card.
 */
export default function CareerTrackSearchStep({
	enrollmentId = null,
	savedSlug,
	savedTrack = null,
	locked = false,
	onConfirmed,
}: CareerTrackSearchStepProps) {
	const [inputValue, setInputValue] = useState("");
	const [debouncedQuery, setDebouncedQuery] = useState("");
	const [isChangingSaved, setIsChangingSaved] = useState(false);
	const [pickedTrack, setPickedTrack] = useState<CareerTrackSearchItem | null>(
		null,
	);
	const [submitError, setSubmitError] = useState<string | null>(null);
	const selectTrack = useSelectCareerTrack();

	const selectedTrack =
		pickedTrack ?? (!isChangingSaved && savedTrack ? savedTrack : null);

	useEffect(() => {
		const trimmed = inputValue.trim();
		if (trimmed.length === 0) {
			setDebouncedQuery("");
			return;
		}
		const handle = setTimeout(() => {
			setDebouncedQuery(trimmed);
		}, 300);
		return () => clearTimeout(handle);
	}, [inputValue]);

	const search = useCareerTrackSearch(debouncedQuery);

	const handleSearchSubmit = (event: FormEvent<HTMLFormElement>) => {
		event.preventDefault();
		setPickedTrack(null);
		setIsChangingSaved(true);
		setSubmitError(null);
		setDebouncedQuery(inputValue.trim());
	};

	const handleInputChange = (nextValue: string) => {
		setInputValue(nextValue);
		setSubmitError(null);
		if (pickedTrack || !isChangingSaved) {
			setPickedTrack(null);
			setIsChangingSaved(true);
		}
	};

	const handleClear = () => {
		setInputValue("");
		setDebouncedQuery("");
		setPickedTrack(null);
		setSubmitError(null);
		setIsChangingSaved(true);
	};

	const handleChangeSelection = () => {
		if (locked) return;
		setPickedTrack(null);
		setIsChangingSaved(true);
		setSubmitError(null);
	};

	const handleConfirm = (slug: string) => {
		setSubmitError(null);
		if (locked || (slug === savedSlug && enrollmentId)) {
			onConfirmed(slug);
			return;
		}
		selectTrack.mutate(
			{
				careerTrackSlug: slug,
				enrollmentId,
			},
			{
				onSuccess: (enrollment) => {
					setIsChangingSaved(false);
					onConfirmed(enrollment.careerTrackSlug || slug);
				},
				onError: (error) => {
					const message = getErrorMessage(error);
					setSubmitError(message);
					toast.error(message);
				},
			},
		);
	};

	const hasActiveQuery = debouncedQuery.length > 0;
	const isDebouncing =
		inputValue.trim().length > 0 && inputValue.trim() !== debouncedQuery;
	const results = search.data ?? [];

	return (
		<div className="flex flex-col gap-7">
			<div className="flex flex-col gap-2">
				<p className="inline-flex items-center gap-2 font-mono text-xs tracking-[0.12em] text-muted-foreground uppercase">
					<span aria-hidden="true" className="size-2 bg-highlight" />
					Step 01 of 03
				</p>
				<h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-[2.125rem]">
					Choose your Career Track
				</h1>
				<p className="text-sm/relaxed text-muted-foreground sm:text-[15px]">
					Search for the role you want to prepare for.
				</p>
			</div>

			{locked ? (
				<p className="flex items-start gap-2.5 border-l-2 border-primary bg-secondary px-4 py-3 text-[13px]/relaxed text-secondary-foreground">
					<LockIcon className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
					Your Career Track is locked because your Skill Test has already
					started or your paid pass is active.
				</p>
			) : null}

			<FormErrorAlert
				title="Unable to save Career Track"
				message={submitError}
			/>

			<search>
				<form
					onSubmit={handleSearchSubmit}
					className="flex w-full items-stretch"
				>
					<div
						className={cn(
							"relative flex flex-1 items-center border border-r-0 bg-background transition-colors focus-within:border-primary",
							hasActiveQuery || selectedTrack
								? "border-primary"
								: "border-input",
						)}
					>
						<SearchIcon
							className="pointer-events-none ml-3.5 size-4 shrink-0 text-muted-foreground"
							aria-hidden="true"
						/>
						<input
							type="search"
							value={inputValue}
							disabled={locked}
							onChange={(event) => handleInputChange(event.target.value)}
							placeholder="Search by job title"
							aria-label="Search Career Tracks by job title or category"
							autoComplete="off"
							className="h-12 w-full bg-transparent pr-10 pl-3 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none disabled:cursor-not-allowed disabled:opacity-60 sm:text-[15px] [&::-webkit-search-cancel-button]:appearance-none"
						/>
						{inputValue.length > 0 && !locked ? (
							<button
								type="button"
								onClick={handleClear}
								aria-label="Clear search"
								className="absolute right-2 flex size-8 items-center justify-center text-muted-foreground transition-colors hover:text-foreground"
							>
								<XIcon className="size-4" aria-hidden="true" />
							</button>
						) : null}
					</div>
					<Button
						type="submit"
						size="xl"
						disabled={locked}
						className="h-12 shrink-0 px-6 text-sm font-semibold sm:px-8"
					>
						Search
					</Button>
				</form>
			</search>

			{selectedTrack ? (
				<div className="flex flex-col gap-5">
					<div className="flex flex-col gap-3">
						<p className="font-mono text-xs font-medium tracking-[0.12em] text-muted-foreground uppercase">
							Selected Career Track
						</p>
						<div className="flex flex-col gap-4 border border-primary/50 bg-secondary/50 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
							<div className="flex min-w-0 items-center gap-4">
								<TrackIcon
									icon={selectedTrack.icon}
									size="md"
									variant="clean"
								/>
								<div className="min-w-0">
									<p className="truncate text-lg font-bold tracking-tight text-foreground">
										{selectedTrack.title}
									</p>
									<p className="truncate text-sm text-muted-foreground">
										{selectedTrack.category}
									</p>
								</div>
							</div>
							{!locked ? (
								<Button
									type="button"
									variant="outline"
									size="lg"
									onClick={handleChangeSelection}
									disabled={selectTrack.isPending}
									className="h-10 w-full shrink-0 border-primary/40 bg-background px-4 text-sm font-semibold text-primary hover:bg-secondary hover:text-primary sm:w-auto"
								>
									<PencilIcon className="size-4" aria-hidden="true" />
									Change
								</Button>
							) : null}
						</div>
					</div>

					<div className="flex flex-col gap-4 pt-1 sm:flex-row sm:items-center sm:justify-between">
						<p className="inline-flex items-start gap-2 text-sm text-muted-foreground sm:items-center">
							<InfoIcon
								className="mt-0.5 size-4 shrink-0 sm:mt-0"
								aria-hidden="true"
							/>
							<span>
								Your Skill Test and preparation plan will be based on this
								Career Track.
							</span>
						</p>
						<Button
							type="button"
							size="xl"
							disabled={selectTrack.isPending}
							onClick={() => handleConfirm(selectedTrack.slug)}
							className="w-full shrink-0 sm:w-auto sm:px-7"
						>
							{selectTrack.isPending
								? "Saving…"
								: locked || (selectedTrack.slug === savedSlug && enrollmentId)
									? "Continue to Profile"
									: "Confirm & Continue"}
							<ArrowRightIcon data-icon="inline-end" aria-hidden="true" />
						</Button>
					</div>
				</div>
			) : !hasActiveQuery && !isDebouncing ? (
				<section
					aria-labelledby="what-happens-next-title"
					className="flex items-center justify-between gap-6 bg-secondary/75 px-6 py-6 sm:px-8 sm:py-7"
				>
					<div className="flex items-center gap-5">
						<span
							aria-hidden="true"
							className="hidden size-12 shrink-0 items-center justify-center border border-primary/40 bg-background/60 text-primary sm:flex"
						>
							<CompassIcon className="size-5" />
						</span>
						<span
							aria-hidden="true"
							className="hidden h-12 w-px shrink-0 bg-primary/15 sm:block"
						/>
						<div className="flex flex-col gap-1">
							<h2
								id="what-happens-next-title"
								className="text-base font-bold text-foreground"
							>
								What happens next?
							</h2>
							<p className="text-sm/relaxed text-muted-foreground">
								Preview the skills and curriculum before you confirm your track.
								<br className="hidden sm:inline" /> Your choice determines what
								your free Skill Test covers.
							</p>
						</div>
					</div>
					<MapIllustration />
				</section>
			) : isDebouncing || search.isPending ? (
				<LoadingState label="Searching Career Tracks" className="py-12" />
			) : search.isError ? (
				<ErrorState
					description="We couldn't search Career Tracks right now."
					onRetry={() => {
						void search.refetch();
					}}
					className="py-10"
				/>
			) : results.length === 0 ? (
				<div
					role="status"
					aria-live="polite"
					className="flex flex-col items-center gap-3 border border-dashed border-border bg-surface px-6 py-12 text-center"
				>
					<p className="text-base font-semibold text-foreground">
						No matching tracks for &ldquo;{debouncedQuery}&rdquo;
					</p>
					<p className="max-w-md text-sm/relaxed text-muted-foreground">
						Try searching by job title or technology category such as Frontend,
						Backend, Developer, or Software Engineering.
					</p>
					<Button
						type="button"
						variant="outline"
						size="lg"
						className="mt-1"
						onClick={handleClear}
					>
						Clear search
					</Button>
				</div>
			) : (
				<div className="flex flex-col gap-4">
					<h2
						aria-live="polite"
						className="text-base font-bold text-foreground sm:text-lg"
					>
						{results.length}{" "}
						{results.length === 1 ? "matching track" : "matching tracks"}
					</h2>
					<ul className="divide-y divide-border border-y border-border">
						{results.map((track) => (
							<li key={track.slug}>
								<button
									type="button"
									onClick={() => {
										setPickedTrack(track);
										setSubmitError(null);
									}}
									className="group flex w-full items-center justify-between gap-4 px-4 py-4 text-left transition-colors hover:bg-secondary/60 focus-visible:bg-secondary/60 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-ring"
								>
									<span className="flex min-w-0 items-center gap-4">
										<TrackIcon icon={track.icon} size="sm" variant="clean" />
										<span className="min-w-0">
											<span className="block truncate text-[15px] font-bold text-foreground">
												{track.title}
											</span>
											<span className="block truncate text-xs text-muted-foreground sm:text-[13px]">
												{track.category}
											</span>
										</span>
									</span>
									<span className="inline-flex shrink-0 items-center gap-1.5 text-sm font-semibold text-primary group-hover:underline">
										Select
										<ArrowRightIcon
											className="size-4 transition-transform group-hover:translate-x-0.5"
											aria-hidden="true"
										/>
									</span>
								</button>
							</li>
						))}
					</ul>
				</div>
			)}
		</div>
	);
}

function MapIllustration() {
	return (
		<svg
			aria-hidden="true"
			viewBox="0 0 144 88"
			fill="none"
			className="hidden h-20 w-36 shrink-0 text-primary/80 md:block"
		>
			<path
				d="M10 20L48 10L96 22L134 12V68L96 78L48 66L10 76V20Z"
				stroke="currentColor"
				strokeWidth="1.35"
				strokeLinejoin="round"
			/>
			<path
				d="M48 10V66M96 22V78"
				stroke="currentColor"
				strokeOpacity="0.45"
				strokeWidth="1.2"
			/>
			<path
				d="M22 60C36 44 54 40 70 50C84 58 96 52 108 42"
				stroke="currentColor"
				strokeWidth="1.5"
				strokeDasharray="4 4"
				strokeLinecap="round"
			/>
			<path
				d="M112 22C106.5 22 102 26.4 102 31.8C102 38.6 112 48 112 48C112 48 122 38.6 122 31.8C122 26.4 117.5 22 112 22Z"
				fill="var(--background)"
				stroke="currentColor"
				strokeWidth="1.5"
				strokeLinejoin="round"
			/>
			<circle cx="112" cy="31.5" r="3.2" fill="currentColor" />
		</svg>
	);
}
