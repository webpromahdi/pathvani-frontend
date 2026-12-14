"use client";

import { usePathname } from "next/navigation";
import { useScrollToHash } from "@/hooks/use-scroll-to-hash";

/** Client helper that scrolls to hash targets or top of page on route change. */
export default function ScrollToHash() {
	const pathname = usePathname();
	useScrollToHash(pathname);
	return null;
}
