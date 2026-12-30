"use client";

import { useMutation } from "@tanstack/react-query";
import {
	CheckCircle2Icon,
	ExternalLinkIcon,
	FileUpIcon,
	RocketIcon,
	ShieldCheckIcon,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { adminClient } from "@/api/clients/admin.client";
import type {
	AdminCareerTrackDetail,
	AdminRkpValidationResponse,
} from "@/api/contracts/admin";
import { getErrorMessage } from "@/api/errors";
import { ErrorState, LoadingState } from "@/components/shared/QueryState";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import AdminStatusBadge from "@/features/admin/shared/components/AdminStatusBadge";
import {
	useAdminPackDetail,
	useAdminTrackPacks,
	useInvalidateAdmin,
} from "@/features/admin/shared/hooks/use-admin-queries";
import { formatDhakaDateDayMonthYear } from "@/lib/dhaka-date";

export default function KnowledgePackWorkspaceTab({
	trackDetail,
}: {
	trackDetail: AdminCareerTrackDetail;
}) {
	const invalidate = useInvalidateAdmin();
	const track = trackDetail.careerTrack;
	const packsQuery = useAdminTrackPacks(track.id);
	const packs = packsQuery.data?.items ?? [];

	const activePack = packs.find((p) => p.isActiveOnTrack) ?? packs[0] ?? null;
	const packDetailQuery = useAdminPackDetail(activePack?.id ?? null);

	const [importOpen, setImportOpen] = useState(false);
	const [markdownInput, setMarkdownInput] = useState("");
	const [versionOverride, setVersionOverride] = useState("");
	const [validationResult, setValidationResult] =
		useState<AdminRkpValidationResponse | null>(null);

	const [createVersionOpen, setCreateVersionOpen] = useState(false);
	const [newVersionTag, setNewVersionTag] = useState("");

	const validateMutation = useMutation({
		mutationFn: (md: string) => adminClient.validateRkpMarkdown(md),
		onSuccess: (res) => {
			setValidationResult(res);
			if (res.valid) {
				toast.success("RKP Markdown validated cleanly.");
			} else {
				toast.error(res.errors[0] ?? "Validation failed.");
			}
		},
		onError: (err) => toast.error(getErrorMessage(err)),
	});

	const importMutation = useMutation({
		mutationFn: () =>
			adminClient.importRkpMarkdown({
				markdown: markdownInput,
				category: track.category,
				slugOverride: track.slug,
				...(versionOverride.trim()
					? { versionOverride: versionOverride.trim() }
					: {}),
				packStatus: "draft",
				activatePack: false,
			}),
		onSuccess: () => {
			toast.success("Role Knowledge Pack imported as Draft.");
			setImportOpen(false);
			setMarkdownInput("");
			setValidationResult(null);
			invalidate.tracks();
		},
		onError: (err) => toast.error(getErrorMessage(err)),
	});

	const createDraftVersionMutation = useMutation({
		mutationFn: () => {
			const baseGuide = activePack?.scoringGuide ?? {
				levels: [
					{
						level: 1,
						label: "Needs Improvement",
						normalizedScore: 0,
						description: "Missing core understanding.",
					},
					{
						level: 2,
						label: "Developing",
						normalizedScore: 33.33,
						description: "Partial grasp with gaps.",
					},
					{
						level: 3,
						label: "Proficient",
						normalizedScore: 66.67,
						description: "Solid working competence.",
					},
					{
						level: 4,
						label: "Mastered",
						normalizedScore: 100,
						description: "Deep production mastery.",
					},
				],
				criteria: [
					{
						key: "technical_accuracy",
						label: "Technical Accuracy",
						weight: 100,
						description: "Correctness and depth.",
					},
				],
			};
			return adminClient.createTrackPack(track.id, {
				version: newVersionTag.trim(),
				scoringGuide: baseGuide,
				skillWeights: activePack?.skillWeights ?? {},
				mustHaveSkillIds: activePack?.mustHaveSkillIds ?? [],
			});
		},
		onSuccess: () => {
			toast.success(`Created draft Knowledge Pack version ${newVersionTag}.`);
			setNewVersionTag("");
			setCreateVersionOpen(false);
			invalidate.tracks();
		},
		onError: (err) => toast.error(getErrorMessage(err)),
	});

	const activatePackMutation = useMutation({
		mutationFn: (packId: string) =>
			adminClient.updateTrackPack(track.id, packId, {
				status: "approved",
				activate: true,
			}),
		onSuccess: () => {
			toast.success("Approved and activated Role Knowledge Pack version.");
			invalidate.tracks();
		},
		onError: (err) => toast.error(getErrorMessage(err)),
	});

	if (packsQuery.isLoading) {
		return <LoadingState label="Loading Role Knowledge Packs..." />;
	}

	if (packsQuery.isError) {
		return (
			<ErrorState
				title="Unable to load Role Knowledge Packs"
				description={getErrorMessage(packsQuery.error)}
				onRetry={() => void packsQuery.refetch()}
			/>
		);
	}

	const totalChunks = packDetailQuery.data?.stats.totalChunks ?? 0;
	const criteria = activePack?.scoringGuide?.criteria ?? [];
	const sources = activePack?.provenance ?? [];

	return (
		<div className="flex flex-col gap-6">
			{/* Top Pack Summary & Controls */}
			<section className="flex flex-col gap-4 border border-border bg-card p-5 lg:flex-row lg:items-center lg:justify-between">
				<div className="flex flex-col gap-1.5">
					<div className="flex flex-wrap items-center gap-2">
						<h2 className="text-base font-bold text-foreground">
							{track.name} Knowledge Pack
						</h2>
						{activePack ? (
							<>
								<Badge variant="secondary" className="font-mono">
									{activePack.isActiveOnTrack ? "Active" : "Latest"}{" "}
									{activePack.version}
								</Badge>
								<AdminStatusBadge status={activePack.status} />
							</>
						) : (
							<Badge variant="outline">No Pack Yet</Badge>
						)}
					</div>
					<p className="text-xs text-muted-foreground">
						{totalChunks} indexed RAG chunks · {sources.length} source
						references · {criteria.length} approved Scoring Guide criteria
					</p>
				</div>

				<div className="flex flex-wrap items-center gap-2">
					<Button
						type="button"
						variant="outline"
						size="sm"
						onClick={() => setImportOpen(true)}
					>
						<FileUpIcon data-icon="inline-start" />
						Import RKP Markdown
					</Button>
					<Button
						type="button"
						size="sm"
						onClick={() => setCreateVersionOpen(true)}
					>
						<RocketIcon data-icon="inline-start" />
						New Draft Version
					</Button>
				</div>
			</section>

			{/* Approved Scoring Guide Criteria */}
			{criteria.length > 0 ? (
				<section className="border border-border bg-card">
					<div className="border-b border-border px-5 py-3.5">
						<h3 className="text-sm font-bold text-foreground">
							Approved 4-Level Scoring Guide
						</h3>
						<p className="mt-0.5 text-xs text-muted-foreground">
							Shared foundation across AI evaluations, Peer Scorecards, and
							calibrated Mentor Scorecards.
						</p>
					</div>
					<Table>
						<TableHeader className="bg-surface/70">
							<TableRow>
								<TableHead className="px-4">Criterion</TableHead>
								<TableHead className="px-4">Weight</TableHead>
								<TableHead className="px-4">Description</TableHead>
							</TableRow>
						</TableHeader>
						<TableBody>
							{criteria.map((criterion) => (
								<TableRow key={criterion.key}>
									<TableCell className="px-4 py-3 font-medium text-foreground">
										{criterion.label}
									</TableCell>
									<TableCell className="px-4 py-3 font-mono font-semibold text-foreground">
										{criterion.weight}%
									</TableCell>
									<TableCell className="max-w-lg px-4 py-3 whitespace-normal text-muted-foreground">
										{criterion.description}
									</TableCell>
								</TableRow>
							))}
						</TableBody>
					</Table>
				</section>
			) : null}

			{/* Source References & Version History */}
			<div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
				<section className="border border-border bg-card xl:col-span-7">
					<div className="border-b border-border px-5 py-3.5">
						<h3 className="text-sm font-bold text-foreground">
							Source References &amp; Provenance ({sources.length})
						</h3>
					</div>
					{sources.length === 0 ? (
						<p className="p-5 text-xs text-muted-foreground">
							No provenance source citations recorded on the current pack.
						</p>
					) : (
						<Table>
							<TableHeader className="bg-surface/70">
								<TableRow>
									<TableHead className="px-4">Source</TableHead>
									<TableHead className="px-4">Type</TableHead>
									<TableHead className="px-4">Retrieved</TableHead>
								</TableRow>
							</TableHeader>
							<TableBody>
								{sources.map((src) => (
									<TableRow
										key={`${src.title}-${src.url ?? src.author ?? src.retrievedAt ?? src.sourceType ?? "src"}`}
									>
										<TableCell className="px-4 py-3 whitespace-normal">
											<p className="font-medium text-foreground">{src.title}</p>
											{src.url ? (
												<a
													href={src.url}
													target="_blank"
													rel="noreferrer"
													className="inline-flex items-center gap-1 text-[11px] text-primary hover:underline"
												>
													{src.author ?? src.url}
													<ExternalLinkIcon className="size-3" />
												</a>
											) : null}
										</TableCell>
										<TableCell className="px-4 py-3 capitalize text-muted-foreground">
											{(src.sourceType ?? "curated").replace(/_/g, " ")}
										</TableCell>
										<TableCell className="px-4 py-3 font-mono text-muted-foreground">
											{src.retrievedAt
												? formatDhakaDateDayMonthYear(
														src.retrievedAt.slice(0, 10),
													)
												: "—"}
										</TableCell>
									</TableRow>
								))}
							</TableBody>
						</Table>
					)}
				</section>

				<section className="border border-border bg-card xl:col-span-5">
					<div className="border-b border-border px-5 py-3.5">
						<h3 className="text-sm font-bold text-foreground">
							Version History ({packs.length})
						</h3>
					</div>
					{packs.length === 0 ? (
						<p className="p-5 text-xs text-muted-foreground">
							No Knowledge Pack versions created yet.
						</p>
					) : (
						<ul className="divide-y divide-border">
							{packs.map((ver) => (
								<li key={ver.id} className="flex flex-col gap-1.5 px-5 py-3.5">
									<div className="flex items-center justify-between gap-2">
										<div className="flex items-center gap-2">
											<span className="font-mono text-xs font-bold text-foreground">
												{ver.version}
											</span>
											<AdminStatusBadge
												status={ver.isActiveOnTrack ? "active" : ver.status}
											/>
										</div>
										<span className="font-mono text-[11px] text-muted-foreground">
											{formatDhakaDateDayMonthYear(
												(ver.publishedAt ?? ver.createdAt).slice(0, 10),
											)}
										</span>
									</div>
									{!ver.isActiveOnTrack && ver.status !== "archived" ? (
										<div className="mt-1">
											<Button
												type="button"
												variant="outline"
												size="xs"
												disabled={activatePackMutation.isPending}
												onClick={() => activatePackMutation.mutate(ver.id)}
											>
												Approve &amp; Activate
											</Button>
										</div>
									) : null}
								</li>
							))}
						</ul>
					)}
				</section>
			</div>

			{/* Import RKP Markdown Dialog */}
			<Dialog open={importOpen} onOpenChange={setImportOpen}>
				<DialogContent className="sm:max-w-xl">
					<DialogHeader>
						<DialogTitle>Import Role Knowledge Pack Markdown</DialogTitle>
						<DialogDescription>
							Paste a structured Role Knowledge Pack Markdown document. Validate
							before importing; approved packs remain immutable.
						</DialogDescription>
					</DialogHeader>
					<div className="flex flex-col gap-3.5">
						<Field className="gap-1.5">
							<FieldLabel htmlFor="kp-ver-ov">
								Version Override (Optional, e.g. 1.1.0)
							</FieldLabel>
							<Input
								id="kp-ver-ov"
								value={versionOverride}
								onChange={(e) => setVersionOverride(e.target.value)}
								placeholder="Leave blank to use document header version"
							/>
						</Field>
						<Field className="gap-1.5">
							<FieldLabel htmlFor="kp-markdown">
								RKP Markdown Content
							</FieldLabel>
							<Textarea
								id="kp-markdown"
								rows={8}
								value={markdownInput}
								onChange={(e) => {
									setMarkdownInput(e.target.value);
									setValidationResult(null);
								}}
								placeholder="# Role Knowledge Pack..."
								className="font-mono text-xs"
							/>
						</Field>
						{validationResult ? (
							<div
								className={
									validationResult.valid
										? "flex items-center gap-2 border border-border bg-surface/60 p-3 text-xs text-success"
										: "border border-destructive/40 bg-destructive/10 p-3 text-xs text-destructive"
								}
							>
								{validationResult.valid ? (
									<>
										<CheckCircle2Icon className="size-4 shrink-0" />
										<span>
											Valid pack ({validationResult.summary?.totalSkills}{" "}
											skills, {validationResult.summary?.totalChunks} chunks)
										</span>
									</>
								) : (
									<ul className="list-disc pl-4">
										{validationResult.errors.map((e) => (
											<li key={e}>{e}</li>
										))}
									</ul>
								)}
							</div>
						) : null}
					</div>
					<DialogFooter>
						<Button
							type="button"
							variant="outline"
							onClick={() => setImportOpen(false)}
						>
							Cancel
						</Button>
						<Button
							type="button"
							variant="outline"
							disabled={
								markdownInput.trim().length < 10 || validateMutation.isPending
							}
							onClick={() => validateMutation.mutate(markdownInput)}
						>
							<ShieldCheckIcon data-icon="inline-start" />
							{validateMutation.isPending ? "Validating..." : "Validate"}
						</Button>
						<Button
							type="button"
							disabled={
								markdownInput.trim().length < 50 || importMutation.isPending
							}
							onClick={() => importMutation.mutate()}
						>
							{importMutation.isPending ? "Importing..." : "Import Draft Pack"}
						</Button>
					</DialogFooter>
				</DialogContent>
			</Dialog>

			{/* New Draft Version Dialog */}
			<Dialog open={createVersionOpen} onOpenChange={setCreateVersionOpen}>
				<DialogContent className="sm:max-w-md">
					<DialogHeader>
						<DialogTitle>Create New Knowledge Pack Draft</DialogTitle>
						<DialogDescription>
							Approved packs are immutable. Create a new draft version to add or
							edit Question Bank items and Scoring Guides.
						</DialogDescription>
					</DialogHeader>
					<Field className="gap-1.5">
						<FieldLabel htmlFor="kp-new-ver">
							Version Tag (e.g. 1.1.0)
						</FieldLabel>
						<Input
							id="kp-new-ver"
							value={newVersionTag}
							onChange={(e) => setNewVersionTag(e.target.value)}
							placeholder="1.1.0"
						/>
					</Field>
					<DialogFooter>
						<Button
							type="button"
							variant="outline"
							onClick={() => setCreateVersionOpen(false)}
						>
							Cancel
						</Button>
						<Button
							type="button"
							disabled={
								!newVersionTag.trim() || createDraftVersionMutation.isPending
							}
							onClick={() => createDraftVersionMutation.mutate()}
						>
							{createDraftVersionMutation.isPending
								? "Creating..."
								: "Create Draft"}
						</Button>
					</DialogFooter>
				</DialogContent>
			</Dialog>
		</div>
	);
}
