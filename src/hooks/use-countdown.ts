"use client";

import { useCallback, useEffect, useState } from "react";

/** Counts down to zero once per second. `restart` begins a new countdown. */
export function useCountdown(initialSeconds: number) {
	const [seconds, setSeconds] = useState(initialSeconds);

	useEffect(() => {
		if (seconds <= 0) return;
		const timer = setTimeout(() => setSeconds((value) => value - 1), 1000);
		return () => clearTimeout(timer);
	}, [seconds]);

	const restart = useCallback(
		(next: number = initialSeconds) => setSeconds(next),
		[initialSeconds],
	);

	return { seconds, isRunning: seconds > 0, restart };
}
