"use client";

import { CheckIcon, CopyIcon } from "lucide-react";
import { toast } from "sonner";
import { useCopyToClipboard } from "@/hooks/use-copy-to-clipboard";
import { cn } from "@/lib/utils";

interface CopyTransactionIdButtonProps {
	transactionId: string;
	className?: string;
}

export default function CopyTransactionIdButton({
	transactionId,
	className,
}: CopyTransactionIdButtonProps) {
	const { copied, copy } = useCopyToClipboard();

	const handleCopy = async () => {
		const ok = await copy(transactionId);
		if (ok) {
			toast.success("Transaction ID copied.");
		} else {
			toast.error("Unable to copy transaction ID.");
		}
	};

	return (
		<button
			type="button"
			onClick={() => void handleCopy()}
			aria-label={
				copied
					? `Copied transaction ID ${transactionId}`
					: `Copy transaction ID ${transactionId}`
			}
			className={cn(
				"inline-flex size-7 shrink-0 items-center justify-center text-primary transition-colors hover:bg-secondary focus-visible:ring-1 focus-visible:ring-ring",
				className,
			)}
		>
			{copied ? (
				<CheckIcon className="size-4 text-success" aria-hidden="true" />
			) : (
				<CopyIcon className="size-4" aria-hidden="true" />
			)}
		</button>
	);
}
