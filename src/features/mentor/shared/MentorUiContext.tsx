"use client";

import {
	createContext,
	type ReactNode,
	useContext,
	useMemo,
	useState,
} from "react";

interface MentorUiContextValue {
	profileSheetOpen: boolean;
	setProfileSheetOpen: (open: boolean) => void;
}

const MentorUiContext = createContext<MentorUiContextValue | null>(null);

/** Lightweight UI-only provider holding non-domain sheet state across Mentor routes. */
export function MentorUiProvider({ children }: { children: ReactNode }) {
	const [profileSheetOpen, setProfileSheetOpen] = useState(false);

	const value = useMemo(
		() => ({ profileSheetOpen, setProfileSheetOpen }),
		[profileSheetOpen],
	);

	return (
		<MentorUiContext.Provider value={value}>
			{children}
		</MentorUiContext.Provider>
	);
}

export function useMentorUi(): MentorUiContextValue {
	const ctx = useContext(MentorUiContext);
	if (!ctx) {
		throw new Error("useMentorUi must be used inside MentorUiProvider");
	}
	return ctx;
}
