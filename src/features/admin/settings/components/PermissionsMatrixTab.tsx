"use client";

import { LockIcon } from "lucide-react";
import { getErrorMessage } from "@/api/errors";
import { ErrorState, LoadingState } from "@/components/shared/QueryState";
import { Badge } from "@/components/ui/badge";
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "@/components/ui/table";
import { useAdminRolesPermissions } from "@/features/admin/shared/hooks/use-admin-queries";

export default function PermissionsMatrixTab() {
	const rolesQuery = useAdminRolesPermissions();

	if (rolesQuery.isLoading) {
		return <LoadingState label="Loading role permissions matrix..." />;
	}

	if (rolesQuery.isError) {
		return (
			<ErrorState
				title="Unable to load role permissions"
				description={getErrorMessage(rolesQuery.error)}
				onRetry={() => void rolesQuery.refetch()}
			/>
		);
	}

	const roles = rolesQuery.data?.roles ?? [];

	return (
		<div className="flex flex-col gap-5">
			<section className="border border-border bg-card">
				<div className="border-b border-border px-5 py-4">
					<h2 className="text-sm font-bold text-foreground">
						Single-Tenant Role &amp; Permission Governance
					</h2>
					<p className="mt-0.5 text-xs text-muted-foreground">
						Server-enforced access control across Pathvani roles. Core scoring
						integrity locks (no direct Readiness Score editing, append-only
						Score Ledger) are enforced in backend services and database
						triggers.
					</p>
				</div>

				<Table>
					<TableHeader className="bg-surface/70">
						<TableRow>
							<TableHead className="px-4">Role</TableHead>
							<TableHead className="px-4">Accounts</TableHead>
							<TableHead className="px-4">Data Isolation Scope</TableHead>
							<TableHead className="px-4">Server Capabilities</TableHead>
						</TableRow>
					</TableHeader>
					<TableBody>
						{roles.map((role) => (
							<TableRow key={role.role}>
								<TableCell className="px-4 py-3.5 align-top">
									<p className="font-semibold text-foreground">
										{role.displayName}
									</p>
									<p className="mt-0.5 font-mono text-[11px] text-muted-foreground">
										{role.selfRegistrationAllowed
											? "Self-registration"
											: "Admin-provisioned"}
									</p>
								</TableCell>
								<TableCell className="px-4 py-3.5 align-top font-mono text-xs">
									<p className="font-semibold text-foreground">
										{role.counts.total} total
									</p>
									<p className="text-[11px] text-muted-foreground">
										{role.counts.active} active · {role.counts.suspended}{" "}
										suspended
									</p>
								</TableCell>
								<TableCell className="max-w-xs px-4 py-3.5 align-top whitespace-normal text-xs text-muted-foreground">
									{role.dataScope}
								</TableCell>
								<TableCell className="px-4 py-3.5 align-top">
									<div className="flex flex-wrap gap-1">
										{role.capabilities.map((cap) => (
											<Badge
												key={cap}
												variant="outline"
												className="font-mono text-[10px]"
											>
												{cap}
											</Badge>
										))}
									</div>
								</TableCell>
							</TableRow>
						))}
					</TableBody>
				</Table>
			</section>

			<div className="flex items-start gap-2.5 border border-border bg-surface/50 px-4 py-3 text-xs text-muted-foreground">
				<LockIcon className="mt-0.5 size-4 shrink-0 text-destructive" />
				<p>
					<strong className="text-foreground">
						Immutable Integrity Policy:
					</strong>{" "}
					Direct Readiness Score modification, in-place Score Ledger mutation,
					and interview video recording storage are permanently disabled for all
					roles including Platform Admin.
				</p>
			</div>
		</div>
	);
}
