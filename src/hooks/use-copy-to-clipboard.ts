"use client";

import { useCallback, useEffect, useState } from "react";

interface UseCopyToClipboardOptions {
	resetDelayMs?: number;
}

/** Copies text to the clipboard and tracks a transient `copied` visual state. */
export function useCopyToClipboard(options: UseCopyToClipboardOptions = {}) {
	const { resetDelayMs = 2000 } = options;
	const [copied, setCopied] = useState(false);

	useEffect(() => {
		if (!copied || resetDelayMs <= 0) return;
		const timer = setTimeout(() => setCopied(false), resetDelayMs);
		return () => clearTimeout(timer);
	}, [copied, resetDelayMs]);

	const copy = useCallback(async (text: string): Promise<boolean> => {
		try {
			await navigator.clipboard.writeText(text);
			setCopied(true);
			return true;
		} catch {
			return false;
		}
	}, []);

	return { copied, copy };
}
