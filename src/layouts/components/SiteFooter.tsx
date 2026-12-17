import AppLink from "@/components/shared/AppLink";
import BrandLogo from "@/components/shared/BrandLogo";
import CopyrightYear from "@/components/shared/CopyrightYear";
import { ROUTES } from "@/lib/routes";
import { footerNav, siteConfig } from "@/lib/site-config";

export default function SiteFooter() {
	return (
		<footer className="border-t bg-background">
			<div className="container-site grid gap-12 py-14 lg:grid-cols-12 lg:gap-10 lg:py-16">
				<div className="flex flex-col gap-4 lg:col-span-4">
					<AppLink
						href={ROUTES.home}
						aria-label="Pathvani home"
						className="w-fit"
					>
						<BrandLogo />
					</AppLink>
					<p className="max-w-xs text-sm/relaxed text-muted-foreground">
						{siteConfig.tagline}
					</p>
				</div>
				<nav
					aria-label="Footer"
					className="grid grid-cols-2 gap-8 sm:grid-cols-3 lg:col-span-8"
				>
					{footerNav.map((group) => (
						<div key={group.title} className="flex flex-col gap-3">
							<p className="font-mono text-xs font-medium tracking-[0.12em] text-muted-foreground uppercase">
								{group.title}
							</p>
							<ul className="flex flex-col gap-1">
								{group.items.map((item) => (
									<li key={item.label}>
										<AppLink
											href={item.href}
											className="inline-flex min-h-9 items-center text-sm text-foreground transition-colors hover:text-primary"
										>
											{item.label}
										</AppLink>
									</li>
								))}
							</ul>
						</div>
					))}
				</nav>
			</div>
			<div className="border-t border-border/80">
				<div className="container-site flex flex-col gap-2 py-6 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
					<p>
						© <CopyrightYear /> Pathvani. All rights reserved.
					</p>
					<p className="font-mono">Career readiness · Verified by experts</p>
				</div>
			</div>
		</footer>
	);
}
