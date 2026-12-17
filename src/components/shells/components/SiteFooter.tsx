import AppLink from "@/components/shared/AppLink";
import BrandLogo from "@/components/shared/BrandLogo";
import CopyrightYear from "@/components/shared/CopyrightYear";
import { ROUTES } from "@/config/routes";
import { footerNav, siteConfig } from "@/config/site";

export default function SiteFooter() {
	return (
		<footer className="border-t bg-background">
			<div className="container-site grid gap-8 py-9 lg:grid-cols-12 lg:gap-8 lg:py-10">
				<div className="flex flex-col gap-3 lg:col-span-4">
					<AppLink
						href={ROUTES.home}
						aria-label="Pathvani home"
						className="inline-flex w-fit shrink-0 items-center rounded-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
					>
						<BrandLogo decorative className="h-8" />
					</AppLink>
					<p className="max-w-xs text-sm/relaxed text-muted-foreground">
						{siteConfig.footerDescription}
					</p>
				</div>

				<nav
					aria-label="Footer"
					className="grid grid-cols-2 gap-x-6 gap-y-7 sm:grid-cols-4 lg:col-span-8"
				>
					{footerNav.map((group) => (
						<div key={group.title} className="flex flex-col gap-2.5">
							<h2 className="font-mono text-xs font-semibold tracking-[0.12em] text-foreground uppercase">
								{group.title}
							</h2>
							<ul className="flex flex-col gap-0.5">
								{group.items.map((item) => (
									<li key={item.label}>
										<AppLink
											href={item.href}
											className="inline-flex w-fit items-center rounded-none py-1.5 text-sm text-muted-foreground transition-colors duration-150 hover:text-primary focus-visible:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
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
				<div className="container-site flex items-center justify-between py-4 text-xs text-muted-foreground">
					<p>
						© <CopyrightYear /> Pathvani. All rights reserved.
					</p>
				</div>
			</div>
		</footer>
	);
}
