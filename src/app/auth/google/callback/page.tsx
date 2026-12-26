import type { Metadata } from "next";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { LoadingState } from "@/components/shared/QueryState";
import AuthCenteredLayout from "@/components/shells/AuthCenteredShell";
import { OAUTH_REDIRECT_COOKIE_NAME } from "@/config/auth";
import { getSafeRedirect, resolveAuthRedirect } from "@/config/routes";
import GoogleCallbackScreen from "@/features/auth/screens/GoogleCallbackScreen";
import { verifyServerAuth } from "@/server/dal";

export const metadata: Metadata = {
	title: "Signing in with Google",
};

interface GoogleCallbackPageProps {
	searchParams: Promise<{
		status?: string;
		error?: string;
	}>;
}

function decodeRedirectHint(raw: string | undefined): string | null {
	if (!raw) return null;
	try {
		return getSafeRedirect(decodeURIComponent(raw));
	} catch {
		return getSafeRedirect(raw);
	}
}

async function GoogleCallbackResolver({
	searchParams,
}: GoogleCallbackPageProps) {
	const params = await searchParams;
	const hasError =
		Boolean(params.error) ||
		(Boolean(params.status) && params.status !== "success");

	if (!hasError) {
		const auth = await verifyServerAuth();
		if (auth.status === "authenticated") {
			const cookieStore = await cookies();
			const redirectHint = decodeRedirectHint(
				cookieStore.get(OAUTH_REDIRECT_COOKIE_NAME)?.value,
			);
			redirect(resolveAuthRedirect(auth.session.user, redirectHint));
		}
	}

	return <GoogleCallbackScreen />;
}

export default function GoogleCallbackPage(props: GoogleCallbackPageProps) {
	return (
		<AuthCenteredLayout>
			<Suspense
				fallback={
					<LoadingState label="Completing Google sign-in" className="py-16" />
				}
			>
				<GoogleCallbackResolver searchParams={props.searchParams} />
			</Suspense>
		</AuthCenteredLayout>
	);
}
