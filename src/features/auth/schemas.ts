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

/** Backend OTP-based password reset schema (`POST /api/v1/auth/reset-password`). */
export const resetPasswordSchema = z
	.object({
		email: emailSchema,
		otp: otpCodeSchema,
		...newPasswordShape,
	})
	.refine((data) => data.password === data.confirmPassword, matchPasswords);

/** Backend invite activation schema (`POST /api/v1/auth/accept-invite`). */
export const acceptInviteSchema = z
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
		.refine(
			(data) => !data.currentPassword || data.password !== data.currentPassword,
			{
				path: ["password"],
				message: "New password must be different from your current password.",
			},
		)
		.refine((data) => data.password === data.confirmPassword, matchPasswords);
}

export const changePasswordSchema = createChangePasswordSchema(true);

export type LoginValues = z.infer<typeof loginSchema>;
export type RegisterValues = z.infer<typeof registerSchema>;
export type OtpValues = z.infer<typeof otpSchema>;
export type ForgotPasswordValues = z.infer<typeof forgotPasswordSchema>;
export type ResetPasswordValues = z.infer<typeof resetPasswordSchema>;
export type AcceptInviteValues = z.infer<typeof acceptInviteSchema>;
export type ChangePasswordValues = z.infer<typeof changePasswordSchema>;
