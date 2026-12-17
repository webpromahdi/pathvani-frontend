"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { type ReactNode, useState } from "react";

import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthSessionProvider } from "@/features/auth/components/AuthSessionContext";

function createQueryClient() {
	return new QueryClient({
		defaultOptions: {
			queries: {
				staleTime: 5 * 60 * 1000,
				refetchOnWindowFocus: false,
				retry: 1,
			},
			mutations: {
				retry: false,
			},
		},
	});
}

interface ProvidersProps {
	children: ReactNode;
}

export function Providers({ children }: ProvidersProps) {
	const [queryClient] = useState(createQueryClient);

	return (
		<QueryClientProvider client={queryClient}>
			<AuthSessionProvider>
				<TooltipProvider>
					{children}
					<Toaster position="bottom-right" />
				</TooltipProvider>
			</AuthSessionProvider>
		</QueryClientProvider>
	);
}
