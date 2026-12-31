import type { Metadata } from "next";
import { Suspense } from "react";
import { LoadingState } from "@/components/shared/QueryState";
import AdminUsersScreen from "@/features/admin/users/screens/AdminUsersScreen";

export const metadata: Metadata = {
	title: "Users · Platform Admin",
};

export default function AdminUsersPage() {
	return (
		<Suspense fallback={<LoadingState />}>
			<AdminUsersScreen />
		</Suspense>
	);
}
