"use client";

import { useEffect } from "react";
import { siteConfig } from "@/lib/site-config";

export function useDocumentTitle(title?: string) {
	useEffect(() => {
		if (typeof document === "undefined") return;
		document.title = title
			? `${title} · ${siteConfig.name}`
			: `${siteConfig.name} · Train with AI. Get verified. Prove you're job-ready.`;
	}, [title]);
}
