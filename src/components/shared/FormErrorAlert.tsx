import { CircleAlertIcon } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

export default function FormErrorAlert({
	title,
	message,
}: {
	title?: string;
	message: string | null;
}) {
	if (!message) return null;
	return (
		<Alert
			variant="destructive"
			className="border-destructive/30 bg-destructive/5 px-3 py-2.5 text-sm"
		>
			<CircleAlertIcon />
			{title ? <AlertTitle>{title}</AlertTitle> : null}
			<AlertDescription className="text-[13px]">{message}</AlertDescription>
		</Alert>
	);
}
