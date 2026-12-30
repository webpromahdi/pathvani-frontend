"use client";

import { useMutation } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { adminClient } from "@/api/clients/admin.client";
import type { AdminBatchListItem } from "@/api/contracts/admin";
import { getErrorMessage } from "@/api/errors";
import { Button } from "@/components/ui/button";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import {
	Field,
	FieldError,
	FieldGroup,
	FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import {
	useAdminBatchesList,
	useAdminTracksList,
	useInvalidateAdmin,
} from "@/features/admin/shared/hooks/use-admin-queries";
import { toDhakaDateString } from "@/lib/dhaka-date";

function generateBatchCode(name: string): string {
	const cleaned = name
		.toUpperCase()
		.replace(/[^A-Z0-9]+/g, "-")
		.replace(/^-+|-+$/g, "")
		.slice(0, 20);
	const suffix = Date.now().toString(36).toUpperCase().slice(-4);
	return `${cleaned || "BATCH"}-${suffix}`;
}

export function CreateBatchDialog({
	open,
	onOpenChange,
}: {
	open: boolean;
	onOpenChange: (open: boolean) => void;
}) {
	const invalidate = useInvalidateAdmin();
	const tracksQuery = useAdminTracksList();
	const tracks = (tracksQuery.data?.items ?? []).filter((t) => t.isActive);

	const [name, setName] = useState("");
	const [code, setCode] = useState("");
	const [trackId, setTrackId] = useState("");
	const [capacity, setCapacity] = useState("60");
	const [startDate, setStartDate] = useState(() =>
		toDhakaDateString(new Date()),
	);
	const [error, setError] = useState<string | null>(null);

	useEffect(() => {
		if (open && !trackId && tracks[0]) {
			setTrackId(tracks[0].id);
		}
	}, [open, trackId, tracks]);

	const createMutation = useMutation({
		mutationFn: () => {
			const cap = Number(capacity);
			const finalCode = (code.trim() || generateBatchCode(name)).toUpperCase();
			return adminClient.createBatch({
				careerTrackId: trackId,
				name: name.trim(),
				code: finalCode,
				capacity: cap,
				status: "open",
				startDate,
			});
		},
		onSuccess: (created) => {
			toast.success(`Created open batch "${created.name}".`);
			setName("");
			setCode("");
			setCapacity("60");
			setError(null);
			invalidate.batches();
			onOpenChange(false);
		},
		onError: (err) => setError(getErrorMessage(err)),
	});

	const handleSubmit = (event: React.FormEvent) => {
		event.preventDefault();
		const cap = Number(capacity);
		if (
			!name.trim() ||
			!trackId ||
			!Number.isFinite(cap) ||
			cap < 1 ||
			cap > 500
		) {
			setError(
				"Provide a batch name, Career Track, and valid capacity between 1 and 500.",
			);
			return;
		}
		setError(null);
		createMutation.mutate();
	};

	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent className="sm:max-w-md">
				<DialogHeader>
					<DialogTitle>Create Platform Batch</DialogTitle>
					<DialogDescription>
						New paid learners are automatically placed into an open batch for
						their selected Career Track. Overflow batches spawn automatically at
						capacity.
					</DialogDescription>
				</DialogHeader>
				<form
					onSubmit={handleSubmit}
					noValidate
					className="flex flex-col gap-4"
				>
					<FieldGroup className="gap-3.5">
						<Field className="gap-1.5">
							<FieldLabel htmlFor="batch-name">Batch Name</FieldLabel>
							<Input
								id="batch-name"
								placeholder="e.g. Frontend Batch #05"
								value={name}
								onChange={(e) => setName(e.target.value)}
							/>
						</Field>
						<Field className="gap-1.5">
							<FieldLabel htmlFor="batch-code">
								Batch Code (Optional — auto-generated if blank)
							</FieldLabel>
							<Input
								id="batch-code"
								placeholder="e.g. FE-BATCH-05"
								value={code}
								onChange={(e) => setCode(e.target.value.toUpperCase())}
							/>
						</Field>
						<Field className="gap-1.5">
							<FieldLabel htmlFor="batch-track">Career Track</FieldLabel>
							<Select value={trackId} onValueChange={setTrackId}>
								<SelectTrigger id="batch-track" className="h-9 w-full text-xs">
									<SelectValue placeholder="Select track" />
								</SelectTrigger>
								<SelectContent position="popper">
									{tracks.map((t) => (
										<SelectItem key={t.id} value={t.id}>
											{t.name}
										</SelectItem>
									))}
								</SelectContent>
							</Select>
						</Field>
						<div className="grid grid-cols-2 gap-3">
							<Field className="gap-1.5">
								<FieldLabel htmlFor="batch-cap">
									Capacity (Default 60)
								</FieldLabel>
								<Input
									id="batch-cap"
									type="number"
									min={1}
									max={500}
									value={capacity}
									onChange={(e) => setCapacity(e.target.value)}
								/>
							</Field>
							<Field className="gap-1.5">
								<FieldLabel htmlFor="batch-start">Start Date</FieldLabel>
								<Input
									id="batch-start"
									type="date"
									value={startDate}
									onChange={(e) => setStartDate(e.target.value)}
								/>
							</Field>
						</div>
					</FieldGroup>
					{error ? <FieldError>{error}</FieldError> : null}
					<DialogFooter>
						<Button
							type="button"
							variant="outline"
							onClick={() => onOpenChange(false)}
						>
							Cancel
						</Button>
						<Button type="submit" disabled={createMutation.isPending}>
							{createMutation.isPending ? "Creating..." : "Create Batch"}
						</Button>
					</DialogFooter>
				</form>
			</DialogContent>
		</Dialog>
	);
}

