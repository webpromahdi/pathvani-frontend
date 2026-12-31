import {
	LayoutDashboardIcon,
	LogOutIcon,
	SettingsIcon,
	UserIcon,
} from "lucide-react";
import type { UserAccount } from "@/api/contracts/auth";
import AppLink from "@/components/shared/AppLink";
import UserAvatar from "@/components/shared/UserAvatar";
import { Button } from "@/components/ui/button";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuGroup,
	DropdownMenuItem,
	DropdownMenuLabel,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { getPostAuthDestination } from "@/config/routes";

type UserMenuProps = {
	user: UserAccount;
	onLogout: () => void;
	showWorkspaceLink?: boolean;
	profileHref?: string;
	settingsHref?: string;
};

export default function UserMenu({
	user,
	onLogout,
	showWorkspaceLink = true,
	profileHref,
	settingsHref,
}: UserMenuProps) {
	return (
		<DropdownMenu modal={false}>
			<DropdownMenuTrigger asChild>
				<Button
					variant="outline"
					className="h-10 gap-2.5 pr-3 pl-1.5 text-sm"
					aria-label={`Account menu for ${user.fullName}`}
				>
					<UserAvatar
						name={user.fullName}
						avatarUrl={user.avatarUrl}
						size="sm"
					/>
					<span className="hidden max-w-36 truncate font-medium md:inline">
						{user.fullName}
					</span>
				</Button>
			</DropdownMenuTrigger>
			<DropdownMenuContent align="end" className="w-64">
				<DropdownMenuLabel className="flex items-center gap-2.5 px-2 py-2 font-normal">
					<UserAvatar
						name={user.fullName}
						avatarUrl={user.avatarUrl}
						size="sm"
					/>
					<div className="flex min-w-0 flex-1 flex-col gap-0.5">
						<span className="truncate text-sm font-medium text-foreground">
							{user.fullName}
						</span>
						<span className="truncate font-mono text-[11px] text-muted-foreground">
							{user.email}
						</span>
					</div>
				</DropdownMenuLabel>
				<DropdownMenuSeparator />
				<DropdownMenuGroup>
					{showWorkspaceLink ? (
						<DropdownMenuItem asChild className="text-sm">
							<AppLink href={getPostAuthDestination(user)}>
								<LayoutDashboardIcon />
								Dashboard
							</AppLink>
						</DropdownMenuItem>
					) : null}
					{profileHref ? (
						<DropdownMenuItem asChild className="text-sm">
							<AppLink href={profileHref}>
								<UserIcon />
								My Profile
							</AppLink>
						</DropdownMenuItem>
					) : null}
					{settingsHref ? (
						<DropdownMenuItem asChild className="text-sm">
							<AppLink href={settingsHref}>
								<SettingsIcon />
								Settings
							</AppLink>
						</DropdownMenuItem>
					) : null}
				</DropdownMenuGroup>
				<DropdownMenuSeparator />
				<DropdownMenuItem onSelect={onLogout} className="text-sm">
					<LogOutIcon />
					Log out
				</DropdownMenuItem>
			</DropdownMenuContent>
		</DropdownMenu>
	);
}
