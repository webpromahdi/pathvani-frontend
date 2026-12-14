import { LogOutIcon } from "lucide-react";
import InitialsAvatar from "@/components/shared/InitialsAvatar";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { UserAccount } from "@/types/auth";

type LearnerSidebarAccountProps = {
	user: UserAccount;
	planLabel?: string;
	onLogout: () => void;
	className?: string;
};

export default function LearnerSidebarAccount({
	user,
	planLabel,
	onLogout,
	className,
}: LearnerSidebarAccountProps) {
	return (
		<div
			className={cn("flex items-center gap-3 border-t px-4 py-4", className)}
		>
			<InitialsAvatar name={user.fullName} />
			<div className="min-w-0 flex-1">
				<p className="truncate text-[13px] font-medium text-foreground">
					{user.fullName}
				</p>
				<p className="truncate text-xs text-muted-foreground">
					{planLabel ?? user.email}
				</p>
			</div>
			<Button
				variant="ghost"
				size="icon-lg"
				className="size-9"
				onClick={onLogout}
				aria-label="Log out"
			>
				<LogOutIcon className="size-4" />
			</Button>
		</div>
	);
}
