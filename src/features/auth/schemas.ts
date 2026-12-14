import { z } from "zod";
import {
	emailSchema,
	fullNameSchema,
	strongPasswordSchema,
} from "@/lib/validation";

export const loginSchema = z.object({
	email: emailSchema,
	password: z.string().min(1, "Enter your password."),
});

export const registerSchema = z
	.object({
		fullName: fullNameSchema,
		email: emailSchema,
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
	code: z.string().regex(/^\d{6}$/, "Enter the 6-digit code."),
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

export const resetPasswordSchema = z
	.object(newPasswordShape)
	.refine((data) => data.password === data.confirmPassword, matchPasswords);

export const acceptInviteSchema = z.object({
	fullName: fullNameSchema,
	temporaryPassword: z
		.string()
		.min(1, "Enter the temporary password from your invitation."),
});

export const changePasswordSchema = z
	.object({
		currentPassword: z.string().min(1, "Enter your current password."),
		...newPasswordShape,
	})
	.refine((data) => data.password === data.confirmPassword, matchPasswords);

export type LoginValues = z.infer<typeof loginSchema>;
export type RegisterValues = z.infer<typeof registerSchema>;
export type OtpValues = z.infer<typeof otpSchema>;
export type ForgotPasswordValues = z.infer<typeof forgotPasswordSchema>;
export type ResetPasswordValues = z.infer<typeof resetPasswordSchema>;
export type AcceptInviteValues = z.infer<typeof acceptInviteSchema>;
export type ChangePasswordValues = z.infer<typeof changePasswordSchema>;
