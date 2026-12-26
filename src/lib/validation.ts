import { z } from "zod";

export const passwordRequirements = [
	{
		id: "length",
		label: "At least 8 characters",
		missingLabel: "at least 8 characters",
		test: (value: string) => value.length >= 8,
	},
	{
		id: "upper",
		label: "One uppercase letter (A-Z)",
		missingLabel: "an uppercase letter (A-Z)",
		test: (value: string) => /[A-Z]/.test(value),
	},
	{
		id: "lower",
		label: "One lowercase letter (a-z)",
		missingLabel: "a lowercase letter (a-z)",
		test: (value: string) => /[a-z]/.test(value),
	},
	{
		id: "number",
		label: "One number (0-9)",
		missingLabel: "a number (0-9)",
		test: (value: string) => /\d/.test(value),
	},
	{
		id: "symbol",
		label: "One special character (e.g. !@#$%)",
		missingLabel: "a special character (e.g. !@#$%)",
		test: (value: string) => /[^A-Za-z0-9]/.test(value),
	},
] as const;

function formatMissingList(items: string[]): string {
	if (items.length === 0) return "";
	if (items.length === 1) return items[0] ?? "";
	if (items.length === 2) return `${items[0]} and ${items[1]}`;
	return `${items.slice(0, -1).join(", ")}, and ${items[items.length - 1]}`;
}

export function getMissingPasswordMessage(value: string): string | null {
	if (value.length === 0) {
		return "Enter a password.";
	}
	if (value.length > 128) {
		return "Password must be at most 128 characters.";
	}
	const missing = passwordRequirements
		.filter((rule) => !rule.test(value))
		.map((rule) => rule.missingLabel);
	if (missing.length === 0) {
		return null;
	}
	return `Password must include ${formatMissingList(missing)}.`;
}

export const emailSchema = z
	.string()
	.trim()
	.min(1, "Enter your email address.")
	.max(255, "Email address is too long.")
	.email("Enter a valid email address.");

export const strongPasswordSchema = z.string().superRefine((value, ctx) => {
	const message = getMissingPasswordMessage(value);
	if (message) {
		ctx.addIssue({
			code: "custom",
			message,
		});
	}
});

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
	)
	.refine(
		(value) =>
			value === "" ||
			value.replace(/[\s\-()]/g, "").replace(/^\+/, "").length >= 7,
		"Phone number must contain at least 7 digits.",
	);

export const otpCodeSchema = z
	.string()
	.trim()
	.regex(/^\d{6}$/, "Enter the 6-digit code.");
