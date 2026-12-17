import type {
	QuestMission,
	RoleKnowledgePackMetadata,
	TrackChapterDefinition,
	TrackSkillDefinition,
} from "@/api/contracts/learner/career-quest";
import { BACKEND_DAILY_QUESTS, BACKEND_MISSIONS } from "./backend-missions";
import { FRONTEND_DAILY_QUESTS, FRONTEND_MISSIONS } from "./frontend-missions";
import { ROLE_KNOWLEDGE_PACKS } from "./packs";

export { ROLE_KNOWLEDGE_PACKS };

export const ALL_STANDARD_AND_CHECKPOINT_MISSIONS: QuestMission[] = [
	...FRONTEND_MISSIONS,
	...BACKEND_MISSIONS,
];

export const ALL_DAILY_QUEST_MISSIONS: QuestMission[] = [
	...FRONTEND_DAILY_QUESTS,
	...BACKEND_DAILY_QUESTS,
];

export const ALL_MISSIONS: QuestMission[] = [
	...ALL_STANDARD_AND_CHECKPOINT_MISSIONS,
	...ALL_DAILY_QUEST_MISSIONS,
];

export function getTrackPack(
	careerTrackSlug: string,
): RoleKnowledgePackMetadata {
	const pack =
		ROLE_KNOWLEDGE_PACKS[careerTrackSlug] ??
		ROLE_KNOWLEDGE_PACKS["frontend-developer"];
	if (!pack) {
		throw new Error(`Missing Role Knowledge Pack for ${careerTrackSlug}`);
	}
	return pack;
}

export function getTrackSkills(
	careerTrackSlug: string,
): TrackSkillDefinition[] {
	return getTrackPack(careerTrackSlug).skills;
}

export function getTrackChapters(
	careerTrackSlug: string,
): TrackChapterDefinition[] {
	return getTrackPack(careerTrackSlug).skills.flatMap(
		(skill) => skill.chapters,
	);
}

export function getTrackMissions(careerTrackSlug: string): QuestMission[] {
	return ALL_STANDARD_AND_CHECKPOINT_MISSIONS.filter(
		(mission) => mission.careerTrackSlug === careerTrackSlug,
	);
}

export function findSkillById(
	skillId: string,
	careerTrackSlug?: string,
): { pack: RoleKnowledgePackMetadata; skill: TrackSkillDefinition } | null {
	const packs = careerTrackSlug
		? [getTrackPack(careerTrackSlug)]
		: Object.values(ROLE_KNOWLEDGE_PACKS);

	for (const pack of packs) {
		const skill = pack.skills.find(
			(s) => s.id === skillId || s.slug === skillId,
		);
		if (skill) return { pack, skill };
	}
	return null;
}

export function findChapterById(
	chapterId: string,
	careerTrackSlug?: string,
): {
	pack: RoleKnowledgePackMetadata;
	skill: TrackSkillDefinition;
	chapter: TrackChapterDefinition;
} | null {
	const packs = careerTrackSlug
		? [getTrackPack(careerTrackSlug)]
		: Object.values(ROLE_KNOWLEDGE_PACKS);

	for (const pack of packs) {
		for (const skill of pack.skills) {
			const chapter = skill.chapters.find(
				(c) => c.id === chapterId || c.slug === chapterId,
			);
			if (chapter) return { pack, skill, chapter };
		}
	}
	return null;
}

export function findMissionById(missionId: string): QuestMission | null {
	return ALL_MISSIONS.find((m) => m.id === missionId) ?? null;
}

/**
 * Deterministic Batch-scoped Daily Quest selection by Asia/Dhaka date.
 * All learners in the same Batch on the same Asia/Dhaka calendar date receive the same challenge.
 */
export function getDailyQuestForBatchAndDate(
	careerTrackSlug: string,
	batchId: string | null | undefined,
	dateDhaka: string,
): QuestMission {
	const pool =
		careerTrackSlug === "backend-developer"
			? BACKEND_DAILY_QUESTS
			: FRONTEND_DAILY_QUESTS;
	const seedSource = `${batchId ?? careerTrackSlug}:${dateDhaka}`;
	let hash = 0;
	for (let i = 0; i < seedSource.length; i += 1) {
		hash = (hash * 31 + seedSource.charCodeAt(i)) >>> 0;
	}
	const chosen = pool[hash % pool.length] ?? pool[0];
	if (!chosen) {
		throw new Error(`No daily quests configured for ${careerTrackSlug}`);
	}
	return {
		...chosen,
		batchId: batchId ?? null,
		questDate: dateDhaka,
	};
}

export function getAllStaticSkillIds(): string[] {
	return Object.values(ROLE_KNOWLEDGE_PACKS).flatMap((pack) =>
		pack.skills.map((skill) => skill.id),
	);
}

export function getAllStaticChapterIds(): string[] {
	return Object.values(ROLE_KNOWLEDGE_PACKS).flatMap((pack) =>
		pack.skills.flatMap((skill) => skill.chapters.map((chapter) => chapter.id)),
	);
}

export function getAllStaticMissionIds(): string[] {
	return ALL_MISSIONS.map((mission) => mission.id);
}
