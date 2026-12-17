import type { CodeSnippet } from "@/api/contracts/assessment";
import { cn } from "@/lib/utils";

/** Monospaced, horizontally scrollable code container. */
export default function CodeBlock({
	snippet,
	className,
}: {
	snippet: CodeSnippet;
	className?: string;
}) {
	return (
		<figure className={cn("min-w-0 border bg-surface", className)}>
			<figcaption className="border-b px-4 py-2 font-mono text-[11px] tracking-wide text-muted-foreground uppercase">
				{snippet.language}
			</figcaption>
			<pre
				// biome-ignore lint/a11y/noNoninteractiveTabindex: Scrollable code region must be keyboard-focusable per WCAG 2.1.
				tabIndex={0}
				className="overflow-x-auto p-4 font-mono text-[13px]/relaxed text-foreground outline-none focus-visible:ring-1 focus-visible:ring-ring"
			>
				<code>{snippet.content}</code>
			</pre>
		</figure>
	);
}
