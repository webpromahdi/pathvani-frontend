"use client";

import { useEffect } from "react";

/** Scrolls to the hash target after navigation, or to the top for new pages. */
export function useScrollToHash(pathname: string) {
	useEffect(() => {
		if (typeof window === "undefined" || !pathname) return;
		const hash = window.location.hash;
		if (!hash) {
			window.scrollTo({
				top: 0,
				left: 0,
				behavior: "instant" as ScrollBehavior,
			});
			return;
		}
		const id = decodeURIComponent(hash.slice(1));
		const frame = window.requestAnimationFrame(() => {
			document.getElementById(id)?.scrollIntoView({ block: "start" });
		});
		return () => window.cancelAnimationFrame(frame);
	}, [pathname]);
}
