"use client";

import {
	BookOpenIcon,
	ChevronDownIcon,
	ChevronRightIcon,
	FlagIcon,
	FolderIcon,
	LayersIcon,
	PlusIcon,
	SaveIcon,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import type {
	AdminCareerTrack,
	QuestionDifficulty,
} from "@/features/admin/data/types";
import { useAdminStore } from "@/features/admin/store/admin-store";
import { cn } from "@/lib/utils";

type SelectedNode =
	| { kind: "skill"; skillId: string }
	| { kind: "chapter"; skillId: string; chapterId: string }
	| { kind: "concept"; skillId: string; chapterId: string; conceptId: string };

export default function CurriculumWorkspaceTab({
	track,
}: {
	track: AdminCareerTrack;
}) {
	const { updateTrackCurriculum } = useAdminStore();

	const initialSkill = track.skills[0];
	const [expandedIds, setExpandedIds] = useState<Set<string>>(() => {
		const ids = new Set<string>();
		for (const s of track.skills) {
			ids.add(s.id);
			for (const c of s.chapters) {
				ids.add(c.id);
			}
		}
		return ids;
	});

	const [selected, setSelected] = useState<SelectedNode | null>(
		initialSkill ? { kind: "skill", skillId: initialSkill.id } : null,
	);

	// Form draft state synced whenever selection changes
	const selectedSkill = selected
		? track.skills.find((s) => s.id === selected.skillId)
		: undefined;
	const selectedChapter =
		selected && selected.kind !== "skill"
			? selectedSkill?.chapters.find((c) => c.id === selected.chapterId)
			: undefined;
	const selectedConcept =
		selected && selected.kind === "concept"
			? selectedChapter?.concepts.find((c) => c.id === selected.conceptId)
			: undefined;

	const [titleDraft, setTitleDraft] = useState(selectedSkill?.title ?? "");
	const [descDraft, setDescDraft] = useState(selectedSkill?.description ?? "");
	const [weightDraft, setWeightDraft] = useState(
		String(selectedSkill?.weightPercent ?? 30),
	);
	const [checkpointRequired, setCheckpointRequired] = useState(true);
	const [checkpointPassScore, setCheckpointPassScore] = useState("75");
	const [checkpointMinutes, setCheckpointMinutes] = useState("8");
	const [difficultyDraft, setDifficultyDraft] =
		useState<QuestionDifficulty>("intermediate");
	const [newMissionTitle, setNewMissionTitle] = useState("");
	const [newMissionIsCheckpoint, setNewMissionIsCheckpoint] = useState(false);

	const selectNode = (node: SelectedNode) => {
		setSelected(node);
		const skill = track.skills.find((s) => s.id === node.skillId);
		if (node.kind === "skill" && skill) {
			setTitleDraft(skill.title);
			setDescDraft(skill.description);
			setWeightDraft(String(skill.weightPercent));
		} else if (node.kind === "chapter" && skill) {
			const chap = skill.chapters.find((c) => c.id === node.chapterId);
			if (chap) {
				setTitleDraft(chap.title);
				setDescDraft(chap.description);
				setCheckpointRequired(chap.checkpointRequired);
				setCheckpointPassScore(String(chap.checkpointPassScore));
				setCheckpointMinutes(String(chap.checkpointDurationMinutes));
			}
		} else if (node.kind === "concept" && skill) {
			const chap = skill.chapters.find((c) => c.id === node.chapterId);
			const concept = chap?.concepts.find((c) => c.id === node.conceptId);
			if (concept) {
				setTitleDraft(concept.title);
				setDescDraft(concept.summary);
				setDifficultyDraft(concept.difficulty);
			}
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

	const handleAddSkill = () => {
		const newSkillId = `sk-${Date.now()}`;
		updateTrackCurriculum(
			track.id,
			(current) => ({
				...current,
				skills: [
					...current.skills,
					{
						id: newSkillId,
						title: "New Technical Skill",
						weightPercent: 10,
						description: "Define core technical outcomes for this skill.",
						chapters: [],
					},
				],
			}),
			"Added new skill node to curriculum hierarchy.",
		);
		setExpandedIds((prev) => new Set(prev).add(newSkillId));
		setSelected({ kind: "skill", skillId: newSkillId });
		setTitleDraft("New Technical Skill");
		setDescDraft("Define core technical outcomes for this skill.");
		setWeightDraft("10");
		toast.success("Added skill node.");
	};

	const handleAddChapter = (skillId: string) => {
		const newChapId = `ch-${Date.now()}`;
		updateTrackCurriculum(
			track.id,
			(current) => ({
				...current,
				skills: current.skills.map((s) =>
					s.id === skillId
						? {
								...s,
								chapters: [
									...s.chapters,
									{
										id: newChapId,
										title: "New Topic Chapter",
										description: "Chapter description and checkpoint scope.",
										checkpointRequired: true,
										checkpointPassScore: 75,
										checkpointDurationMinutes: 8,
										concepts: [],
									},
								],
							}
						: s,
				),
			}),
			"Added new chapter topic with required checkpoint.",
		);
		setExpandedIds((prev) => new Set(prev).add(skillId).add(newChapId));
		setSelected({ kind: "chapter", skillId, chapterId: newChapId });
		setTitleDraft("New Topic Chapter");
		setDescDraft("Chapter description and checkpoint scope.");
		setCheckpointRequired(true);
		setCheckpointPassScore("75");
		setCheckpointMinutes("8");
		toast.success("Added chapter node.");
	};

	const handleSaveDetails = (event: React.FormEvent) => {
		event.preventDefault();
		if (!selected || !titleDraft.trim()) return;

		updateTrackCurriculum(
			track.id,
			(current) => ({
				...current,
				skills: current.skills.map((skill) => {
					if (skill.id !== selected.skillId) return skill;
					if (selected.kind === "skill") {
						return {
							...skill,
							title: titleDraft.trim(),
							description: descDraft.trim(),
							weightPercent: Math.max(
								1,
								Math.min(100, Number(weightDraft) || 20),
							),
						};
					}
					return {
						...skill,
						chapters: skill.chapters.map((chapter) => {
							if (chapter.id !== selected.chapterId) return chapter;
							if (selected.kind === "chapter") {
								return {
									...chapter,
									title: titleDraft.trim(),
									description: descDraft.trim(),
									checkpointRequired,
									checkpointPassScore: Math.max(
										50,
										Math.min(100, Number(checkpointPassScore) || 75),
									),
									checkpointDurationMinutes: Math.max(
										5,
										Math.min(20, Number(checkpointMinutes) || 8),
									),
								};
							}
							return {
								...chapter,
								concepts: chapter.concepts.map((concept) =>
									concept.id === selected.conceptId
										? {
												...concept,
												title: titleDraft.trim(),
												summary: descDraft.trim(),
												difficulty: difficultyDraft,
											}
										: concept,
								),
							};
						}),
					};
				}),
			}),
			`Updated ${selected.kind} "${titleDraft.trim()}".`,
		);
		toast.success("Curriculum changes saved.");
	};

	const handleAddMission = () => {
		if (selected?.kind !== "concept" || !newMissionTitle.trim()) {
			return;
		}
		updateTrackCurriculum(
			track.id,
			(current) => ({
				...current,
				skills: current.skills.map((s) =>
					s.id !== selected.skillId
						? s
						: {
								...s,
								chapters: s.chapters.map((c) =>
									c.id !== selected.chapterId
										? c
										: {
												...c,
												concepts: c.concepts.map((con) =>
													con.id !== selected.conceptId
														? con
														: {
																...con,
																missions: [
																	...con.missions,
																	{
																		id: `mis-${Date.now()}`,
																		title: newMissionTitle.trim(),
																		objective:
																			"Unified 5-stage Quest Mission aligned to approved Scoring Guide.",
																		estimatedMinutes: newMissionIsCheckpoint
																			? 9
																			: 7,
																		challengeCount: newMissionIsCheckpoint
																			? 4
																			: 3,
																		isCheckpoint: newMissionIsCheckpoint,
																	},
																],
															},
												),
											},
								),
							},
				),
			}),
			`Added mission "${newMissionTitle.trim()}" to concept.`,
		);
		setNewMissionTitle("");
		setNewMissionIsCheckpoint(false);
		toast.success("Added Quest Mission to concept.");
	};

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
						onClick={handleAddSkill}
					>
						<PlusIcon data-icon="inline-start" />
						Add Skill
					</Button>
				</div>
				<div className="divide-y divide-border p-2">
					{track.skills.map((skill) => {
						const skillExpanded = expandedIds.has(skill.id);
						const isSkillSelected =
							selected?.kind === "skill" && selected.skillId === skill.id;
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
										aria-label={`Toggle ${skill.title}`}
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
										onClick={() =>
											selectNode({ kind: "skill", skillId: skill.id })
										}
										className="flex min-w-0 flex-1 cursor-pointer items-center gap-2 text-left"
									>
										<LayersIcon className="size-3.5 shrink-0 text-primary" />
										<span className="truncate">{skill.title}</span>
									</button>
									<Badge variant="outline" className="font-mono text-[10px]">
										{skill.weightPercent}%
									</Badge>
								</div>

								{skillExpanded ? (
									<div className="ml-5 flex flex-col gap-0.5 border-l border-border pl-2">
										{skill.chapters.map((chapter) => {
											const chapExpanded = expandedIds.has(chapter.id);
											const isChapSelected =
												selected?.kind === "chapter" &&
												selected.chapterId === chapter.id;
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
															aria-label={`Toggle ${chapter.title}`}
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
															onClick={() =>
																selectNode({
																	kind: "chapter",
																	skillId: skill.id,
																	chapterId: chapter.id,
																})
															}
															className="flex min-w-0 flex-1 cursor-pointer items-center gap-1.5 text-left"
														>
															<FolderIcon className="size-3.5 shrink-0 text-muted-foreground" />
															<span className="truncate">{chapter.title}</span>
														</button>
														{chapter.checkpointRequired ? (
															<FlagIcon
																className="size-3 shrink-0 text-highlight-strong"
																aria-label="Required Checkpoint"
															/>
														) : null}
													</div>

													{chapExpanded ? (
														<div className="ml-4 flex flex-col gap-0.5 border-l border-border pl-2">
															{chapter.concepts.map((concept) => {
																const isConSelected =
																	selected?.kind === "concept" &&
																	selected.conceptId === concept.id;
																return (
																	<button
																		key={concept.id}
																		type="button"
																		onClick={() =>
																			selectNode({
																				kind: "concept",
																				skillId: skill.id,
																				chapterId: chapter.id,
																				conceptId: concept.id,
																			})
																		}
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
																				{concept.title}
																			</span>
																		</span>
																		<span className="shrink-0 font-mono text-[10px]">
																			{concept.missions.length}m
																		</span>
																	</button>
																);
															})}
														</div>
													) : null}
												</div>
											);
										})}
										<button
											type="button"
											onClick={() => handleAddChapter(skill.id)}
											className="mt-1 flex cursor-pointer items-center gap-1 px-2 py-1 text-[11px] font-medium text-primary hover:underline"
										>
											<PlusIcon className="size-3" />
											Add chapter to {skill.title}
										</button>
									</div>
								) : null}
							</div>
						);
					})}
				</div>
			</section>

			{/* Right: Selected Node Editor */}
			<section className="border border-border bg-card p-6 lg:col-span-7">
				{!selected ? (
					<p className="text-xs text-muted-foreground">
						Select a skill, chapter, or concept from the hierarchy to edit its
						structure, checkpoints, and Quest Missions.
					</p>
				) : (
					<form onSubmit={handleSaveDetails} className="flex flex-col gap-5">
						<div className="flex items-center justify-between border-b border-border pb-3">
							<div>
								<p className="font-mono text-[11px] text-muted-foreground uppercase">
									Editing {selected.kind}
								</p>
								<h3 className="mt-0.5 text-base font-bold text-foreground">
									{titleDraft || "Untitled node"}
								</h3>
							</div>
							<Badge variant="secondary" className="capitalize">
								{selected.kind}
							</Badge>
						</div>

						<FieldGroup className="gap-4">
							<Field className="gap-1.5">
								<FieldLabel htmlFor="curr-title">Title</FieldLabel>
								<Input
									id="curr-title"
									value={titleDraft}
									onChange={(e) => setTitleDraft(e.target.value)}
								/>
							</Field>

							<Field className="gap-1.5">
								<FieldLabel htmlFor="curr-desc">
									{selected.kind === "concept"
										? "Discover Stage Summary"
										: "Description & Scope"}
								</FieldLabel>
								<Textarea
									id="curr-desc"
									rows={3}
									value={descDraft}
									onChange={(e) => setDescDraft(e.target.value)}
									className="text-xs"
								/>
							</Field>

							{selected.kind === "skill" ? (
								<Field className="max-w-xs gap-1.5">
									<FieldLabel htmlFor="curr-weight">
										Mastery Weight (%)
									</FieldLabel>
									<Input
										id="curr-weight"
										type="number"
										min={1}
										max={100}
										value={weightDraft}
										onChange={(e) => setWeightDraft(e.target.value)}
									/>
								</Field>
							) : null}

							{selected.kind === "chapter" ? (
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
												min={50}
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
												min={5}
												max={20}
												value={checkpointMinutes}
												onChange={(e) => setCheckpointMinutes(e.target.value)}
											/>
										</Field>
									</div>
								</div>
							) : null}

							{selected.kind === "concept" && selectedConcept ? (
								<>
									<Field className="max-w-xs gap-1.5">
										<FieldLabel htmlFor="con-diff">Difficulty</FieldLabel>
										<Select
											value={difficultyDraft}
											onValueChange={(v) =>
												setDifficultyDraft(v as QuestionDifficulty)
											}
										>
											<SelectTrigger
												id="con-diff"
												className="h-9 w-full text-xs"
											>
												<SelectValue />
											</SelectTrigger>
											<SelectContent position="popper">
												<SelectItem value="beginner">Beginner</SelectItem>
												<SelectItem value="intermediate">
													Intermediate
												</SelectItem>
												<SelectItem value="advanced">Advanced</SelectItem>
											</SelectContent>
										</Select>
									</Field>

									<div className="flex flex-col gap-3 border border-border bg-surface/50 p-4">
										<div className="flex items-center justify-between">
											<p className="font-mono text-[11px] font-semibold tracking-[0.08em] text-muted-foreground uppercase">
												Quest Mission Structure (
												{selectedConcept.missions.length})
											</p>
											<span className="text-[11px] text-muted-foreground">
												5-stage unified engine
											</span>
										</div>

										<ul className="divide-y divide-border border border-border bg-background">
											{selectedConcept.missions.map((mission) => (
												<li
													key={mission.id}
													className="flex flex-col gap-1 px-3 py-2.5 text-xs sm:flex-row sm:items-center sm:justify-between"
												>
													<div>
														<p className="font-medium text-foreground">
															{mission.title}
														</p>
														<p className="text-[11px] text-muted-foreground">
															{mission.challengeCount} challenges ·{" "}
															{mission.estimatedMinutes} min
														</p>
													</div>
													<Badge
														variant={
															mission.isCheckpoint ? "default" : "secondary"
														}
													>
														{mission.isCheckpoint
															? "Chapter Checkpoint"
															: "Quest Mission"}
													</Badge>
												</li>
											))}
										</ul>

										<div className="flex flex-col gap-2 pt-1 sm:flex-row sm:items-center">
											<Input
												value={newMissionTitle}
												onChange={(e) => setNewMissionTitle(e.target.value)}
												placeholder="New mission title..."
												className="h-8 flex-1 text-xs"
											/>
											<div className="flex items-center gap-1.5 text-xs whitespace-nowrap text-muted-foreground">
												<Checkbox
													id="curr-new-mission-checkpoint"
													checked={newMissionIsCheckpoint}
													onCheckedChange={(checked) =>
														setNewMissionIsCheckpoint(checked === true)
													}
												/>
												<label
													htmlFor="curr-new-mission-checkpoint"
													className="cursor-pointer"
												>
													Checkpoint
												</label>
											</div>
											<Button
												type="button"
												variant="outline"
												size="sm"
												disabled={!newMissionTitle.trim()}
												onClick={handleAddMission}
											>
												<PlusIcon data-icon="inline-start" />
												Add Mission
											</Button>
										</div>
									</div>
								</>
							) : null}
						</FieldGroup>

						<div className="flex justify-end gap-2 border-t border-border pt-4">
							<Button type="submit">
								<SaveIcon data-icon="inline-start" />
								Save Changes
							</Button>
						</div>
					</form>
				)}
			</section>
		</div>
	);
}
