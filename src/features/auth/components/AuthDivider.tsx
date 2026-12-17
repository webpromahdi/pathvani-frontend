import { FieldSeparator } from "@/components/ui/field";

export default function AuthDivider({
	label = "or continue with email",
}: {
	label?: string;
}) {
	return (
		<FieldSeparator className="my-0.5 text-[13px] [&_[data-slot=field-separator-content]]:px-3.5">
			{label}
		</FieldSeparator>
	);
}
