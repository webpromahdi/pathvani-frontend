export type CareerTrackIcon = "layout" | "server";

export interface CurriculumTopic {
	title: string;
	description: string;
	concepts: string[];
}

export interface CurriculumGroup {
	id: string;
	skill: string;
	summary: string;
	topics: CurriculumTopic[];
}

export interface CareerTrackSummary {
	slug: string;
	title: string;
	shortDescription: string;
	icon: CareerTrackIcon;
	skills: string[];
	level: string;
}

export interface CareerTrack extends CareerTrackSummary {
	overview: string;
	responsibilities: string[];
	technicalSkills: { name: string; detail: string }[];
	curriculum: CurriculumGroup[];
	competencies: string[];
	preparationObjectives: string[];
}

export type SkillNodeType = "skill" | "topic" | "concept";

/** Career Track → Skill → Topic → Concept hierarchy. */
export interface SkillNode {
	id: string;
	type: SkillNodeType;
	name: string;
	description?: string;
	children: SkillNode[];
}
