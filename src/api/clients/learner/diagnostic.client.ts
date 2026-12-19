import type { ResponseMap } from "@/api/contracts/assessment";
import type {
	DiagnosticAttempt,
	SkillGapReport,
} from "@/api/contracts/learner/diagnostic";
import { httpRequest, unwrapEnvelope } from "@/api/http-client";
import { isMockMode } from "@/config/env";
import {
	type DiagnosticSession,
	diagnosticService,
} from "@/mocks/handlers/learner/diagnostic.handler";

export type { DiagnosticSession };

export const diagnosticClient = {
	getSession: (): Promise<DiagnosticSession> =>
		isMockMode
			? unwrapEnvelope(diagnosticService.getSession())
			: httpRequest<DiagnosticSession>("/api/v1/diagnostics/session"),

	startAttempt: (): Promise<DiagnosticAttempt> =>
		isMockMode
			? unwrapEnvelope(diagnosticService.startAttempt())
			: httpRequest<DiagnosticAttempt>("/api/v1/diagnostics/attempts", {
					method: "POST",
				}),

	saveDraft: (input: {
		responses: ResponseMap;
		currentIndex: number;
		flaggedQuestionIds?: string[];
	}): Promise<DiagnosticAttempt> =>
		isMockMode
			? unwrapEnvelope(diagnosticService.saveDraft(input))
			: httpRequest<DiagnosticAttempt>("/api/v1/diagnostics/attempts/draft", {
					method: "PATCH",
					body: input,
				}),

	submit: (input: {
		responses: ResponseMap;
		flaggedQuestionIds?: string[];
	}): Promise<SkillGapReport> =>
		isMockMode
			? unwrapEnvelope(diagnosticService.submit(input))
			: httpRequest<SkillGapReport>("/api/v1/diagnostics/attempts/submit", {
					method: "POST",
					body: input,
				}),

	getReport: (): Promise<SkillGapReport> =>
		isMockMode
			? unwrapEnvelope(diagnosticService.getReport())
			: httpRequest<SkillGapReport>("/api/v1/diagnostics/report"),
};
