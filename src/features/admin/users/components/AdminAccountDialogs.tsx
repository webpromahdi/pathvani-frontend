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
import { useInvalidateAdmin } from "@/features/admin/shared/hooks/use-admin-queries";

export function InviteAdminDialog({
	open,
	onOpenChange,
}: {
	open: boolean;
	onOpenChange: (open: boolean) => void;
}) {
	const invalidate = useInvalidateAdmin();
	const [fullName, setFullName] = useState("");
	const [email, setEmail] = useState("");
	const [phone, setPhone] = useState("");
	const [error, setError] = useState<string | null>(null);

	const inviteMutation = useMutation({
		mutationFn: () =>
			adminClient.provisionUser({
				fullName: fullName.trim(),
				email: email.trim().toLowerCase(),
				...(phone.trim() ? { phone: phone.trim() } : {}),
				role: "platform_admin",
			}),
		onSuccess: (res) => {
			toast.success(
				res.inviteEmailSent
					? `Invitation dispatched to ${res.user.email}.`
					: `Admin account created for ${res.user.email}.`,
			);
			setFullName("");
			setEmail("");
			setPhone("");
			setError(null);
			invalidate.users();
			onOpenChange(false);
		},
		onError: (err) => setError(getErrorMessage(err)),
	});

	const handleSubmit = (event: React.FormEvent) => {
		event.preventDefault();
		if (!fullName.trim() || !email.includes("@")) {
			setError("Provide a valid name and institutional email address.");
			return;
		}
		setError(null);
		inviteMutation.mutate();
	};

	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent className="sm:max-w-md">
				<DialogHeader>
					<DialogTitle>Invite Platform Administrator</DialogTitle>
					<DialogDescription>
						Provision a Platform Admin account with an email access link. Direct
						Readiness Score editing is permanently disabled across all roles.
					</DialogDescription>
				</DialogHeader>
				<form
					onSubmit={handleSubmit}
					noValidate
					className="flex flex-col gap-4"
				>
					<FieldGroup className="gap-3.5">
						<Field className="gap-1.5">
							<FieldLabel htmlFor="adm-name">Full name</FieldLabel>
							<Input
								id="adm-name"
								placeholder="e.g. Farhan Kabir"
								value={fullName}
								onChange={(e) => setFullName(e.target.value)}
							/>
						</Field>
						<Field className="gap-1.5">
							<FieldLabel htmlFor="adm-email">Work email</FieldLabel>
							<Input
								id="adm-email"
								type="email"
								placeholder="name@pathvani.local"
								value={email}
								onChange={(e) => setEmail(e.target.value)}
							/>
						</Field>
						<Field className="gap-1.5">
							<FieldLabel htmlFor="adm-phone">Phone (Optional)</FieldLabel>
							<Input
								id="adm-phone"
								placeholder="+880 17..."
								value={phone}
								onChange={(e) => setPhone(e.target.value)}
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
						<Button type="submit" disabled={inviteMutation.isPending}>
							{inviteMutation.isPending ? "Sending..." : "Send Admin Invite"}
						</Button>
					</DialogFooter>
				</form>
			</DialogContent>
		</Dialog>
	);
}
