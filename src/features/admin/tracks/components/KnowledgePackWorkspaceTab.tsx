"use client";

import {
	CheckCircle2Icon,
	ExternalLinkIcon,
	FileUpIcon,
	RocketIcon,
	ShieldCheckIcon,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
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
import type { AdminCareerTrack } from "@/features/admin/data/types";
import AdminStatusBadge from "@/features/admin/shared/components/AdminStatusBadge";
import { useAdminStore } from "@/features/admin/store/admin-store";
import { formatDhakaDateDayMonthYear } from "@/lib/dhaka-date";

export default function KnowledgePackWorkspaceTab({
	track,
}: {
	track: AdminCareerTrack;
}) {
	const {
		validateKnowledgePack,
		publishKnowledgePackVersion,
		importKnowledgePackManifest,
	} = useAdminStore();

	const pack = track.knowledgePack;
	const [importOpen, setImportOpen] = useState(false);
	const [importFileName, setImportFileName] = useState(
		`${track.slug}-pack-update.json`,
	);
	const [importChunks, setImportChunks] = useState("42");

	const [publishOpen, setPublishOpen] = useState(false);
	const [publishSummary, setPublishSummary] = useState(
		"Verified updated official docs citations and scoring rubric descriptors.",
	);

	return (
		<div className="flex flex-col gap-6">
			{/* Top Pack Summary & Controls */}
			<section className="flex flex-col gap-4 border border-border bg-card p-5 lg:flex-row lg:items-center lg:justify-between">
				<div className="flex flex-col gap-1.5">
					<div className="flex flex-wrap items-center gap-2">
						<h2 className="text-base font-bold text-foreground">{pack.name}</h2>
						<Badge variant="secondary" className="font-mono">
							Active {pack.activeVersion}
						</Badge>
						<AdminStatusBadge status={pack.validationStatus} />
					</div>
					<p className="text-xs text-muted-foreground">
						{pack.indexedChunks} indexed RAG chunks · {pack.sources.length}{" "}
						source references · {pack.scoringCriteria.length} approved Scoring
						Guide criteria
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
						Import / Upload Pack
					</Button>
					<Button
						type="button"
						variant="outline"
						size="sm"
						onClick={() => {
							validateKnowledgePack(track.id);
							toast.success(
								`${pack.name} validated cleanly (0 schema or rubric weight errors).`,
							);
						}}
					>
						<ShieldCheckIcon data-icon="inline-start" />
						Validate Pack
					</Button>
					<Button type="button" size="sm" onClick={() => setPublishOpen(true)}>
						<RocketIcon data-icon="inline-start" />
						Publish New Version
					</Button>
				</div>
			</section>

			{/* Approved Scoring Guide Criteria */}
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
							<TableHead className="px-4">Level 1 (0)</TableHead>
							<TableHead className="px-4">Level 3 (66.67)</TableHead>
							<TableHead className="px-4">Level 4 (100)</TableHead>
						</TableRow>
					</TableHeader>
					<TableBody>
						{pack.scoringCriteria.map((criterion) => (
							<TableRow key={criterion.id}>
								<TableCell className="px-4 py-3">
									<p className="font-medium text-foreground">
										{criterion.name}
									</p>
									{criterion.mustHave ? (
										<span className="font-mono text-[10px] text-highlight-strong uppercase">
											Must-have flag
										</span>
									) : null}
								</TableCell>
								<TableCell className="px-4 py-3 font-mono font-semibold text-foreground">
									{criterion.weightPercent}%
								</TableCell>
								<TableCell className="max-w-52 px-4 py-3 whitespace-normal text-muted-foreground">
									{criterion.level1}
								</TableCell>
								<TableCell className="max-w-52 px-4 py-3 whitespace-normal text-foreground">
									{criterion.level3}
								</TableCell>
								<TableCell className="max-w-52 px-4 py-3 whitespace-normal text-foreground">
									{criterion.level4}
								</TableCell>
							</TableRow>
						))}
					</TableBody>
				</Table>
			</section>

			{/* Source References & Version History */}
			<div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
				<section className="border border-border bg-card xl:col-span-7">
					<div className="border-b border-border px-5 py-3.5">
						<h3 className="text-sm font-bold text-foreground">
							Source References &amp; Provenance
						</h3>
					</div>
					<Table>
						<TableHeader className="bg-surface/70">
							<TableRow>
								<TableHead className="px-4">Source</TableHead>
								<TableHead className="px-4">Type</TableHead>
								<TableHead className="px-4">Status</TableHead>
								<TableHead className="px-4">Reviewed</TableHead>
							</TableRow>
						</TableHeader>
						<TableBody>
							{pack.sources.map((src) => (
								<TableRow key={src.id}>
									<TableCell className="px-4 py-3 whitespace-normal">
										<p className="font-medium text-foreground">{src.title}</p>
										<a
											href={src.url}
											target="_blank"
											rel="noreferrer"
											className="inline-flex items-center gap-1 text-[11px] text-primary hover:underline"
										>
											{src.publisher}
											<ExternalLinkIcon className="size-3" />
										</a>
									</TableCell>
									<TableCell className="px-4 py-3 capitalize text-muted-foreground">
										{src.sourceType.replace(/_/g, " ")}
									</TableCell>
									<TableCell className="px-4 py-3">
										<AdminStatusBadge status={src.verificationStatus} />
									</TableCell>
									<TableCell className="px-4 py-3 font-mono text-muted-foreground">
										{formatDhakaDateDayMonthYear(src.lastReviewedAt)}
									</TableCell>
								</TableRow>
							))}
						</TableBody>
					</Table>
				</section>

				<section className="border border-border bg-card xl:col-span-5">
					<div className="border-b border-border px-5 py-3.5">
						<h3 className="text-sm font-bold text-foreground">
							Version History
						</h3>
					</div>
					<ul className="divide-y divide-border">
						{pack.versions.map((ver) => (
							<li
								key={ver.version}
								className="flex flex-col gap-1.5 px-5 py-3.5"
							>
								<div className="flex items-center justify-between gap-2">
									<div className="flex items-center gap-2">
										<span className="font-mono text-xs font-bold text-foreground">
											{ver.version}
										</span>
										<AdminStatusBadge status={ver.status} />
									</div>
									<span className="font-mono text-[11px] text-muted-foreground">
										{formatDhakaDateDayMonthYear(ver.publishedAt)}
									</span>
								</div>
								<p className="text-xs text-foreground">{ver.summary}</p>
								<p className="text-[11px] text-muted-foreground">
									By {ver.publishedBy} · Validation:{" "}
									<span className="font-medium capitalize">
										{ver.validationStatus}
									</span>
								</p>
							</li>
						))}
					</ul>
				</section>
			</div>

			{/* Import Pack Dialog */}
			<Dialog open={importOpen} onOpenChange={setImportOpen}>
				<DialogContent className="sm:max-w-md">
					<DialogHeader>
						<DialogTitle>Import Role Knowledge Pack Bundle</DialogTitle>
						<DialogDescription>
							Simulate uploading a validated JSON/Markdown manifest for RAG
							indexing. Previous versions remain preserved for historical audit.
						</DialogDescription>
					</DialogHeader>
					<div className="flex flex-col gap-3.5">
						<Field className="gap-1.5">
							<FieldLabel htmlFor="kp-file">Manifest Filename</FieldLabel>
							<Input
								id="kp-file"
								value={importFileName}
								onChange={(e) => setImportFileName(e.target.value)}
							/>
						</Field>
						<Field className="gap-1.5">
							<FieldLabel htmlFor="kp-chunks">
								Previewed Valid Chunks
							</FieldLabel>
							<Input
								id="kp-chunks"
								type="number"
								min={5}
								max={500}
								value={importChunks}
								onChange={(e) => setImportChunks(e.target.value)}
							/>
						</Field>
						<div className="flex items-center gap-2 border border-border bg-surface/60 p-3 text-xs text-success">
							<CheckCircle2Icon className="size-4 shrink-0" />
							<span>
								Schema check passed: citations, concept IDs, and rubric weights
								sum to 100%.
							</span>
						</div>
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
							onClick={() => {
								importKnowledgePackManifest(
									track.id,
									importFileName.trim() || "bundle.json",
									Math.max(1, Number(importChunks) || 25),
								);
								toast.success("Knowledge Pack bundle imported and indexed.");
								setImportOpen(false);
							}}
						>
							Import &amp; Index
						</Button>
					</DialogFooter>
				</DialogContent>
			</Dialog>

			{/* Publish New Version Dialog */}
			<Dialog open={publishOpen} onOpenChange={setPublishOpen}>
				<DialogContent className="sm:max-w-md">
					<DialogHeader>
						<DialogTitle>Publish New Knowledge Pack Version</DialogTitle>
						<DialogDescription>
							Activates a new version for future diagnostics, Career Quest
							missions, and AI interview guides while preserving historical
							evidence versions.
						</DialogDescription>
					</DialogHeader>
					<Field className="gap-1.5">
						<FieldLabel htmlFor="kp-pub-summary">Release Summary</FieldLabel>
						<Textarea
							id="kp-pub-summary"
							rows={3}
							value={publishSummary}
							onChange={(e) => setPublishSummary(e.target.value)}
							className="text-xs"
						/>
					</Field>
					<DialogFooter>
						<Button
							type="button"
							variant="outline"
							onClick={() => setPublishOpen(false)}
						>
							Cancel
						</Button>
						<Button
							type="button"
							disabled={!publishSummary.trim()}
							onClick={() => {
								publishKnowledgePackVersion(track.id, publishSummary.trim());
								toast.success("Published new active Knowledge Pack version.");
								setPublishOpen(false);
							}}
						>
							Publish Version
						</Button>
					</DialogFooter>
				</DialogContent>
			</Dialog>
		</div>
	);
}
