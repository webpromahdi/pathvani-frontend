"use client";

import Image from "next/image";
import { usePathname } from "next/navigation";
import { AUTH_SPLIT_VISUALS, type AuthSplitVisualVariant } from "@/config/auth";
import { ROUTES } from "@/config/routes";

type AuthVisualPanelProps = {
	variant?: AuthSplitVisualVariant;
};

/**
 * Shared right-side visual panel for the split authentication layout (Login and Registration).
 * Outer `<aside>` spans the full grid row height with brand primary background so taller forms
 * never expose whitespace below the panel, while the inner viewport container stays sticky.
 */
export default function AuthVisualPanel({ variant }: AuthVisualPanelProps) {
	const pathname = usePathname();
	const resolvedVariant: AuthSplitVisualVariant =
		variant ?? (pathname.startsWith(ROUTES.register) ? "register" : "login");
	const content = AUTH_SPLIT_VISUALS[resolvedVariant];

	return (
		<aside
			aria-label="About Pathvani"
			className="hidden bg-primary text-primary-foreground lg:block"
		>
			<div
				className="sticky top-0 flex h-dvh w-full flex-col items-center justify-center overflow-hidden bg-primary px-10 py-8 xl:px-14 xl:py-10 2xl:px-20"
				style={{
					backgroundImage:
						"linear-gradient(155deg, color-mix(in oklab, var(--primary) 86%, var(--color-primary-strong)) 0%, var(--primary) 48%, var(--color-primary-strong) 100%)",
				}}
			>
				{/* Subtle ambient glow (low intensity) */}
				<div
					aria-hidden="true"
					className="pointer-events-none absolute inset-0"
					style={{
						backgroundImage: [
							"radial-gradient(ellipse 65% 50% at 58% 52%, color-mix(in oklab, var(--highlight) 11%, transparent) 0%, color-mix(in oklab, var(--highlight) 4%, transparent) 46%, transparent 72%)",
							"radial-gradient(circle at 90% 85%, color-mix(in oklab, var(--highlight) 10%, transparent) 0%, transparent 52%)",
						].join(", "),
					}}
				/>

				{/* Soft curved corner arcs with restrained visual weight */}
				<div
					aria-hidden="true"
					className="pointer-events-none absolute -right-28 -bottom-56 h-[380px] w-[520px] -rotate-12 rounded-[100%] border-t border-l border-highlight/20"
					style={{
						background:
							"radial-gradient(ellipse 75% 70% at 32% 18%, color-mix(in oklab, var(--highlight) 14%, transparent) 0%, color-mix(in oklab, var(--primary) 55%, transparent) 55%, transparent 100%)",
					}}
				/>
				<div
					aria-hidden="true"
					className="pointer-events-none absolute -right-14 -bottom-68 h-[320px] w-[420px] -rotate-6 rounded-[100%] border-t border-primary-foreground/10"
					style={{
						background:
							"radial-gradient(ellipse 80% 70% at 36% 16%, color-mix(in oklab, var(--highlight) 9%, transparent) 0%, color-mix(in oklab, var(--color-primary-strong) 70%, transparent) 65%, transparent 100%)",
					}}
				/>

				{/* Main content stack */}
				<div className="relative z-10 mx-auto flex w-full max-w-[min(100%,560px,64svh)] flex-col">
					<div className="flex flex-col items-start gap-3">
						<h2 className="text-[clamp(1.625rem,1.2rem+1.3vw,2.25rem)] leading-[1.12] font-bold tracking-[-0.025em] text-balance text-primary-foreground">
							{content.heading}
						</h2>
						<span aria-hidden="true" className="h-[3px] w-14 bg-highlight" />
					</div>

					<div className="relative mt-6 w-full xl:mt-7">
						<div
							className="relative aspect-[4/3] w-full overflow-hidden border border-primary-foreground/15 bg-primary-foreground/5"
							style={{
								boxShadow:
									"0 20px 48px -16px color-mix(in oklab, var(--foreground) 55%, transparent)",
							}}
						>
							<Image
								src={content.imageSrc}
								alt={content.imageAlt}
								fill
								preload
								fetchPriority="high"
								sizes="(max-width: 1023px) 0px, 50vw"
								className="object-cover object-center"
							/>
						</div>
					</div>

					<p className="mt-6 text-center text-sm/relaxed font-normal text-primary-foreground/90 xl:mt-7 xl:text-[15px]/relaxed">
						{content.caption}
					</p>
				</div>
			</div>
		</aside>
	);
}
