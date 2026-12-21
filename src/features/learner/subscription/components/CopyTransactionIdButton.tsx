"use client";

import { CheckIcon, CopyIcon } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

interface CopyTransactionIdButtonProps {
	transactionId: string;
	className?: string;
}

export default function CopyTransactionIdButton({
	transactionId,
	className,
}: CopyTransactionIdButtonProps) {
	const [copied, setCopied] = useState(false);

	useEffect(() => {
		if (!copied) return;
		const timer = setTimeout(() => setCopied(false), 2000);
		return () => clearTimeout(timer);
	}, [copied]);

	const handleCopy = async () => {
		try {
			await navigator.clipboard.writeText(transactionId);
			setCopied(true);
			toast.success("Transaction ID copied.");
		} catch {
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
