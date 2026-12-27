import type { InterviewParticipant } from "./types";

export const CURRENT_LEARNER_ID = "learner-mahdi";

/**
 * Single consistent identity per learner across Scheduled Rooms, Pre-Interview Lobby,
 * Expanded Schedule, Live Interview Room, and Interview History.
 */
export const PEER_PARTICIPANTS: Record<string, InterviewParticipant> = {
	"learner-mahdi": {
		id: "learner-mahdi",
		firstName: "Mahdi",
		fullName: "Mahdi Al Hasan",
		initials: "MA",
		avatarUrl: "/images/interviews/mahdi.jpg",
		trackTitle: "Machine Learning Engineer",
		isCurrentUser: true,
	},
	"learner-nadia": {
		id: "learner-nadia",
		firstName: "Nadia",
		fullName: "Nadia Rahman",
		initials: "NR",
		avatarUrl: "/images/interviews/nadia.jpg",
		trackTitle: "Machine Learning Engineer",
	},
	"learner-arif": {
		id: "learner-arif",
		firstName: "Arif",
		fullName: "Arif Hossain",
		initials: "AH",
		avatarUrl: "/images/interviews/arif.jpg",
		trackTitle: "Machine Learning Engineer",
	},
	"learner-riya": {
		id: "learner-riya",
		firstName: "Riya",
		fullName: "Riya Sen",
		initials: "RS",
		avatarUrl: "/images/interviews/riya.jpg",
		trackTitle: "Machine Learning Engineer",
	},
	"learner-hasan": {
		id: "learner-hasan",
		firstName: "Hasan",
		fullName: "Hasan Mahmud",
		initials: "HM",
		avatarUrl: "/images/interviews/hasan.jpg",
		trackTitle: "Machine Learning Engineer",
	},
	"learner-sadia": {
		id: "learner-sadia",
		firstName: "Sadia",
		fullName: "Sadia Akter",
		initials: "SA",
		avatarUrl: "/images/interviews/sadia.jpg",
		trackTitle: "Machine Learning Engineer",
	},
	"learner-tanvir": {
		id: "learner-tanvir",
		firstName: "Tanvir",
		fullName: "Tanvir Ahmed",
		initials: "TA",
		avatarUrl: "/images/interviews/arif.jpg",
		trackTitle: "Machine Learning Engineer",
	},
	"learner-farhana": {
		id: "learner-farhana",
		firstName: "Farhana",
		fullName: "Farhana Islam",
		initials: "FI",
		avatarUrl: "/images/interviews/nadia.jpg",
		trackTitle: "Machine Learning Engineer",
	},
	"learner-rafi": {
		id: "learner-rafi",
		firstName: "Rafi",
		fullName: "Rafiul Karim",
		initials: "RK",
		avatarUrl: "/images/interviews/hasan.jpg",
		trackTitle: "Machine Learning Engineer",
	},
	"learner-mehjabin": {
		id: "learner-mehjabin",
		firstName: "Mehjabin",
		fullName: "Mehjabin Chowdhury",
		initials: "MC",
		avatarUrl: "/images/interviews/riya.jpg",
		trackTitle: "Machine Learning Engineer",
	},
	"learner-shafiq": {
		id: "learner-shafiq",
		firstName: "Shafiq",
		fullName: "Shafiqul Islam",
		initials: "SI",
		avatarUrl: "/images/interviews/mahdi.jpg",
		trackTitle: "Machine Learning Engineer",
	},
	"learner-lamia": {
		id: "learner-lamia",
		firstName: "Lamia",
		fullName: "Lamia Tabassum",
		initials: "LT",
		avatarUrl: "/images/interviews/sadia.jpg",
		trackTitle: "Machine Learning Engineer",
	},
};

export function getParticipantById(id: string): InterviewParticipant {
	return (
		PEER_PARTICIPANTS[id] ?? {
			id,
			firstName: "Learner",
			fullName: "Batch Learner",
			initials: "BL",
			avatarUrl: "/images/interviews/arif.jpg",
			trackTitle: "Machine Learning Engineer",
		}
	);
}

export function formatParticipantLabel(
	participantId: string,
	currentUserId: string = CURRENT_LEARNER_ID,
	style: "with-you" | "you-only" | "first-name" = "with-you",
): string {
	const participant = getParticipantById(participantId);
	if (participantId === currentUserId) {
		if (style === "you-only") return "You";
		if (style === "with-you") return `${participant.firstName} (You)`;
	}
	return participant.firstName;
}
