"use client";

import { EyeIcon, EyeOffIcon } from "lucide-react";
import { type ComponentProps, useState } from "react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

export default function PasswordInput({
	className,
	...props
}: Omit<ComponentProps<typeof Input>, "type">) {
	const [visible, setVisible] = useState(false);
	return (
		<div className="relative">
			<Input
				type={visible ? "text" : "password"}
				className={cn("pr-11", className)}
				{...props}
			/>
			<button
				type="button"
				onClick={() => setVisible((value) => !value)}
				aria-label={visible ? "Hide password" : "Show password"}
				aria-pressed={visible}
				className="absolute inset-y-0 right-0 flex w-10 items-center justify-center text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-1 focus-visible:ring-ring"
			>
				{visible ? (
					<EyeOffIcon className="size-4" />
				) : (
					<EyeIcon className="size-4" />
				)}
			</button>
		</div>
	);
}
