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
	.email("Enter a valid email address.");

export const strongPasswordSchema = z
	.string()
	.min(1, "Enter a password.")
	.refine(
		(value) => passwordRequirements.every((rule) => rule.test(value)),
		"Password does not meet all requirements.",
	);

export const fullNameSchema = z
	.string()
	.trim()
	.min(2, "Enter your full name.")
	.max(80, "Name must be 80 characters or fewer.");
