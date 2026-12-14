"use client";

import { useMutation } from "@tanstack/react-query";
import { authService } from "@/services/auth-service";
import type {
	AcceptInviteInput,
	ChangePasswordInput,
	LoginInput,
	RegisterInput,
} from "@/types/auth";

export const useLoginMutation = () =>
	useMutation({ mutationFn: (input: LoginInput) => authService.login(input) });

export const useGoogleSignInMutation = () =>
	useMutation({ mutationFn: () => authService.signInWithGoogle() });

export const useRegisterMutation = () =>
	useMutation({
		mutationFn: (input: RegisterInput) => authService.register(input),
	});

export const useVerifyEmailMutation = () =>
	useMutation({ mutationFn: (code: string) => authService.verifyEmail(code) });

export const useResendCodeMutation = () =>
	useMutation({ mutationFn: () => authService.resendVerificationCode() });

export const useForgotPasswordMutation = () =>
	useMutation({
		mutationFn: (email: string) => authService.requestPasswordReset(email),
	});

export const useResetPasswordMutation = () =>
	useMutation({
		mutationFn: ({ token, password }: { token: string; password: string }) =>
			authService.resetPassword(token, password),
	});

export const useAcceptInviteMutation = () =>
	useMutation({
		mutationFn: (input: AcceptInviteInput) =>
			authService.acceptInvitation(input),
	});

export const useChangePasswordMutation = () =>
	useMutation({
		mutationFn: (input: ChangePasswordInput) =>
			authService.changePassword(input),
	});

export const useLogoutMutation = () =>
	useMutation({ mutationFn: () => authService.logout() });
