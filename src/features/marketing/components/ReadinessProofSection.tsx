import BrandLogo from "@/components/shared/BrandLogo";
import LogoPlaceholder from "@/components/shared/LogoPlaceholder";
import { Badge } from "@/components/ui/badge";

const SAMPLE_SCORE = 78;
const RING_RADIUS = 46;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;
const RING_OFFSET = RING_CIRCUMFERENCE * (1 - SAMPLE_SCORE / 100);

function PassportGuillocheBackdrop() {
	return (
		<svg
			aria-hidden="true"
			viewBox="0 0 520 260"
			preserveAspectRatio="xMidYMid slice"
			className="pointer-events-none absolute inset-0 size-full"
		>
			<defs>
				<radialGradient id="passport-glow" cx="85%" cy="80%" r="55%">
					<stop offset="0%" stopColor="var(--secondary)" stopOpacity="0.95" />
					<stop offset="65%" stopColor="var(--surface)" stopOpacity="0.45" />
					<stop offset="100%" stopColor="var(--background)" stopOpacity="0" />
				</radialGradient>
			</defs>
			<rect width="520" height="260" fill="url(#passport-glow)" />
			<g
				fill="none"
				stroke="var(--primary)"
				strokeOpacity="0.07"
				strokeWidth="0.85"
			>
				<path d="M-20 220 C 70 155, 165 265, 265 190 C 355 125, 435 235, 540 165" />
				<path d="M-20 230 C 75 168, 170 272, 270 198 C 360 135, 440 242, 540 175" />
				<path d="M-20 240 C 80 180, 175 278, 275 206 C 365 145, 445 250, 540 185" />
				<path d="M-20 205 C 65 250, 160 150, 260 212 C 350 265, 430 155, 540 215" />
				<path d="M-20 195 C 70 240, 165 142, 265 204 C 355 256, 435 146, 540 205" />
			</g>
			<g
				fill="none"
				stroke="var(--chart-2)"
				strokeOpacity="0.06"
				strokeWidth="0.75"
			>
				<path d="M180 265 C 245 195, 345 245, 415 170 C 460 120, 495 145, 535 110" />
				<path d="M210 265 C 275 205, 365 250, 435 182 C 475 140, 505 162, 535 130" />
			</g>
		</svg>
	);
}

function PassportSeal() {
	return (
		<div
			aria-hidden="true"
			className="relative flex size-[74px] shrink-0 items-center justify-center sm:size-20"
		>
			<svg
				aria-hidden="true"
				viewBox="0 0 100 100"
				className="absolute inset-0 size-full"
			>
				<circle
					cx="50"
					cy="50"
					r="46"
					fill="var(--surface)"
					fillOpacity="0.75"
					stroke="var(--primary)"
					strokeOpacity="0.18"
					strokeWidth="1"
					strokeDasharray="2.5 2.5"
				/>
				<circle
					cx="50"
					cy="50"
					r="40"
					fill="none"
					stroke="var(--chart-2)"
					strokeOpacity="0.22"
					strokeWidth="1"
				/>
				<circle
					cx="50"
					cy="50"
					r="34"
					fill="none"
					stroke="var(--primary)"
					strokeOpacity="0.16"
					strokeWidth="1"
					strokeDasharray="4 2"
				/>
				<circle
					cx="50"
					cy="50"
					r="28"
					fill="var(--background)"
					stroke="var(--primary)"
					strokeOpacity="0.2"
					strokeWidth="1"
				/>
			</svg>
			<LogoPlaceholder width={22} className="relative z-10" />
		</div>
	);
}

