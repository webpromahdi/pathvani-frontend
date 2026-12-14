"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { LoadingState } from "@/components/shared/QueryState";

/** Client-side redirect helper replacing React Router's `<Navigate replace />`. */
export default function ClientRedirect({
	to,
	replace = true,
}: {
	to: string;
	replace?: boolean;
}) {
	const router = useRouter();

	useEffect(() => {
		if (replace) router.replace(to);
		else router.push(to);
	}, [replace, router, to]);

	return <LoadingState className="min-h-svh" />;
}