export function EditBatchCapacityDialog({
	batch,
	open,
	onOpenChange,
}: {
	batch: Pick<
		AdminBatchListItem,
		"id" | "name" | "capacity" | "enrolledCount"
	> | null;
	open: boolean;
	onOpenChange: (open: boolean) => void;
}) {
	const invalidate = useInvalidateAdmin();
	const [capacity, setCapacity] = useState(String(batch?.capacity ?? 60));
	const [error, setError] = useState<string | null>(null);

	useEffect(() => {
		if (batch && open) {
			setCapacity(String(batch.capacity));
			setError(null);
		}
	}, [batch, open]);

	const updateMutation = useMutation({
		mutationFn: (parsedCapacity: number) =>
			adminClient.updateBatch(batch?.id as string, {
				capacity: parsedCapacity,
			}),
		onSuccess: (_data, parsedCapacity) => {
			toast.success(`Updated ${batch?.name} capacity to ${parsedCapacity}.`);
			invalidate.batches();
			onOpenChange(false);
		},
		onError: (err) => setError(getErrorMessage(err)),
	});

	if (!batch) return null;

	const handleSubmit = (event: React.FormEvent) => {
		event.preventDefault();
		const parsed = Number(capacity);
		if (!Number.isFinite(parsed) || parsed < batch.enrolledCount) {
			setError(
				`Capacity must be at least current member count (${batch.enrolledCount}).`,
			);
			return;
		}
		setError(null);
		updateMutation.mutate(parsed);
	};

	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent className="sm:max-w-sm">
				<DialogHeader>
					<DialogTitle>Edit Capacity · {batch.name}</DialogTitle>
					<DialogDescription>
						Current enrollment: {batch.enrolledCount} / {batch.capacity}{" "}
						learners.
					</DialogDescription>
				</DialogHeader>
				<form
					onSubmit={handleSubmit}
					noValidate
					className="flex flex-col gap-4"
				>
					<Field className="gap-1.5">
						<FieldLabel htmlFor="edit-cap-input">New Capacity</FieldLabel>
						<Input
							id="edit-cap-input"
							type="number"
							min={batch.enrolledCount}
							max={500}
							value={capacity}
							onChange={(e) => setCapacity(e.target.value)}
						/>
					</Field>
					{error ? <FieldError>{error}</FieldError> : null}
					<DialogFooter>
						<Button
							type="button"
							variant="outline"
							onClick={() => onOpenChange(false)}
						>
							Cancel
						</Button>
						<Button type="submit" disabled={updateMutation.isPending}>
							{updateMutation.isPending ? "Updating..." : "Update Capacity"}
						</Button>
					</DialogFooter>
				</form>
			</DialogContent>
		</Dialog>
	);
}

export function ReassignLearnerDialog({
	enrollmentId,
	learnerName,
	careerTrackId,
	currentBatchId,
	open,
	onOpenChange,
}: {
	enrollmentId: string | null;
	learnerName: string | null;
	careerTrackId: string | null;
	currentBatchId: string | null;
	open: boolean;
	onOpenChange: (open: boolean) => void;
}) {
	const invalidate = useInvalidateAdmin();
	const batchesQuery = useAdminBatchesList({
		careerTrackId: careerTrackId ?? undefined,
		status: "open",
		limit: 50,
	});
	const [targetBatchId, setTargetBatchId] = useState("");

	const reassignMutation = useMutation({
		mutationFn: () => {
			if (!enrollmentId || !targetBatchId) {
				throw new Error("Select a target batch.");
			}
			return adminClient.reassignEnrollmentBatch(enrollmentId, {
				batchId: targetBatchId,
			});
		},
		onSuccess: () => {
			toast.success(`Reassigned ${learnerName ?? "learner"}.`);
			setTargetBatchId("");
			invalidate.batches();
			invalidate.users();
			onOpenChange(false);
		},
		onError: (err) => toast.error(getErrorMessage(err)),
	});

	if (!enrollmentId || !learnerName) return null;

	const options = (batchesQuery.data?.items ?? []).filter(
		(b) => b.id !== currentBatchId && b.enrolledCount < b.capacity,
	);

	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent className="sm:max-w-md">
				<DialogHeader>
					<DialogTitle>Reassign {learnerName}</DialogTitle>
					<DialogDescription>
						Learners can only be reassigned to another open batch within the
						same Career Track.
					</DialogDescription>
				</DialogHeader>
				{options.length === 0 ? (
					<p className="border border-border bg-surface/60 p-3 text-xs text-muted-foreground">
						No other open batches with spare capacity exist for this Career
						Track. Create a new open batch first.
					</p>
				) : (
					<Field className="gap-1.5">
						<FieldLabel htmlFor="reassign-target">Target Open Batch</FieldLabel>
						<Select value={targetBatchId} onValueChange={setTargetBatchId}>
							<SelectTrigger
								id="reassign-target"
								className="h-9 w-full text-xs"
							>
								<SelectValue placeholder="Choose target batch" />
							</SelectTrigger>
							<SelectContent position="popper">
								{options.map((b) => (
									<SelectItem key={b.id} value={b.id}>
										{b.name} ({b.enrolledCount}/{b.capacity})
									</SelectItem>
								))}
							</SelectContent>
						</Select>
					</Field>
				)}
				<DialogFooter>
					<Button
						type="button"
						variant="outline"
						onClick={() => onOpenChange(false)}
					>
						Cancel
					</Button>
					<Button
						type="button"
						disabled={!targetBatchId || reassignMutation.isPending}
						onClick={() => reassignMutation.mutate()}
					>
						{reassignMutation.isPending
							? "Reassigning..."
							: "Confirm Reassignment"}
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
}
