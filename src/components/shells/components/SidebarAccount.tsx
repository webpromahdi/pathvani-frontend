"use client";

import {
	ChevronRightIcon,
	ChevronUpIcon,
	CreditCardIcon,
	LogOutIcon,
	SettingsIcon,
	UserIcon,
} from "lucide-react";
import type { UserAccount } from "@/api/contracts/auth";
import AppLink from "@/components/shared/AppLink";
import UserAvatar from "@/components/shared/UserAvatar";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuGroup,
	DropdownMenuItem,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
	Tooltip,
	TooltipContent,
	TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

type SidebarAccountProps = {
	user: UserAccount;
	subtitle?: string;
	onLogout: () => void;
	profileHref?: string;
	subscriptionHref?: string;
	settingsHref?: string;
	collapsed?: boolean;
	dropdownSide?: "right" | "top";
	onAction?: () => void;
	className?: string;
};

export default function SidebarAccount({
	user,
	subtitle,
	onLogout,
	profileHref,
	subscriptionHref,
	settingsHref,
	collapsed = false,
	dropdownSide = "right",
	onAction,
	className,
}: SidebarAccountProps) {
	const secondaryText = subtitle ?? user.email;
	const IndicatorIcon =
		dropdownSide === "top" ? ChevronUpIcon : ChevronRightIcon;

	const triggerButton = (
		<button
			type="button"
			aria-label={`Account menu for ${user.fullName}`}
			className={cn(
				"group/account flex w-full cursor-pointer items-center text-left transition-colors outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring focus-visible:ring-inset",
				collapsed
					? "justify-center p-2 hover:bg-sidebar-accent/80 data-[state=open]:bg-sidebar-accent"
					: "gap-3 px-2.5 py-2 hover:bg-sidebar-accent/80 data-[state=open]:bg-sidebar-accent",
			)}
		>
			<UserAvatar name={user.fullName} avatarUrl={user.avatarUrl} size="md" />
			{collapsed ? null : (
				<>
					<div className="min-w-0 flex-1">
						<p className="truncate text-[13px] font-semibold leading-tight text-sidebar-foreground">
							{user.fullName}
						</p>
						<p className="mt-0.5 truncate text-xs leading-tight text-muted-foreground">
							{secondaryText}
						</p>
					</div>
					<IndicatorIcon
						aria-hidden="true"
						className="size-4 shrink-0 text-muted-foreground transition-transform duration-150 group-hover/account:text-sidebar-accent-foreground"
					/>
				</>
			)}
		</button>
	);

	return (
		<div
			className={cn(
				"shrink-0 border-t border-sidebar-border",
				collapsed ? "p-2" : "p-2.5",
				className,
			)}
		>
			<DropdownMenu modal={false}>
				{collapsed ? (
					<Tooltip>
						<TooltipTrigger asChild>
							<DropdownMenuTrigger asChild>{triggerButton}</DropdownMenuTrigger>
						</TooltipTrigger>
						<TooltipContent side="right" sideOffset={10}>
							<div className="flex flex-col">
								<span className="font-medium">{user.fullName}</span>
								<span className="text-[11px] opacity-80">{secondaryText}</span>
							</div>
						</TooltipContent>
					</Tooltip>
				) : (
					<DropdownMenuTrigger asChild>{triggerButton}</DropdownMenuTrigger>
				)}

				<DropdownMenuContent
					side={dropdownSide}
					align={dropdownSide === "right" ? "end" : "start"}
					sideOffset={8}
					collisionPadding={12}
					className="w-56 p-1.5 shadow-lg"
				>
					<DropdownMenuGroup>
						{profileHref ? (
							<DropdownMenuItem
								asChild
								className="min-h-9 cursor-pointer gap-2.5 px-2.5 text-[13px]"
							>
								<AppLink href={profileHref} onClick={onAction}>
									<UserIcon className="size-4" aria-hidden="true" />
									My Profile
								</AppLink>
							</DropdownMenuItem>
						) : null}
						{subscriptionHref ? (
							<DropdownMenuItem
								asChild
								className="min-h-9 cursor-pointer gap-2.5 px-2.5 text-[13px]"
							>
								<AppLink href={subscriptionHref} onClick={onAction}>
									<CreditCardIcon className="size-4" aria-hidden="true" />
									Subscription
								</AppLink>
							</DropdownMenuItem>
						) : null}
						{settingsHref ? (
							<DropdownMenuItem
								asChild
								className="min-h-9 cursor-pointer gap-2.5 px-2.5 text-[13px]"
							>
								<AppLink href={settingsHref} onClick={onAction}>
									<SettingsIcon className="size-4" aria-hidden="true" />
									Settings
								</AppLink>
							</DropdownMenuItem>
						) : null}
					</DropdownMenuGroup>
					<DropdownMenuSeparator className="my-1.5" />
					<DropdownMenuItem
						variant="destructive"
						onSelect={() => {
							onAction?.();
							onLogout();
						}}
						className="min-h-9 cursor-pointer gap-2.5 px-2.5 text-[13px]"
					>
						<LogOutIcon className="size-4" aria-hidden="true" />
						Log out
					</DropdownMenuItem>
				</DropdownMenuContent>
			</DropdownMenu>
		</div>
	);
}
