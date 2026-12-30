import type { Metadata } from "next";
import AdminOverviewScreen from "@/features/admin/overview/screens/AdminOverviewScreen";

export const metadata: Metadata = {
	title: "Overview · Platform Admin",
};

export default function AdminHomePage() {
	return <AdminOverviewScreen />;
}
