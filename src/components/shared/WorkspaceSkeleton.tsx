import { Skeleton } from "@/components/ui/skeleton";

/** Sharp-cornered Lyra skeleton shown while a workspace route segment loads. */
export default function WorkspaceSkeleton() {
	return (
		<div
			role="status"
			aria-live="polite"
			aria-label="Loading workspace content"
			className="flex flex-col gap-8"
		>
			<span className="sr-only">Loading</span>
			<div className="flex flex-col gap-3">
				<Skeleton className="h-3.5 w-24" />
				<Skeleton className="h-8 w-64 max-w-full" />
				<Skeleton className="h-4 w-96 max-w-full" />
			</div>
			<div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
				<div className="flex flex-col gap-3 border border-border bg-card p-5">
					<Skeleton className="h-3.5 w-28" />
					<Skeleton className="h-7 w-20" />
					<Skeleton className="h-3.5 w-40" />
				</div>
				<div className="flex flex-col gap-3 border border-border bg-card p-5">
					<Skeleton className="h-3.5 w-28" />
					<Skeleton className="h-7 w-20" />
					<Skeleton className="h-3.5 w-40" />
				</div>
				<div className="hidden flex-col gap-3 border border-border bg-card p-5 lg:flex">
					<Skeleton className="h-3.5 w-28" />
					<Skeleton className="h-7 w-20" />
					<Skeleton className="h-3.5 w-40" />
				</div>
			</div>
			<div className="flex flex-col gap-4 border border-border bg-card p-6">
				<Skeleton className="h-5 w-48" />
				<Skeleton className="h-4 w-full" />
				<Skeleton className="h-4 w-5/6" />
				<Skeleton className="h-4 w-2/3" />
			</div>
		</div>
	);
}
