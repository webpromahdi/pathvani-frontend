"use client";

import { createContext, type ReactNode, useContext, useState } from "react";

interface AdminFilterContextValue {
	selectedTrackId: string;
	setSelectedTrackId: (trackId: string) => void;
}

const AdminFilterContext = createContext<AdminFilterContextValue | null>(null);

export function AdminFilterProvider({ children }: { children: ReactNode }) {
	const [selectedTrackId, setSelectedTrackId] = useState<string>("all");
	return (
		<AdminFilterContext.Provider
			value={{ selectedTrackId, setSelectedTrackId }}
		>
			{children}
		</AdminFilterContext.Provider>
	);
}

export function useAdminFilter(): AdminFilterContextValue {
	const ctx = useContext(AdminFilterContext);
	if (!ctx) {
		throw new Error("useAdminFilter must be used within AdminFilterProvider");
	}
	return ctx;
}
