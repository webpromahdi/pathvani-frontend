import { cookies } from "next/headers";

export const SESSION_COOKIE_NAME = "pathvani_session";

/**
 * Reads the opaque session cookie on the server.
 * Used by the Next.js 16 Data Access Layer once the backend issues HttpOnly cookies.
 */
export async function getSessionCookie(): Promise<string | null> {
	const cookieStore = await cookies();
	return cookieStore.get(SESSION_COOKIE_NAME)?.value ?? null;
}
