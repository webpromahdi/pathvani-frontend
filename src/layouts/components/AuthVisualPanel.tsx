import Image from "next/image";

/**
 * Shared right-side visual panel for the split authentication layout (Login and Registration).
 * Renders purely CSS-driven brand ambient lighting around the peer mock interview photograph.
 */
export default function AuthVisualPanel() {
	return (
		<aside
			aria-label="About Pathvani"
			className="relative hidden overflow-hidden bg-primary text-white lg:sticky lg:top-0 lg:flex lg:h-svh lg:flex-col lg:items-center lg:justify-center lg:px-10 lg:py-10 xl:px-14 xl:py-14 2xl:px-20"
			style={{
				backgroundImage:
					"linear-gradient(155deg, #2b005a 0%, #35006f 48%, #260050 100%)",
			}}
		>
			{/* Ambient magenta radial glow behind the photograph */}
			<div
				aria-hidden="true"
				className="pointer-events-none absolute inset-0"
				style={{
					backgroundImage: [
						"radial-gradient(ellipse 68% 54% at 56% 50%, rgba(240, 0, 216, 0.30) 0%, rgba(160, 12, 190, 0.14) 44%, transparent 72%)",
						"radial-gradient(circle at 88% 36%, rgba(240, 0, 216, 0.20) 0%, transparent 48%)",
					].join(", "),
				}}
			/>

			{/* Soft curved gradient accent near the bottom-right corner */}
			<div
				aria-hidden="true"
				className="pointer-events-none absolute -right-28 -bottom-52 h-[380px] w-[520px] -rotate-12 rounded-[100%] border-t border-l border-[#f000d8]/25 opacity-90"
				style={{
					background:
						"radial-gradient(ellipse 75% 70% at 32% 18%, rgba(240, 0, 216, 0.36) 0%, rgba(120, 8, 168, 0.26) 38%, rgba(53, 0, 111, 0.72) 72%, rgba(36, 0, 77, 0.92) 100%)",
					boxShadow: "0 -10px 44px -8px rgba(240, 0, 216, 0.24)",
				}}
			/>
			<div
				aria-hidden="true"
				className="pointer-events-none absolute -right-16 -bottom-64 h-[320px] w-[420px] -rotate-6 rounded-[100%] border-t border-white/10"
				style={{
					background:
						"radial-gradient(ellipse 80% 70% at 36% 16%, rgba(240, 0, 216, 0.22) 0%, rgba(53, 0, 111, 0.65) 60%, rgba(32, 0, 68, 0.95) 100%)",
				}}
			/>

			{/* Main content stack */}
			<div className="relative z-10 mx-auto flex w-full max-w-[min(100%,560px,68svh)] flex-col">
				<div className="flex flex-col items-start gap-3.5">
					<h2 className="text-[clamp(1.75rem,1.25rem+1.35vw,2.35rem)] leading-[1.12] font-bold tracking-[-0.025em] text-balance text-white">
						Your path to job readiness
					</h2>
					<span aria-hidden="true" className="h-1 w-14 bg-highlight" />
				</div>

				<div className="relative mt-7 w-full lg:mt-8 xl:mt-9">
					<div
						aria-hidden="true"
						className="pointer-events-none absolute -inset-3 opacity-60 blur-2xl"
						style={{
							background:
								"radial-gradient(ellipse at center, rgba(240, 0, 216, 0.32) 0%, rgba(92, 0, 168, 0.20) 55%, transparent 80%)",
						}}
					/>
					<span
						aria-hidden="true"
						className="absolute -top-px -left-px z-10 h-0.5 w-20 bg-highlight"
					/>
					<div className="relative aspect-[4/3] w-full overflow-hidden border border-white/25 bg-white/5 shadow-[0_24px_56px_-14px_rgba(12,0,32,0.72),0_0_38px_-10px_rgba(240,0,216,0.24)]">
						<Image
							src="/auth.png"
							alt="Learner participating in a live online career mentoring and mock interview session"
							fill
							preload
							fetchPriority="high"
							sizes="(max-width: 1023px) 0px, 50vw"
							className="object-cover object-center"
						/>
					</div>
				</div>

				<p className="mt-7 text-center text-[15px]/relaxed font-normal text-white/85 xl:mt-8 xl:text-base/relaxed">
					Practice with AI and real peers to get job ready.
				</p>
			</div>
		</aside>
	);
}
