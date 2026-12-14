import {
	CircleCheckIcon,
	CircleXIcon,
	ClockAlertIcon,
	InfoIcon,
} from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

const tones = {
	success: { icon: CircleCheckIcon, className: "text-success" },
	error: { icon: CircleXIcon, className: "text-destructive" },
	expired: { icon: ClockAlertIcon, className: "text-warning" },
	info: { icon: InfoIcon, className: "text-primary" },
};

type AuthStatusPanelProps = {
	tone: keyof typeof tones;
	title: string;
	description: ReactNode;
	children?: ReactNode;
};

export default function AuthStatusPanel({
	tone,
	title,
	description,
	children,
}: AuthStatusPanelProps) {
	const { icon: Icon, className } = tones[tone];
	return (
		<div
			role={tone === "error" || tone === "expired" ? "alert" : "status"}
			className="flex flex-col gap-6"
		>
			<span
				className={cn(
					"flex size-12 items-center justify-center border bg-surface",
					className,
				)}
			>
				<Icon className="size-6" aria-hidden="true" />
			</span>
			<div className="flex flex-col gap-2">
				<h1 className="text-page font-semibold text-foreground">{title}</h1>
				<div className="text-[15px]/relaxed text-muted-foreground">
					{description}
				</div>
			</div>
			{children ? <div className="flex flex-col gap-3">{children}</div> : null}
		</div>
	);
}
