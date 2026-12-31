"use client";

import {
	createContext,
	type ReactNode,
	useCallback,
	useContext,
	useMemo,
	useState,
} from "react";

export type MentorProfileSheetTab =
	| "profile"
	| "verification"
	| "notifications";

export interface OpenProfileSheetOptions {
	tab?: MentorProfileSheetTab;
	editProfile?: boolean;
	assessmentId?: string | null;
}

interface MentorUiContextValue {
	profileSheetOpen: boolean;
	profileSheetTab: MentorProfileSheetTab;
	profileSheetEditMode: boolean;
	profileSheetAssessmentId: string | null;
	setProfileSheetOpen: (open: boolean) => void;
	setProfileSheetTab: (tab: MentorProfileSheetTab) => void;
	setProfileSheetEditMode: (editing: boolean) => void;
	setProfileSheetAssessmentId: (id: string | null) => void;
	openProfileSheet: (options?: OpenProfileSheetOptions) => void;
}

const MentorUiContext = createContext<MentorUiContextValue | null>(null);

/** Lightweight UI-only provider holding non-domain sheet state across Mentor routes. */
export function MentorUiProvider({ children }: { children: ReactNode }) {
	const [profileSheetOpen, setProfileSheetOpenState] = useState(false);
	const [profileSheetTab, setProfileSheetTab] =
		useState<MentorProfileSheetTab>("profile");
	const [profileSheetEditMode, setProfileSheetEditMode] = useState(false);
	const [profileSheetAssessmentId, setProfileSheetAssessmentId] = useState<
		string | null
	>(null);

	const setProfileSheetOpen = useCallback((open: boolean) => {
		setProfileSheetOpenState(open);
		if (!open) {
			setProfileSheetEditMode(false);
		}
	}, []);

	const openProfileSheet = useCallback(
		(options: OpenProfileSheetOptions = {}) => {
			setProfileSheetTab(options.tab ?? "profile");
			setProfileSheetEditMode(Boolean(options.editProfile));
			if (options.assessmentId !== undefined) {
				setProfileSheetAssessmentId(options.assessmentId);
			} else if (options.tab !== "verification") {
				setProfileSheetAssessmentId(null);
			}
			setProfileSheetOpenState(true);
		},
		[],
	);

	const value = useMemo(
		() => ({
			profileSheetOpen,
			profileSheetTab,
			profileSheetEditMode,
			profileSheetAssessmentId,
			setProfileSheetOpen,
			setProfileSheetTab,
			setProfileSheetEditMode,
			setProfileSheetAssessmentId,
			openProfileSheet,
		}),
		[
			openProfileSheet,
			profileSheetAssessmentId,
			profileSheetEditMode,
			profileSheetOpen,
			profileSheetTab,
			setProfileSheetOpen,
		],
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
