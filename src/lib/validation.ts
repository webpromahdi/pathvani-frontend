import { z } from "zod";

export const passwordRequirements = [
	{
		id: "length",
		label: "At least 8 characters",
		test: (value: string) => value.length >= 8,
	},
	{
		id: "upper",
		label: "One uppercase letter",
		test: (value: string) => /[A-Z]/.test(value),
	},
	{
		id: "lower",
		label: "One lowercase letter",
		test: (value: string) => /[a-z]/.test(value),
	},
	{
		id: "number",
		label: "One number",
		test: (value: string) => /\d/.test(value),
	},
	{
		id: "symbol",
		label: "One symbol",
		test: (value: string) => /[^A-Za-z0-9]/.test(value),
	},
] as const;

export const emailSchema = z
	.string()
	.trim()
	.min(1, "Enter your email address.")
	.max(255, "Email address is too long.")
	.email("Enter a valid email address.");

export const strongPasswordSchema = z
	.string()
	.min(1, "Enter a password.")
	.max(128, "Password must be at most 128 characters.")
	.refine(
		(value) => passwordRequirements.every((rule) => rule.test(value)),
		"Password does not meet all requirements.",
	);

export const fullNameSchema = z
	.string()
	.trim()
	.min(2, "Enter your full name.")
	.max(160, "Name must be 160 characters or fewer.");

export const optionalPhoneSchema = z
	.string()
	.trim()
	.refine(
		(value) => value === "" || (value.length >= 7 && value.length <= 32),
		"Phone number must be between 7 and 32 characters.",
	)
	.refine(
		(value) => value === "" || /^\+?[0-9\s\-()]{7,32}$/.test(value),
		"Enter a valid phone number.",
	);

export const otpCodeSchema = z
	.string()
	.trim()
	.regex(/^\d{6}$/, "Enter the 6-digit code.");
