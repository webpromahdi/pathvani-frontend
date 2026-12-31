"use client";

import {
	AlertCircleIcon,
	CircleCheckIcon,
	KeyRoundIcon,
	Loader2Icon,
	MonitorSmartphoneIcon,
	ShieldCheckIcon,
} from "lucide-react";
import { useState } from "react";
import type { AuthProvider } from "@/api/contracts/auth";
import AppLink from "@/components/shared/AppLink";
import {
	AlertDialog,
	AlertDialogAction,
	AlertDialogCancel,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogFooter,
	AlertDialogHeader,
	AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { ROUTES } from "@/config/routes";

export interface SecurityAccountSummary {
	email?: string;
	emailVerified: boolean;
	provider: AuthProvider;
	hasPassword?: boolean;
}

export default function SecuritySettings({
	account,
	onLogout,
	logoutPending = false,
	onLogoutAll,
	logoutAllPending = false,
}: {
	account: SecurityAccountSummary;
	onLogout: () => void;
	logoutPending?: boolean;
	onLogoutAll?: () => void;
	logoutAllPending?: boolean;
}) {
	const [logoutAllConfirmOpen, setLogoutAllConfirmOpen] = useState(false);

	const supportsPasswordChange =
		account.hasPassword !== undefined
			? account.hasPassword
			: account.provider !== "google";

	return (
		<div className="grid grid-cols-1 gap-6 lg:grid-cols-2 lg:items-start">
			{/* Left Card: Sign-in details */}
			<section
				aria-labelledby="signin-details-heading"
				className="flex flex-col border border-border bg-card p-6"
			>
				<div className="flex items-center gap-3">
					<span
						aria-hidden="true"
						className="inline-flex size-9 shrink-0 items-center justify-center bg-secondary text-primary"
					>
						<ShieldCheckIcon className="size-4" />
					</span>
					<h2
						id="signin-details-heading"
						className="text-lg font-semibold tracking-tight text-foreground"
					>
						Sign-in details
					</h2>
				</div>

				<dl className="mt-6 flex flex-col divide-y divide-border">
					<div className="flex flex-wrap items-center justify-between gap-3 pb-4">
						<div className="flex min-w-0 flex-col gap-1">
							<dt className="text-xs font-medium text-muted-foreground">
								Email address
							</dt>
							<dd className="truncate text-sm font-medium text-foreground">
								{account.email || "—"}
							</dd>
						</div>

						{account.emailVerified ? (
							<span className="inline-flex shrink-0 items-center gap-1.5 border border-success/25 bg-success/10 px-2.5 py-1 text-xs font-medium text-success">
								<CircleCheckIcon className="size-3.5" aria-hidden="true" />
								Verified
							</span>
						) : (
							<span className="inline-flex shrink-0 items-center gap-1.5 border border-warning/25 bg-warning/10 px-2.5 py-1 text-xs font-medium text-warning">
								<AlertCircleIcon className="size-3.5" aria-hidden="true" />
								Pending
							</span>
						)}
					</div>

					<div className="flex flex-col gap-1 pt-4">
						<dt className="text-xs font-medium text-muted-foreground">
							Sign-in method
						</dt>
						<dd className="text-sm font-medium text-foreground">
							{account.provider === "google"
								? account.hasPassword
									? "Google and password"
									: "Google"
								: "Email and password"}
						</dd>
					</div>
				</dl>
			</section>

			{/* Right Column: Password + Sessions */}
			<div className="flex flex-col gap-6">
				<section
					aria-labelledby="password-heading"
					className="flex flex-col gap-4 border border-border bg-card p-6"
				>
					<div className="flex items-center gap-3">
						<span
							aria-hidden="true"
							className="inline-flex size-9 shrink-0 items-center justify-center bg-secondary text-primary"
						>
							<KeyRoundIcon className="size-4" />
						</span>
						<h2
							id="password-heading"
							className="text-lg font-semibold tracking-tight text-foreground"
						>
							Password
						</h2>
					</div>

					{supportsPasswordChange ? (
						<>
							<p className="text-sm text-muted-foreground">
								Update the password you use to sign in.
							</p>
							<Button
								asChild
								size="lg"
								className="w-fit px-5 text-sm font-semibold"
							>
								<AppLink href={ROUTES.changePassword}>Change password</AppLink>
							</Button>
						</>
					) : (
						<p className="text-sm/relaxed text-muted-foreground">
							This account signs in with Google and does not use a local
							Pathvani password. Manage your sign-in security through your
							Google account.
						</p>
					)}
				</section>

				<section
					aria-labelledby="sessions-heading"
					className="flex flex-col border border-border bg-card p-6"
				>
					<div className="flex items-center gap-3">
						<span
							aria-hidden="true"
							className="inline-flex size-9 shrink-0 items-center justify-center bg-secondary text-primary"
						>
							<MonitorSmartphoneIcon className="size-4" />
						</span>
						<h2
							id="sessions-heading"
							className="text-lg font-semibold tracking-tight text-foreground"
						>
							Sessions
						</h2>
					</div>

					<div className="mt-5 flex flex-col divide-y divide-border">
						<div className="flex flex-wrap items-center justify-between gap-4 pb-4">
							<span className="text-sm font-semibold text-foreground">
								This device
							</span>
							<Button
								type="button"
								variant="outline"
								size="lg"
								disabled={logoutPending || logoutAllPending}
								onClick={onLogout}
								className="min-w-28 px-4 text-sm font-medium"
							>
								{logoutPending ? (
									<>
										<Loader2Icon
											className="size-3.5 animate-spin"
											aria-hidden="true"
										/>
										Logging out…
									</>
								) : (
									"Log out"
								)}
							</Button>
						</div>

						{onLogoutAll ? (
							<div className="flex flex-wrap items-center justify-between gap-4 pt-4">
								<div className="flex flex-col gap-0.5">
									<span className="text-sm font-semibold text-foreground">
										All devices
									</span>
									<span className="text-xs text-muted-foreground">
										Includes your current session.
									</span>
								</div>
								<Button
									type="button"
									variant="outline"
									size="lg"
									disabled={logoutAllPending || logoutPending}
									onClick={() => setLogoutAllConfirmOpen(true)}
									className="border-destructive/30 px-4 text-sm font-medium text-destructive hover:bg-destructive/10 hover:text-destructive"
								>
									{logoutAllPending ? (
										<>
											<Loader2Icon
												className="size-3.5 animate-spin"
												aria-hidden="true"
											/>
											Signing out…
										</>
									) : (
										"Log out everywhere"
									)}
								</Button>
							</div>
						) : null}
					</div>
				</section>
			</div>

			{onLogoutAll ? (
				<AlertDialog
					open={logoutAllConfirmOpen}
					onOpenChange={(nextOpen) => {
						if (logoutAllPending && !nextOpen) return;
						setLogoutAllConfirmOpen(nextOpen);
					}}
				>
					<AlertDialogContent>
						<AlertDialogHeader>
							<AlertDialogTitle>Log out everywhere?</AlertDialogTitle>
							<AlertDialogDescription>
								This will sign you out on every device, including this browser.
								You will need to sign in again to continue.
							</AlertDialogDescription>
						</AlertDialogHeader>
						<AlertDialogFooter>
							<AlertDialogCancel disabled={logoutAllPending}>
								Cancel
							</AlertDialogCancel>
							<AlertDialogAction
								variant="destructive"
								disabled={logoutAllPending}
								onClick={(event) => {
									event.preventDefault();
									onLogoutAll();
								}}
							>
								{logoutAllPending ? (
									<>
										<Loader2Icon
											className="size-3.5 animate-spin"
											aria-hidden="true"
										/>
										Signing out…
									</>
								) : (
									"Log out everywhere"
								)}
							</AlertDialogAction>
						</AlertDialogFooter>
					</AlertDialogContent>
				</AlertDialog>
			) : null}
		</div>
	);
}
