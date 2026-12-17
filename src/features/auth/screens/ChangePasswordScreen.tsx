"use client";

import { ShieldAlertIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { getPostAuthDestination } from "@/config/routes";
import AuthFormHeader from "@/features/auth/components/AuthFormHeader";
import ChangePasswordForm from "@/features/auth/components/ChangePasswordForm";
import { useLogout } from "@/features/auth/hooks/use-logout";
import { useSession } from "@/features/auth/hooks/use-session";

export default function ChangePasswordView() {
	const router = useRouter();
	const { user } = useSession();
	const logout = useLogout();
	if (!user) return null;

	const mandatory = user.mustChangePassword;

	return (
		<div className="flex flex-col gap-8">
			<AuthFormHeader
				title={mandatory ? "Set a new password" : "Change password"}
				description={
					mandatory
						? "Your account was created by an administrator. Replace your temporary password before continuing."
						: "Update the password you use to log in to Pathvani."
				}
			/>
			{mandatory ? (
				<p
					role="note"
					className="flex gap-2.5 border-l-2 border-highlight bg-secondary px-4 py-3 text-[13px]/relaxed text-secondary-foreground"
				>
					<ShieldAlertIcon
						className="mt-0.5 size-4 shrink-0"
						aria-hidden="true"
					/>
					Required step. You can&apos;t access your workspace until your
					password has been changed.
				</p>
			) : null}
			<ChangePasswordForm
				mandatory={mandatory}
				onChanged={(session) => {
					toast.success("Your password has been updated.");
					router.replace(getPostAuthDestination(session.user));
				}}
				onCancel={() => router.push(getPostAuthDestination(user))}
			/>
			{mandatory ? (
				<Button
					variant="link"
					className="h-auto self-center p-0 text-sm text-muted-foreground"
					onClick={logout}
				>
					Log out instead
				</Button>
			) : null}
		</div>
	);
}
