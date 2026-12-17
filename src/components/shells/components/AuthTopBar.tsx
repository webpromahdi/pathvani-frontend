import { ArrowLeftIcon } from "lucide-react";
import AppLink from "@/components/shared/AppLink";
import BrandLogo from "@/components/shared/BrandLogo";
import ModeToggle from "@/components/shared/ModeToggle";
import { ROUTES } from "@/config/routes";
import { cn } from "@/lib/utils";

export default function AuthTopBar({ className }: { className?: string }) {
	return (
		<div
			className={cn(
				"flex items-center justify-between gap-2 sm:gap-4",
				className,
			)}
		>
			<AppLink
				href={ROUTES.home}
				aria-label="Pathvani home"
				className="inline-flex w-fit shrink-0 items-center"
			>
				<BrandLogo decorative className="h-6 min-[360px]:h-7 sm:h-8" />
			</AppLink>
			<div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
				<ModeToggle className="size-9" />
				<AppLink
					href={ROUTES.home}
					className="inline-flex min-h-10 shrink-0 items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
				>
					<ArrowLeftIcon className="size-4" aria-hidden="true" />
					Back to website
				</AppLink>
			</div>
		</div>
	);
}
