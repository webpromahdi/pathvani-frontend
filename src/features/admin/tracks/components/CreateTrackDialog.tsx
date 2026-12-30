"use client";

import { useState } from "react";
import { toast } from "sonner";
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
import type { AdminCareerTrack } from "@/features/admin/data/types";
import { useAdminStore } from "@/features/admin/store/admin-store";

export default function CreateTrackDialog({
	open,
	onOpenChange,
	onCreated,
}: {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	onCreated?: (trackId: string) => void;
}) {
	const { createCareerTrack } = useAdminStore();
	const [name, setName] = useState("");
	const [category, setCategory] = useState("Software Engineering");
	const [iconKey, setIconKey] = useState<AdminCareerTrack["iconKey"]>("layout");
	const [description, setDescription] = useState("");
	const [error, setError] = useState<string | null>(null);

	const handleSubmit = (event: React.FormEvent) => {
		event.preventDefault();
		if (!name.trim() || !description.trim()) {
			setError("Enter a Career Track name and concise role description.");
			return;
		}
		const created = createCareerTrack({ name, category, description, iconKey });
		toast.success(`Created draft Career Track "${created.name}".`);
		setName("");
		setDescription("");
		setError(null);
		onOpenChange(false);
		onCreated?.(created.id);
	};

	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent className="sm:max-w-lg">
				<DialogHeader>
					<DialogTitle>Create Career Track</DialogTitle>
					<DialogDescription>
						New Career Tracks start in Draft with an initial Role Knowledge Pack
						and Curriculum scaffold.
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
								<Select
									value={iconKey}
									onValueChange={(v) =>
										setIconKey(v as AdminCareerTrack["iconKey"])
									}
								>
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
						<Button type="submit">Create Draft Track</Button>
					</DialogFooter>
				</form>
			</DialogContent>
		</Dialog>
	);
}
