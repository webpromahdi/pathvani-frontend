"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { authClient } from "@/api/clients/auth.client";
import type {
	AcceptInviteInput,
	ChangePasswordInput,
	LoginInput,
	RegisterInput,
	ResendOtpInput,
	ResetPasswordInput,
	VerifyEmailInput,
} from "@/api/contracts/auth";
import {
	authKeys,
	clearAuthAndWorkspaceCaches,
	setAuthenticatedSessionCache,
} from "@/features/auth/lib/session-cache";

export const useLoginMutation = () => {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (input: LoginInput) => authClient.login(input),
		onSuccess: (session) => {
			setAuthenticatedSessionCache(queryClient, session);
		},
	});
};

export const useGoogleSignInMutation = () => {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (options?: { redirect?: string | null }) =>
			authClient.signInWithGoogle(options),
		onSuccess: (session) => {
			if (session) {
				setAuthenticatedSessionCache(queryClient, session);
			}
		},
	});
};

export const useRegisterMutation = () =>
	useMutation({
		mutationFn: (input: RegisterInput) => authClient.register(input),
	});

export const useVerifyEmailMutation = () => {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (input: VerifyEmailInput) => authClient.verifyEmail(input),
		onSuccess: (session) => {
			setAuthenticatedSessionCache(queryClient, session);
		},
	});
};

export const useResendCodeMutation = () =>
	useMutation({
		mutationFn: (input?: ResendOtpInput) =>
			authClient.resendVerificationCode(input),
	});

export const useForgotPasswordMutation = () =>
	useMutation({
		mutationFn: (email: string) => authClient.requestPasswordReset(email),
	});

export const useResetPasswordMutation = () => {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (input: ResetPasswordInput) => authClient.resetPassword(input),
		onSuccess: () => {
			clearAuthAndWorkspaceCaches(queryClient);
		},
	});
};

export const useAcceptInviteMutation = () => {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (input: AcceptInviteInput) =>
			authClient.acceptInvitation(input),
		onSuccess: (session) => {
			setAuthenticatedSessionCache(queryClient, session);
		},
	});
};

export const useChangePasswordMutation = () => {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (input: ChangePasswordInput) =>
			authClient.changePassword(input),
		onSuccess: (result) => {
			if (result.requiresReauth) {
				clearAuthAndWorkspaceCaches(queryClient);
			} else if (result.session) {
				setAuthenticatedSessionCache(queryClient, result.session);
			}
		},
	});
};

export const useRefreshTokenMutation = () => {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: () => authClient.refreshToken(),
		onSuccess: () => {
			void queryClient.invalidateQueries({ queryKey: authKeys.session() });
		},
	});
};

export const useLogoutMutation = () =>
	useMutation({ mutationFn: () => authClient.logout() });

export const useLogoutAllMutation = () =>
	useMutation({ mutationFn: () => authClient.logoutAll() });
