"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type {
	AssessmentQuestion,
	AssessmentResponse,
	ResponseMap,
} from "@/api/contracts/assessment";
import type { DiagnosticDraftStage } from "@/api/contracts/learner/diagnostic";

export interface AssessmentDraftPayload {
	responses: ResponseMap;
	clearedQuestionIds: string[];
	currentIndex: number;
	currentStage: DiagnosticDraftStage;
	flaggedQuestionIds: string[];
}

type PlayerOptions = {
	questions: AssessmentQuestion[];
	initialResponses: ResponseMap;
	initialFlaggedIds: string[];
	initialIndex: number;
	initialReviewing?: boolean;
	/** Persists the draft. Called debounced for text input and immediately for discrete actions. */
	onSave: (draft: AssessmentDraftPayload) => void;
	textSaveDelay?: number;
};

/**
 * Assessment player state: navigation, responses, skip, flag for review,
 * review screen state, server sync for conflict recovery, and debounced + immediate draft autosave.
 */
export function useAssessmentPlayer({
	questions,
	initialResponses,
	initialFlaggedIds,
	initialIndex,
	initialReviewing = false,
	onSave,
	textSaveDelay = 700,
}: PlayerOptions) {
	const maxIndex = Math.max(0, questions.length - 1);
	const boundedInitial = Math.min(Math.max(initialIndex, 0), maxIndex);

	const [responses, setResponses] = useState<ResponseMap>(initialResponses);
	const [flaggedIds, setFlaggedIds] = useState<string[]>(initialFlaggedIds);
	const [index, setIndex] = useState(boundedInitial);
	const [reviewing, setReviewing] = useState(initialReviewing);
	const [hasPendingSave, setHasPendingSave] = useState(false);

	const onSaveRef = useRef(onSave);
	onSaveRef.current = onSave;

	const stateRef = useRef<AssessmentDraftPayload>({
		responses: initialResponses,
		clearedQuestionIds: [],
		currentIndex: boundedInitial,
		currentStage: initialReviewing ? "review" : "challenge",
		flaggedQuestionIds: initialFlaggedIds,
	});
	const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
	const dirtyRef = useRef(false);

	const flush = useCallback(() => {
		if (timerRef.current) {
			clearTimeout(timerRef.current);
			timerRef.current = null;
		}
		if (dirtyRef.current) {
			dirtyRef.current = false;
			setHasPendingSave(false);
			onSaveRef.current(stateRef.current);
		}
	}, []);

	const saveNow = useCallback((nextDraft: AssessmentDraftPayload) => {
		stateRef.current = nextDraft;
		if (timerRef.current) {
			clearTimeout(timerRef.current);
			timerRef.current = null;
		}
		dirtyRef.current = false;
		setHasPendingSave(false);
		onSaveRef.current(nextDraft);
	}, []);

	const scheduleSave = useCallback(
		(nextDraft: AssessmentDraftPayload) => {
			stateRef.current = nextDraft;
			dirtyRef.current = true;
			setHasPendingSave(true);
			if (timerRef.current) clearTimeout(timerRef.current);
			timerRef.current = setTimeout(() => {
				timerRef.current = null;
				if (dirtyRef.current) {
					dirtyRef.current = false;
					setHasPendingSave(false);
					onSaveRef.current(stateRef.current);
				}
			}, textSaveDelay);
		},
		[textSaveDelay],
	);

	// Ensure any unsaved keystrokes flush cleanly on unmount
	useEffect(() => {
		return () => {
			if (timerRef.current) {
				clearTimeout(timerRef.current);
				timerRef.current = null;
			}
			if (dirtyRef.current) {
				dirtyRef.current = false;
				onSaveRef.current(stateRef.current);
			}
		};
	}, []);

	const answer = (response: AssessmentResponse) => {
		const nextResponses: ResponseMap = { ...stateRef.current.responses };
		const nextCleared = new Set(stateRef.current.clearedQuestionIds);
		if (response.type === "text" && response.text.trim().length === 0) {
			delete nextResponses[response.questionId];
			nextCleared.add(response.questionId);
		} else {
			nextResponses[response.questionId] = response;
			nextCleared.delete(response.questionId);
		}
		setResponses(nextResponses);
		const nextDraft: AssessmentDraftPayload = {
			responses: nextResponses,
			clearedQuestionIds: Array.from(nextCleared),
			currentIndex: stateRef.current.currentIndex,
			currentStage: stateRef.current.currentStage,
			flaggedQuestionIds: stateRef.current.flaggedQuestionIds,
		};
		if (response.type === "text") {
			scheduleSave(nextDraft);
		} else {
			saveNow(nextDraft);
		}
	};

	const toggleFlag = (questionId: string) => {
		const current = stateRef.current.flaggedQuestionIds;
		const exists = current.includes(questionId);
		const nextFlagged = exists
			? current.filter((id) => id !== questionId)
			: [...current, questionId];
		setFlaggedIds(nextFlagged);
		saveNow({
			responses: stateRef.current.responses,
			clearedQuestionIds: stateRef.current.clearedQuestionIds,
			currentIndex: stateRef.current.currentIndex,
			currentStage: stateRef.current.currentStage,
			flaggedQuestionIds: nextFlagged,
		});
	};

	const goTo = (nextIndex: number) => {
		const bounded = Math.min(Math.max(nextIndex, 0), maxIndex);
		setReviewing(false);
		setIndex(bounded);
		saveNow({
			responses: stateRef.current.responses,
			clearedQuestionIds: stateRef.current.clearedQuestionIds,
			currentIndex: bounded,
			currentStage: "challenge",
			flaggedQuestionIds: stateRef.current.flaggedQuestionIds,
		});
	};

	const startReview = () => {
		saveNow({
			responses: stateRef.current.responses,
			clearedQuestionIds: stateRef.current.clearedQuestionIds,
			currentIndex: stateRef.current.currentIndex,
			currentStage: "review",
			flaggedQuestionIds: stateRef.current.flaggedQuestionIds,
		});
		setReviewing(true);
	};

	const next = () => {
		if (index >= maxIndex) {
			startReview();
			return;
		}
		goTo(index + 1);
	};

	const skip = () => {
		if (index >= maxIndex) {
			startReview();
			return;
		}
		goTo(index + 1);
	};

	const previous = () => {
		if (reviewing) {
			setReviewing(false);
			saveNow({
				responses: stateRef.current.responses,
				clearedQuestionIds: stateRef.current.clearedQuestionIds,
				currentIndex: stateRef.current.currentIndex,
				currentStage: "challenge",
				flaggedQuestionIds: stateRef.current.flaggedQuestionIds,
			});
			return;
		}
		if (index > 0) {
			goTo(index - 1);
		}
	};

	const cancelPending = useCallback(() => {
		if (timerRef.current) {
			clearTimeout(timerRef.current);
			timerRef.current = null;
		}
		dirtyRef.current = false;
		setHasPendingSave(false);
	}, []);

	const syncFromServer = useCallback(
		(nextState: {
			responses: ResponseMap;
			flaggedQuestionIds: string[];
			currentIndex: number;
			currentStage?: string;
		}) => {
			if (timerRef.current) {
				clearTimeout(timerRef.current);
				timerRef.current = null;
			}
			dirtyRef.current = false;
			setHasPendingSave(false);
			const bounded = Math.min(Math.max(nextState.currentIndex, 0), maxIndex);
			const nextReviewing = nextState.currentStage === "review";
			stateRef.current = {
				responses: nextState.responses,
				clearedQuestionIds: [],
				currentIndex: bounded,
				currentStage: nextReviewing ? "review" : "challenge",
				flaggedQuestionIds: nextState.flaggedQuestionIds,
			};
			setResponses(nextState.responses);
			setFlaggedIds(nextState.flaggedQuestionIds);
			setIndex(bounded);
			setReviewing(nextReviewing);
		},
		[maxIndex],
	);

	const getSnapshot = useCallback(
		(): AssessmentDraftPayload => stateRef.current,
		[],
	);

	const currentQuestion = questions[index];

	return {
		responses,
		flaggedIds,
		index,
		question: currentQuestion,
		isFirst: index === 0,
		isLast: index === maxIndex,
		isCurrentFlagged: currentQuestion
			? flaggedIds.includes(currentQuestion.id)
			: false,
		reviewing,
		hasPendingSave,
		answer,
		toggleFlag,
		goTo,
		next,
		skip,
		previous,
		startReview,
		flush,
		cancelPending,
		syncFromServer,
		getSnapshot,
	};
}
