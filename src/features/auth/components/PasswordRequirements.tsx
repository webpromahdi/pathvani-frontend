import { CheckIcon, DotIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { passwordRequirements } from "@/lib/validation";

export default function PasswordRequirements({
	value,
	id,
}: {
	value: string;
	id?: string;
}) {
	return (
		<ul
			id={id}
			aria-label="Password requirements"
			className="grid grid-cols-1 gap-x-3 gap-y-1 pt-1 sm:grid-cols-2"
		>
			{passwordRequirements.map((rule) => {
				const met = rule.test(value);
				return (
					<li
						key={rule.id}
						className={cn(
							"flex items-center gap-1.5 text-xs/snug transition-colors",
							met ? "font-medium text-success" : "text-muted-foreground",
						)}
					>
						{met ? (
							<CheckIcon className="size-3.5 shrink-0" aria-hidden="true" />
						) : (
							<DotIcon className="size-3.5 shrink-0" aria-hidden="true" />
						)}
						<span>{rule.label}</span>
						<span className="sr-only">{met ? "(met)" : "(not met)"}</span>
					</li>
				);
			})}
		</ul>
	);
}
