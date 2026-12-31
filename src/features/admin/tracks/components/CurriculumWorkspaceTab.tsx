"use client";

import { useMutation } from "@tanstack/react-query";
import {
	BookOpenIcon,
	ChevronDownIcon,
	ChevronRightIcon,
	FlagIcon,
	FolderIcon,
	LayersIcon,
	PlusIcon,
	SaveIcon,
	SparklesIcon,
	Trash2Icon,
} from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { adminClient } from "@/api/clients/admin.client";
import type {
	AdminCareerTrackDetail,
	AdminSkillTreeNode,
} from "@/api/contracts/admin";
import { getErrorMessage } from "@/api/errors";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
	useAdminMissions,
	useAdminTrackChapters,
	useInvalidateAdmin,
} from "@/features/admin/shared/hooks/use-admin-queries";
import { cn } from "@/lib/utils";

function makeSlug(prefix: string): string {
	return `${prefix}-${Date.now().toString(36)}`;
}

function findNode(
	tree: AdminSkillTreeNode[],
	nodeId: string,
): AdminSkillTreeNode | null {
	for (const node of tree) {
		if (node.id === nodeId) return node;
		const child = findNode(node.children ?? [], nodeId);
		if (child) return child;
	}
	return null;
}

export default function CurriculumWorkspaceTab({
	trackDetail,
}: {
	trackDetail: AdminCareerTrackDetail;
}) {
	const invalidate = useInvalidateAdmin();
	const trackId = trackDetail.careerTrack.id;
	const skills = trackDetail.skillTree;

	const chaptersQuery = useAdminTrackChapters(trackId);
	const missionsQuery = useAdminMissions({
		careerTrackId: trackId,
		limit: 100,
	});

	const [expandedIds, setExpandedIds] = useState<Set<string>>(() => {
		const ids = new Set<string>();
		for (const s of skills) {
			ids.add(s.id);
			for (const c of s.children ?? []) {
				ids.add(c.id);
			}
		}
		return ids;
	});

	const [selectedNodeId, setSelectedNodeId] = useState<string | null>(
		skills[0]?.id ?? null,
	);

	const selectedNode = useMemo(
		() => (selectedNodeId ? findNode(skills, selectedNodeId) : null),
		[selectedNodeId, skills],
	);

	const [nameDraft, setNameDraft] = useState(selectedNode?.name ?? "");
	const [descDraft, setDescDraft] = useState(selectedNode?.description ?? "");
	const [weightDraft, setWeightDraft] = useState(
		String(selectedNode?.weight ?? 20),
	);
	const [checkpointRequired, setCheckpointRequired] = useState(
		selectedNode?.isCheckpointRequired ?? false,
	);
	const [checkpointPassScore, setCheckpointPassScore] = useState("70");
	const [checkpointMinutes, setCheckpointMinutes] = useState("10");

	const selectNode = (node: AdminSkillTreeNode) => {
		setSelectedNodeId(node.id);
		setNameDraft(node.name);
		setDescDraft(node.description ?? "");
		setWeightDraft(String(node.weight ?? 20));
		setCheckpointRequired(node.isCheckpointRequired);
		if (node.nodeType === "topic") {
			const chapterInfo = chaptersQuery.data?.chapters.find(
				(c) => c.topicNodeId === node.id,
			);
			const firstCheckpoint = chapterInfo?.checkpointMissions[0];
			setCheckpointPassScore(String(firstCheckpoint?.passThreshold ?? 70));
			setCheckpointMinutes(String(firstCheckpoint?.estimatedMinutes ?? 10));
		}
	};

	const toggleExpand = (id: string) => {
		setExpandedIds((prev) => {
			const next = new Set(prev);
			if (next.has(id)) next.delete(id);
			else next.add(id);
			return next;
		});
	};

	const createNodeMutation = useMutation({
		mutationFn: (body: {
			nodeType: "skill" | "topic" | "concept";
			parentId?: string | null;
			name: string;
		}) =>
			adminClient.createSkillNode(trackId, {
				nodeType: body.nodeType,
				parentId: body.parentId ?? null,
				slug: makeSlug(body.nodeType),
				name: body.name,
				description: `Defined ${body.nodeType} scope.`,
				isCheckpointRequired: body.nodeType === "topic",
				weight: body.nodeType === "skill" ? 10 : 0,
			}),
		onSuccess: () => {
			toast.success("Curriculum node added.");
			invalidate.tracks();
		},
		onError: (err) => toast.error(getErrorMessage(err)),
	});

	const saveNodeMutation = useMutation({
		mutationFn: async () => {
			if (!selectedNode) return;
			await adminClient.updateSkillNode(trackId, selectedNode.id, {
				name: nameDraft.trim(),
				description: descDraft.trim() || null,
				...(selectedNode.nodeType === "skill"
					? { weight: Math.max(0, Math.min(100, Number(weightDraft) || 0)) }
					: {}),
				...(selectedNode.nodeType === "topic"
					? { isCheckpointRequired: checkpointRequired }
					: {}),
			});
			if (selectedNode.nodeType === "topic") {
				await adminClient.updateChapterCheckpoint(trackId, selectedNode.id, {
					isCheckpointRequired: checkpointRequired,
					passThreshold: Math.max(
						40,
						Math.min(100, Number(checkpointPassScore) || 70),
					),
					estimatedMinutes: Math.max(
						3,
						Math.min(60, Number(checkpointMinutes) || 10),
					),
				});
			}
		},
		onSuccess: () => {
			toast.success("Curriculum changes saved.");
			invalidate.tracks();
		},
		onError: (err) => toast.error(getErrorMessage(err)),
	});

	const deleteNodeMutation = useMutation({
		mutationFn: (nodeId: string) =>
			adminClient.deleteSkillNode(trackId, nodeId),
		onSuccess: () => {
			toast.success("Deleted unused curriculum node.");
			setSelectedNodeId(null);
			invalidate.tracks();
		},
		onError: (err) => toast.error(getErrorMessage(err)),
	});

	const generateMissionMutation = useMutation({
		mutationFn: (params: {
			conceptNodeId?: string;
			chapterNodeId?: string;
			missionType: "standard" | "chapter_checkpoint";
		}) =>
			adminClient.generateAdminMission({
				careerTrackId: trackId,
				...params,
				difficulty: "intermediate",
				approveImmediately: false,
			}),
		onSuccess: () => {
			toast.success("AI Quest Mission generated and queued for review.");
			invalidate.tracks();
		},
		onError: (err) => toast.error(getErrorMessage(err)),
	});

	const nodeMissions = useMemo(() => {
		if (!selectedNode) return [];
		return (missionsQuery.data?.items ?? []).filter(
			(m) =>
				m.conceptNodeId === selectedNode.id ||
				m.chapterNodeId === selectedNode.id ||
				m.skillNodeId === selectedNode.id,
		);
	}, [missionsQuery.data?.items, selectedNode]);

	return (
		<div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
			{/* Left: Expandable Curriculum Hierarchy */}
			<section className="border border-border bg-card lg:col-span-5">
				<div className="flex items-center justify-between border-b border-border px-4 py-3">
					<h2 className="text-sm font-bold text-foreground">
						Skill &amp; Chapter Hierarchy
					</h2>
					<Button
						type="button"
						variant="outline"
						size="xs"
						disabled={createNodeMutation.isPending}
						onClick={() =>
							createNodeMutation.mutate({
								nodeType: "skill",
								name: "New Technical Skill",
							})
						}
					>
						<PlusIcon data-icon="inline-start" />
						Add Skill
					</Button>
				</div>
				<div className="divide-y divide-border p-2">
					{skills.length === 0 ? (
						<p className="p-4 text-xs text-muted-foreground">
							No skill nodes defined yet. Add a root skill or import a Role
							Knowledge Pack.
						</p>
					) : (
						skills.map((skill) => {
							const skillExpanded = expandedIds.has(skill.id);
							const isSkillSelected = selectedNodeId === skill.id;
							return (
								<div key={skill.id} className="py-1">
									<div
										className={cn(
											"flex items-center gap-1.5 px-2 py-2 text-xs transition-colors",
											isSkillSelected
												? "bg-sidebar-accent font-semibold text-sidebar-accent-foreground"
												: "hover:bg-surface",
										)}
									>
										<button
											type="button"
											onClick={() => toggleExpand(skill.id)}
											aria-label={`Toggle ${skill.name}`}
											className="p-0.5 text-muted-foreground hover:text-foreground"
										>
											{skillExpanded ? (
												<ChevronDownIcon className="size-3.5" />
											) : (
												<ChevronRightIcon className="size-3.5" />
											)}
										</button>
										<button
											type="button"
											onClick={() => selectNode(skill)}
											className="flex min-w-0 flex-1 cursor-pointer items-center gap-2 text-left"
										>
											<LayersIcon className="size-3.5 shrink-0 text-primary" />
											<span className="truncate">{skill.name}</span>
										</button>
										<Badge variant="outline" className="font-mono text-[10px]">
											{Number(skill.weight)}%
										</Badge>
									</div>

									{skillExpanded ? (
										<div className="ml-5 flex flex-col gap-0.5 border-l border-border pl-2">
											{(skill.children ?? []).map((chapter) => {
												const chapExpanded = expandedIds.has(chapter.id);
												const isChapSelected = selectedNodeId === chapter.id;
												return (
													<div key={chapter.id}>
														<div
															className={cn(
																"flex items-center gap-1.5 px-2 py-1.5 text-xs transition-colors",
																isChapSelected
																	? "bg-sidebar-accent font-semibold text-sidebar-accent-foreground"
																	: "hover:bg-surface",
															)}
														>
															<button
																type="button"
																onClick={() => toggleExpand(chapter.id)}
																aria-label={`Toggle ${chapter.name}`}
																className="p-0.5 text-muted-foreground"
															>
																{chapExpanded ? (
																	<ChevronDownIcon className="size-3" />
																) : (
																	<ChevronRightIcon className="size-3" />
																)}
															</button>
															<button
																type="button"
																onClick={() => selectNode(chapter)}
																className="flex min-w-0 flex-1 cursor-pointer items-center gap-1.5 text-left"
															>
																<FolderIcon className="size-3.5 shrink-0 text-muted-foreground" />
																<span className="truncate">{chapter.name}</span>
															</button>
															{chapter.isCheckpointRequired ? (
																<FlagIcon
																	className="size-3 shrink-0 text-highlight-strong"
																	aria-label="Required Checkpoint"
																/>
															) : null}
														</div>

														{chapExpanded ? (
															<div className="ml-4 flex flex-col gap-0.5 border-l border-border pl-2">
																{(chapter.children ?? []).map((concept) => {
																	const isConSelected =
																		selectedNodeId === concept.id;
																	return (
																		<button
																			key={concept.id}
																			type="button"
																			onClick={() => selectNode(concept)}
																			className={cn(
																				"flex w-full cursor-pointer items-center justify-between gap-2 px-2 py-1.5 text-left text-xs transition-colors",
																				isConSelected
																					? "bg-sidebar-accent font-semibold text-sidebar-accent-foreground"
																					: "text-muted-foreground hover:bg-surface hover:text-foreground",
																			)}
																		>
																			<span className="flex min-w-0 items-center gap-1.5">
																				<BookOpenIcon className="size-3 shrink-0" />
																				<span className="truncate">
																					{concept.name}
																				</span>
																			</span>
																		</button>
																	);
																})}
																<button
																	type="button"
																	onClick={() =>
																		createNodeMutation.mutate({
																			nodeType: "concept",
																			parentId: chapter.id,
																			name: "New Concept",
																		})
																	}
																	className="mt-0.5 flex cursor-pointer items-center gap-1 px-2 py-1 text-[11px] font-medium text-muted-foreground hover:text-primary"
																>
																	<PlusIcon className="size-3" />
																	Add concept
																</button>
															</div>
														) : null}
													</div>
												);
											})}
											<button
												type="button"
												onClick={() =>
													createNodeMutation.mutate({
														nodeType: "topic",
														parentId: skill.id,
														name: "New Topic Chapter",
													})
												}
												className="mt-1 flex cursor-pointer items-center gap-1 px-2 py-1 text-[11px] font-medium text-primary hover:underline"
											>
												<PlusIcon className="size-3" />
												Add chapter to {skill.name}
											</button>
										</div>
									) : null}
								</div>
							);
						})
					)}
				</div>
			</section>

			{/* Right: Selected Node Editor */}
			<section className="border border-border bg-card p-6 lg:col-span-7">
				{!selectedNode ? (
					<p className="text-xs text-muted-foreground">
						Select a skill, chapter, or concept from the hierarchy to edit its
						structure, checkpoints, and Quest Missions.
					</p>
				) : (
					<form
						onSubmit={(e) => {
							e.preventDefault();
							if (!nameDraft.trim()) return;
							saveNodeMutation.mutate();
						}}
						className="flex flex-col gap-5"
					>
						<div className="flex items-center justify-between border-b border-border pb-3">
							<div>
								<p className="font-mono text-[11px] text-muted-foreground uppercase">
									Editing {selectedNode.nodeType}
								</p>
								<h3 className="mt-0.5 text-base font-bold text-foreground">
									{nameDraft || "Untitled node"}
								</h3>
							</div>
							<Badge variant="secondary" className="capitalize">
								{selectedNode.nodeType}
							</Badge>
						</div>

						<FieldGroup className="gap-4">
							<Field className="gap-1.5">
								<FieldLabel htmlFor="curr-title">Title</FieldLabel>
								<Input
									id="curr-title"
									value={nameDraft}
									onChange={(e) => setNameDraft(e.target.value)}
								/>
							</Field>

							<Field className="gap-1.5">
								<FieldLabel htmlFor="curr-desc">
									Description &amp; Scope
								</FieldLabel>
								<Textarea
									id="curr-desc"
									rows={3}
									value={descDraft}
									onChange={(e) => setDescDraft(e.target.value)}
									className="text-xs"
								/>
							</Field>

							{selectedNode.nodeType === "skill" ? (
								<Field className="max-w-xs gap-1.5">
									<FieldLabel htmlFor="curr-weight">
										Mastery Weight (%)
									</FieldLabel>
									<Input
										id="curr-weight"
										type="number"
										min={0}
										max={100}
										value={weightDraft}
										onChange={(e) => setWeightDraft(e.target.value)}
									/>
								</Field>
							) : null}

							{selectedNode.nodeType === "topic" ? (
								<div className="flex flex-col gap-4 border border-border bg-surface/50 p-4">
									<p className="font-mono text-[11px] font-semibold tracking-[0.08em] text-muted-foreground uppercase">
										Chapter Checkpoint Configuration
									</p>
									<div className="flex items-center gap-2 text-xs text-foreground">
										<Checkbox
											id="curr-checkpoint-required"
											checked={checkpointRequired}
											onCheckedChange={(checked) =>
												setCheckpointRequired(checked === true)
											}
										/>
										<label
											htmlFor="curr-checkpoint-required"
											className="cursor-pointer"
										>
											Required for Professional Mock Interview unlock gate
										</label>
									</div>
									<div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
										<Field className="gap-1.5">
											<FieldLabel htmlFor="cp-pass">
												Passing Score (%)
											</FieldLabel>
											<Input
												id="cp-pass"
												type="number"
												min={40}
												max={100}
												value={checkpointPassScore}
												onChange={(e) => setCheckpointPassScore(e.target.value)}
											/>
										</Field>
										<Field className="gap-1.5">
											<FieldLabel htmlFor="cp-mins">
												Est. Duration (minutes)
											</FieldLabel>
											<Input
												id="cp-mins"
												type="number"
												min={3}
												max={60}
												value={checkpointMinutes}
												onChange={(e) => setCheckpointMinutes(e.target.value)}
											/>
										</Field>
									</div>
								</div>
							) : null}

							{selectedNode.nodeType !== "skill" ? (
								<div className="flex flex-col gap-3 border border-border bg-surface/50 p-4">
									<div className="flex items-center justify-between">
										<p className="font-mono text-[11px] font-semibold tracking-[0.08em] text-muted-foreground uppercase">
											Linked Quest Missions ({nodeMissions.length})
										</p>
										<Button
											type="button"
											variant="outline"
											size="xs"
											disabled={generateMissionMutation.isPending}
											onClick={() =>
												generateMissionMutation.mutate({
													...(selectedNode.nodeType === "concept"
														? { conceptNodeId: selectedNode.id }
														: { chapterNodeId: selectedNode.id }),
													missionType:
														selectedNode.nodeType === "topic"
															? "chapter_checkpoint"
															: "standard",
												})
											}
										>
											<SparklesIcon data-icon="inline-start" />
											{generateMissionMutation.isPending
												? "Generating..."
												: selectedNode.nodeType === "topic"
													? "Generate Checkpoint"
													: "Generate Mission"}
										</Button>
									</div>
									{nodeMissions.length === 0 ? (
										<p className="text-xs text-muted-foreground">
											No persisted missions linked to this node yet.
										</p>
									) : (
										<ul className="divide-y divide-border border border-border bg-background">
											{nodeMissions.map((mission) => (
												<li
													key={mission.id}
													className="flex flex-col gap-1 px-3 py-2.5 text-xs sm:flex-row sm:items-center sm:justify-between"
												>
													<div>
														<p className="font-medium text-foreground">
															{mission.title}
														</p>
														<p className="text-[11px] text-muted-foreground">
															{mission.estimatedMinutes} min · Pass ≥{" "}
															{mission.passThreshold}% · {mission.reviewStatus}
														</p>
													</div>
													<Badge
														variant={
															mission.missionType === "chapter_checkpoint"
																? "default"
																: "secondary"
														}
													>
														{mission.missionType.replace(/_/g, " ")}
													</Badge>
												</li>
											))}
										</ul>
									)}
								</div>
							) : null}
						</FieldGroup>

						<div className="flex items-center justify-between gap-2 border-t border-border pt-4">
							<Button
								type="button"
								variant="ghost"
								size="sm"
								className="text-destructive hover:text-destructive"
								disabled={deleteNodeMutation.isPending}
								onClick={() => deleteNodeMutation.mutate(selectedNode.id)}
							>
								<Trash2Icon data-icon="inline-start" />
								Delete Unused Node
							</Button>
							<Button type="submit" disabled={saveNodeMutation.isPending}>
								<SaveIcon data-icon="inline-start" />
								{saveNodeMutation.isPending ? "Saving..." : "Save Changes"}
							</Button>
						</div>
					</form>
				)}
			</section>
		</div>
	);
}
