import { FieldSeparator } from "@/components/ui/field";

export default function AuthDivider({ label = "or" }: { label?: string }) {
	return (
		<FieldSeparator className="my-1 text-xs uppercase">{label}</FieldSeparator>
	);
}
