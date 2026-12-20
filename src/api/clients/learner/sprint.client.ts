import type { ApiResponse } from "@/api/contracts/api";
import type {
	CancelSelfPauseResult,
	DeclareSelfPauseInput,
	DeclareSelfPauseResult,
	ExtendedPauseRequestView,
	GenerateSprintInput,
	RecordPreparationActivityInput,
	RecordPreparationActivityResult,
	RequestExtendedPauseInput,
	ResumePreparationResult,
	SprintWeekResponse,
	SubmitExtendedPauseResult,
	UpdateSprintScheduleInput,
	UpdateSprintScheduleResult,
} from "@/api/contracts/learner/sprint";
import { httpRequest, unwrapEnvelope } from "@/api/http-client";
import { isMockMode } from "@/config/env";
import { sprintService } from "@/mocks/handlers/learner/sprint.handler";

type Unwrapped<T> = T extends Promise<ApiResponse<infer D>> ? D : never;
export type PauseSummaryPayload = Unwrapped<
	ReturnType<typeof sprintService.getPauseSummary>
>;

export const sprintClient = {
	getCurrentWeekSprint: (): Promise<SprintWeekResponse> =>
		isMockMode
			? unwrapEnvelope(sprintService.getCurrentWeekSprint())
			: httpRequest<SprintWeekResponse>("/api/v1/sprints/current"),

	getSprintWeek: (weekNumber: number): Promise<SprintWeekResponse> =>
		isMockMode
			? unwrapEnvelope(sprintService.getSprintWeek(weekNumber))
			: httpRequest<SprintWeekResponse>(`/api/v1/sprints/weeks/${weekNumber}`),

	generateWeeklySprint: (
		input: GenerateSprintInput = {},
	): Promise<SprintWeekResponse> =>
		isMockMode
			? unwrapEnvelope(sprintService.generateWeeklySprint(input))
			: httpRequest<SprintWeekResponse>("/api/v1/sprints/generate", {
					method: "POST",
					body: input,
				}),

	updateSprintSchedule: (
		input: UpdateSprintScheduleInput,
	): Promise<UpdateSprintScheduleResult> =>
		isMockMode
			? unwrapEnvelope(sprintService.updateSprintSchedule(input))
			: httpRequest<UpdateSprintScheduleResult>("/api/v1/sprints/schedule", {
					method: "PUT",
					body: input,
				}),

	recordPreparationActivity: (
		input: RecordPreparationActivityInput,
	): Promise<RecordPreparationActivityResult> =>
		isMockMode
			? unwrapEnvelope(sprintService.recordPreparationActivity(input))
			: httpRequest<RecordPreparationActivityResult>(
					"/api/v1/sprints/activity",
					{
						method: "POST",
						body: input,
					},
				),

	getPauseSummary: (): Promise<PauseSummaryPayload> =>
		isMockMode
			? unwrapEnvelope(sprintService.getPauseSummary())
			: httpRequest<PauseSummaryPayload>("/api/v1/sprints/pauses/summary"),

	declareSelfPause: (
		input: DeclareSelfPauseInput,
	): Promise<DeclareSelfPauseResult> =>
		isMockMode
			? unwrapEnvelope(sprintService.declareSelfPause(input))
			: httpRequest<DeclareSelfPauseResult>("/api/v1/sprints/pauses/self", {
					method: "POST",
					body: input,
				}),

	cancelSelfPause: (calendarDate: string): Promise<CancelSelfPauseResult> =>
		isMockMode
			? unwrapEnvelope(sprintService.cancelSelfPause(calendarDate))
			: httpRequest<CancelSelfPauseResult>(
					`/api/v1/sprints/pauses/self/${encodeURIComponent(calendarDate)}`,
					{ method: "DELETE" },
				),

	submitExtendedPauseRequest: (
		input: RequestExtendedPauseInput,
	): Promise<SubmitExtendedPauseResult> =>
		isMockMode
			? unwrapEnvelope(sprintService.submitExtendedPauseRequest(input))
			: httpRequest<SubmitExtendedPauseResult>(
					"/api/v1/sprints/pauses/extended",
					{ method: "POST", body: input },
				),

	listExtendedPauseRequests: (): Promise<ExtendedPauseRequestView[]> =>
		isMockMode
			? unwrapEnvelope(sprintService.listExtendedPauseRequests())
			: httpRequest<ExtendedPauseRequestView[]>(
					"/api/v1/sprints/pauses/extended",
				),

	resumePreparation: (pauseId?: string): Promise<ResumePreparationResult> =>
		isMockMode
			? unwrapEnvelope(sprintService.resumePreparation(pauseId))
			: httpRequest<ResumePreparationResult>("/api/v1/sprints/pauses/resume", {
					method: "POST",
					body: pauseId ? { pauseId } : {},
				}),
};
