"use client";

import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { adminClient } from "@/api/clients/admin.client";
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
import { Textarea } from "@/components/ui/textarea";
import { useInvalidateAdmin } from "@/features/admin/shared/hooks/use-admin-queries";

function slugifyTrack(name: string): string {
	return name
		.toLowerCase()
		.trim()
		.replace(/[^a-z0-9]+/g, "-")
		.replace(/^-+|-+$/g, "");
}

export default function CreateTrackDialog({
	open,
	onOpenChange,
	onCreated,
}: {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	onCreated?: (trackId: string) => void;
}) {
	const invalidate = useInvalidateAdmin();
	const [name, setName] = useState("");
	const [category, setCategory] = useState("Software Engineering");
	const [icon, setIcon] = useState("layout");
	const [description, setDescription] = useState("");
	const [error, setError] = useState<string | null>(null);

	const createMutation = useMutation({
		mutationFn: () =>
			adminClient.createCareerTrack({
				name: name.trim(),
				slug: slugifyTrack(name),
				category,
				description: description.trim(),
				icon,
				isActive: false,
			}),
		onSuccess: (created) => {
			toast.success(`Created draft Career Track "${created.name}".`);
			setName("");
			setDescription("");
			setError(null);
			invalidate.tracks();
			onOpenChange(false);
			onCreated?.(created.id);
		},
		onError: (err) => setError(getErrorMessage(err)),
	});

	const handleSubmit = (event: React.FormEvent) => {
		event.preventDefault();
		if (name.trim().length < 2 || description.trim().length < 10) {
			setError(
				"Enter a Career Track name (≥ 2 chars) and role description (≥ 10 chars).",
			);
			return;
		}
		setError(null);
		createMutation.mutate();
	};

	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent className="sm:max-w-lg">
				<DialogHeader>
					<DialogTitle>Create Career Track</DialogTitle>
					<DialogDescription>
						New Career Tracks start in Draft (inactive) until you attach skills,
						chapters, and an approved Role Knowledge Pack.
					</DialogDescription>
				</DialogHeader>
				<form
					onSubmit={handleSubmit}
					noValidate
					className="flex flex-col gap-4"
				>
					<FieldGroup className="gap-3.5">
						<Field className="gap-1.5">
							<FieldLabel htmlFor="trk-name">Track Name</FieldLabel>
							<Input
								id="trk-name"
								placeholder="e.g. Cybersecurity Analyst"
								value={name}
								onChange={(e) => setName(e.target.value)}
							/>
						</Field>
						<div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
							<Field className="gap-1.5">
								<FieldLabel htmlFor="trk-cat">Category</FieldLabel>
								<Select value={category} onValueChange={setCategory}>
									<SelectTrigger id="trk-cat" className="h-9 w-full text-xs">
										<SelectValue />
									</SelectTrigger>
									<SelectContent position="popper">
										<SelectItem value="Software Engineering">
											Software Engineering
										</SelectItem>
										<SelectItem value="Data and Analytics">
											Data and Analytics
										</SelectItem>
										<SelectItem value="Artificial Intelligence">
											Artificial Intelligence
										</SelectItem>
										<SelectItem value="Cloud and Infrastructure">
											Cloud and Infrastructure
										</SelectItem>
										<SelectItem value="Cybersecurity">Cybersecurity</SelectItem>
									</SelectContent>
								</Select>
							</Field>
							<Field className="gap-1.5">
								<FieldLabel htmlFor="trk-icon">Track Icon</FieldLabel>
								<Select value={icon} onValueChange={setIcon}>
									<SelectTrigger id="trk-icon" className="h-9 w-full text-xs">
										<SelectValue />
									</SelectTrigger>
									<SelectContent position="popper">
										<SelectItem value="layout">Frontend / UI</SelectItem>
										<SelectItem value="server">Backend / Systems</SelectItem>
										<SelectItem value="brain">AI / ML</SelectItem>
										<SelectItem value="bar-chart">Data &amp; BI</SelectItem>
										<SelectItem value="cloud">Cloud / DevOps</SelectItem>
										<SelectItem value="shield">Security</SelectItem>
									</SelectContent>
								</Select>
							</Field>
						</div>
						<Field className="gap-1.5">
							<FieldLabel htmlFor="trk-desc">Role Summary</FieldLabel>
							<Textarea
								id="trk-desc"
								rows={3}
								placeholder="Describe target responsibilities, core competencies, and diagnostic scope..."
								value={description}
								onChange={(e) => setDescription(e.target.value)}
								className="text-xs"
							/>
						</Field>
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
							{createMutation.isPending ? "Creating..." : "Create Draft Track"}
						</Button>
					</DialogFooter>
				</form>
			</DialogContent>
		</Dialog>
	);
}
