export type CareerTrackIcon =
	| "code"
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
	id?: string;
	title: string;
	description: string;
	concepts: string[];
	isCheckpointRequired?: boolean;
}

export interface CurriculumGroup {
	id: string;
	skill: string;
	summary: string;
	topics: CurriculumTopic[];
}

export interface CareerTrackNodeCounts {
	skills: number;
	topics: number;
	concepts: number;
	requiredCheckpoints: number;
}

export interface CareerTrackSearchItem {
	id?: string;
	slug: string;
	title: string;
	category: string;
	icon: CareerTrackIcon;
}

export interface CareerTrackSummary extends CareerTrackSearchItem {
	shortDescription: string;
	skills: string[];
	level: string;
	hasActivePack?: boolean;
	counts?: CareerTrackNodeCounts;
}

export type AssessmentAreaIcon =
	| "code"
	| "component"
	| "file-code"
	| "globe"
	| "git-branch"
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
	skillNodeId?: string | null;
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
	activePack?: {
		id: string;
		version: string;
		status: string;
		publishedAt: string | null;
	} | null;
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

/* -------------------------------------------------------------------------- */
/* Backend REST DTOs & mappers (`/api/v1/career-tracks`)                      */
/* -------------------------------------------------------------------------- */

export interface BackendCareerTrackAssessmentArea {
	id: string;
	skillNodeId?: string | null;
	title: string;
	description: string;
	icon?: string | null;
}

export interface BackendCareerTrackMetadata {
	shortDescription?: string;
	overview?: string;
	responsibilities?: string[];
	technicalSkills?: string[];
	assessmentHeadline?: string;
	assessmentAreas?: BackendCareerTrackAssessmentArea[];
}

export interface BackendCareerTrackRecord {
	id: string;
	slug: string;
	name: string;
	category: string;
	description: string;
	icon: string;
	level: string;
	metadata?: BackendCareerTrackMetadata | null;
	activePackId?: string | null;
	compatibleTrackIds?: string[];
	isActive: boolean;
	createdAt?: string;
	updatedAt?: string;
}

export interface BackendActivePackSummary {
	id: string;
	version: string;
	status: string;
	publishedAt: string | null;
}

export interface BackendCareerTrackListItem extends BackendCareerTrackRecord {
	title: string;
	shortDescription: string | null;
	assessmentHeadline: string;
	hasActivePack: boolean;
	activePack: BackendActivePackSummary | null;
	counts: CareerTrackNodeCounts;
}

export interface BackendSkillNodeTreeItem {
	id: string;
	careerTrackId: string;
	parentId: string | null;
	nodeType: SkillNodeType;
	slug: string;
	name: string;
	description: string | null;
	icon: string | null;
	assessmentAreaKey: string | null;
	sortOrder: number;
	isMustHave: boolean;
	isCheckpointRequired: boolean;
	weight: string | number;
	children: BackendSkillNodeTreeItem[];
}

export interface BackendCareerTrackDetail {
	careerTrack: BackendCareerTrackRecord;
	title: string;
	icon: string;
	level: string;
	shortDescription: string | null;
	overview: string;
	responsibilities: string[];
	technicalSkills: string[];
	assessmentHeadline: string;
	assessmentAreas: BackendCareerTrackAssessmentArea[];
	activePack: BackendActivePackSummary | null;
	skillTree: BackendSkillNodeTreeItem[];
}

const VALID_CAREER_TRACK_ICONS: ReadonlySet<CareerTrackIcon> = new Set([
	"code",
	"layout",
	"server",
	"layers",
	"smartphone",
	"chart",
	"brain",
	"shield",
	"network",
	"cloud",
	"check",
	"palette",
	"cpu",
	"briefcase",
]);

const VALID_ASSESSMENT_AREA_ICONS: ReadonlySet<AssessmentAreaIcon> = new Set([
	"code",
	"component",
	"file-code",
	"globe",
	"git-branch",
	"server",
	"arrows",
	"database",
	"shield",
	"bug",
	"layout",
	"sparkles",
	"gauge",
	"layers",
	"smartphone",
	"wifi",
	"chart",
	"table",
	"brain",
	"cpu",
	"cloud",
	"terminal",
	"check",
	"palette",
	"users",
	"clipboard",
	"network",
	"lock",
]);

export function normalizeCareerTrackIcon(
	icon: string | null | undefined,
): CareerTrackIcon {
	const normalized = icon?.trim().toLowerCase() as CareerTrackIcon | undefined;
	if (normalized && VALID_CAREER_TRACK_ICONS.has(normalized)) {
		return normalized;
	}
	return "code";
}

