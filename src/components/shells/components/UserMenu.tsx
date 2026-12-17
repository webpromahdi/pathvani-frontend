import {
	KeyRoundIcon,
	LayoutGridIcon,
	LogOutIcon,
	SettingsIcon,
	ShieldOffIcon,
} from "lucide-react";
import type { UserAccount } from "@/api/contracts/auth";
import AppLink from "@/components/shared/AppLink";
import InitialsAvatar from "@/components/shared/InitialsAvatar";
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
import { ROLE_LABELS } from "@/config/roles";
import { getPostAuthDestination, ROUTES } from "@/config/routes";

type UserMenuProps = {
	user: UserAccount;
	onLogout: () => void;
	onLogoutAll?: () => void;
	showWorkspaceLink?: boolean;
	settingsHref?: string;
};

export default function UserMenu({
	user,
	onLogout,
	onLogoutAll,
	showWorkspaceLink = true,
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
					<InitialsAvatar name={user.fullName} size="sm" />
					<span className="hidden max-w-36 truncate font-medium md:inline">
						{user.fullName}
					</span>
				</Button>
			</DropdownMenuTrigger>
			<DropdownMenuContent align="end" className="w-64">
				<DropdownMenuLabel className="flex flex-col gap-0.5 px-2 py-2">
					<span className="truncate text-sm font-medium text-foreground">
						{user.fullName}
					</span>
					<span className="truncate font-mono text-[11px] font-normal text-muted-foreground">
						{user.email}
					</span>
					<span className="mt-1 text-[11px] font-medium text-highlight-strong uppercase">
						{ROLE_LABELS[user.role]}
					</span>
				</DropdownMenuLabel>
				<DropdownMenuSeparator />
				<DropdownMenuGroup>
					{showWorkspaceLink ? (
						<DropdownMenuItem asChild className="text-sm">
							<AppLink href={getPostAuthDestination(user)}>
								<LayoutGridIcon />
								Go to workspace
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
					<DropdownMenuItem asChild className="text-sm">
						<AppLink href={ROUTES.changePassword}>
							<KeyRoundIcon />
							Change password
						</AppLink>
					</DropdownMenuItem>
				</DropdownMenuGroup>
				<DropdownMenuSeparator />
				<DropdownMenuItem onSelect={onLogout} className="text-sm">
					<LogOutIcon />
					Log out
				</DropdownMenuItem>
				{onLogoutAll ? (
					<DropdownMenuItem
						onSelect={onLogoutAll}
						className="text-sm text-destructive focus:text-destructive"
					>
						<ShieldOffIcon />
						Log out all devices
					</DropdownMenuItem>
				) : null}
			</DropdownMenuContent>
		</DropdownMenu>
	);
}
