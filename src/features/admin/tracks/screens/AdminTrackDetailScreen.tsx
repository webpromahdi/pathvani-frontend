"use client";

import { ArrowLeftIcon, BookOpenIcon } from "lucide-react";
import { toast } from "sonner";
import AppLink from "@/components/shared/AppLink";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ADMIN_ROUTES } from "@/config/routes";
import type { TrackPublicationStatus } from "@/features/admin/data/types";
import AdminEmptyState from "@/features/admin/shared/components/AdminEmptyState";
import AdminPageHeader from "@/features/admin/shared/components/AdminPageHeader";
import AdminStatusBadge from "@/features/admin/shared/components/AdminStatusBadge";
import { useAdminStore } from "@/features/admin/store/admin-store";
import CurriculumWorkspaceTab from "@/features/admin/tracks/components/CurriculumWorkspaceTab";
import KnowledgePackWorkspaceTab from "@/features/admin/tracks/components/KnowledgePackWorkspaceTab";
import QuestionBankWorkspaceTab from "@/features/admin/tracks/components/QuestionBankWorkspaceTab";

export default function AdminTrackDetailScreen({
	trackId,
}: {
	trackId: string;
}) {
	const { tracks, questions, updateTrackStatus } = useAdminStore();
	const track = tracks.find((t) => t.id === trackId);

	if (!track) {
		return (
			<AdminEmptyState
				icon={BookOpenIcon}
				title="Career Track not found"
				description="Return to Tracks & Content to manage existing Career Tracks."
				action={
					<Button asChild variant="outline">
						<AppLink href={ADMIN_ROUTES.tracks}>
							<ArrowLeftIcon data-icon="inline-start" />
							Back to Tracks &amp; Content
						</AppLink>
					</Button>
				}
			/>
		);
	}

	const trackQuestionCount = questions.filter(
		(q) => q.trackId === track.id,
	).length;

	return (
		<div className="flex flex-col gap-6">
			<AdminPageHeader
				title={track.name}
				badge={
					<div className="flex items-center gap-2">
						<AdminStatusBadge status={track.publicationStatus} />
						<Badge variant="outline" className="font-mono">
							Pack {track.knowledgePack.activeVersion}
						</Badge>
					</div>
				}
				description={track.description}
				actions={
					<Select
						value={track.publicationStatus}
						onValueChange={(value) => {
							updateTrackStatus(track.id, value as TrackPublicationStatus);
							toast.success(`Track publication status updated to ${value}.`);
						}}
					>
						<SelectTrigger
							aria-label="Track publication status"
							className="h-9 w-40 text-xs"
						>
							<SelectValue />
						</SelectTrigger>
						<SelectContent position="popper" align="end">
							<SelectItem value="draft">Draft</SelectItem>
							<SelectItem value="in_review">In Review</SelectItem>
							<SelectItem value="published">Published</SelectItem>
							<SelectItem value="archived">Archived</SelectItem>
						</SelectContent>
					</Select>
				}
			/>

			<Tabs defaultValue="curriculum" className="gap-6">
				<TabsList
					variant="line"
					className="h-auto w-full justify-start gap-6 overflow-x-auto overflow-y-hidden border-b border-border p-0"
				>
					<TabsTrigger
						value="curriculum"
						className="h-10 flex-none px-0 text-sm after:bg-primary data-active:text-primary"
					>
						Curriculum ({track.skills.length} skills)
					</TabsTrigger>
					<TabsTrigger
						value="knowledge-pack"
						className="h-10 flex-none px-0 text-sm after:bg-primary data-active:text-primary"
					>
						Knowledge Pack ({track.knowledgePack.activeVersion})
					</TabsTrigger>
					<TabsTrigger
						value="question-bank"
						className="h-10 flex-none px-0 text-sm after:bg-primary data-active:text-primary"
					>
						Question Bank ({trackQuestionCount})
					</TabsTrigger>
				</TabsList>

				<TabsContent value="curriculum" className="mt-0">
					<CurriculumWorkspaceTab track={track} />
				</TabsContent>

				<TabsContent value="knowledge-pack" className="mt-0">
					<KnowledgePackWorkspaceTab track={track} />
				</TabsContent>

				<TabsContent value="question-bank" className="mt-0">
					<QuestionBankWorkspaceTab track={track} />
				</TabsContent>
			</Tabs>
		</div>
	);
}
