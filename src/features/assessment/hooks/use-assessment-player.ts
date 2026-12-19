"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type {
	AssessmentQuestion,
	AssessmentResponse,
	ResponseMap,
} from "@/api/contracts/assessment";

export interface AssessmentDraftPayload {
	responses: ResponseMap;
	currentIndex: number;
	flaggedQuestionIds: string[];
}

type PlayerOptions = {
	questions: AssessmentQuestion[];
	initialResponses: ResponseMap;
	initialFlaggedIds: string[];
	initialIndex: number;
	/** Persists the draft. Called debounced for text input and immediately for discrete actions. */
	onSave: (draft: AssessmentDraftPayload) => void;
	textSaveDelay?: number;
};

/**
 * Assessment player state: navigation, written responses, skip, flag for review,
 * review screen state, and race-free debounced + immediate draft autosave.
 */
export function useAssessmentPlayer({
	questions,
	initialResponses,
	initialFlaggedIds,
	initialIndex,
	onSave,
	textSaveDelay = 700,
}: PlayerOptions) {
	const maxIndex = Math.max(0, questions.length - 1);
	const boundedInitial = Math.min(Math.max(initialIndex, 0), maxIndex);

	const [responses, setResponses] = useState<ResponseMap>(initialResponses);
	const [flaggedIds, setFlaggedIds] = useState<string[]>(initialFlaggedIds);
	const [index, setIndex] = useState(boundedInitial);
	const [reviewing, setReviewing] = useState(false);
	const [hasPendingSave, setHasPendingSave] = useState(false);

	const onSaveRef = useRef(onSave);
	onSaveRef.current = onSave;

	const stateRef = useRef<AssessmentDraftPayload>({
		responses: initialResponses,
		currentIndex: boundedInitial,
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
		if (response.type === "text" && response.text.length === 0) {
			delete nextResponses[response.questionId];
		} else {
			nextResponses[response.questionId] = response;
		}
		setResponses(nextResponses);
		const nextDraft: AssessmentDraftPayload = {
			responses: nextResponses,
			currentIndex: stateRef.current.currentIndex,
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
			currentIndex: stateRef.current.currentIndex,
			flaggedQuestionIds: nextFlagged,
		});
	};

	const goTo = (nextIndex: number) => {
		const bounded = Math.min(Math.max(nextIndex, 0), maxIndex);
		setReviewing(false);
		setIndex(bounded);
		saveNow({
			responses: stateRef.current.responses,
			currentIndex: bounded,
			flaggedQuestionIds: stateRef.current.flaggedQuestionIds,
		});
	};

	const startReview = () => {
		saveNow({
			responses: stateRef.current.responses,
			currentIndex: stateRef.current.currentIndex,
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
		getSnapshot,
	};
}
