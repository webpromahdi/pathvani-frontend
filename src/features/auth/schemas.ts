import { z } from "zod";
import {
	emailSchema,
	fullNameSchema,
	optionalPhoneSchema,
	otpCodeSchema,
	strongPasswordSchema,
} from "@/lib/validation";

export const loginSchema = z.object({
	email: emailSchema,
	password: z
		.string()
		.min(1, "Enter your password.")
		.max(128, "Password is too long."),
});

export const registerSchema = z
	.object({
		fullName: fullNameSchema,
		email: emailSchema,
		phone: optionalPhoneSchema,
		password: strongPasswordSchema,
		confirmPassword: z.string().min(1, "Confirm your password."),
		acceptTerms: z
			.boolean()
			.refine(
				(value) => value,
				"Accept the Terms and Privacy Policy to continue.",
			),
	})
	.refine((data) => data.password === data.confirmPassword, {
		path: ["confirmPassword"],
		message: "Passwords do not match.",
	});

export const otpSchema = z.object({
	code: otpCodeSchema,
});

export const forgotPasswordSchema = z.object({ email: emailSchema });

const newPasswordShape = {
	password: strongPasswordSchema,
	confirmPassword: z.string().min(1, "Confirm your new password."),
};

const matchPasswords = {
	path: ["confirmPassword"],
	message: "Passwords do not match.",
};

/** Mock token-link password reset schema. */
export const resetPasswordMockSchema = z
	.object(newPasswordShape)
	.refine((data) => data.password === data.confirmPassword, matchPasswords);

/** Backend OTP-based password reset schema (`POST /api/v1/auth/reset-password`). */
export const resetPasswordSchema = z
	.object({
		email: emailSchema,
		otp: otpCodeSchema,
		...newPasswordShape,
	})
	.refine((data) => data.password === data.confirmPassword, matchPasswords);

/** Mock temporary-password invite acceptance schema. */
export const acceptInviteMockSchema = z.object({
	fullName: fullNameSchema,
	temporaryPassword: z
		.string()
		.min(1, "Enter the temporary password from your invitation."),
});

/** Backend invite activation schema (`POST /api/v1/auth/accept-invite`). */
export const acceptInviteHttpSchema = z
	.object({
		email: emailSchema,
		inviteToken: z
			.string()
			.trim()
			.min(16, "Invalid invitation link.")
			.max(256, "Invalid invitation link."),
		...newPasswordShape,
	})
	.refine((data) => data.password === data.confirmPassword, matchPasswords);

export function createChangePasswordSchema(requireCurrentPassword: boolean) {
	return z
		.object({
			currentPassword: requireCurrentPassword
				? z
						.string()
						.min(1, "Enter your current password.")
						.max(128, "Password is too long.")
				: z.string().max(128, "Password is too long."),
			...newPasswordShape,
		})
		.refine((data) => data.password === data.confirmPassword, matchPasswords);
}

export const changePasswordSchema = createChangePasswordSchema(true);

export type LoginValues = z.infer<typeof loginSchema>;
export type RegisterValues = z.infer<typeof registerSchema>;
export type OtpValues = z.infer<typeof otpSchema>;
export type ForgotPasswordValues = z.infer<typeof forgotPasswordSchema>;
export type ResetPasswordValues = z.infer<typeof resetPasswordSchema>;
export type ResetPasswordMockValues = z.infer<typeof resetPasswordMockSchema>;
export type AcceptInviteMockValues = z.infer<typeof acceptInviteMockSchema>;
export type AcceptInviteHttpValues = z.infer<typeof acceptInviteHttpSchema>;
export type ChangePasswordValues = z.infer<typeof changePasswordSchema>;
