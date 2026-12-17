"use client";

import { useEffect } from "react";

/** Extracts the target element ID from a hash href such as `/#faq` or `#faq`. */
export function getHashFromHref(href: string): string | null {
	const hashIndex = href.indexOf("#");
	if (hashIndex === -1) return null;
	const raw = href.slice(hashIndex + 1);
	if (!raw) return null;
	try {
		return decodeURIComponent(raw);
	} catch {
		return raw;
	}
}

/** Smoothly scrolls to a section by ID while respecting reduced-motion preferences. */
export function scrollToHashTarget(
	id: string,
	options?: { updateHistory?: boolean },
): boolean {
	if (typeof window === "undefined") return false;
	const target = document.getElementById(id);
	if (!target) return false;
	const prefersReducedMotion = window.matchMedia(
		"(prefers-reduced-motion: reduce)",
	).matches;
	if (options?.updateHistory) {
		const nextHash = `#${encodeURIComponent(id)}`;
		if (window.location.hash !== nextHash) {
			window.history.pushState(null, "", nextHash);
		}
	}
	target.scrollIntoView({
		behavior: prefersReducedMotion ? "auto" : "smooth",
		block: "start",
	});
	return true;
}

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
		const id = getHashFromHref(hash);
		if (!id) return;
		const frame = window.requestAnimationFrame(() => {
			scrollToHashTarget(id);
		});
		return () => window.cancelAnimationFrame(frame);
	}, [pathname]);

	useEffect(() => {
		if (typeof window === "undefined") return;
		const handleHashChange = () => {
			const id = getHashFromHref(window.location.hash);
			if (id) {
				scrollToHashTarget(id);
			}
		};
		window.addEventListener("hashchange", handleHashChange);
		return () => window.removeEventListener("hashchange", handleHashChange);
	}, []);
}
