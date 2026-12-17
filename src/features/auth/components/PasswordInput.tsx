"use client";

import { EyeIcon, EyeOffIcon } from "lucide-react";
import { type ComponentProps, useState } from "react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

export default function PasswordInput({
	className,
	disabled,
	...props
}: Omit<ComponentProps<typeof Input>, "type">) {
	const [visible, setVisible] = useState(false);
	const toggleLabel = visible ? "Hide password" : "Show password";

	return (
		<div className="relative">
			<Input
				type={visible ? "text" : "password"}
				disabled={disabled}
				className={cn("pr-11", className)}
				{...props}
			/>
			<button
				type="button"
				disabled={disabled}
				onClick={() => setVisible((value) => !value)}
				aria-label={toggleLabel}
				aria-pressed={visible}
				title={toggleLabel}
				className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:text-foreground focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50"
			>
				{visible ? (
					<EyeOffIcon className="size-4" aria-hidden="true" />
				) : (
					<EyeIcon className="size-4" aria-hidden="true" />
				)}
			</button>
		</div>
	);
}
