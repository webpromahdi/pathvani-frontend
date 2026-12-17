import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import type { ReactNode } from "react";

import { Providers } from "@/app/providers";
import { ThemeProvider } from "@/components/shared/ThemeProvider";
import { cn } from "@/lib/utils";
import "./globals.css";

const geistSans = Geist({
	variable: "--font-geist-sans",
	subsets: ["latin"],
	display: "swap",
});

const geistMono = Geist_Mono({
	variable: "--font-geist-mono",
	subsets: ["latin"],
	display: "swap",
});

export const metadata: Metadata = {
	title: {
		default: "Pathvani · Train with AI. Get verified. Prove you're job-ready.",
		template: "%s · Pathvani",
	},
	description:
		"AI-powered technology career preparation, skill assessment, professional verification and employment readiness.",
	icons: {
		icon: [
			{ url: "/brand/favicon.ico", sizes: "any" },
			{ url: "/brand/favicon.svg", type: "image/svg+xml" },
			{ url: "/brand/icon-192.png", sizes: "192x192", type: "image/png" },
			{ url: "/brand/icon-512.png", sizes: "512x512", type: "image/png" },
		],
		apple: [
			{
				url: "/brand/apple-touch-icon.png",
				sizes: "180x180",
				type: "image/png",
			},
		],
	},
};

interface RootLayoutProps {
	children: ReactNode;
}

export default function RootLayout({ children }: RootLayoutProps) {
	return (
		<html
			lang="en"
			suppressHydrationWarning
			className={cn("h-full", geistSans.variable, geistMono.variable)}
		>
			<body className="flex min-h-full flex-col font-sans">
				<ThemeProvider
					attribute="class"
					defaultTheme="system"
					enableSystem
					disableTransitionOnChange
				>
					<Providers>{children}</Providers>
				</ThemeProvider>
			</body>
		</html>
	);
}
