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
import type {
	AdminAccountRecord,
	AdminSubRole,
} from "@/features/admin/data/types";
import { useAdminStore } from "@/features/admin/store/admin-store";

export const ADMIN_SUB_ROLE_LABELS: Record<AdminSubRole, string> = {
	super_admin: "Super Admin",
	operations_admin: "Operations Admin",
	content_curator: "Content Curator",
	finance_support: "Finance & Support",
};

export function InviteAdminDialog({
	open,
	onOpenChange,
}: {
	open: boolean;
	onOpenChange: (open: boolean) => void;
}) {
	const { inviteAdmin } = useAdminStore();
	const [fullName, setFullName] = useState("");
	const [email, setEmail] = useState("");
	const [subRole, setSubRole] = useState<AdminSubRole>("operations_admin");
	const [error, setError] = useState<string | null>(null);

	const handleSubmit = (event: React.FormEvent) => {
		event.preventDefault();
		if (!fullName.trim() || !email.includes("@")) {
			setError("Provide a valid name and institutional email address.");
			return;
		}
		const created = inviteAdmin({ fullName, email, subRole });
		toast.success(`Invitation dispatched to ${created.email}.`);
		setFullName("");
		setEmail("");
		setError(null);
		onOpenChange(false);
	};

	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent className="sm:max-w-md">
				<DialogHeader>
					<DialogTitle>Invite Platform Administrator</DialogTitle>
					<DialogDescription>
						Assign a scoped administrative role. Direct Readiness Score editing
						is permanently disabled across all roles.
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
							<FieldLabel htmlFor="adm-role">Permission scope</FieldLabel>
							<Select
								value={subRole}
								onValueChange={(v) => setSubRole(v as AdminSubRole)}
							>
								<SelectTrigger id="adm-role" className="h-9 w-full text-xs">
									<SelectValue />
								</SelectTrigger>
								<SelectContent position="popper">
									<SelectItem value="super_admin">Super Admin</SelectItem>
									<SelectItem value="operations_admin">
										Operations Admin
									</SelectItem>
									<SelectItem value="content_curator">
										Content Curator
									</SelectItem>
									<SelectItem value="finance_support">
										Finance &amp; Support
									</SelectItem>
								</SelectContent>
							</Select>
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
						<Button type="submit">Send Admin Invite</Button>
					</DialogFooter>
				</form>
			</DialogContent>
		</Dialog>
	);
}

export function EditAdminRoleDialog({
	admin,
	open,
	onOpenChange,
}: {
	admin: AdminAccountRecord | null;
	open: boolean;
	onOpenChange: (open: boolean) => void;
}) {
	const { updateAdminRole } = useAdminStore();
	const [subRole, setSubRole] = useState<AdminSubRole>(
		admin?.subRole ?? "operations_admin",
	);

	if (!admin) return null;

	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent className="sm:max-w-md">
				<DialogHeader>
					<DialogTitle>Update Permissions · {admin.fullName}</DialogTitle>
					<DialogDescription>
						Select the administrative permission bundle for {admin.email}.
					</DialogDescription>
				</DialogHeader>
				<Field className="gap-1.5">
					<FieldLabel htmlFor="edit-adm-role">Permission scope</FieldLabel>
					<Select
						value={subRole}
						onValueChange={(v) => setSubRole(v as AdminSubRole)}
					>
						<SelectTrigger id="edit-adm-role" className="h-9 w-full text-xs">
							<SelectValue />
						</SelectTrigger>
						<SelectContent position="popper">
							<SelectItem value="super_admin">Super Admin</SelectItem>
							<SelectItem value="operations_admin">Operations Admin</SelectItem>
							<SelectItem value="content_curator">Content Curator</SelectItem>
							<SelectItem value="finance_support">
								Finance &amp; Support
							</SelectItem>
						</SelectContent>
					</Select>
				</Field>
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
						onClick={() => {
							updateAdminRole(admin.id, subRole);
							toast.success(`Updated permissions for ${admin.fullName}.`);
							onOpenChange(false);
						}}
					>
						Save Scope
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
}
