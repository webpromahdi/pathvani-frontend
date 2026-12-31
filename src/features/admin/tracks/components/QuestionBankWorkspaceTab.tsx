"use client";

import { useMutation } from "@tanstack/react-query";
import {
	ArrowLeftIcon,
	FileQuestionIcon,
	PlusIcon,
	SaveIcon,
	SearchIcon,
	SendIcon,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { adminClient } from "@/api/clients/admin.client";
import type {
	AdminCareerTrackDetail,
	AdminQuestionBankItem,
} from "@/api/contracts/admin";
import { getErrorMessage } from "@/api/errors";
import { ErrorState, LoadingState } from "@/components/shared/QueryState";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import AdminEmptyState from "@/features/admin/shared/components/AdminEmptyState";
import AdminPagination from "@/features/admin/shared/components/AdminPagination";
import AdminStatusBadge from "@/features/admin/shared/components/AdminStatusBadge";
import {
	useAdminQuestionBank,
	useAdminTrackPacks,
	useInvalidateAdmin,
} from "@/features/admin/shared/hooks/use-admin-queries";

const PAGE_SIZE = 8;

interface QuestionDraft {
	id: string | null;
	packId: string;
	externalCode: string;
	skillNodeId: string;
	difficulty: "beginner" | "intermediate" | "advanced";
	title: string;
	content: string;
	questionCategory: string;
	reviewStatus: "draft" | "reviewed" | "approved" | "archived";
}

export default function QuestionBankWorkspaceTab({
	trackDetail,
}: {
	trackDetail: AdminCareerTrackDetail;
}) {
	const invalidate = useInvalidateAdmin();
	const trackId = trackDetail.careerTrack.id;
	const skills = trackDetail.skillTree;

	const packsQuery = useAdminTrackPacks(trackId);
	const editableDraftPack = (packsQuery.data?.items ?? []).find(
		(p) => p.status === "draft" || p.status === "reviewed",
	);

	const [search, setSearch] = useState("");
	const [skillFilter, setSkillFilter] = useState("all");
	const [difficultyFilter, setDifficultyFilter] = useState("all");
	const [page, setPage] = useState(1);
	const [editing, setEditing] = useState<QuestionDraft | null>(null);

	const questionsQuery = useAdminQuestionBank({
		page,
		limit: PAGE_SIZE,
		careerTrackId: trackId,
		skillNodeId: skillFilter !== "all" ? skillFilter : undefined,
		difficulty:
			difficultyFilter !== "all"
				? (difficultyFilter as "beginner" | "intermediate" | "advanced")
				: undefined,
		search: search.trim() || undefined,
	});

	const saveMutation = useMutation({
		mutationFn: async (draft: QuestionDraft) => {
			if (draft.id) {
				return adminClient.updateQuestionBankItem(draft.packId, draft.id, {
					skillNodeId: draft.skillNodeId || null,
					difficulty: draft.difficulty,
					title: draft.title.trim(),
					content: draft.content.trim(),
					questionCategory: draft.questionCategory.trim() || "Conceptual",
					reviewStatus: draft.reviewStatus,
				});
			}
			return adminClient.createQuestionBankItem(draft.packId, {
				externalCode: draft.externalCode.trim().toUpperCase(),
				...(draft.skillNodeId ? { skillNodeId: draft.skillNodeId } : {}),
				difficulty: draft.difficulty,
				title: draft.title.trim(),
				content: draft.content.trim(),
				questionCategory: draft.questionCategory.trim() || "Conceptual",
				reviewStatus: draft.reviewStatus,
			});
		},
		onSuccess: () => {
			toast.success("Question saved to Role Knowledge Pack.");
			setEditing(null);
			invalidate.tracks();
		},
		onError: (err) => toast.error(getErrorMessage(err)),
	});

	const flagModerationMutation = useMutation({
		mutationFn: (item: AdminQuestionBankItem) =>
			adminClient.createContentModerationTicket({
				targetType: "role_knowledge_chunk",
				targetId: item.id,
				reason: `Flagged question ${item.externalCode} for editorial accuracy review.`,
				severity: "medium",
			}),
		onSuccess: () => {
			toast.success("Flagged question and sent to Reviews queue.");
			invalidate.reviews();
		},
		onError: (err) => toast.error(getErrorMessage(err)),
	});

	const openEditor = (item?: AdminQuestionBankItem) => {
		if (item) {
			setEditing({
				id: item.id,
				packId: item.packId,
				externalCode: item.externalCode,
				skillNodeId: item.skillNodeId ?? "",
				difficulty: item.difficulty,
				title: item.title,
				content: item.content,
				questionCategory: item.metadata.questionCategory ?? "Conceptual",
				reviewStatus: item.metadata.reviewStatus ?? "approved",
			});
			return;
		}
		if (!editableDraftPack) {
			toast.error(
				"Create a Draft Role Knowledge Pack version in the Knowledge Pack tab before adding new questions (approved packs are immutable).",
			);
			return;
		}
		setEditing({
			id: null,
			packId: editableDraftPack.id,
			externalCode: `Q-${Date.now().toString(36).toUpperCase().slice(-5)}`,
			skillNodeId: skills[0]?.id ?? "",
			difficulty: "intermediate",
			title: "",
			content: "",
			questionCategory: "Conceptual",
			reviewStatus: "draft",
		});
	};

	const questions = questionsQuery.data?.items ?? [];
	const totalQuestions = questionsQuery.data?.meta.total ?? 0;

	if (editing) {
		return (
			<section className="flex flex-col gap-6 border border-border bg-card p-6">
				<div className="flex flex-col gap-3 border-b border-border pb-4 sm:flex-row sm:items-center sm:justify-between">
					<div className="flex items-center gap-3">
						<Button
							type="button"
							variant="outline"
							size="sm"
							onClick={() => setEditing(null)}
						>
							<ArrowLeftIcon data-icon="inline-start" />
							Back to Question Bank
						</Button>
						<div>
							<h2 className="text-base font-bold text-foreground">
								{editing.id
									? `Edit Question · ${editing.externalCode}`
									: "New Question Bank Item"}
							</h2>
						</div>
					</div>
					<Button
						type="button"
						size="sm"
						disabled={
							editing.title.trim().length < 5 ||
							editing.content.trim().length < 20 ||
							saveMutation.isPending
						}
						onClick={() => saveMutation.mutate(editing)}
					>
						<SaveIcon data-icon="inline-start" />
						{saveMutation.isPending ? "Saving..." : "Save Question"}
					</Button>
				</div>

				<FieldGroup className="gap-4">
					<div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
						<Field className="gap-1.5">
							<FieldLabel htmlFor="qe-code">Code</FieldLabel>
							<Input
								id="qe-code"
								disabled={Boolean(editing.id)}
								value={editing.externalCode}
								onChange={(e) =>
									setEditing({
										...editing,
										externalCode: e.target.value.toUpperCase(),
									})
								}
							/>
						</Field>
						<Field className="gap-1.5">
							<FieldLabel htmlFor="qe-skill">Skill</FieldLabel>
							<Select
								value={editing.skillNodeId || "none"}
								onValueChange={(v) =>
									setEditing({
										...editing,
										skillNodeId: v === "none" ? "" : v,
									})
								}
							>
								<SelectTrigger id="qe-skill" className="h-9 w-full text-xs">
									<SelectValue />
								</SelectTrigger>
								<SelectContent position="popper">
									<SelectItem value="none">Unassigned</SelectItem>
									{skills.map((s) => (
										<SelectItem key={s.id} value={s.id}>
											{s.name}
										</SelectItem>
									))}
								</SelectContent>
							</Select>
						</Field>
						<Field className="gap-1.5">
							<FieldLabel htmlFor="qe-diff">Difficulty</FieldLabel>
							<Select
								value={editing.difficulty}
								onValueChange={(v) =>
									setEditing({
										...editing,
										difficulty: v as "beginner" | "intermediate" | "advanced",
									})
								}
							>
								<SelectTrigger id="qe-diff" className="h-9 w-full text-xs">
									<SelectValue />
								</SelectTrigger>
								<SelectContent position="popper">
									<SelectItem value="beginner">Beginner</SelectItem>
									<SelectItem value="intermediate">Intermediate</SelectItem>
									<SelectItem value="advanced">Advanced</SelectItem>
								</SelectContent>
							</Select>
						</Field>
						<Field className="gap-1.5">
							<FieldLabel htmlFor="qe-status">Review Status</FieldLabel>
							<Select
								value={editing.reviewStatus}
								onValueChange={(v) =>
									setEditing({
										...editing,
										reviewStatus: v as
											| "draft"
											| "reviewed"
											| "approved"
											| "archived",
									})
								}
							>
								<SelectTrigger id="qe-status" className="h-9 w-full text-xs">
									<SelectValue />
								</SelectTrigger>
								<SelectContent position="popper">
									<SelectItem value="draft">Draft</SelectItem>
									<SelectItem value="reviewed">Reviewed</SelectItem>
									<SelectItem value="approved">Approved</SelectItem>
									<SelectItem value="archived">Archived</SelectItem>
								</SelectContent>
							</Select>
						</Field>
					</div>

					<Field className="gap-1.5">
						<FieldLabel htmlFor="qe-title">Question Title / Prompt</FieldLabel>
						<Input
							id="qe-title"
							value={editing.title}
							onChange={(e) =>
								setEditing({ ...editing, title: e.target.value })
							}
							placeholder="Concise technical question prompt (min 5 chars)..."
						/>
					</Field>

					<Field className="gap-1.5">
						<FieldLabel htmlFor="qe-content">
							Full Question, Reference Answer &amp; Scoring Guidance
							(Server-only, min 20 chars)
						</FieldLabel>
						<Textarea
							id="qe-content"
							rows={8}
							value={editing.content}
							onChange={(e) =>
								setEditing({ ...editing, content: e.target.value })
							}
							className="text-xs"
						/>
					</Field>
				</FieldGroup>
			</section>
		);
	}

	return (
		<div className="flex flex-col gap-5">
			<div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
				<div className="relative w-full xl:max-w-sm">
					<SearchIcon
						className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
						aria-hidden="true"
					/>
					<Input
						value={search}
						onChange={(e) => {
							setSearch(e.target.value);
							setPage(1);
						}}
						placeholder="Search prompts or codes..."
						className="h-9 pl-9 text-xs"
					/>
				</div>

				<div className="flex flex-wrap items-center gap-2">
					<Select
						value={skillFilter}
						onValueChange={(v) => {
							setSkillFilter(v);
							setPage(1);
						}}
					>
						<SelectTrigger className="h-9 w-44 text-xs">
							<SelectValue placeholder="Skill" />
						</SelectTrigger>
						<SelectContent position="popper">
							<SelectItem value="all">All Skills</SelectItem>
							{skills.map((s) => (
								<SelectItem key={s.id} value={s.id}>
									{s.name}
								</SelectItem>
							))}
						</SelectContent>
					</Select>

					<Select
						value={difficultyFilter}
						onValueChange={(v) => {
							setDifficultyFilter(v);
							setPage(1);
						}}
					>
						<SelectTrigger className="h-9 w-36 text-xs">
							<SelectValue placeholder="Difficulty" />
						</SelectTrigger>
						<SelectContent position="popper">
							<SelectItem value="all">All Difficulties</SelectItem>
							<SelectItem value="beginner">Beginner</SelectItem>
							<SelectItem value="intermediate">Intermediate</SelectItem>
							<SelectItem value="advanced">Advanced</SelectItem>
						</SelectContent>
					</Select>

					<Button type="button" size="lg" onClick={() => openEditor()}>
						<PlusIcon data-icon="inline-start" />
						New Question
					</Button>
				</div>
			</div>

			{questionsQuery.isLoading ? (
				<LoadingState label="Loading Question Bank..." />
			) : questionsQuery.isError ? (
				<ErrorState
					title="Unable to load Question Bank"
					description={getErrorMessage(questionsQuery.error)}
					onRetry={() => void questionsQuery.refetch()}
				/>
			) : questions.length === 0 ? (
				<AdminEmptyState
					icon={FileQuestionIcon}
					title="No questions match filters"
					description="Clear filters or create a draft Role Knowledge Pack to author new questions."
				/>
			) : (
				<div className="border border-border bg-card">
					<Table>
						<TableHeader className="bg-surface/70">
							<TableRow>
								<TableHead className="px-4">Question</TableHead>
								<TableHead className="px-4">Pack Version</TableHead>
								<TableHead className="px-4">Difficulty</TableHead>
								<TableHead className="px-4">Status</TableHead>
								<TableHead className="px-4 text-right">Actions</TableHead>
							</TableRow>
						</TableHeader>
						<TableBody>
							{questions.map((item) => {
								const isImmutable =
									item.packStatus === "approved" ||
									item.packStatus === "archived";
								return (
									<TableRow key={item.id}>
										<TableCell className="max-w-md px-4 py-3 whitespace-normal">
											<p className="line-clamp-2 font-medium text-foreground">
												{item.title}
											</p>
											<div className="mt-1 flex items-center gap-2 text-[11px] text-muted-foreground">
												<span className="font-mono">{item.externalCode}</span>
												{item.skillCode ? (
													<>
														<span>·</span>
														<span>{item.skillCode}</span>
													</>
												) : null}
											</div>
										</TableCell>
										<TableCell className="px-4 py-3">
											<Badge variant="outline" className="font-mono">
												{item.packVersion}
											</Badge>
										</TableCell>
										<TableCell className="px-4 py-3 capitalize text-muted-foreground">
											{item.difficulty}
										</TableCell>
										<TableCell className="px-4 py-3">
											<AdminStatusBadge
												status={item.metadata.reviewStatus ?? item.packStatus}
											/>
										</TableCell>
										<TableCell className="px-4 py-3 text-right">
											<div className="flex justify-end gap-1.5">
												{!isImmutable ? (
													<Button
														type="button"
														variant="outline"
														size="xs"
														onClick={() => openEditor(item)}
													>
														Edit
													</Button>
												) : null}
												<Button
													type="button"
													variant="ghost"
													size="xs"
													disabled={flagModerationMutation.isPending}
													onClick={() => flagModerationMutation.mutate(item)}
												>
													<SendIcon data-icon="inline-start" />
													Flag
												</Button>
											</div>
										</TableCell>
									</TableRow>
								);
							})}
						</TableBody>
					</Table>
					<AdminPagination
						page={page}
						totalItems={totalQuestions}
						pageSize={PAGE_SIZE}
						onPageChange={setPage}
					/>
				</div>
			)}
		</div>
	);
}
