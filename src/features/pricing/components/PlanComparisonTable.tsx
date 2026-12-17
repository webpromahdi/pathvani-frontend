import { CheckIcon, MinusIcon } from "lucide-react";
import { Fragment } from "react";
import type {
	PricingComparisonCell,
	PricingComparisonGroup,
} from "@/api/contracts/pricing";
import SectionHeading from "@/components/shared/SectionHeading";
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "@/components/ui/table";

type PlanComparisonTableProps = {
	groups: PricingComparisonGroup[];
	footnote: string;
	freePlanName: string;
	paidPlanName: string;
};

function ComparisonCellValue({ cell }: { cell: PricingComparisonCell }) {
	switch (cell.status) {
		case "included":
			return (
				<span className="inline-flex items-center justify-center">
					<CheckIcon className="size-4 text-primary" aria-hidden="true" />
					<span className="sr-only">Included</span>
				</span>
			);
		case "not_included":
			return (
				<span className="inline-flex items-center justify-center">
					<MinusIcon
						className="size-4 text-muted-foreground/60"
						aria-hidden="true"
					/>
					<span className="sr-only">Not included</span>
				</span>
			);
		case "text":
			return (
				<span className="text-xs font-medium text-foreground sm:text-sm">
					{cell.label}
				</span>
			);
		case "upcoming":
			return (
				<span className="font-mono text-[11px] font-medium text-muted-foreground sm:text-xs">
					{cell.label ?? "Upcoming"}
				</span>
			);
		case "upcoming_eligibility":
			return (
				<span className="inline-flex items-center font-mono text-[11px] font-medium text-muted-foreground sm:text-xs">
					<span>{cell.label ?? "Upcoming"}</span>
					<span className="text-highlight-strong" aria-hidden="true">
						*
					</span>
					<span className="sr-only">
						{" "}
						(eligibility and assessment requirements apply)
					</span>
				</span>
			);
	}
}

export default function PlanComparisonTable({
	groups,
	footnote,
	freePlanName,
	paidPlanName,
}: PlanComparisonTableProps) {
	if (groups.length === 0) return null;

	return (
		<section
			aria-labelledby="compare-plans-title"
			className="border-t bg-background py-16 sm:py-20 lg:py-24"
		>
			<div className="container-site">
				<SectionHeading
					id="compare-plans-title"
					eyebrow="Compare plans"
					title="Find the right plan for you."
					align="center"
				/>

				<div className="mx-auto mt-10 max-w-5xl lg:mt-12">
					<div className="border border-border bg-card">
						<Table className="text-sm">
							<TableHeader>
								<TableRow className="border-b border-border bg-card hover:bg-card">
									<TableHead className="h-12 w-[48%] px-3 text-left text-xs font-semibold text-foreground sm:w-[54%] sm:px-6 sm:text-sm">
										Features
									</TableHead>
									<TableHead className="h-12 w-[25%] border-l border-border/60 px-2.5 text-center text-xs font-semibold whitespace-normal text-foreground sm:w-[23%] sm:px-6 sm:text-sm sm:whitespace-nowrap">
										{freePlanName}
									</TableHead>
									<TableHead className="h-12 w-[27%] border-l border-border/60 bg-surface-strong px-2.5 text-center text-xs font-semibold whitespace-normal text-primary sm:w-[23%] sm:px-6 sm:text-sm sm:whitespace-nowrap">
										{paidPlanName}
									</TableHead>
								</TableRow>
							</TableHeader>
							<TableBody>
								{groups.map((group) => (
									<Fragment key={group.id}>
										<TableRow className="border-b border-border bg-surface-strong/70 hover:bg-surface-strong/70">
											<TableHead
												colSpan={3}
												scope="colgroup"
												className="h-auto px-3 py-2.5 text-left font-mono text-[11px] font-semibold tracking-[0.12em] text-foreground uppercase sm:px-6"
											>
												{group.title}
											</TableHead>
										</TableRow>
										{group.rows.map((row) => (
											<TableRow
												key={row.id}
												className="border-b border-border/80 bg-card hover:bg-surface/40"
											>
												<TableCell className="px-3 py-3.5 text-xs font-medium whitespace-normal text-foreground sm:px-6 sm:py-4 sm:text-sm">
													{row.feature}
												</TableCell>
												<TableCell className="border-l border-border/60 px-2.5 py-3.5 text-center sm:px-6 sm:py-4">
													<ComparisonCellValue cell={row.free} />
												</TableCell>
												<TableCell className="border-l border-border/60 bg-surface px-2.5 py-3.5 text-center sm:px-6 sm:py-4">
													<ComparisonCellValue cell={row.paid} />
												</TableCell>
											</TableRow>
										))}
									</Fragment>
								))}
							</TableBody>
						</Table>
					</div>

					{footnote ? (
						<p className="mt-3 text-xs text-muted-foreground sm:text-sm">
							<span className="font-semibold text-highlight-strong">*</span>{" "}
							{footnote}
						</p>
					) : null}
				</div>
			</div>
		</section>
	);
}
