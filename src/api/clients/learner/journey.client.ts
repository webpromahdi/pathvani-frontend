import {
	type BackendAuthUser,
	mapBackendUserToAccount,
	type UserAccount,
} from "@/api/contracts/auth";
import type {
	Enrollment,
	StudySchedule,
	WeeklyHours,
} from "@/api/contracts/learner/enrollment";
import {
	type BackendCareerTrackOverviewResponse,
	type BackendLearnerJourneyResponse,
	type CareerTrackOverview,
	type LearnerJourney,
	mapBackendCareerTrackOverview,
	mapBackendLearnerJourney,
} from "@/api/contracts/learner/learner";
import { httpRequest } from "@/api/http-client";
import { enrollmentClient } from "./enrollment.client";

export interface ProfileUpdateInput {
	fullName?: string;
	phone?: string | null;
	city?: string;
}

export interface PreferencesInput {
	weeklyHours: WeeklyHours;
	preferredSchedule: StudySchedule;
	preparationPreferences: string[];
}

export interface UpdateMyProfileResult {
	user: UserAccount;
	rawUser: BackendAuthUser;
}

interface BackendUpdateProfilePayload {
	fullName?: string;
	phone?: string | null;
	profile?: {
		city?: string;
	};
}

export function buildUpdateMyProfilePayload(
	input: ProfileUpdateInput,
): BackendUpdateProfilePayload {
	const body: BackendUpdateProfilePayload = {};

	if (input.fullName !== undefined) {
		body.fullName = input.fullName.trim();
	}
	if (input.phone !== undefined) {
		if (input.phone === null) {
			body.phone = null;
		} else {
			const trimmed = input.phone.trim();
			body.phone = trimmed.length > 0 ? trimmed : null;
		}
	}
	if (input.city !== undefined) {
		body.profile = { city: input.city.trim() };
	}

	return body;
}

export const learnerJourneyClient = {
	getJourney: async (options?: {
		enrollmentId?: string;
		baseUrl?: string;
	}): Promise<LearnerJourney> => {
		const data = await httpRequest<BackendLearnerJourneyResponse>(
			"/api/v1/learner/journey",
			{
				method: "GET",
				baseUrl: options?.baseUrl,
				query: options?.enrollmentId
					? { enrollmentId: options.enrollmentId }
					: undefined,
			},
		);
		return mapBackendLearnerJourney(data);
	},

	getCareerTrackOverview: async (
		enrollmentId: string,
		options?: { baseUrl?: string },
	): Promise<CareerTrackOverview> => {
		const data = await httpRequest<BackendCareerTrackOverviewResponse>(
			`/api/v1/enrollments/${encodeURIComponent(enrollmentId)}/career-track-overview`,
			{
				method: "GET",
				baseUrl: options?.baseUrl,
			},
		);
		return mapBackendCareerTrackOverview(data);
	},

	updateProfile: async (
		input: ProfileUpdateInput,
		options?: { baseUrl?: string },
	): Promise<UpdateMyProfileResult> => {
		const data = await httpRequest<{ user: BackendAuthUser }>(
			"/api/v1/users/me",
			{
				method: "PATCH",
				baseUrl: options?.baseUrl,
				body: buildUpdateMyProfilePayload(input),
			},
		);
		return {
			user: mapBackendUserToAccount(data.user),
			rawUser: data.user,
		};
	},

	updatePreferences: (
		enrollmentId: string,
		input: PreferencesInput,
		options?: { baseUrl?: string },
	): Promise<Enrollment> =>
		enrollmentClient.updateIntakeProfile(enrollmentId, input, options),
};
