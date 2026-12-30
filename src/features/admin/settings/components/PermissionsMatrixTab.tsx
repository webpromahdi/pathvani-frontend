"use client";

import { LockIcon, SaveIcon } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "@/components/ui/table";
import type {
	AdminSubRole,
	RolePermissionMatrixRow,
} from "@/features/admin/data/types";
import AdminConfirmDialog from "@/features/admin/shared/components/AdminConfirmDialog";
import { useAdminStore } from "@/features/admin/store/admin-store";

const ROLE_COLUMNS: { key: AdminSubRole; label: string }[] = [
	{ key: "super_admin", label: "Super Admin" },
	{ key: "operations_admin", label: "Operations Admin" },
	{ key: "content_curator", label: "Content Curator" },
	{ key: "finance_support", label: "Finance & Support" },
];

export default function PermissionsMatrixTab() {
	const { permissionMatrix, savePermissionMatrix } = useAdminStore();
	const [draft, setDraft] =
		useState<RolePermissionMatrixRow[]>(permissionMatrix);
	const [confirmOpen, setConfirmOpen] = useState(false);

	const isDirty = JSON.stringify(draft) !== JSON.stringify(permissionMatrix);

	const toggleCell = (capabilityId: string, role: AdminSubRole) => {
		setDraft((prev) =>
			prev.map((row) => {
				if (row.capabilityId !== capabilityId || row.locked) return row;
				return { ...row, [role]: !row[role] };
			}),
		);
	};

	return (
		<div className="flex flex-col gap-5">
			<section className="border border-border bg-card">
				<div className="border-b border-border px-5 py-4">
					<h2 className="text-sm font-bold text-foreground">
						Role-Based Permission Matrix
					</h2>
					<p className="mt-0.5 text-xs text-muted-foreground">
						Enforce least-privilege access across Platform Admin sub-roles.
						Single-tenant architecture excludes Batch Admin roles; core scoring
						integrity locks cannot be overridden.
					</p>
				</div>

				<Table>
					<TableHeader className="bg-surface/70">
						<TableRow>
							<TableHead className="px-4">Capability</TableHead>
							<TableHead className="px-4">Module</TableHead>
							{ROLE_COLUMNS.map((col) => (
								<TableHead key={col.key} className="px-4 text-center">
									{col.label}
								</TableHead>
							))}
						</TableRow>
					</TableHeader>
					<TableBody>
						{draft.map((row) => (
							<TableRow key={row.capabilityId}>
								<TableCell className="max-w-sm px-4 py-3 whitespace-normal">
									<div className="flex items-center gap-2">
										<p className="font-medium text-foreground">
											{row.capability}
										</p>
										{row.locked ? (
											<LockIcon
												className="size-3.5 shrink-0 text-destructive"
												aria-label="Locked policy"
											/>
										) : null}
									</div>
									{row.lockReason ? (
										<p className="mt-0.5 text-[11px] text-muted-foreground">
											{row.lockReason}
										</p>
									) : null}
								</TableCell>
								<TableCell className="px-4 py-3">
									<Badge variant="outline">{row.module}</Badge>
								</TableCell>
								{ROLE_COLUMNS.map((col) => (
									<TableCell key={col.key} className="px-4 py-3 text-center">
										<div className="flex justify-center">
											<Checkbox
												checked={row[col.key]}
												disabled={row.locked || col.key === "super_admin"}
												aria-label={`${row.capability} for ${col.label}`}
												onCheckedChange={() =>
													toggleCell(row.capabilityId, col.key)
												}
											/>
										</div>
									</TableCell>
								))}
							</TableRow>
						))}
					</TableBody>
				</Table>
			</section>

			<div className="flex justify-end gap-2">
				<Button
					type="button"
					variant="outline"
					disabled={!isDirty}
					onClick={() => setDraft(permissionMatrix)}
				>
					Cancel
				</Button>
				<Button
					type="button"
					disabled={!isDirty}
					onClick={() => setConfirmOpen(true)}
				>
					<SaveIcon data-icon="inline-start" />
					Save Permission Matrix
				</Button>
			</div>

			<AdminConfirmDialog
				open={confirmOpen}
				onOpenChange={setConfirmOpen}
				title="Apply updated Role Permission Matrix?"
				description="Immediately updates administrative permissions for all sub-roles and appends an audit log entry."
				confirmLabel="Save Permissions"
				onConfirm={() => {
					savePermissionMatrix(draft);
					toast.success("Role permission matrix updated.");
				}}
			/>
		</div>
	);
}
