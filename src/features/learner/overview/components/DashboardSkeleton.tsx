import { Skeleton } from "@/components/ui/skeleton";

/** Sharp-cornered Lyra skeleton mirroring the redesigned 2-column Learner Overview layout. */
export default function DashboardSkeleton() {
	return (
		<div
			role="status"
			aria-live="polite"
			aria-label="Loading Learner Overview"
			className="flex flex-col gap-6"
		>
			<span className="sr-only">Loading your preparation overview</span>

			{/* Welcome header skeleton */}
			<div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
				<div className="flex flex-col gap-2">
					<Skeleton className="h-9 w-64 max-w-full" />
					<Skeleton className="h-4 w-72 max-w-full" />
				</div>
				<Skeleton className="h-5 w-36" />
			</div>

			{/* 7 / 5 two-column desktop layout skeleton */}
			<div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-12">
				{/* Left column: Hero + Today's activities */}
				<div className="flex flex-col gap-6 xl:col-span-7">
					<div className="flex flex-col gap-3 border border-border bg-surface p-6 sm:p-7">
						<Skeleton className="h-3.5 w-32" />
						<Skeleton className="h-8 w-72 max-w-full" />
						<Skeleton className="h-4 w-56 max-w-full" />
						<Skeleton className="h-4 w-28" />
						<Skeleton className="mt-2 h-10 w-44" />
					</div>

					<div className="flex flex-col border border-border bg-card">
						<div className="flex items-center justify-between px-6 py-5">
							<Skeleton className="h-5 w-36" />
							<Skeleton className="h-4 w-20" />
						</div>
						<div className="divide-y divide-border/80 border-t border-border/80 px-6">
							{[0, 1, 2, 3].map((idx) => (
								<div key={idx} className="flex items-center gap-3.5 py-3.5">
									<Skeleton className="size-9 shrink-0" />
									<div className="flex flex-1 flex-col gap-1.5">
										<Skeleton className="h-4 w-44 max-w-full" />
										<Skeleton className="h-3 w-20" />
									</div>
									<Skeleton className="h-4 w-20 shrink-0" />
								</div>
							))}
						</div>
						<div className="border-t border-border/80 px-6 py-3.5">
							<Skeleton className="h-4 w-36" />
						</div>
					</div>
				</div>

				{/* Right column: Readiness overview + Weekly activity */}
				<div className="flex flex-col gap-6 xl:col-span-5">
					<div className="flex flex-col border border-border bg-card p-6">
						<div className="flex items-center justify-between">
							<Skeleton className="h-5 w-36" />
							<Skeleton className="size-5" />
						</div>
						<div className="mt-5 grid grid-cols-1 items-center gap-5 sm:grid-cols-[148px_minmax(0,1fr)]">
							<Skeleton className="mx-auto size-36 rounded-full" />
							<div className="flex flex-col gap-3">
								<Skeleton className="h-4 w-full" />
								<Skeleton className="h-4 w-full" />
								<Skeleton className="h-4 w-full" />
							</div>
						</div>
						<div className="mt-5 border-t border-border pt-4">
							<Skeleton className="h-4 w-48" />
							<Skeleton className="mt-1.5 h-3.5 w-60" />
						</div>
					</div>

					<div className="flex flex-col border border-border bg-card p-6">
						<div className="flex items-start justify-between">
							<div className="flex flex-col gap-1.5">
								<Skeleton className="h-5 w-32" />
								<Skeleton className="h-3.5 w-28" />
							</div>
							<Skeleton className="h-6 w-24" />
						</div>
						<div className="mt-6 grid h-36 grid-cols-7 items-end gap-2">
							<Skeleton className="h-14 w-full" />
							<Skeleton className="h-24 w-full" />
							<Skeleton className="h-16 w-full" />
							<Skeleton className="h-32 w-full" />
							<Skeleton className="h-10 w-full" />
							<Skeleton className="h-16 w-full" />
							<Skeleton className="h-2 w-full" />
						</div>
					</div>
				</div>
			</div>
		</div>
	);
}
