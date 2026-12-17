import type { ReactNode } from "react";
import ScrollToHash from "@/components/shared/ScrollToHash";
import AuthFooterLinks from "./components/AuthFooterLinks";
import AuthTopBar from "./components/AuthTopBar";
import AuthVisualPanel from "./components/AuthVisualPanel";

export default function AuthSplitLayout({ children }: { children: ReactNode }) {
	return (
		<div className="grid min-h-svh bg-background lg:grid-cols-2">
			<ScrollToHash />
			<div className="flex min-w-0 flex-col bg-background px-5 py-5 sm:px-10 sm:py-8 md:px-14 lg:px-12 xl:px-16 2xl:px-20">
				<AuthTopBar />
				<main
					id="main"
					className="flex flex-1 items-start justify-center py-8 sm:items-center sm:py-12 lg:py-12"
				>
					<div className="auth-split-form w-full max-w-[420px]">{children}</div>
				</main>
				<AuthFooterLinks />
			</div>

			<AuthVisualPanel />
		</div>
	);
}
