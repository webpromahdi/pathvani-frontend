"use client";

import {
	ArrowLeftIcon,
	FileQuestionIcon,
	PlusIcon,
	SaveIcon,
	SearchIcon,
	SendIcon,
	SparklesIcon,
} from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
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
import type {
	AdminCareerTrack,
	ContentReviewStatus,
	QuestionBankItem,
	QuestionDifficulty,
	QuestionType,
} from "@/features/admin/data/types";
import AdminEmptyState from "@/features/admin/shared/components/AdminEmptyState";
import AdminPagination from "@/features/admin/shared/components/AdminPagination";
import AdminStatusBadge from "@/features/admin/shared/components/AdminStatusBadge";
import { useAdminStore } from "@/features/admin/store/admin-store";

const PAGE_SIZE = 6;

export default function QuestionBankWorkspaceTab({
	track,
}: {
	track: AdminCareerTrack;
}) {
	const { questions, saveQuestion, updateQuestionStatus } = useAdminStore();

	const trackQuestions = useMemo(
		() => questions.filter((q) => q.trackId === track.id),
		[questions, track.id],
	);

	const [search, setSearch] = useState("");
	const [skillFilter, setSkillFilter] = useState("all");
	const [difficultyFilter, setDifficultyFilter] = useState("all");
	const [typeFilter, setTypeFilter] = useState("all");
	const [statusFilter, setStatusFilter] = useState("all");
	const [page, setPage] = useState(1);

	const [editingQuestion, setEditingQuestion] =
		useState<QuestionBankItem | null>(null);

	const filtered = useMemo(() => {
		const q = search.trim().toLowerCase();
		return trackQuestions.filter((item) => {
			if (skillFilter !== "all" && item.skillId !== skillFilter) return false;
			if (difficultyFilter !== "all" && item.difficulty !== difficultyFilter)
				return false;
			if (typeFilter !== "all" && item.questionType !== typeFilter)
				return false;
			if (statusFilter !== "all" && item.reviewStatus !== statusFilter)
				return false;
			if (
				q &&
				!item.prompt.toLowerCase().includes(q) &&
				!item.conceptTitle.toLowerCase().includes(q)
			) {
				return false;
			}
			return true;
		});
	}, [
		difficultyFilter,
		search,
		skillFilter,
		statusFilter,
		trackQuestions,
		typeFilter,
	]);

	const paged = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

	const openNewQuestion = (aiDraft: boolean) => {
		const defaultSkill = track.skills[0];
		const defaultChapter = defaultSkill?.chapters[0];
		const defaultConcept = defaultChapter?.concepts[0];
		setEditingQuestion({
			id: `q-${track.slug.slice(0, 2)}-${Date.now().toString().slice(-4)}`,
			trackId: track.id,
			skillId: defaultSkill?.id ?? "sk-default",
			skillName: defaultSkill?.title ?? "Core Skill",
			chapterTitle: defaultChapter?.title ?? "Core Chapter",
			conceptTitle: defaultConcept?.title ?? "Core Concept",
			prompt: aiDraft
				? `[AI Grounded Draft] Explain a realistic production failure mode in ${defaultConcept?.title ?? track.name} and how to verify the fix.`
				: "",
			difficulty: "intermediate",
			questionType: "scenario",
			reviewStatus: "draft",
			aiGenerated: aiDraft,
			referenceAnswer: aiDraft
				? "Grounded in active Role Knowledge Pack: identify root cause, trade-offs, and deterministic verification steps."
				: "",
			hints: aiDraft
				? ["Trace the execution boundary before proposing a fix."]
				: [""],
			requiredConcepts: aiDraft
				? ["Root-cause isolation", "Verification invariant"]
				: [],
			followUpQuestions: aiDraft
				? ["What trade-off would change under 10x traffic?"]
				: [],
			scoringCriteria:
				"Award Level 3+ only when candidate explains mechanism and verification steps.",
			sourceReference:
				track.knowledgePack.sources[0]?.title ?? track.knowledgePack.name,
			contentVersion: track.knowledgePack.activeVersion,
			updatedAt: "2026-12-30",
		});
	};

	// Full-Width Question Editor Workspace (replaces overcrowded dialogs!)
	if (editingQuestion) {
		return (
			<section className="flex flex-col gap-6 border border-border bg-card p-6">
				<div className="flex flex-col gap-3 border-b border-border pb-4 sm:flex-row sm:items-center sm:justify-between">
					<div className="flex items-center gap-3">
						<Button
							type="button"
							variant="outline"
							size="sm"
							onClick={() => setEditingQuestion(null)}
						>
							<ArrowLeftIcon data-icon="inline-start" />
							Back to Question Bank
						</Button>
						<div>
							<div className="flex items-center gap-2">
								<h2 className="text-base font-bold text-foreground">
									Question Editor · {editingQuestion.id}
								</h2>
								<AdminStatusBadge status={editingQuestion.reviewStatus} />
								{editingQuestion.aiGenerated ? (
									<Badge variant="secondary">
										<SparklesIcon className="size-3" />
										AI Draft
									</Badge>
								) : null}
							</div>
							<p className="text-xs text-muted-foreground">
								Pack {track.knowledgePack.activeVersion} ·{" "}
								{editingQuestion.skillName}
							</p>
						</div>
					</div>

					<div className="flex flex-wrap items-center gap-2">
						{editingQuestion.aiGenerated ? (
							<Button
								type="button"
								variant="secondary"
								size="sm"
								disabled={!editingQuestion.prompt.trim()}
								onClick={() => {
									saveQuestion(editingQuestion, true);
									toast.success(
										"AI-drafted question saved and sent to the Reviews inbox for approval.",
									);
									setEditingQuestion(null);
								}}
							>
								<SendIcon data-icon="inline-start" />
								Send to Reviews
							</Button>
						) : null}
						<Button
							type="button"
							size="sm"
							disabled={
								!editingQuestion.prompt.trim() ||
								!editingQuestion.referenceAnswer.trim()
							}
							onClick={() => {
								saveQuestion(editingQuestion, false);
								toast.success(`Saved question ${editingQuestion.id}.`);
								setEditingQuestion(null);
							}}
						>
							<SaveIcon data-icon="inline-start" />
							Save Question
						</Button>
					</div>
				</div>

				<div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
					<div className="flex flex-col gap-4 lg:col-span-7">
						<FieldGroup className="gap-4">
							<div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
								<Field className="gap-1.5">
									<FieldLabel htmlFor="qe-skill">Skill</FieldLabel>
									<Select
										value={editingQuestion.skillId}
										onValueChange={(id) => {
											const sk = track.skills.find((s) => s.id === id);
											setEditingQuestion({
												...editingQuestion,
												skillId: id,
												skillName: sk?.title ?? editingQuestion.skillName,
											});
										}}
									>
										<SelectTrigger id="qe-skill" className="h-9 w-full text-xs">
											<SelectValue />
										</SelectTrigger>
										<SelectContent position="popper">
											{track.skills.map((s) => (
												<SelectItem key={s.id} value={s.id}>
													{s.title}
												</SelectItem>
											))}
										</SelectContent>
									</Select>
								</Field>

								<Field className="gap-1.5">
									<FieldLabel htmlFor="qe-diff">Difficulty</FieldLabel>
									<Select
										value={editingQuestion.difficulty}
										onValueChange={(v) =>
											setEditingQuestion({
												...editingQuestion,
												difficulty: v as QuestionDifficulty,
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
									<FieldLabel htmlFor="qe-type">Question Type</FieldLabel>
									<Select
										value={editingQuestion.questionType}
										onValueChange={(v) =>
											setEditingQuestion({
												...editingQuestion,
												questionType: v as QuestionType,
											})
										}
									>
										<SelectTrigger id="qe-type" className="h-9 w-full text-xs">
											<SelectValue />
										</SelectTrigger>
										<SelectContent position="popper">
											<SelectItem value="definition">Definition</SelectItem>
											<SelectItem value="comparison">Comparison</SelectItem>
											<SelectItem value="conceptual">Conceptual</SelectItem>
											<SelectItem value="reasoning">Reasoning</SelectItem>
											<SelectItem value="code_analysis">
												Code Analysis
											</SelectItem>
											<SelectItem value="debugging">Debugging</SelectItem>
											<SelectItem value="scenario">Scenario</SelectItem>
											<SelectItem value="practical">Practical</SelectItem>
										</SelectContent>
									</Select>
								</Field>
							</div>

							<Field className="gap-1.5">
								<FieldLabel htmlFor="qe-prompt">Candidate Prompt</FieldLabel>
								<Textarea
									id="qe-prompt"
									rows={4}
									value={editingQuestion.prompt}
									onChange={(e) =>
										setEditingQuestion({
											...editingQuestion,
											prompt: e.target.value,
										})
									}
									placeholder="Write the candidate-facing technical prompt..."
									className="text-xs"
								/>
							</Field>

							<Field className="gap-1.5">
								<FieldLabel htmlFor="qe-ref">
									Approved Reference Answer (Server-only, never exposed to
									learners)
								</FieldLabel>
								<Textarea
									id="qe-ref"
									rows={4}
									value={editingQuestion.referenceAnswer}
									onChange={(e) =>
										setEditingQuestion({
											...editingQuestion,
											referenceAnswer: e.target.value,
										})
									}
									placeholder="Provide the canonical technical explanation..."
									className="text-xs"
								/>
							</Field>

							<Field className="gap-1.5">
								<FieldLabel htmlFor="qe-criteria">Scoring Criteria</FieldLabel>
								<Textarea
									id="qe-criteria"
									rows={2}
									value={editingQuestion.scoringCriteria}
									onChange={(e) =>
										setEditingQuestion({
											...editingQuestion,
											scoringCriteria: e.target.value,
										})
									}
									className="text-xs"
								/>
							</Field>
						</FieldGroup>
					</div>

					<div className="flex flex-col gap-4 border-t border-border pt-4 lg:col-span-5 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-6">
						<Field className="gap-1.5">
							<FieldLabel htmlFor="qe-status">Lifecycle State</FieldLabel>
							<Select
								value={editingQuestion.reviewStatus}
								onValueChange={(v) =>
									setEditingQuestion({
										...editingQuestion,
										reviewStatus: v as ContentReviewStatus,
									})
								}
							>
								<SelectTrigger id="qe-status" className="h-9 w-full text-xs">
									<SelectValue />
								</SelectTrigger>
								<SelectContent position="popper">
									<SelectItem value="draft">Draft</SelectItem>
									<SelectItem value="in_review">In Review</SelectItem>
									<SelectItem value="approved">Approved</SelectItem>
									<SelectItem value="published">Published</SelectItem>
									<SelectItem value="archived">Archived</SelectItem>
								</SelectContent>
							</Select>
						</Field>

						<Field className="gap-1.5">
							<FieldLabel htmlFor="qe-concepts">
								Required Concepts (comma-separated)
							</FieldLabel>
							<Input
								id="qe-concepts"
								value={editingQuestion.requiredConcepts.join(", ")}
								onChange={(e) =>
									setEditingQuestion({
										...editingQuestion,
										requiredConcepts: e.target.value
											.split(",")
											.map((s) => s.trim())
											.filter(Boolean),
									})
								}
								className="text-xs"
							/>
						</Field>

						<Field className="gap-1.5">
							<FieldLabel htmlFor="qe-hints">
								Progressive Hints (one per line)
							</FieldLabel>
							<Textarea
								id="qe-hints"
								rows={3}
								value={editingQuestion.hints.join("\n")}
								onChange={(e) =>
									setEditingQuestion({
										...editingQuestion,
										hints: e.target.value.split("\n"),
									})
								}
								className="text-xs"
							/>
						</Field>

						<Field className="gap-1.5">
							<FieldLabel htmlFor="qe-followups">
								Follow-Up Questions (one per line)
							</FieldLabel>
							<Textarea
								id="qe-followups"
								rows={3}
								value={editingQuestion.followUpQuestions.join("\n")}
								onChange={(e) =>
									setEditingQuestion({
										...editingQuestion,
										followUpQuestions: e.target.value.split("\n"),
									})
								}
								className="text-xs"
							/>
						</Field>

						<Field className="gap-1.5">
							<FieldLabel htmlFor="qe-source">Source Reference</FieldLabel>
							<Input
								id="qe-source"
								value={editingQuestion.sourceReference}
								onChange={(e) =>
									setEditingQuestion({
										...editingQuestion,
										sourceReference: e.target.value,
									})
								}
								className="text-xs"
							/>
						</Field>
					</div>
				</div>
			</section>
		);
	}

	return (
		<div className="flex flex-col gap-5">
			{/* Controls */}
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
						placeholder="Search prompts or concepts..."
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
							{track.skills.map((s) => (
								<SelectItem key={s.id} value={s.id}>
									{s.title}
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

					<Select
						value={typeFilter}
						onValueChange={(v) => {
							setTypeFilter(v);
							setPage(1);
						}}
					>
						<SelectTrigger className="h-9 w-36 text-xs">
							<SelectValue placeholder="Type" />
						</SelectTrigger>
						<SelectContent position="popper">
							<SelectItem value="all">All Types</SelectItem>
							<SelectItem value="conceptual">Conceptual</SelectItem>
							<SelectItem value="comparison">Comparison</SelectItem>
							<SelectItem value="reasoning">Reasoning</SelectItem>
							<SelectItem value="debugging">Debugging</SelectItem>
							<SelectItem value="scenario">Scenario</SelectItem>
						</SelectContent>
					</Select>

					<Select
						value={statusFilter}
						onValueChange={(v) => {
							setStatusFilter(v);
							setPage(1);
						}}
					>
						<SelectTrigger className="h-9 w-36 text-xs">
							<SelectValue placeholder="Status" />
						</SelectTrigger>
						<SelectContent position="popper">
							<SelectItem value="all">All Statuses</SelectItem>
							<SelectItem value="draft">Draft</SelectItem>
							<SelectItem value="in_review">In Review</SelectItem>
							<SelectItem value="approved">Approved</SelectItem>
							<SelectItem value="published">Published</SelectItem>
							<SelectItem value="archived">Archived</SelectItem>
						</SelectContent>
					</Select>

					<Button
						type="button"
						variant="outline"
						size="lg"
						onClick={() => openNewQuestion(true)}
					>
						<SparklesIcon data-icon="inline-start" />
						AI Draft
					</Button>
					<Button
						type="button"
						size="lg"
						onClick={() => openNewQuestion(false)}
					>
						<PlusIcon data-icon="inline-start" />
						New Question
					</Button>
				</div>
			</div>

			{filtered.length === 0 ? (
				<AdminEmptyState
					icon={FileQuestionIcon}
					title="No questions match filters"
					description="Clear filters or author a new question grounded in the Role Knowledge Pack."
				/>
			) : (
				<div className="border border-border bg-card">
					<Table>
						<TableHeader className="bg-surface/70">
							<TableRow>
								<TableHead className="px-4">Question</TableHead>
								<TableHead className="px-4">Skill</TableHead>
								<TableHead className="px-4">Difficulty &amp; Type</TableHead>
								<TableHead className="px-4">Review Status</TableHead>
								<TableHead className="px-4 text-right">Actions</TableHead>
							</TableRow>
						</TableHeader>
						<TableBody>
							{paged.map((item) => (
								<TableRow
									key={item.id}
									className="cursor-pointer"
									onClick={() => setEditingQuestion(item)}
								>
									<TableCell className="max-w-md px-4 py-3 whitespace-normal">
										<p className="line-clamp-2 font-medium text-foreground">
											{item.prompt}
										</p>
										<div className="mt-1 flex items-center gap-2 text-[11px] text-muted-foreground">
											<span className="font-mono">{item.id}</span>
											<span>·</span>
											<span>{item.conceptTitle}</span>
											{item.aiGenerated ? (
												<Badge
													variant="secondary"
													className="h-4 px-1.5 text-[10px]"
												>
													AI
												</Badge>
											) : null}
										</div>
									</TableCell>
									<TableCell className="px-4 py-3 text-foreground">
										{item.skillName}
									</TableCell>
									<TableCell className="px-4 py-3 capitalize text-muted-foreground">
										{item.difficulty} · {item.questionType.replace(/_/g, " ")}
									</TableCell>
									<TableCell className="px-4 py-3">
										<AdminStatusBadge status={item.reviewStatus} />
									</TableCell>
									<TableCell
										className="px-4 py-3 text-right"
										onClick={(e) => e.stopPropagation()}
									>
										<div className="flex justify-end gap-1.5">
											<Button
												type="button"
												variant="outline"
												size="xs"
												onClick={() => setEditingQuestion(item)}
											>
												Edit
											</Button>
											{item.reviewStatus === "approved" ? (
												<Button
													type="button"
													size="xs"
													onClick={() => {
														updateQuestionStatus(item.id, "published");
														toast.success(`Published ${item.id}.`);
													}}
												>
													Publish
												</Button>
											) : null}
										</div>
									</TableCell>
								</TableRow>
							))}
						</TableBody>
					</Table>
					<AdminPagination
						page={page}
						totalItems={filtered.length}
						pageSize={PAGE_SIZE}
						onPageChange={setPage}
					/>
				</div>
			)}
		</div>
	);
}