export default function ReadinessProofSection() {
	return (
		<section
			aria-labelledby="readiness-proof-title"
			className="border-t bg-background py-14 sm:py-16 lg:py-20"
		>
			<div className="container-site">
				<div className="grid grid-cols-1 items-stretch gap-5 md:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] lg:grid-cols-[minmax(0,37fr)_minmax(0,20fr)_minmax(0,43fr)] lg:gap-6">
					<div className="flex flex-col justify-center md:col-span-2 lg:col-span-1 lg:pr-4">
						<h2
							id="readiness-proof-title"
							className="max-w-[22ch] text-2xl font-bold leading-[1.12] tracking-[-0.025em] text-foreground sm:text-3xl lg:text-[2rem]"
						>
							Turn your preparation into proof.
						</h2>
						<p className="mt-3.5 max-w-sm text-sm/relaxed text-muted-foreground sm:text-[15px]/relaxed">
							Show your mastery, consistency, and improvement with peer and
							mentor feedback.
						</p>
						<p className="mt-4 text-xs text-muted-foreground/85">
							Illustrative sample. Passports require professional assessment and
							approval.
						</p>
					</div>

					<div className="flex h-full min-h-[220px] flex-col items-center justify-center gap-3.5 border border-border bg-background p-5 sm:p-6">
						<p className="text-center text-sm font-semibold tracking-tight text-foreground">
							Readiness Score
						</p>

						<div className="relative flex size-32 items-center justify-center sm:size-36">
							<svg
								viewBox="0 0 120 120"
								className="size-full -rotate-90"
								role="img"
								aria-label={`Illustrative Readiness Score: ${SAMPLE_SCORE} out of 100`}
							>
								<defs>
									<linearGradient
										id="readiness-ring-gradient"
										x1="0%"
										y1="0%"
										x2="100%"
										y2="100%"
									>
										<stop offset="0%" stopColor="var(--primary)" />
										<stop offset="100%" stopColor="var(--chart-2)" />
									</linearGradient>
								</defs>
								<circle
									cx="60"
									cy="60"
									r={RING_RADIUS}
									fill="none"
									stroke="var(--muted)"
									strokeWidth="10"
								/>
								<circle
									cx="60"
									cy="60"
									r={RING_RADIUS}
									fill="none"
									stroke="url(#readiness-ring-gradient)"
									strokeWidth="10"
									strokeDasharray={RING_CIRCUMFERENCE}
									strokeDashoffset={RING_OFFSET}
									strokeLinecap="round"
								/>
							</svg>
							<div className="absolute inset-0 flex items-center justify-center">
								<span className="inline-flex items-baseline gap-0.5">
									<span className="font-mono text-3xl font-bold tracking-tight text-foreground">
										{SAMPLE_SCORE}
									</span>
									<span className="font-mono text-sm font-medium text-muted-foreground">
										/100
									</span>
								</span>
							</div>
						</div>
					</div>

					<div className="relative flex h-full min-h-[216px] flex-col justify-between overflow-hidden border border-border bg-background p-5 sm:p-6">
						<PassportGuillocheBackdrop />

						<div className="relative z-10 flex items-center justify-between gap-3">
							<BrandLogo size="sm" />
							<Badge
								variant="outline"
								className="h-6 border-border bg-background/90 px-2.5 font-mono text-[10px] font-medium tracking-[0.14em] text-muted-foreground uppercase"
							>
								SAMPLE
							</Badge>
						</div>

						<div className="relative z-10 my-4 pr-20 sm:pr-24">
							<h3 className="text-xl font-bold tracking-tight text-foreground sm:text-[1.375rem]">
								Readiness Passport
							</h3>
							<p className="mt-0.5 text-sm text-muted-foreground">
								Career Readiness Credential
							</p>
						</div>

						<div className="relative z-10 flex flex-wrap items-center gap-x-2.5 gap-y-1 pr-20 text-xs text-muted-foreground sm:pr-24">
							<span>
								Score:{" "}
								<strong className="font-mono font-semibold text-foreground">
									{SAMPLE_SCORE}/100
								</strong>
							</span>
							<span aria-hidden="true" className="h-3 w-px bg-border" />
							<span>
								Track:{" "}
								<strong className="font-semibold text-foreground">
									Frontend Developer
								</strong>
							</span>
						</div>

						<div className="pointer-events-none absolute right-4 bottom-4 z-10 sm:right-6 sm:bottom-5">
							<PassportSeal />
						</div>
					</div>
				</div>
			</div>
		</section>
	);
}
