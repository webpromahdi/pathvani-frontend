"use client";

import { useMutation } from "@tanstack/react-query";
import { authClient } from "@/api/clients/auth.client";
import type {
	AcceptInviteInput,
	ChangePasswordInput,
	LoginInput,
	RegisterInput,
} from "@/api/contracts/auth";

export const useLoginMutation = () =>
	useMutation({ mutationFn: (input: LoginInput) => authClient.login(input) });

export const useGoogleSignInMutation = () =>
	useMutation({ mutationFn: () => authClient.signInWithGoogle() });

export const useRegisterMutation = () =>
	useMutation({
		mutationFn: (input: RegisterInput) => authClient.register(input),
	});

export const useVerifyEmailMutation = () =>
	useMutation({ mutationFn: (code: string) => authClient.verifyEmail(code) });

export const useResendCodeMutation = () =>
	useMutation({ mutationFn: () => authClient.resendVerificationCode() });

export const useForgotPasswordMutation = () =>
	useMutation({
		mutationFn: (email: string) => authClient.requestPasswordReset(email),
	});

export const useResetPasswordMutation = () =>
	useMutation({
		mutationFn: ({ token, password }: { token: string; password: string }) =>
			authClient.resetPassword(token, password),
	});

export const useAcceptInviteMutation = () =>
	useMutation({
		mutationFn: (input: AcceptInviteInput) =>
			authClient.acceptInvitation(input),
	});

export const useChangePasswordMutation = () =>
	useMutation({
		mutationFn: (input: ChangePasswordInput) =>
			authClient.changePassword(input),
	});

export const useLogoutMutation = () =>
	useMutation({ mutationFn: () => authClient.logout() });
