"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ADMIN_ROUTES } from "@/config/routes";
import AuditLogsTab from "@/features/admin/settings/components/AuditLogsTab";
import PermissionsMatrixTab from "@/features/admin/settings/components/PermissionsMatrixTab";
import PreparationRulesTab from "@/features/admin/settings/components/PreparationRulesTab";
import ScoringUnlocksTab from "@/features/admin/settings/components/ScoringUnlocksTab";
import AdminPageHeader from "@/features/admin/shared/components/AdminPageHeader";
import { useAdminAuditLogs } from "@/features/admin/shared/hooks/use-admin-queries";

type SettingsTab = "scoring" | "preparation" | "permissions" | "audit";

export default function AdminSettingsScreen() {
	const router = useRouter();
	const searchParams = useSearchParams();
	const auditCountQuery = useAdminAuditLogs({ page: 1, limit: 1 });

	const urlTab = searchParams.get("tab");
	const activeTab: SettingsTab =
		urlTab === "preparation" || urlTab === "permissions" || urlTab === "audit"
			? urlTab
			: "scoring";

	const handleTabChange = (value: string) => {
		router.replace(ADMIN_ROUTES.settingsTab(value as SettingsTab));
	};

	const totalAuditLogs = auditCountQuery.data?.meta.total;

	return (
		<div className="flex flex-col gap-6">
			<AdminPageHeader
				title="Settings"
				description="Configure versioned scoring weights, unlock thresholds, preparation policies, role permissions, and inspect the immutable audit trail."
			/>

			<Tabs value={activeTab} onValueChange={handleTabChange} className="gap-6">
				<TabsList
					variant="line"
					className="h-auto w-full justify-start gap-6 overflow-x-auto overflow-y-hidden border-b border-border p-0"
				>
					<TabsTrigger
						value="scoring"
						className="h-10 flex-none px-0 text-sm after:bg-primary data-active:text-primary"
					>
						Scoring &amp; Unlocks
					</TabsTrigger>
					<TabsTrigger
						value="preparation"
						className="h-10 flex-none px-0 text-sm after:bg-primary data-active:text-primary"
					>
						Preparation Rules
					</TabsTrigger>
					<TabsTrigger
						value="permissions"
						className="h-10 flex-none px-0 text-sm after:bg-primary data-active:text-primary"
					>
						Permissions
					</TabsTrigger>
					<TabsTrigger
						value="audit"
						className="h-10 flex-none px-0 text-sm after:bg-primary data-active:text-primary"
					>
						Audit Logs
						{totalAuditLogs !== undefined
							? ` (${totalAuditLogs.toLocaleString()})`
							: ""}
					</TabsTrigger>
				</TabsList>

				<TabsContent value="scoring" className="mt-0">
					<ScoringUnlocksTab />
				</TabsContent>

				<TabsContent value="preparation" className="mt-0">
					<PreparationRulesTab />
				</TabsContent>

				<TabsContent value="permissions" className="mt-0">
					<PermissionsMatrixTab />
				</TabsContent>

				<TabsContent value="audit" className="mt-0">
					<AuditLogsTab />
				</TabsContent>
			</Tabs>
		</div>
	);
}
