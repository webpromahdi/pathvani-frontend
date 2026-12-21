import type { PaginatedResult } from "@/api/contracts/api";
import {
	type BackendCareerTrackDetail,
	type BackendCareerTrackListItem,
	type CareerTrack,
	type CareerTrackSearchItem,
	type CareerTrackSummary,
	mapBackendCareerTrackDetail,
	mapBackendCareerTrackListItem,
	mapBackendCareerTrackSearchItem,
} from "@/api/contracts/career-track";
import { httpRequest, httpRequestPaginated } from "@/api/http-client";

export interface ListCareerTracksOptions {
	page?: number;
	limit?: number;
	category?: string;
	search?: string;
	selectableOnly?: boolean;
	baseUrl?: string;
}

export interface SearchCareerTracksOptions {
	selectableOnly?: boolean;
	limit?: number;
	baseUrl?: string;
}

export const careerTrackClient = {
	listPaginated: async (
		options: ListCareerTracksOptions = {},
	): Promise<PaginatedResult<CareerTrackSummary>> => {
		const result = await httpRequestPaginated<BackendCareerTrackListItem>(
			"/api/v1/career-tracks",
			{
				method: "GET",
				baseUrl: options.baseUrl,
				query: {
					page: options.page ?? 1,
					limit: options.limit ?? 50,
					category: options.category,
					search: options.search?.trim() || undefined,
					selectableOnly: options.selectableOnly ? "true" : undefined,
				},
			},
		);
		return {
			items: result.items.map(mapBackendCareerTrackListItem),
			meta: result.meta,
		};
	},

	list: async (
		options: ListCareerTracksOptions = {},
	): Promise<CareerTrackSummary[]> => {
		const { items } = await careerTrackClient.listPaginated(options);
		return items;
	},

	search: async (
		query: string,
		options: SearchCareerTracksOptions = {},
	): Promise<CareerTrackSearchItem[]> => {
		const trimmed = query.trim();
		if (trimmed.length === 0) return [];
		const result = await httpRequestPaginated<BackendCareerTrackListItem>(
			"/api/v1/career-tracks",
			{
				method: "GET",
				baseUrl: options.baseUrl,
				query: {
					q: trimmed,
					requireQuery: "true",
					selectableOnly: options.selectableOnly === false ? undefined : "true",
					limit: options.limit ?? 50,
				},
			},
		);
		return result.items.map(mapBackendCareerTrackSearchItem);
	},

	getBySlug: async (
		slugOrId: string,
		options?: { baseUrl?: string },
	): Promise<CareerTrack> => {
		const data = await httpRequest<BackendCareerTrackDetail>(
			`/api/v1/career-tracks/${encodeURIComponent(slugOrId.trim())}`,
			{
				method: "GET",
				baseUrl: options?.baseUrl,
			},
		);
		return mapBackendCareerTrackDetail(data);
	},
};
