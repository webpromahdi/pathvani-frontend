"use client";

import {
	getFirstName,
	type PeerTurnStatus,
} from "@/api/contracts/learner/interview";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

export interface TurnScheduleRow {
	id: string;
	turnNumber: number;
	interviewerUserId: string;
	candidateUserId: string;
	status: PeerTurnStatus;
	isFinalTurn?: boolean;
}

interface TurnScheduleTableProps {
	turns: TurnScheduleRow[];
	currentTurnId?: string | null;
	currentUserId: string;
	nameByUserId: Readonly<Record<string, string>>;
	showStatusColumn?: boolean;
	compact?: boolean;
}

const TURN_STATUS_LABELS: Record<PeerTurnStatus, string> = {
	upcoming: "Upcoming",
	active: "In progress",
	paused_reconnect: "Paused · Reconnecting",
	completed: "Completed",
	cancelled_departure: "Cancelled",
};

function formatScheduleName(
	userId: string,
	currentUserId: string,
	nameByUserId: Readonly<Record<string, string>>,
): string {
	const firstName = getFirstName(nameByUserId[userId]);
	if (userId === currentUserId) {
		return nameByUserId[userId] ? `${firstName} (You)` : "You";
	}
	return firstName;
}

/**
 * Reusable turn schedule table used inline in the Pre-Interview Lobby (02b)
 * and inside the slide-over Sheet during a live shared interview call (05).
 */
export default function TurnScheduleTable({
	turns,
	currentTurnId = null,
	currentUserId,
	nameByUserId,
	showStatusColumn = true,
	compact = false,
}: TurnScheduleTableProps) {
	if (turns.length === 0) {
		return (
			<div className="border border-dashed bg-surface px-4 py-6 text-center text-sm text-muted-foreground">
				No turns scheduled yet.
			</div>
		);
	}

	return (
		<div className="w-full overflow-x-auto">
			<table className="w-full border-collapse text-left">
				<thead>
					<tr className="border-b text-xs font-medium text-muted-foreground">
						<th
							className={cn(
								"py-2.5 pr-3 font-medium",
								compact ? "w-14 pl-3" : "w-20 pl-4",
							)}
						>
							Turn
						</th>
						<th className="py-2.5 pr-3 font-medium">Interviewer</th>
						<th className="py-2.5 pr-3 font-medium">Candidate</th>
						{showStatusColumn ? (
							<th
								className={cn(
									"py-2.5 text-right font-medium",
									compact ? "pr-3" : "pr-4",
								)}
							>
								Status
							</th>
						) : null}
					</tr>
				</thead>
				<tbody>
					{turns.map((turn) => {
						const involvesMe =
							turn.interviewerUserId === currentUserId ||
							turn.candidateUserId === currentUserId;
						const isCurrent = currentTurnId === turn.id;
						const isFinal = Boolean(turn.isFinalTurn);

						return (
							<tr
								key={turn.id}
								className={cn(
									"border-b transition-colors last:border-b-0",
									isCurrent
										? "bg-secondary ring-1 ring-inset ring-primary/30"
										: involvesMe
											? "bg-secondary/65"
											: "bg-card",
								)}
							>
								<td
									className={cn(
										"py-3.5 pr-3 font-semibold tabular-nums text-foreground",
										compact ? "pl-3 text-sm" : "pl-4 text-sm",
									)}
								>
									<div className="flex items-center gap-2">
										<span>{turn.turnNumber}</span>
										{isCurrent ? (
											<span
												className="inline-block size-1.5 bg-primary"
												aria-hidden="true"
											/>
										) : null}
									</div>
								</td>
								<td
									className={cn(
										"py-3.5 pr-3 text-sm text-foreground",
										turn.interviewerUserId === currentUserId && "font-medium",
									)}
								>
									{formatScheduleName(
										turn.interviewerUserId,
										currentUserId,
										nameByUserId,
									)}
								</td>
								<td
									className={cn(
										"py-3.5 pr-3 text-sm text-foreground",
										turn.candidateUserId === currentUserId && "font-medium",
									)}
								>
									{formatScheduleName(
										turn.candidateUserId,
										currentUserId,
										nameByUserId,
									)}
								</td>
								{showStatusColumn ? (
									<td
										className={cn(
											"py-3.5 text-right",
											compact ? "pr-3" : "pr-4",
										)}
									>
										<div className="inline-flex flex-wrap items-center justify-end gap-1.5">
											{isCurrent ? (
												<Badge variant="default">Current</Badge>
											) : turn.status === "completed" ? (
												<Badge
													variant="outline"
													className="border-success/30 bg-success/10 text-success"
												>
													Completed
												</Badge>
											) : turn.status === "paused_reconnect" ? (
												<Badge
													variant="outline"
													className="border-warning/30 bg-warning/10 text-warning"
												>
													Paused
												</Badge>
											) : (
												<span className="text-xs text-muted-foreground">
													{TURN_STATUS_LABELS[turn.status]}
												</span>
											)}
											{isFinal ? (
												<Badge
													variant="outline"
													className="border-primary/25 text-primary"
												>
													Final turn
												</Badge>
											) : null}
										</div>
									</td>
								) : null}
							</tr>
						);
					})}
				</tbody>
			</table>
		</div>
	);
}
