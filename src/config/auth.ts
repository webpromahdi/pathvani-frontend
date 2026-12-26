/** Backend-issued HttpOnly auth cookie names (source of truth: pathvani-backend/src/utils/cookies.ts). */
export const ACCESS_TOKEN_COOKIE_NAME = "accessToken";
export const REFRESH_TOKEN_COOKIE_NAME = "refreshToken";

/** Resend cooldown default for email OTP verification codes (seconds). */
export const OTP_RESEND_SECONDS = 60;

/** Backend OAuth entry route for top-level browser redirect. */
export const GOOGLE_AUTH_ENDPOINT = "/api/v1/auth/google";

/**
 * Non-credential UI navigation hint stored transiently across the Google OAuth
 * redirect round-trip, validated via `getSafeRedirect` on return.
 */
export const OAUTH_REDIRECT_STORAGE_KEY = "pathvani.auth.oauth_redirect";
export const OAUTH_REDIRECT_COOKIE_NAME = "pathvani_oauth_redirect";

export type AuthSplitVisualVariant = "login" | "register";

export type AuthSplitVisualConfig = {
	heading: string;
	caption: string;
	imageSrc: string;
	imageAlt: string;
};

/**
 * Right-side visual panel copy and photography for the split auth screens.
 * Update `imageSrc` / `imageAlt` here to swap either screen's visual asset.
 */
export const AUTH_SPLIT_VISUALS: Record<
	AuthSplitVisualVariant,
	AuthSplitVisualConfig
> = {
	login: {
		heading: "Welcome back to your journey.",
		caption: "Continue your preparation and track your progress.",
		imageSrc: "/auth.png",
		imageAlt:
			"Learner participating in a live online career mentoring and mock interview session",
	},
	register: {
		heading: "Your path to job readiness",
		caption:
			"Discover your skills. Build your confidence. Prove your readiness.",
		imageSrc: "/registration-image.png",
		imageAlt:
			"Learner taking notes while reviewing her Pathvani Skill Gap Report on a laptop",
	},
};
