"use client";

import { useCallback, useSyncExternalStore } from "react";

const STORAGE_KEY = "pathvani-sidebar-collapsed";
const CHANGE_EVENT = "pathvani:sidebar-preference-change";

function subscribe(callback: () => void) {
	if (typeof window === "undefined") return () => {};
	const handleStorage = (event: StorageEvent) => {
		if (event.key === null || event.key === STORAGE_KEY) {
			callback();
		}
	};
	window.addEventListener("storage", handleStorage);
	window.addEventListener(CHANGE_EVENT, callback);
	return () => {
		window.removeEventListener("storage", handleStorage);
		window.removeEventListener(CHANGE_EVENT, callback);
	};
}

function getSnapshot(): boolean {
	if (typeof window === "undefined") return false;
	try {
		return window.localStorage.getItem(STORAGE_KEY) === "true";
	} catch {
		return false;
	}
}

function getServerSnapshot(): boolean {
	return false;
}

/**
 * Persists the desktop sidebar collapsed preference in `localStorage` with
 * hydration-safe `useSyncExternalStore`. Defaults to expanded (`false`).
 */
export function useSidebarPreference() {
	const collapsed = useSyncExternalStore(
		subscribe,
		getSnapshot,
		getServerSnapshot,
	);

	const setCollapsed = useCallback((next: boolean) => {
		if (typeof window === "undefined") return;
		try {
			window.localStorage.setItem(STORAGE_KEY, String(next));
		} catch {
			// Ignore storage quota or privacy-mode errors.
		}
		window.dispatchEvent(new Event(CHANGE_EVENT));
	}, []);

	const toggle = useCallback(() => {
		setCollapsed(!getSnapshot());
	}, [setCollapsed]);

	return { collapsed, setCollapsed, toggle } as const;
}
