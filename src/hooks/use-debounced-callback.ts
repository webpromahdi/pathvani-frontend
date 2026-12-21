"use client";

import { useCallback, useEffect, useRef } from "react";

/** Returns a debounced function plus `flush`. Pending calls are flushed on unmount so no save is dropped. */
export function useDebouncedCallback<T extends unknown[]>(
	callback: (...args: T) => void,
	delay: number,
) {
	const callbackRef = useRef(callback);
	const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
	const pending = useRef<T | null>(null);

	useEffect(() => {
		callbackRef.current = callback;
	}, [callback]);

	const flush = useCallback(() => {
		if (timer.current) clearTimeout(timer.current);
		timer.current = null;
		if (pending.current) {
			const args = pending.current;
			pending.current = null;
			callbackRef.current(...args);
		}
	}, []);

	const cancel = useCallback(() => {
		if (timer.current) clearTimeout(timer.current);
		timer.current = null;
		pending.current = null;
	}, []);

	const debounced = useCallback(
		(...args: T) => {
			pending.current = args;
			if (timer.current) clearTimeout(timer.current);
			timer.current = setTimeout(flush, delay);
		},
		[delay, flush],
	);

	useEffect(() => flush, [flush]);

	return { debounced, flush, cancel };
}
