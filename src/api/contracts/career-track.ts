export type CareerTrackIcon =
	| "layout"
	| "server"
	| "layers"
	| "smartphone"
	| "chart"
	| "brain"
	| "shield"
	| "network"
	| "cloud"
	| "check"
	| "palette"
	| "cpu"
	| "briefcase";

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

export interface CareerTrackSearchItem {
	slug: string;
	title: string;
	category: string;
	icon: CareerTrackIcon;
}

export interface CareerTrackSummary extends CareerTrackSearchItem {
	shortDescription: string;
	skills: string[];
	level: string;
}

export type AssessmentAreaIcon =
	| "code"
	| "server"
	| "arrows"
	| "database"
	| "shield"
	| "bug"
	| "layout"
	| "sparkles"
	| "gauge"
	| "layers"
	| "smartphone"
	| "wifi"
	| "chart"
	| "table"
	| "brain"
	| "cpu"
	| "cloud"
	| "terminal"
	| "check"
	| "palette"
	| "users"
	| "clipboard"
	| "network"
	| "lock";

export interface CareerTrackAssessmentArea {
	id: string;
	title: string;
	description: string;
	icon: AssessmentAreaIcon;
}

export interface CareerTrack extends CareerTrackSummary {
	overview: string;
	responsibilities: string[];
	technicalSkills: { name: string; detail: string }[];
	curriculum: CurriculumGroup[];
	assessmentHeadline: string;
	assessmentAreas: CareerTrackAssessmentArea[];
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
