import {
	type BackendAuthUser,
	mapBackendUserToAccount,
	type UserAccount,
} from "@/api/contracts/auth";
import { httpRequest } from "@/api/http-client";

export interface UpdateMyProfileInput {
	fullName?: string;
	phone?: string | null;
	city?: string;
}

export interface UserMutationResult {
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

export function buildUpdateUserProfilePayload(
	input: UpdateMyProfileInput,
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

export const userClient = {
	updateProfile: async (
		input: UpdateMyProfileInput,
		options?: { baseUrl?: string },
	): Promise<UserMutationResult> => {
		const data = await httpRequest<{ user: BackendAuthUser }>(
			"/api/v1/users/me",
			{
				method: "PATCH",
				baseUrl: options?.baseUrl,
				body: buildUpdateUserProfilePayload(input),
			},
		);
		return {
			user: mapBackendUserToAccount(data.user),
			rawUser: data.user,
		};
	},

	uploadAvatar: async (
		file: Blob,
		fileName = "avatar.png",
		options?: { baseUrl?: string },
	): Promise<UserMutationResult> => {
		const formData = new FormData();
		formData.append("avatar", file, fileName);

		const data = await httpRequest<{ user: BackendAuthUser }>(
			"/api/v1/users/me/avatar",
			{
				method: "PUT",
				baseUrl: options?.baseUrl,
				body: formData,
			},
		);
		return {
			user: mapBackendUserToAccount(data.user),
			rawUser: data.user,
		};
	},

	deleteAvatar: async (options?: {
		baseUrl?: string;
	}): Promise<UserMutationResult> => {
		const data = await httpRequest<{ user: BackendAuthUser }>(
			"/api/v1/users/me/avatar",
			{
				method: "DELETE",
				baseUrl: options?.baseUrl,
			},
		);
		return {
			user: mapBackendUserToAccount(data.user),
			rawUser: data.user,
		};
	},
};
