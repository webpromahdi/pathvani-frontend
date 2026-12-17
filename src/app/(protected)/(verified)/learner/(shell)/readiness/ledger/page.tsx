import type { Metadata } from "next";
import ScoreLedgerView from "@/features/learner/scoring/screens/ScoreLedgerScreen";

export const metadata: Metadata = {
	title: "Score Ledger",
};

export default function ScoreLedgerPage() {
	return <ScoreLedgerView />;
}
