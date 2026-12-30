"use client";

import { useMutation } from "@tanstack/react-query";
import { ArrowLeftIcon, BookOpenIcon } from "lucide-react";
import { toast } from "sonner";
import { adminClient } from "@/api/clients/admin.client";
import { getErrorMessage } from "@/api/errors";
import AppLink from "@/components/shared/AppLink";
import { ErrorState, LoadingState } from "@/components/shared/QueryState";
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
import AdminEmptyState from "@/features/admin/shared/components/AdminEmptyState";
import AdminPageHeader from "@/features/admin/shared/components/AdminPageHeader";
import AdminStatusBadge from "@/features/admin/shared/components/AdminStatusBadge";
import {
	useAdminQuestionBank,
	useAdminTrackDetail,
	useInvalidateAdmin,
} from "@/features/admin/shared/hooks/use-admin-queries";
import CurriculumWorkspaceTab from "@/features/admin/tracks/components/CurriculumWorkspaceTab";
import KnowledgePackWorkspaceTab from "@/features/admin/tracks/components/KnowledgePackWorkspaceTab";
import QuestionBankWorkspaceTab from "@/features/admin/tracks/components/QuestionBankWorkspaceTab";

export default function AdminTrackDetailScreen({
	trackId,
}: {
	trackId: string;
}) {
	const invalidate = useInvalidateAdmin();
	const detailQuery = useAdminTrackDetail(trackId);
	const questionsCountQuery = useAdminQuestionBank({
		careerTrackId: trackId,
		page: 1,
		limit: 1,
	});

	const updateStatusMutation = useMutation({
		mutationFn: (isActive: boolean) =>
			adminClient.updateCareerTrack(trackId, { isActive }),
		onSuccess: (updated) => {
			toast.success(
				updated.isActive
					? "Career Track published and active."
					: "Career Track moved to Draft (inactive).",
			);
			invalidate.tracks();
		},
		onError: (err) => toast.error(getErrorMessage(err)),
	});

	if (detailQuery.isLoading) {
		return <LoadingState label="Loading Career Track workspace..." />;
	}

	if (detailQuery.isError) {
		return (
			<ErrorState
				title="Unable to load Career Track"
				description={getErrorMessage(detailQuery.error)}
				onRetry={() => void detailQuery.refetch()}
			/>
		);
	}

	const detail = detailQuery.data;
	if (!detail) {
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

	const track = detail.careerTrack;
	const trackQuestionCount = questionsCountQuery.data?.meta.total ?? 0;

	return (
		<div className="flex flex-col gap-6">
			<AdminPageHeader
				title={track.name}
				badge={
					<div className="flex items-center gap-2">
						<AdminStatusBadge status={track.isActive ? "published" : "draft"} />
						{detail.activePack ? (
							<Badge variant="outline" className="font-mono">
								Pack {detail.activePack.version}
							</Badge>
						) : null}
					</div>
				}
				description={track.description}
				actions={
					<Select
						value={track.isActive ? "published" : "draft"}
						disabled={updateStatusMutation.isPending}
						onValueChange={(value) =>
							updateStatusMutation.mutate(value === "published")
						}
					>
						<SelectTrigger
							aria-label="Track publication status"
							className="h-9 w-40 text-xs"
						>
							<SelectValue />
						</SelectTrigger>
						<SelectContent position="popper" align="end">
							<SelectItem value="draft">Draft (Inactive)</SelectItem>
							<SelectItem value="published">Published (Active)</SelectItem>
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
						Curriculum ({detail.skillTree.length} skills)
					</TabsTrigger>
					<TabsTrigger
						value="knowledge-pack"
						className="h-10 flex-none px-0 text-sm after:bg-primary data-active:text-primary"
					>
						Knowledge Pack ({detail.activePack?.version ?? "None"})
					</TabsTrigger>
					<TabsTrigger
						value="question-bank"
						className="h-10 flex-none px-0 text-sm after:bg-primary data-active:text-primary"
					>
						Question Bank ({trackQuestionCount})
					</TabsTrigger>
				</TabsList>

				<TabsContent value="curriculum" className="mt-0">
					<CurriculumWorkspaceTab trackDetail={detail} />
				</TabsContent>

				<TabsContent value="knowledge-pack" className="mt-0">
					<KnowledgePackWorkspaceTab trackDetail={detail} />
				</TabsContent>

				<TabsContent value="question-bank" className="mt-0">
					<QuestionBankWorkspaceTab trackDetail={detail} />
				</TabsContent>
			</Tabs>
		</div>
	);
}
