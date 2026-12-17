"use client";

/**
 * Restrained SVG semicircular score visualization for Readiness / Pre-Mentor Score.
 * Renders a threshold marker (e.g., 51/60 for Professional Mock Interview unlock) cleanly.
 */
export default function ReadinessGauge({
	value,
	max,
	label,
	threshold,
	subtitle,
}: {
	value: number;
	max: number;
	label: string;
	threshold?: number;
	subtitle: string;
}) {
	const safeMax = Math.max(1, max);
	const ratio = Math.min(1, Math.max(0, value / safeMax));
	const radius = 84;
	const circumference = Math.PI * radius;
	const strokeOffset = circumference * (1 - ratio);

	// Optional threshold tick position along the upper semicircle (180deg -> 0deg)
	const thresholdRatio =
		threshold !== undefined
			? Math.min(1, Math.max(0, threshold / safeMax))
			: null;
	const thresholdAngle =
		thresholdRatio !== null ? Math.PI * (1 - thresholdRatio) : null;
	const cx = 110;
	const cy = 104;
	const tickInnerX =
		thresholdAngle !== null ? cx + (radius - 10) * Math.cos(thresholdAngle) : 0;
	const tickInnerY =
		thresholdAngle !== null ? cy - (radius - 10) * Math.sin(thresholdAngle) : 0;
	const tickOuterX =
		thresholdAngle !== null ? cx + (radius + 10) * Math.cos(thresholdAngle) : 0;
	const tickOuterY =
		thresholdAngle !== null ? cy - (radius + 10) * Math.sin(thresholdAngle) : 0;

	return (
		<div className="flex flex-col items-center text-center">
			<svg
				viewBox="0 0 220 124"
				className="w-full max-w-[240px]"
				role="img"
				aria-label={`${label}: ${value.toFixed(2)} out of ${max}`}
			>
				{/* Track arc */}
				<path
					d={`M ${cx - radius} ${cy} A ${radius} ${radius} 0 0 1 ${cx + radius} ${cy}`}
					fill="none"
					stroke="var(--border)"
					strokeWidth="12"
					strokeLinecap="butt"
				/>
				{/* Active score arc */}
				<path
					d={`M ${cx - radius} ${cy} A ${radius} ${radius} 0 0 1 ${cx + radius} ${cy}`}
					fill="none"
					stroke="var(--primary)"
					strokeWidth="12"
					strokeLinecap="butt"
					strokeDasharray={circumference}
					strokeDashoffset={strokeOffset}
				/>
				{/* Threshold marker */}
				{thresholdAngle !== null ? (
					<line
						x1={tickInnerX}
						y1={tickInnerY}
						x2={tickOuterX}
						y2={tickOuterY}
						stroke="var(--highlight)"
						strokeWidth="2.5"
					/>
				) : null}
				<text
					x={cx}
					y={cy - 18}
					textAnchor="middle"
					className="fill-foreground font-mono text-[28px] font-semibold"
				>
					{value.toFixed(1)}
				</text>
				<text
					x={cx}
					y={cy + 2}
					textAnchor="middle"
					className="fill-muted-foreground font-mono text-[11px]"
				>
					out of {max}
				</text>
			</svg>
			<p className="text-sm font-semibold text-foreground">{label}</p>
			<p className="mt-0.5 max-w-xs text-xs/relaxed text-muted-foreground">
				{subtitle}
			</p>
		</div>
	);
}
