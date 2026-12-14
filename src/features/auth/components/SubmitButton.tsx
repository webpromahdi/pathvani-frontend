import { Loader2Icon } from "lucide-react";
import type { ComponentProps } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type SubmitButtonProps = ComponentProps<typeof Button> & {
	pending?: boolean;
	pendingLabel?: string;
};

export default function SubmitButton({
	pending,
	pendingLabel,
	children,
	className,
	disabled,
	...props
}: SubmitButtonProps) {
	return (
		<Button
			type="submit"
			size="xl"
			className={cn("w-full", className)}
			disabled={disabled || pending}
			aria-busy={pending}
			{...props}
		>
			{pending ? (
				<Loader2Icon className="animate-spin" aria-hidden="true" />
			) : null}
			{pending ? (pendingLabel ?? children) : children}
		</Button>
	);
}
