"use client";

import { ISO_WEEKDAYS } from "@/features/learner/sprint/lib/sprint-labels";
import { cn } from "@/lib/utils";

type WeekdayToggleGroupProps = {
	value: number[];
	onChange: (next: number[]) => void;
	disabled?: boolean;
	label?: string;
};

/** Accessible Monday–Sunday day selector used in Sprint setup and Schedule settings. */
export default function WeekdayToggleGroup({
	value,
	onChange,
	disabled = false,
	label = "Preferred preparation days",
}: WeekdayToggleGroupProps) {
	const toggleDay = (isoDay: number) => {
		if (disabled) return;
		if (value.includes(isoDay)) {
			if (value.length <= 1) return;
			onChange(value.filter((d) => d !== isoDay));
		} else {
			onChange([...value, isoDay].sort((a, b) => a - b));
		}
	};

	return (
		<fieldset className="m-0 grid grid-cols-7 gap-1.5 border-0 p-0 sm:gap-2">
			<legend className="sr-only">{label}</legend>
			{ISO_WEEKDAYS.map((day) => {
				const selected = value.includes(day.value);
				return (
					<button
						key={day.value}
						type="button"
						disabled={disabled}
						aria-pressed={selected}
						aria-label={day.full}
						onClick={() => toggleDay(day.value)}
						className={cn(
							"flex min-h-11 flex-col items-center justify-center border px-1 text-xs font-medium transition-colors outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:opacity-50",
							selected
								? "border-primary bg-primary text-primary-foreground"
								: "border-border bg-background text-muted-foreground hover:border-primary/40 hover:text-foreground",
						)}
					>
						<span className="font-mono text-[11px]">{day.short}</span>
					</button>
				);
			})}
		</fieldset>
	);
}
