"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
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
import type {
	AdminBatchRecord,
	AdminLearnerRecord,
} from "@/features/admin/data/types";
import { useAdminStore } from "@/features/admin/store/admin-store";

export function CreateBatchDialog({
	open,
	onOpenChange,
}: {
	open: boolean;
	onOpenChange: (open: boolean) => void;
}) {
	const { tracks, createBatch } = useAdminStore();
	const [name, setName] = useState("");
	const [trackId, setTrackId] = useState(tracks[0]?.id ?? "trk-frontend");
	const [capacity, setCapacity] = useState("60");
	const [autoOverflow, setAutoOverflow] = useState(true);
	const [error, setError] = useState<string | null>(null);

	const handleSubmit = (event: React.FormEvent) => {
		event.preventDefault();
		const cap = Number(capacity);
		if (!name.trim() || !Number.isFinite(cap) || cap < 10 || cap > 200) {
			setError("Provide a batch name and valid capacity between 10 and 200.");
			return;
		}
		const created = createBatch({
			name,
			trackId,
			capacity: cap,
			autoOverflowEnabled: autoOverflow,
		});
		toast.success(`Created open batch "${created.name}".`);
		setName("");
		setCapacity("60");
		setError(null);
		onOpenChange(false);
	};

	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent className="sm:max-w-md">
				<DialogHeader>
					<DialogTitle>Create Platform Batch</DialogTitle>
					<DialogDescription>
						New paid learners are automatically placed into an open batch for
						their selected Career Track. No fixed-date cohorts required.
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
							<FieldLabel htmlFor="batch-track">Career Track</FieldLabel>
							<Select value={trackId} onValueChange={setTrackId}>
								<SelectTrigger id="batch-track" className="h-9 w-full text-xs">
									<SelectValue />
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
						<Field className="gap-1.5">
							<FieldLabel htmlFor="batch-cap">
								Maximum Capacity (Default 60)
							</FieldLabel>
							<Input
								id="batch-cap"
								type="number"
								min={10}
								max={200}
								value={capacity}
								onChange={(e) => setCapacity(e.target.value)}
							/>
						</Field>
						<div className="flex items-start gap-2.5 border border-border bg-surface/50 p-3 text-xs">
							<Checkbox
								id="batch-auto-overflow"
								checked={autoOverflow}
								onCheckedChange={(checked) => setAutoOverflow(checked === true)}
							/>
							<label
								htmlFor="batch-auto-overflow"
								className="cursor-pointer leading-relaxed text-muted-foreground"
							>
								Automatically spawn an overflow batch when this batch reaches
								capacity during verified 3-Month Pass activations.
							</label>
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
						<Button type="submit">Create Batch</Button>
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
	batch: AdminBatchRecord | null;
	open: boolean;
	onOpenChange: (open: boolean) => void;
}) {
	const { updateBatchCapacity } = useAdminStore();
	const [capacity, setCapacity] = useState(String(batch?.capacity ?? 60));
	const [error, setError] = useState<string | null>(null);

	if (!batch) return null;

	const handleSubmit = (event: React.FormEvent) => {
		event.preventDefault();
		const parsed = Number(capacity);
		if (!Number.isFinite(parsed) || parsed < batch.memberCount) {
			setError(
				`Capacity must be at least current member count (${batch.memberCount}).`,
			);
			return;
		}
		updateBatchCapacity(batch.id, parsed);
		toast.success(`Updated ${batch.name} capacity to ${parsed}.`);
		setError(null);
		onOpenChange(false);
	};

	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent className="sm:max-w-sm">
				<DialogHeader>
					<DialogTitle>Edit Capacity · {batch.name}</DialogTitle>
					<DialogDescription>
						Current enrollment: {batch.memberCount} / {batch.capacity} learners.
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
							min={batch.memberCount}
							max={200}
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
						<Button type="submit">Update Capacity</Button>
					</DialogFooter>
				</form>
			</DialogContent>
		</Dialog>
	);
}

export function ReassignLearnerDialog({
	learner,
	open,
	onOpenChange,
}: {
	learner: AdminLearnerRecord | null;
	open: boolean;
	onOpenChange: (open: boolean) => void;
}) {
	const { batches, reassignLearnerBatch } = useAdminStore();
	const [targetBatchId, setTargetBatchId] = useState("");

	if (!learner) return null;

	const options = batches.filter(
		(b) =>
			b.trackId === learner.trackId &&
			b.id !== learner.batchId &&
			b.status === "open" &&
			b.memberCount < b.capacity,
	);

	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent className="sm:max-w-md">
				<DialogHeader>
					<DialogTitle>Reassign {learner.fullName}</DialogTitle>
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
										{b.name} ({b.memberCount}/{b.capacity})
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
						disabled={!targetBatchId}
						onClick={() => {
							if (!targetBatchId) return;
							reassignLearnerBatch(learner.id, targetBatchId);
							toast.success(`Reassigned ${learner.fullName}.`);
							setTargetBatchId("");
							onOpenChange(false);
						}}
					>
						Confirm Reassignment
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
}
