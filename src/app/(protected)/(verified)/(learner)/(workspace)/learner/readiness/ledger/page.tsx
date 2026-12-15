import type { Metadata } from "next";
import ScoreLedgerView from "./score-ledger-view";

export const metadata: Metadata = {
	title: "Score Ledger",
};

export default function ScoreLedgerPage() {
	return <ScoreLedgerView />;
}