export function normalizeAssessmentAreaIcon(
	icon: string | null | undefined,
): AssessmentAreaIcon {
	const normalized = icon?.trim().toLowerCase() as
		| AssessmentAreaIcon
		| undefined;
	if (normalized && VALID_ASSESSMENT_AREA_ICONS.has(normalized)) {
		return normalized;
	}
	return "code";
}

function normalizeSkillMatchKey(label: string): string {
	return label
		.trim()
		.toLowerCase()
		.replace(/&/g, "and")
		.replace(/[^a-z0-9]+/g, " ")
		.trim();
}

export function mapBackendCareerTrackSearchItem(
	item: BackendCareerTrackListItem,
): CareerTrackSearchItem {
	return {
		id: item.id,
		slug: item.slug,
		title: item.title || item.name,
		category: item.category,
		icon: normalizeCareerTrackIcon(item.icon),
	};
}

export function mapBackendCareerTrackListItem(
	item: BackendCareerTrackListItem,
): CareerTrackSummary {
	const skills = Array.isArray(item.metadata?.technicalSkills)
		? item.metadata.technicalSkills
		: [];
	return {
		...mapBackendCareerTrackSearchItem(item),
		shortDescription:
			item.shortDescription ??
			item.metadata?.shortDescription ??
			item.description,
		skills,
		level: item.level || "Entry level",
		hasActivePack: item.hasActivePack,
		counts: item.counts,
	};
}

export function mapBackendCareerTrackDetail(
	detail: BackendCareerTrackDetail,
): CareerTrack {
	const { careerTrack } = detail;
	const rootSkills = (detail.skillTree ?? []).filter(
		(node) => node.nodeType === "skill",
	);

	const descriptionLookup = new Map<string, string>();
	for (const node of rootSkills) {
		if (node.description) {
			descriptionLookup.set(
				normalizeSkillMatchKey(node.name),
				node.description,
			);
			descriptionLookup.set(
				normalizeSkillMatchKey(node.slug),
				node.description,
			);
		}
	}
	for (const area of detail.assessmentAreas ?? []) {
		if (area.description) {
			const key = normalizeSkillMatchKey(area.title);
			if (!descriptionLookup.has(key)) {
				descriptionLookup.set(key, area.description);
			}
		}
	}

	const rawSkillNames =
		Array.isArray(detail.technicalSkills) && detail.technicalSkills.length > 0
			? detail.technicalSkills
			: rootSkills.map((node) => node.name);

	const technicalSkills = rawSkillNames.map((name) => ({
		name,
		detail: descriptionLookup.get(normalizeSkillMatchKey(name)) ?? "",
	}));

	const curriculum: CurriculumGroup[] = rootSkills.map((skillNode) => ({
		id: skillNode.id,
		skill: skillNode.name,
		summary: skillNode.description ?? "",
		topics: (skillNode.children ?? [])
			.filter((child) => child.nodeType === "topic")
			.map((topicNode) => ({
				id: topicNode.id,
				title: topicNode.name,
				description: topicNode.description ?? "",
				concepts: (topicNode.children ?? [])
					.filter((concept) => concept.nodeType === "concept")
					.map((concept) => concept.name),
				isCheckpointRequired: topicNode.isCheckpointRequired,
			})),
	}));

	const assessmentAreas: CareerTrackAssessmentArea[] = (
		detail.assessmentAreas ?? []
	).map((area) => ({
		id: area.id,
		skillNodeId: area.skillNodeId ?? null,
		title: area.title,
		description: area.description,
		icon: normalizeAssessmentAreaIcon(area.icon),
	}));

	return {
		id: careerTrack.id,
		slug: careerTrack.slug,
		title: detail.title || careerTrack.name,
		category: careerTrack.category,
		icon: normalizeCareerTrackIcon(detail.icon || careerTrack.icon),
		level: detail.level || careerTrack.level || "Entry level",
		shortDescription:
			detail.shortDescription ??
			careerTrack.metadata?.shortDescription ??
			careerTrack.description,
		skills: rawSkillNames,
		overview: detail.overview || careerTrack.description,
		responsibilities: Array.isArray(detail.responsibilities)
			? detail.responsibilities
			: [],
		technicalSkills,
		curriculum,
		assessmentHeadline:
			detail.assessmentHeadline ||
			`Check your ${detail.title || careerTrack.name} skills`,
		assessmentAreas,
		hasActivePack: detail.activePack?.status === "approved",
		activePack: detail.activePack ?? null,
	};
}
