import type { ReactNode } from "react";
import ScrollToHash from "@/components/shared/ScrollToHash";
import AuthFooterLinks from "./components/AuthFooterLinks";
import AuthTopBar from "./components/AuthTopBar";
import AuthVisualPanel from "./components/AuthVisualPanel";

export default function AuthSplitLayout({ children }: { children: ReactNode }) {
	return (
		<div className="grid min-h-dvh flex-1 bg-background lg:grid-cols-2">
			<ScrollToHash />
			<div className="flex min-w-0 flex-col bg-background px-5 py-5 sm:px-10 sm:py-7 md:px-14 lg:px-10 xl:px-14 2xl:px-20">
				<AuthTopBar />
				<main
					id="main"
					className="flex flex-1 items-start justify-center py-6 sm:pt-10 sm:pb-8 lg:pt-[clamp(1.75rem,6vh,4rem)]"
				>
					<div className="auth-split-form w-full max-w-[432px]">{children}</div>
				</main>
				<AuthFooterLinks />
			</div>

			<AuthVisualPanel />
		</div>
	);
}
