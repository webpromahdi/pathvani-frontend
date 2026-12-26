import type { QuestMission } from "@/api/contracts/learner/career-quest";

const PACK_ID = "rkp_frontend_v1";
const PACK_VERSION = "1.0.0";
const GUIDE_REF = "sg_frontend_v1";

/**
 * Representative Frontend Developer Career Quest missions, Chapter Checkpoints,
 * and Daily Quests grounded in Role Knowledge Pack `rkp_frontend_v1`.
 */
export const FRONTEND_MISSIONS: QuestMission[] = [
	// ── Skill 1: Web foundations · Chapter: Semantic HTML & Accessibility ──
	{
		id: "fe-m-landmarks",
		careerTrackSlug: "frontend-developer",
		packId: PACK_ID,
		packVersion: PACK_VERSION,
		skillId: "web-foundations",
		skillName: "Web foundations",
		chapterId: "fe-ch-semantic-html",
		chapterTitle: "Semantic HTML & Accessibility",
		conceptId: "fe-c-landmarks",
		conceptName: "Semantic Landmark Elements",
		missionType: "standard",
		difficulty: "beginner",
		title: "Choose Semantic Landmarks Over Generic Divs",
		contentVersion: "1.0.0",
		reviewStatus: "approved",
		estimatedMinutes: 8,
		order: 1,
		passThreshold: 70,
		maxPoints: 100,
		maxXp: 45,
		restrictsAssistanceDuringAttempt: false,
		content: {
			missionBrief:
				"Replace generic container markup with semantic landmarks and native interactive elements so keyboard and screen-reader users can navigate reliably.",
			workplaceContext:
				"During an accessibility audit of a SaaS learner workspace, QA reports that screen-reader users cannot jump directly to primary navigation or activate sidebar actions using the Enter or Space keys.",
			expectedOutcome:
				"Explain what native HTML elements provide out of the box and pick the right landmark or control in production layouts.",
			scoringGuideRef: GUIDE_REF,
			technicalVersion: "HTML Living Standard",
			discoverStage: {
				definition:
					"Semantic HTML uses elements whose tag names describe their structural role (<header>, <nav>, <main>, <article>, <button>) rather than relying on neutral <div> or <span> wrappers.",
				keyPrinciples: [
					"Landmark elements build an accessible page outline that assistive technologies expose for rapid keyboard skipping.",
					"Native interactive elements (<button>, <a href>, <input>) ship with built-in focusability, keyboard activation (Enter/Space), and implicit ARIA roles.",
					"Replacing a <button> with <div onClick> strips keyboard focus, form integration, and disabled semantics unless you manually re-implement all of them.",
				],
				terminology: [
					{
						term: "Landmark role",
						meaning:
							"A structural region (banner, navigation, main, contentinfo) screen readers expose in a page landmarks menu.",
					},
					{
						term: "Implicit ARIA role",
						meaning:
							"The accessibility role automatically mapped by the browser from a semantic HTML tag without adding role='...'.",
					},
				],
				example:
					"Use <nav aria-label='Workspace'> for primary navigation links and <button type='button'> for in-page actions rather than clickable <div> elements.",
				codeExample: {
					language: "html",
					content:
						'<header>\n  <nav aria-label="Primary">\n    <a href="/learner/career-quest">Career Quest</a>\n  </nav>\n</header>\n<main id="main">\n  <button type="button">Continue Mission</button>\n</main>',
				},
				commonMisconceptions: [
					"Believing semantic HTML is only for SEO and has no runtime usability impact.",
					"Using <a href='#'> instead of <button> for actions that do not navigate to a URL.",
				],
				whenUsed:
					"Every page layout, navigation bar, form, and interactive control in production web apps.",
				interviewAngle:
					"Interviewers frequently ask what breaks when a developer builds a clickable <div> instead of a <button> and how to distinguish <a> from <button>.",
				recommendedResources: [
					{
						title: "MDN — HTML: A good basis for accessibility",
						url: "https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Accessibility/HTML",
					},
				],
			},
			challenges: [
				{
					id: "fe-m-landmarks-c1",
					challengeType: "mcq",
					responseMode: "single_choice",
					prompt:
						"A toolbar contains an action that opens a contextual help drawer without changing the URL. Which element is the most appropriate default choice?",
					options: [
						{
							id: "a",
							label: '<div role="link" onClick={openHelp}>Need Help?</div>',
						},
						{
							id: "b",
							label:
								'<button type="button" onClick={openHelp}>Need Help?</button>',
						},
						{ id: "c", label: '<a href="#" onClick={openHelp}>Need Help?</a>' },
						{
							id: "d",
							label: "<span tabIndex={0} onClick={openHelp}>Need Help?</span>",
						},
					],
					correctOptionId: "b",
					referenceAnswer:
						'A native <button type="button"> is built for in-page actions: it is keyboard-focusable, responds to both Enter and Space, avoids unintended form submission, and announces as a button to screen readers.',
					requiredConcepts: [
						"native button for actions",
						"keyboard accessibility",
					],
					conceptCriteria: [
						{
							label: "Native button for in-page actions",
							signals: ["button"],
						},
					],
					commonMisconceptions: [
						"Using <a href='#'> for non-navigation actions causes unwanted scroll jumps and misses Space-key activation.",
					],
					hint: "Think about the semantic split: links navigate to destinations; buttons trigger in-page commands.",
					workedExample:
						"Example: A 'Save Draft' action triggers state persistence without changing pages, so <button type='button'> gives focus, Enter/Space support, and disabled state automatically.",
					simplerPractice: {
						prompt:
							"Quick check: Which HTML landmark wraps the single primary content region of a page?",
						options: [
							{ id: "a", label: "<main>" },
							{ id: "b", label: "<div>" },
							{ id: "c", label: "<section>" },
						],
						correctOptionId: "a",
						explanation:
							"<main> identifies the dominant content of the document so keyboard users can skip repeated headers and sidebars.",
					},
					retryVariant: {
						prompt:
							"Which element best wraps a set of primary sidebar links so screen-reader users can locate the menu directly from landmark navigation?",
						options: [
							{ id: "a", label: '<div class="sidebar-links">' },
							{ id: "b", label: '<nav aria-label="Workspace navigation">' },
							{ id: "c", label: "<section>" },
							{ id: "d", label: "<aside>" },
						],
						correctOptionId: "b",
						referenceAnswer:
							'<nav aria-label="..."> exposes a named navigation landmark in the accessibility tree.',
						requiredConcepts: ["nav landmark"],
						conceptCriteria: [
							{ label: "Navigation landmark", signals: ["nav"] },
						],
					},
					followUpQuestions: [
						"Why is type='button' important if the button sits inside a <form>?",
					],
					maxPoints: 50,
				},
				{
					id: "fe-m-landmarks-c2",
					challengeType: "definition",
					responseMode: "text",
					prompt:
						"Explain two concrete accessibility problems caused by implementing a button as <div onClick={handleSave}>Save</div> instead of a native <button>.",
					placeholder:
						"Describe what breaks for keyboard and screen-reader users...",
					minWords: 20,
					maxLength: 1500,
					referenceAnswer:
						"First, a <div> is not focusable by Tab by default and does not trigger onClick on Enter or Space keypresses, locking out keyboard-only users. Second, it lacks an implicit button ARIA role, so screen readers announce plain text rather than an interactive control.",
					requiredConcepts: [
						"Keyboard focus / Tab navigation missing",
						"Enter/Space key activation missing",
						"Missing screen-reader button role",
					],
					conceptCriteria: [
						{
							label: "Keyboard focus / Tab order",
							signals: ["tab", "focus", "keyboard", "tabindex"],
						},
						{
							label: "Keyboard activation (Enter / Space)",
							signals: ["enter", "space", "keypress", "keydown", "activate"],
						},
						{
							label: "Screen-reader semantic role",
							signals: [
								"screen reader",
								"aria",
								"role",
								"assistive",
								"announce",
								"semantic",
							],
						},
					],
					commonMisconceptions: [
						"Assuming CSS cursor: pointer makes a div accessible.",
					],
					hint: "Consider both how someone navigates without a mouse and what a screen reader announces when landing on the element.",
					workedExample:
						"Strong answer structure: (1) Keyboard gap — a <div> is skipped by Tab and ignores Enter/Space; (2) Assistive tech gap — browsers give <div> a generic role, so screen readers do not announce it as clickable.",
					retryVariant: {
						prompt:
							"Why should form inputs be paired with explicit <label htmlFor='...'> elements instead of relying only on placeholder text?",
						referenceAnswer:
							"Placeholder text disappears as soon as the user types, often has low contrast, and is not a reliable accessible name for screen readers. An explicit <label> remains visible, enlarges the click target, and binds an accessible name to the input.",
						requiredConcepts: [
							"Placeholder disappears on input",
							"Accessible name for screen readers",
							"Click target / persistent visibility",
						],
						conceptCriteria: [
							{
								label: "Placeholder disappears when typing",
								signals: [
									"disappear",
									"vanish",
									"typing",
									"visible",
									"persist",
								],
							},
							{
								label: "Accessible name for screen readers",
								signals: [
									"screen reader",
									"accessible name",
									"assistive",
									"announce",
								],
							},
							{
								label: "Click target / usability",
								signals: ["click", "focus", "contrast", "target"],
							},
						],
					},
					followUpQuestions: [
						"When is adding ARIA attributes better avoided in favor of native HTML?",
					],
					maxPoints: 50,
				},
			],
		},
	},
	{
		id: "fe-m-forms-a11y",
		careerTrackSlug: "frontend-developer",
		packId: PACK_ID,
		packVersion: PACK_VERSION,
		skillId: "web-foundations",
		skillName: "Web foundations",
		chapterId: "fe-ch-semantic-html",
		chapterTitle: "Semantic HTML & Accessibility",
		conceptId: "fe-c-form-labels",
		conceptName: "Accessible Forms & Controls",
		missionType: "standard",
		difficulty: "beginner",
		title: "Connect Form Labels, Validation Hints & Error States",
		contentVersion: "1.0.0",
		reviewStatus: "approved",
		estimatedMinutes: 7,
		order: 2,
		passThreshold: 70,
		maxPoints: 100,
		maxXp: 45,
		restrictsAssistanceDuringAttempt: false,
		content: {
			missionBrief:
				"Link input fields to visible labels and programmatic error messages so validation feedback is clear to all learners.",
			workplaceContext:
				"A registration form displays a red border on invalid fields, but visually impaired users cannot tell which field failed or why.",
			expectedOutcome:
				"Wire explicit labels, aria-invalid, and aria-describedby so validation messages are announced reliably.",
			scoringGuideRef: GUIDE_REF,
			technicalVersion: "WCAG 2.1 AA",
			discoverStage: {
				definition:
					"Accessible form validation associates every field with a persistent <label>, flags invalid state programmatically with aria-invalid, and links helper/error text via aria-describedby.",
				keyPrinciples: [
					"Never convey errors through color alone; pair visual styling with descriptive text and an icon or status label.",
					"Use matching id and for/htmlFor attributes to link labels and inputs, and aria-describedby to link error messages.",
				],
				terminology: [
					{
						term: "aria-describedby",
						meaning:
							"References one or more element IDs containing supplementary hints or error text read after the label.",
					},
					{
						term: "aria-invalid",
						meaning:
							"Signals to assistive technologies that the current input value failed validation.",
					},
				],
				codeExample: {
					language: "tsx",
					content:
						'<label htmlFor="email">Email address</label>\n<input\n  id="email"\n  type="email"\n  aria-invalid={Boolean(error)}\n  aria-describedby={error ? "email-error" : undefined}\n/>\n{error && <p id="email-error" role="alert">{error}</p>}',
				},
				commonMisconceptions: [
					"Highlighting an input border in red without rendering an associated text message.",
				],
				whenUsed: "Login, checkout, settings, and assessment submission forms.",
				recommendedResources: [
					{
						title: "W3C WAI — Forms Tutorial",
						url: "https://www.w3.org/WAI/tutorials/forms/",
					},
				],
			},
			challenges: [
				{
					id: "fe-m-forms-a11y-c1",
					challengeType: "debugging",
					responseMode: "text",
					prompt:
						"Inspect this email input snippet. Identify two accessibility issues and describe how to fix them.",
					code: {
						language: "tsx",
						content:
							'<div className="field">\n  <span>Email</span>\n  <input\n    type="text"\n    placeholder="you@example.com"\n    className={hasError ? "border-red-600" : ""}\n  />\n  {hasError && <span className="text-red-600">Invalid</span>}\n</div>',
					},
					placeholder:
						"Explain the missing programmatic associations and how to fix them...",
					minWords: 20,
					maxLength: 1500,
					referenceAnswer:
						"1) 'Email' is rendered in a <span> instead of a <label htmlFor='email'> bound to the input's id, so the input has no accessible name. 2) The error is indicated only by red styling and an unlinked 'Invalid' message — add a specific error description with an id, link it via aria-describedby, and set aria-invalid='true'.",
					requiredConcepts: [
						"Use label with htmlFor/id",
						"Link error text with aria-describedby / aria-invalid",
						"Specific error text not color alone",
					],
					conceptCriteria: [
						{
							label: "Explicit label association",
							signals: ["label", "htmlfor", "for=", "accessible name", "id"],
						},
						{
							label: "Programmatic error association",
							signals: [
								"aria-describedby",
								"aria-invalid",
								'role="alert"',
								"alert",
								"link",
							],
						},
						{
							label: "Clear non-color-only feedback",
							signals: ["color", "specific", "message", "describe", "why"],
						},
					],
					commonMisconceptions: [
						"Putting placeholder text and assuming it substitutes for a <label>.",
					],
					hint: "Look closely at how 'Email' and 'Invalid' are connected (or not connected) to the <input> element.",
					workedExample:
						"Fix: give the input id='email', replace <span>Email</span> with <label htmlFor='email'>Email</label>, set aria-invalid={hasError}, and bind aria-describedby='email-err' to an error message that explains the expected format.",
					retryVariant: {
						prompt:
							"A password field shows 'Must include a number' only as red text below the input. How do you make that requirement accessible to screen-reader users before and after submission?",
						referenceAnswer:
							"Place the helper text in an element with a stable id and reference it from the input with aria-describedby so it is announced on focus. When validation fails, mark aria-invalid='true' and announce the specific error message.",
						requiredConcepts: [
							"aria-describedby for persistent hint",
							"aria-invalid on validation failure",
							"descriptive error message",
						],
						conceptCriteria: [
							{
								label: "aria-describedby",
								signals: ["aria-describedby", "describedby", "hint"],
							},
							{
								label: "aria-invalid",
								signals: ["aria-invalid", "invalid", "alert"],
							},
							{
								label: "Descriptive text",
								signals: ["message", "text", "explain", "color"],
							},
						],
					},
					followUpQuestions: [],
					maxPoints: 100,
				},
			],
		},
	},
	{
		id: "fe-cp-semantic-html",
		careerTrackSlug: "frontend-developer",
		packId: PACK_ID,
		packVersion: PACK_VERSION,
		skillId: "web-foundations",
		skillName: "Web foundations",
		chapterId: "fe-ch-semantic-html",
		chapterTitle: "Semantic HTML & Accessibility",
		conceptId: "fe-c-landmarks",
		conceptName: "Semantic HTML & Accessibility Checkpoint",
		missionType: "chapter_checkpoint",
		difficulty: "intermediate",
		title: "Chapter Checkpoint: Semantic HTML & Accessibility",
		contentVersion: "1.0.0",
		reviewStatus: "approved",
		estimatedMinutes: 8,
		order: 3,
		passThreshold: 70,
		maxPoints: 100,
		maxXp: 100,
		restrictsAssistanceDuringAttempt: true,
		content: {
			missionBrief:
				"Complete this independent Chapter Checkpoint covering semantic landmarks, native interactive controls, and accessible form validation.",
			workplaceContext:
				"Passing required Chapter Checkpoints verifies chapter mastery independently and is required before unlocking Professional Mock Interviews.",
			expectedOutcome:
				"Score at least 70% independently across landmark semantics, control selection, and form accessibility.",
			scoringGuideRef: GUIDE_REF,
			technicalVersion: "HTML Living Standard / WCAG 2.1",
			challenges: [
				{
					id: "fe-cp-html-c1",
					challengeType: "mcq",
					responseMode: "single_choice",
					prompt:
						"Which statement accurately contrasts <a href='/readiness'> and <button type='button'>?",
					options: [
						{
							id: "a",
							label:
								"Links navigate to a destination URL; buttons trigger in-page actions or form submission.",
						},
						{
							id: "b",
							label:
								"Buttons are only for forms; links should be used for modals and drawers.",
						},
						{
							id: "c",
							label:
								"Both respond identically to the Space key in all browsers.",
						},
						{
							id: "d",
							label:
								"There is no behavioral difference once CSS removes default underlines.",
						},
					],
					correctOptionId: "a",
					referenceAnswer:
						"Links (<a href>) navigate to URLs (open in new tab, copy link, Enter activation), whereas <button> performs actions (activates on Enter and Space).",
					requiredConcepts: ["links navigate vs buttons act"],
					conceptCriteria: [
						{ label: "Links vs buttons", signals: ["navigate"] },
					],
					commonMisconceptions: [],
					retryVariant: {
						prompt:
							"Which HTML attribute links a form input to its validation error message for assistive technologies?",
						options: [
							{ id: "a", label: "aria-describedby" },
							{ id: "b", label: "aria-hidden" },
							{ id: "c", label: "data-error" },
							{ id: "d", label: "placeholder" },
						],
						correctOptionId: "a",
						referenceAnswer:
							"aria-describedby points to the ID of the helper or error message element so screen readers read it when the input receives focus.",
						requiredConcepts: ["aria-describedby"],
						conceptCriteria: [
							{ label: "aria-describedby", signals: ["describedby"] },
						],
					},
					followUpQuestions: [],
					maxPoints: 50,
				},
				{
					id: "fe-cp-html-c2",
					challengeType: "scenario_based",
					responseMode: "text",
					scenario:
						"You are reviewing a checkout modal built entirely from nested <div> elements, including a clickable <div> for 'Confirm Payment' and red-bordered inputs without visible labels.",
					prompt:
						"Outline the three highest-impact semantic and accessibility changes you would request in code review.",
					placeholder:
						"List the semantic HTML, keyboard, and form labeling improvements...",
					minWords: 25,
					maxLength: 2000,
					referenceAnswer:
						"1) Replace the clickable 'Confirm Payment' <div> with a native <button> so keyboard focus and Enter/Space activation work natively. 2) Add explicit <label htmlFor> elements and link validation text via aria-describedby and aria-invalid rather than color alone. 3) Use semantic dialog/heading structure and manage keyboard focus (trap focus inside modal, Escape to close, return focus on close).",
					requiredConcepts: [
						"Native button for Confirm Payment",
						"Explicit form labels & non-color error association",
						"Dialog semantics / keyboard focus management",
					],
					conceptCriteria: [
						{
							label: "Native button",
							signals: ["button", "keyboard", "enter", "space"],
						},
						{
							label: "Form labels & error binding",
							signals: [
								"label",
								"htmlfor",
								"aria-describedby",
								"aria-invalid",
								"color",
							],
						},
						{
							label: "Modal focus & semantics",
							signals: [
								"focus",
								"dialog",
								"modal",
								"escape",
								"landmark",
								"heading",
							],
						},
					],
					commonMisconceptions: [],
					retryVariant: {
						prompt:
							"A settings page uses clickable <span> tags for tabs and shows save errors only by turning an icon red. Describe three fixes to make the page accessible.",
						referenceAnswer:
							"Use native <button> elements with proper tablist/tab semantics and keyboard navigation, provide text-based error messages bound via aria-describedby or role='alert' rather than color alone, and structure page sections with landmarks and logical headings.",
						requiredConcepts: [
							"Interactive buttons with keyboard support",
							"Text + ARIA error announcement not color alone",
							"Semantic structure / focus visibility",
						],
						conceptCriteria: [
							{
								label: "Native buttons / tab semantics",
								signals: ["button", "tab", "keyboard", "role"],
							},
							{
								label: "Text error not color alone",
								signals: [
									"text",
									"alert",
									"aria-describedby",
									"color",
									"message",
								],
							},
							{
								label: "Focus & structure",
								signals: ["focus", "landmark", "heading", "semantic"],
							},
						],
					},
					followUpQuestions: [],
					maxPoints: 50,
				},
			],
		},
	},

	// ── Skill 1 · Chapter 2: Modern CSS Layout ──
	{
		id: "fe-m-flexbox-grid",
		careerTrackSlug: "frontend-developer",
		packId: PACK_ID,
		packVersion: PACK_VERSION,
		skillId: "web-foundations",
		skillName: "Web foundations",
		chapterId: "fe-ch-css-layout",
		chapterTitle: "Modern CSS Layout",
		conceptId: "fe-c-flexbox-grid",
		conceptName: "Flexbox vs CSS Grid",
		missionType: "standard",
		difficulty: "beginner",
		title: "Choose Between Flexbox and CSS Grid",
		contentVersion: "1.0.0",
		reviewStatus: "approved",
		estimatedMinutes: 7,
		order: 1,
		passThreshold: 70,
		maxPoints: 100,
		maxXp: 40,
		restrictsAssistanceDuringAttempt: false,
		content: {
			missionBrief:
				"Decide cleanly when a layout calls for one-dimensional Flexbox alignment versus two-dimensional CSS Grid tracks.",
			workplaceContext:
				"A responsive learner dashboard needs a fixed-width desktop sidebar paired with a fluid workspace column, plus a horizontal action bar inside the header.",
			expectedOutcome:
				"Contrast Flexbox and CSS Grid clearly and prevent flex/grid children from overflowing narrow viewports.",
			scoringGuideRef: GUIDE_REF,
			technicalVersion: "CSS Grid Level 2 / Flexbox",
			discoverStage: {
				definition:
					"Flexbox distributes items along a single axis (row or column) driven by content size, while CSS Grid defines explicit two-dimensional tracks (rows and columns simultaneously).",
				keyPrinciples: [
					"Use Flexbox for toolbars, navigation strips, button groups, and single-axis alignment.",
					"Use CSS Grid for page shells (sidebar + main), aligned multi-column forms, and 2D card/metric matrices.",
					"Apply min-w-0 (min-width: 0) on flex/grid children that hold long code blocks or truncated text to prevent horizontal overflow.",
				],
				terminology: [
					{
						term: "minmax(0, 1fr)",
						meaning:
							"A CSS Grid track that fills remaining space without letting intrinsic content size force horizontal overflow.",
					},
				],
				codeExample: {
					language: "css",
					content:
						".workspace-shell {\n  display: grid;\n  grid-template-columns: 17rem minmax(0, 1fr);\n}\n.toolbar {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 0.75rem;\n}",
				},
				commonMisconceptions: [
					"Assuming CSS Grid replaces Flexbox everywhere instead of pairing both.",
				],
				recommendedResources: [
					{
						title: "MDN — Relationship of grid layout to other layout methods",
						url: "https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_grid_layout/Relationship_of_grid_layout_with_other_layout_methods",
					},
				],
			},
			challenges: [
				{
					id: "fe-m-flexbox-grid-c1",
					challengeType: "comparison",
					responseMode: "text",
					prompt:
						"Compare Flexbox and CSS Grid. Give one concrete UI layout where Flexbox is the better fit and one where CSS Grid is the better fit.",
					placeholder: "Contrast dimensionality and give two examples...",
					minWords: 25,
					maxLength: 1600,
					referenceAnswer:
						"Flexbox is one-dimensional (a single row or column), making it ideal for content-driven strips such as a header toolbar or button group. CSS Grid is two-dimensional (simultaneous rows and columns), making it ideal for page shells like a fixed sidebar plus main workspace or aligned multi-column grids.",
					requiredConcepts: [
						"Flexbox is one-dimensional",
						"CSS Grid is two-dimensional",
						"Concrete Flexbox example",
						"Concrete Grid example",
					],
					conceptCriteria: [
						{
							label: "Flexbox is 1D",
							signals: [
								"one-dimensional",
								"1d",
								"single axis",
								"row or column",
							],
						},
						{
							label: "CSS Grid is 2D",
							signals: [
								"two-dimensional",
								"2d",
								"rows and columns",
								"both axes",
							],
						},
						{
							label: "Flexbox use case",
							signals: ["nav", "toolbar", "header", "button", "bar", "pill"],
						},
						{
							label: "Grid use case",
							signals: [
								"sidebar",
								"dashboard",
								"shell",
								"gallery",
								"matrix",
								"layout",
							],
						},
					],
					commonMisconceptions: ["Claiming Flexbox cannot wrap across lines."],
					hint: "Start with 1D vs 2D control, then map each to a real interface region.",
					workedExample:
						"Flexbox handles one axis at a time (great for aligning logo, links, and user menu in a header). Grid aligns items across both rows and columns at once (great for a desktop sidebar + main column page frame).",
					retryVariant: {
						prompt:
							"Why does a wide <pre> code block inside a CSS Grid column (`1fr`) sometimes push the entire page into horizontal overflow, and how do you fix it?",
						referenceAnswer:
							"A `1fr` track actually defaults to `minmax(auto, 1fr)`, so the track refuses to shrink smaller than its child's minimum intrinsic width. Changing the column to `minmax(0, 1fr)` or adding `min-width: 0` on the grid item lets the inner code block scroll independently.",
						requiredConcepts: [
							"Default minimum width auto prevents shrinking",
							"Use minmax(0, 1fr) or min-width: 0",
							"Inner overflow-x scrolling",
						],
						conceptCriteria: [
							{
								label: "Intrinsic min-width auto",
								signals: ["auto", "minimum", "shrink", "intrinsic"],
							},
							{
								label: "minmax(0, 1fr) or min-w-0",
								signals: ["minmax(0", "min-width: 0", "min-w-0"],
							},
							{ label: "Container scrolling", signals: ["overflow", "scroll"] },
						],
					},
					followUpQuestions: [],
					maxPoints: 100,
				},
			],
		},
	},

	// ── Skill 2: JavaScript & TypeScript · Chapter 1: Core Language & Closures ──
	{
		id: "fe-m-closures",
		careerTrackSlug: "frontend-developer",
		packId: PACK_ID,
		packVersion: PACK_VERSION,
		skillId: "javascript",
		skillName: "JavaScript & TypeScript",
		chapterId: "fe-ch-core-js",
		chapterTitle: "Core Language & Closures",
		conceptId: "fe-c-closures",
		conceptName: "Lexical Scope & Closures",
		missionType: "standard",
		difficulty: "intermediate",
		title: "Understand Closures & Stale Loop Captures",
		contentVersion: "1.0.0",
		reviewStatus: "approved",
		estimatedMinutes: 10,
		order: 1,
		passThreshold: 70,
		maxPoints: 100,
		maxXp: 55,
		restrictsAssistanceDuringAttempt: false,
		content: {
			missionBrief:
				"Trace how JavaScript functions capture outer lexical bindings and diagnose classic loop and callback closure bugs.",
			workplaceContext:
				"A debounced search input and a batch of scheduled UI callbacks both read outdated variable values in production.",
			expectedOutcome:
				"Predict closure outputs accurately and explain why `let` creates per-iteration bindings while `var` shares a single binding.",
			scoringGuideRef: GUIDE_REF,
			technicalVersion: "ECMAScript 2024",
			discoverStage: {
				definition:
					"A closure is the combination of a function and a reference to its surrounding lexical environment, allowing the inner function to read and update outer variables even after the outer function has returned.",
				keyPrinciples: [
					"Closures capture variable bindings (references), not one-time value copies.",
					"`var` is function-scoped, so callbacks created inside a `for (var i = 0; ...)` loop all share the same `i` binding.",
					"`let` is block-scoped and creates a fresh lexical binding on every loop iteration.",
				],
				terminology: [
					{
						term: "Lexical environment",
						meaning:
							"The scope structure determined by where functions and blocks are written in source code, not where they are called.",
					},
					{
						term: "Stale closure",
						meaning:
							"A callback that retains an older render's or scope's binding when newer state is expected.",
					},
				],
				codeExample: {
					language: "javascript",
					content:
						"function createCounter(start = 0) {\n  let count = start;\n  return () => {\n    count += 1;\n    return count;\n  };\n}\nconst next = createCounter(10);\nnext(); // 11\nnext(); // 12",
				},
				commonMisconceptions: [
					"Thinking a closure snapshots the variable's primitive value at the moment the function is created.",
					"Assuming outer variables are garbage-collected immediately when the outer function returns.",
				],
				whenUsed:
					"Encapsulating private state, debouncing/throttling, memoizers, and React event handlers.",
				interviewAngle:
					"The `for (var i = 0; i < 3; i++) setTimeout(...)` output question is one of the highest-frequency frontend interview screens.",
				recommendedResources: [
					{
						title: "MDN — Closures",
						url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Closures",
					},
				],
			},
			challenges: [
				{
					id: "fe-m-closures-c1",
					challengeType: "code_analysis",
					responseMode: "single_choice",
					prompt: "What does this snippet log to the console?",
					code: {
						language: "javascript",
						content:
							"for (var i = 0; i < 3; i++) {\n  setTimeout(() => console.log(i), 0);\n}",
					},
					options: [
						{ id: "a", label: "0, 1, 2" },
						{ id: "b", label: "3, 3, 3" },
						{ id: "c", label: "0, 1, 3" },
						{ id: "d", label: "undefined, undefined, undefined" },
					],
					correctOptionId: "b",
					referenceAnswer:
						"It logs 3, 3, 3. Because `var i` is function-scoped, all three timeout callbacks close over the single binding `i`, which has already reached 3 by the time the timers execute.",
					requiredConcepts: [
						"var shares one binding",
						"callbacks run after loop ends",
					],
					conceptCriteria: [{ label: "Logs 3, 3, 3", signals: ["3, 3, 3"] }],
					commonMisconceptions: [
						"Assuming setTimeout(..., 0) executes immediately inside each loop iteration.",
					],
					hint: "Check both the scope of `var` and when `setTimeout` callbacks actually run relative to the loop.",
					workedExample:
						"Loop runs synchronously: i becomes 0 -> 1 -> 2 -> 3 (loop exits). Next, the three queued callbacks run and each reads the shared `i`, printing 3 three times.",
					simplerPractice: {
						prompt:
							"Quick check: Does `let` create a new binding for each iteration of a `for` loop?",
						options: [
							{
								id: "a",
								label: "Yes — each iteration gets its own block-scoped binding",
							},
							{
								id: "b",
								label: "No — `let` shares one binding just like `var`",
							},
						],
						correctOptionId: "a",
						explanation:
							"In a `for (let i = 0; ...)` header, JavaScript allocates a fresh `i` per iteration so closures capture that iteration's value.",
					},
					retryVariant: {
						prompt: "What does this modified snippet log?",
						code: {
							language: "javascript",
							content:
								"for (let i = 0; i < 3; i++) {\n  setTimeout(() => console.log(i), 0);\n}",
						},
						options: [
							{ id: "a", label: "0, 1, 2" },
							{ id: "b", label: "3, 3, 3" },
							{ id: "c", label: "1, 2, 3" },
							{ id: "d", label: "ReferenceError" },
						],
						correctOptionId: "a",
						referenceAnswer:
							"It logs 0, 1, 2 because `let` creates a distinct per-iteration lexical binding captured by each callback.",
						requiredConcepts: ["let per-iteration binding"],
						conceptCriteria: [{ label: "Logs 0, 1, 2", signals: ["0, 1, 2"] }],
					},
					followUpQuestions: [
						"How could you fix the `var` loop without changing `var` to `let`?",
					],
					maxPoints: 50,
				},
				{
					id: "fe-m-closures-c2",
					challengeType: "reasoning",
					responseMode: "text",
					prompt:
						"Explain in your own words why changing `var` to `let` fixes the loop above, and give one practical use case for closures in a React or browser app.",
					placeholder:
						"Explain the scoping mechanics and name a real closure use case...",
					minWords: 20,
					maxLength: 1600,
					referenceAnswer:
						"`let` is block-scoped and creates a new lexical binding for each loop iteration, so each callback closes over its own `i` (0, 1, 2) instead of one shared binding. Practical uses include debouncing user input, encapsulating private module/factory state, or creating event handlers bound to an item ID.",
					requiredConcepts: [
						"let creates per-iteration block binding",
						"closure retains outer environment",
						"practical frontend use case",
					],
					conceptCriteria: [
						{
							label: "Per-iteration block binding with let",
							signals: [
								"block",
								"iteration",
								"fresh",
								"separate",
								"own",
								"new binding",
							],
						},
						{
							label: "Closure retains reference to outer scope",
							signals: [
								"closure",
								"lexical",
								"outer",
								"scope",
								"retain",
								"capture",
							],
						},
						{
							label: "Practical use case",
							signals: [
								"debounce",
								"throttle",
								"handler",
								"encapsulat",
								"private",
								"memo",
								"factory",
								"counter",
							],
						},
					],
					commonMisconceptions: [
						"Saying `let` makes setTimeout run synchronously.",
					],
					hint: "Focus on what `let` allocates per iteration, then think of helper functions like debounce or factory callbacks.",
					workedExample:
						"Good reasoning: `let` allocates a new binding each iteration so callback 0 sees 0, callback 1 sees 1, etc. In React/JS apps, closures power debounce helpers where the returned function retains the timer ID across calls.",
					retryVariant: {
						prompt:
							"Explain why a closure can still read an outer variable after the outer function finishes returning, and mention one risk to watch for in React components.",
						referenceAnswer:
							"Because the returned inner function keeps a reference to its lexical environment, the JavaScript garbage collector keeps those referenced bindings alive after the outer call frame exits. In React, stale closures can read outdated props or state if a hook omits dependencies.",
						requiredConcepts: [
							"Lexical environment kept alive in memory",
							"Garbage collector retains referenced bindings",
							"Stale closure risk in React hooks",
						],
						conceptCriteria: [
							{
								label: "Lexical environment retained",
								signals: [
									"lexical",
									"reference",
									"environment",
									"scope",
									"alive",
								],
							},
							{
								label: "Survives outer return",
								signals: ["return", "garbage", "memory", "heap", "pop"],
							},
							{
								label: "Stale closure in React",
								signals: [
									"stale",
									"dependency",
									"outdated",
									"old state",
									"effect",
								],
							},
						],
					},
					followUpQuestions: [],
					maxPoints: 50,
				},
			],
		},
	},
	{
		id: "fe-m-scope-hoisting",
		careerTrackSlug: "frontend-developer",
		packId: PACK_ID,
		packVersion: PACK_VERSION,
		skillId: "javascript",
		skillName: "JavaScript & TypeScript",
		chapterId: "fe-ch-core-js",
		chapterTitle: "Core Language & Closures",
		conceptId: "fe-c-scope-hoisting",
		conceptName: "Block Scope & TDZ",
		missionType: "standard",
		difficulty: "beginner",
		title: "Diagnose Hoisting & Temporal Dead Zone Errors",
		contentVersion: "1.0.0",
		reviewStatus: "approved",
		estimatedMinutes: 7,
		order: 2,
		passThreshold: 70,
		maxPoints: 100,
		maxXp: 45,
		restrictsAssistanceDuringAttempt: false,
		content: {
			missionBrief:
				"Distinguish how `var`, `let`, `const`, and function declarations behave during JavaScript's creation phase.",
			workplaceContext:
				"A refactored utility file throws a ReferenceError before initialization in one place and silently evaluates to `undefined` in another.",
			expectedOutcome:
				"Explain the Temporal Dead Zone (TDZ) and avoid subtle hoisting bugs.",
			scoringGuideRef: GUIDE_REF,
			technicalVersion: "ECMAScript 2024",
			discoverStage: {
				definition:
					"During scope creation, JavaScript registers bindings before executing lines: `var` is initialized to `undefined`, function declarations are initialized to the function object, while `let` and `const` stay uninitialized in the Temporal Dead Zone (TDZ) until evaluation reaches their declaration.",
				keyPrinciples: [
					"Reading a `let` or `const` variable before its declaration line throws a ReferenceError.",
					"`const` prevents binding reassignment, not mutation of nested object or array contents.",
				],
				terminology: [
					{
						term: "Temporal Dead Zone (TDZ)",
						meaning:
							"The period between entering a block scope and executing the `let`/`const` declaration line.",
					},
				],
				codeExample: {
					language: "javascript",
					content:
						"console.log(a); // undefined (var hoisted + initialized)\nvar a = 1;\n\nconsole.log(b); // ReferenceError (TDZ)\nlet b = 2;",
				},
				commonMisconceptions: [
					"Believing `let` and `const` are not hoisted at all (they are hoisted into scope, which is why they shadow outer variables and throw in the TDZ).",
				],
				recommendedResources: [
					{
						title: "MDN — let and Temporal Dead Zone",
						url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Statements/let#temporal_dead_zone_tdz",
					},
				],
			},
			challenges: [
				{
					id: "fe-m-scope-hoisting-c1",
					challengeType: "conceptual",
					responseMode: "single_choice",
					prompt: "What happens when this code executes?",
					code: {
						language: "javascript",
						content:
							"const value = 'outer';\nfunction test() {\n  console.log(value);\n  const value = 'inner';\n}\ntest();",
					},
					options: [
						{ id: "a", label: "Logs 'outer'" },
						{ id: "b", label: "Logs undefined" },
						{
							id: "c",
							label:
								"Throws a ReferenceError because inner `value` is in the TDZ",
						},
						{ id: "d", label: "Logs 'inner'" },
					],
					correctOptionId: "c",
					referenceAnswer:
						"It throws a ReferenceError. The inner `const value` is hoisted to the top of `test()`, shadowing the outer binding while remaining uninitialized in the Temporal Dead Zone until its declaration runs.",
					requiredConcepts: [
						"TDZ throws ReferenceError",
						"inner const shadows outer",
					],
					conceptCriteria: [
						{ label: "TDZ ReferenceError", signals: ["referenceerror"] },
					],
					commonMisconceptions: [
						"Assuming `console.log(value)` falls back to `'outer'` because `const` appears on a later line.",
					],
					hint: "Think about whether `test()` already knows it owns a local `value` binding before executing line 1.",
					workedExample:
						"Inside `test()`, the local `const value` shadows outer `value` for the entire block. Reading it before `const value = 'inner'` hits the TDZ -> ReferenceError.",
					retryVariant: {
						prompt:
							"Does `const user = { role: 'learner' }; user.role = 'mentor';` throw an error in strict mode?",
						options: [
							{ id: "a", label: "Yes — const deeply freezes objects" },
							{
								id: "b",
								label:
									"No — const prevents reassigning `user`, not mutating its properties",
							},
						],
						correctOptionId: "b",
						referenceAnswer:
							"`const` locks the variable binding itself, not the mutability of the referenced object.",
						requiredConcepts: ["const prevents binding reassignment"],
						conceptCriteria: [
							{ label: "Binding vs property mutation", signals: ["reassign"] },
						],
					},
					followUpQuestions: [],
					maxPoints: 100,
				},
			],
		},
	},
	{
		id: "fe-cp-core-js",
		careerTrackSlug: "frontend-developer",
		packId: PACK_ID,
		packVersion: PACK_VERSION,
		skillId: "javascript",
		skillName: "JavaScript & TypeScript",
		chapterId: "fe-ch-core-js",
		chapterTitle: "Core Language & Closures",
		conceptId: "fe-c-closures",
		conceptName: "Core Language & Closures Checkpoint",
		missionType: "chapter_checkpoint",
		difficulty: "intermediate",
		title: "Chapter Checkpoint: Core Language & Closures",
		contentVersion: "1.0.0",
		reviewStatus: "approved",
		estimatedMinutes: 8,
		order: 3,
		passThreshold: 70,
		maxPoints: 100,
		maxXp: 100,
		restrictsAssistanceDuringAttempt: true,
		content: {
			missionBrief:
				"Independent assessment of lexical scope, closure bindings, and Temporal Dead Zone behavior.",
			workplaceContext:
				"Required chapter milestone verifying core JavaScript execution semantics before advanced async work.",
			expectedOutcome:
				"Demonstrate accurate trace reasoning on closures and scope without assistance.",
			scoringGuideRef: GUIDE_REF,
			technicalVersion: "ECMAScript 2024",
			challenges: [
				{
					id: "fe-cp-core-js-c1",
					challengeType: "code_analysis",
					responseMode: "single_choice",
					prompt: "What does `fn()` return on the second call?",
					code: {
						language: "javascript",
						content:
							"function makeAdder(base) {\n  let total = base;\n  return (n) => {\n    total += n;\n    return total;\n  };\n}\nconst fn = makeAdder(5);\nfn(2);\nfn(3);",
					},
					options: [
						{ id: "a", label: "8" },
						{ id: "b", label: "10" },
						{ id: "c", label: "5" },
						{ id: "d", label: "3" },
					],
					correctOptionId: "b",
					referenceAnswer:
						"First call updates `total` from 5 to 7; second call adds 3 to the retained closure binding `total`, returning 10.",
					requiredConcepts: ["closure retains mutable binding"],
					conceptCriteria: [{ label: "Returns 10", signals: ["10"] }],
					commonMisconceptions: [],
					retryVariant: {
						prompt: "What does `step()` return on its second invocation?",
						code: {
							language: "javascript",
							content:
								"function stepper(inc) {\n  let n = 1;\n  return () => (n += inc);\n}\nconst step = stepper(4);\nstep();\nstep();",
						},
						options: [
							{ id: "a", label: "5" },
							{ id: "b", label: "9" },
							{ id: "c", label: "4" },
							{ id: "d", label: "8" },
						],
						correctOptionId: "b",
						referenceAnswer:
							"1 + 4 = 5 on first call, then 5 + 4 = 9 on second call.",
						requiredConcepts: ["retained binding"],
						conceptCriteria: [{ label: "Returns 9", signals: ["9"] }],
					},
					followUpQuestions: [],
					maxPoints: 50,
				},
				{
					id: "fe-cp-core-js-c2",
					challengeType: "debugging",
					responseMode: "code_response",
					codeLanguage: "javascript",
					prompt:
						"This button click binder alerts `3` for every button because of `var`. Write a corrected version (or explain the exact code fix) so clicking button `k` logs its own index `k`.",
					code: {
						language: "javascript",
						content:
							"function bindButtons(buttons) {\n  for (var i = 0; i < buttons.length; i++) {\n    buttons[i].addEventListener('click', () => console.log(i));\n  }\n}",
					},
					codeStarter:
						"function bindButtons(buttons) {\n  // Fix the loop binding below\n}",
					placeholder:
						"Write the fixed function and briefly note why it works...",
					minWords: 8,
					maxLength: 1500,
					referenceAnswer:
						"Replace `var i` with `let i` (or use `buttons.forEach((btn, i) => ...)`). Using `let` creates a fresh block-scoped binding per iteration so each click listener captures its own index.",
					requiredConcepts: [
						"Replace var with let or forEach index parameter",
						"Preserve click listener logging index",
					],
					conceptCriteria: [
						{
							label: "Per-iteration binding (`let` or `forEach`)",
							signals: [
								"let i",
								"foreach",
								"const index",
								"(button, i",
								"(btn, i",
							],
						},
						{
							label: "Event listener retained",
							signals: ["addeventlistener", "click", "console.log"],
						},
					],
					commonMisconceptions: [],
					retryVariant: {
						prompt:
							"Rewrite this loop so each scheduled logger prints 0, 1, 2 instead of 3, 3, 3.",
						code: {
							language: "javascript",
							content:
								"for (var k = 0; k < 3; k++) {\n  setTimeout(() => console.log(k), 10);\n}",
						},
						referenceAnswer:
							"Use `for (let k = 0; k < 3; k++) { setTimeout(() => console.log(k), 10); }` so each iteration has its own block-scoped `k`.",
						requiredConcepts: ["let k", "setTimeout callback"],
						conceptCriteria: [
							{
								label: "let k per iteration",
								signals: ["let k", "let i", "foreach"],
							},
							{
								label: "setTimeout preserved",
								signals: ["settimeout", "console.log"],
							},
						],
					},
					followUpQuestions: [],
					maxPoints: 50,
				},
			],
		},
	},

	// ── Skill 2 · Chapter 2: Asynchronous JavaScript & Event Loop ──
	{
		id: "fe-m-event-loop",
		careerTrackSlug: "frontend-developer",
		packId: PACK_ID,
		packVersion: PACK_VERSION,
		skillId: "javascript",
		skillName: "JavaScript & TypeScript",
		chapterId: "fe-ch-async-js",
		chapterTitle: "Asynchronous JavaScript & Event Loop",
		conceptId: "fe-c-event-loop",
		conceptName: "Call Stack, Microtasks & Macrotasks",
		missionType: "standard",
		difficulty: "intermediate",
		title: "Trace Microtasks vs Macrotasks in the Event Loop",
		contentVersion: "1.0.0",
		reviewStatus: "approved",
		estimatedMinutes: 10,
		order: 1,
		passThreshold: 70,
		maxPoints: 100,
		maxXp: 60,
		restrictsAssistanceDuringAttempt: false,
		content: {
			missionBrief:
				"Predict exact browser execution ordering across synchronous frames, Promise microtasks, and setTimeout macrotasks.",
			workplaceContext:
				"A state update scheduled inside a Promise `.then()` finishes before a `setTimeout(..., 0)` fallback timer, surprising a teammate debugging a race condition.",
			expectedOutcome:
				"Explain the call stack, microtask queue drain rule, and macrotask scheduling accurately.",
			scoringGuideRef: GUIDE_REF,
			technicalVersion: "HTML Event Loop Spec",
			discoverStage: {
				definition:
					"JavaScript runs synchronously on a single Call Stack. Once the stack clears, the Event Loop drains the entire Microtask Queue (Promise callbacks, queueMicrotask) before pulling the next Macrotask (setTimeout, DOM events).",
				keyPrinciples: [
					"Synchronous code always runs to completion before any queued callback.",
					"All queued microtasks (including newly chained microtasks) drain completely before the next macrotask timer runs.",
					"`setTimeout(fn, 0)` specifies a minimum delay, not immediate execution.",
				],
				terminology: [
					{
						term: "Microtask queue",
						meaning:
							"High-priority queue holding Promise reactions (`.then`/`.catch`/`.finally`) and `await` continuations.",
					},
					{
						term: "Macrotask (Task) queue",
						meaning:
							"Queue holding timers (`setTimeout`), UI events, and network callbacks executed one per loop turn.",
					},
				],
				codeExample: {
					language: "javascript",
					content:
						"console.log('1: sync');\nsetTimeout(() => console.log('4: timer'), 0);\nPromise.resolve().then(() => console.log('3: microtask'));\nconsole.log('2: sync');",
				},
				commonMisconceptions: [
					"Assuming `setTimeout(fn, 0)` runs before `Promise.resolve().then(...)` because it appeared earlier in the file.",
				],
				interviewAngle:
					"Tracing mixed `console.log`, `setTimeout`, and `Promise.then` outputs is a staple interview exercise.",
				recommendedResources: [
					{
						title: "MDN — The event loop",
						url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Event_loop",
					},
				],
			},
			challenges: [
				{
					id: "fe-m-event-loop-c1",
					challengeType: "code_analysis",
					responseMode: "single_choice",
					prompt: "What is the exact console output order?",
					code: {
						language: "javascript",
						content:
							"console.log('A');\nsetTimeout(() => console.log('B'), 0);\nPromise.resolve().then(() => console.log('C'));\nconsole.log('D');",
					},
					options: [
						{ id: "a", label: "A, B, C, D" },
						{ id: "b", label: "A, D, C, B" },
						{ id: "c", label: "A, D, B, C" },
						{ id: "d", label: "A, C, D, B" },
					],
					correctOptionId: "b",
					referenceAnswer:
						"A and D run synchronously first. Next, the microtask queue drains C (`Promise.then`). Finally, the macrotask queue runs B (`setTimeout`).",
					requiredConcepts: ["sync first", "microtask before macrotask"],
					conceptCriteria: [
						{ label: "A, D, C, B order", signals: ["a, d, c, b"] },
					],
					commonMisconceptions: [
						"Putting B before C because setTimeout is written first.",
					],
					hint: "Separate the statements into three buckets: synchronous, microtask (Promise), and macrotask (timer).",
					workedExample:
						"Sync: A, D. Microtasks: C. Macrotasks: B -> Final order: A, D, C, B.",
					simplerPractice: {
						prompt:
							"Quick check: Which queue drains first once the call stack becomes empty?",
						options: [
							{ id: "a", label: "Microtask queue (Promises)" },
							{ id: "b", label: "Macrotask queue (setTimeout)" },
						],
						correctOptionId: "a",
						explanation:
							"The event loop always drains the microtask queue before taking the next macrotask.",
					},
					retryVariant: {
						prompt: "What is the console output order for this async function?",
						code: {
							language: "javascript",
							content:
								"async function run() {\n  console.log('1');\n  await Promise.resolve();\n  console.log('2');\n}\nsetTimeout(() => console.log('3'), 0);\nrun();\nconsole.log('4');",
						},
						options: [
							{ id: "a", label: "1, 4, 2, 3" },
							{ id: "b", label: "1, 2, 4, 3" },
							{ id: "c", label: "1, 4, 3, 2" },
							{ id: "d", label: "3, 1, 4, 2" },
						],
						correctOptionId: "a",
						referenceAnswer:
							"1 runs synchronously inside run(), `await` schedules 2 as a microtask, 4 runs synchronously, then microtask 2 runs before timer 3.",
						requiredConcepts: ["await continuation is a microtask"],
						conceptCriteria: [{ label: "1, 4, 2, 3", signals: ["1, 4, 2, 3"] }],
					},
					followUpQuestions: [
						"What happens if a microtask continuously schedules another microtask?",
					],
					maxPoints: 50,
				},
				{
					id: "fe-m-event-loop-c2",
					challengeType: "follow_up",
					responseMode: "text",
					prompt:
						"Follow-up: Why can an infinite chain of Promise microtasks freeze browser rendering even though it uses asynchronous callbacks?",
					placeholder:
						"Explain how the microtask drain rule affects rendering...",
					minWords: 20,
					maxLength: 1500,
					referenceAnswer:
						"The event loop must drain the entire microtask queue until it is empty before advancing to rendering or the next macrotask. If every microtask enqueues another microtask, the queue never empties and the browser never gets a turn to paint or process clicks.",
					requiredConcepts: [
						"Event loop drains microtask queue completely",
						"Newly added microtasks run in the same turn",
						"Blocks rendering and subsequent macrotasks",
					],
					conceptCriteria: [
						{
							label: "Drains microtask queue completely",
							signals: ["drain", "empty", "all microtask", "until"],
						},
						{
							label: "Blocks paint / macrotasks",
							signals: [
								"render",
								"paint",
								"freeze",
								"starv",
								"macrotask",
								"ui",
							],
						},
					],
					commonMisconceptions: ["Thinking async code can never block the UI."],
					hint: "Think about the rule for when the browser is allowed to move from the microtask checkpoint to painting the screen.",
					workedExample:
						"Because microtasks queued during a microtask checkpoint also run before painting, an endless microtask loop starves rendering and user input.",
					retryVariant: {
						prompt:
							"Explain why `setTimeout(fn, 0)` runs after synchronous code that follows it, even though its delay is 0ms.",
						referenceAnswer:
							"JavaScript executes the current synchronous call stack to completion first. `setTimeout` hands the callback to the timer API and queues it as a macrotask, which the event loop can only run after the call stack empties and microtasks drain.",
						requiredConcepts: [
							"Call stack runs synchronously to completion",
							"setTimeout queues a macrotask",
							"Event loop picks it up only after stack + microtasks clear",
						],
						conceptCriteria: [
							{
								label: "Call stack finishes first",
								signals: ["call stack", "synchronous", "complete", "finish"],
							},
							{
								label: "Macrotask queue",
								signals: ["queue", "macrotask", "task", "event loop"],
							},
						],
					},
					followUpQuestions: [],
					maxPoints: 50,
				},
			],
		},
	},
	{
		id: "fe-m-promises-async",
		careerTrackSlug: "frontend-developer",
		packId: PACK_ID,
		packVersion: PACK_VERSION,
		skillId: "javascript",
		skillName: "JavaScript & TypeScript",
		chapterId: "fe-ch-async-js",
		chapterTitle: "Asynchronous JavaScript & Event Loop",
		conceptId: "fe-c-promises",
		conceptName: "Promises & async/await",
		missionType: "standard",
		difficulty: "intermediate",
		title: "Coordinate Concurrent Requests with Promise Combinators",
		contentVersion: "1.0.0",
		reviewStatus: "approved",
		estimatedMinutes: 8,
		order: 2,
		passThreshold: 70,
		maxPoints: 100,
		maxXp: 55,
		restrictsAssistanceDuringAttempt: false,
		content: {
			missionBrief:
				"Avoid accidental sequential waterfalls and pick between `Promise.all` and `Promise.allSettled` for partial-failure UIs.",
			workplaceContext:
				"A dashboard page awaits profile, sprint, and notifications sequentially (adding 900ms latency) and crashes completely if notifications time out.",
			expectedOutcome:
				"Run independent fetches concurrently and choose the right Promise combinator for graceful degradation.",
			scoringGuideRef: GUIDE_REF,
			technicalVersion: "ECMAScript 2024",
			discoverStage: {
				definition:
					"`async/await` pauses only the enclosing async function until a Promise settles. Running independent `await` calls one after another creates a waterfall; Promise combinators run them concurrently.",
				keyPrinciples: [
					"`Promise.all` resolves when every Promise fulfills, and rejects immediately on the first rejection (fail-fast).",
					"`Promise.allSettled` waits for every Promise to finish and returns `{ status: 'fulfilled' | 'rejected' }` entries for partial rendering.",
				],
				terminology: [
					{
						term: "Async waterfall",
						meaning:
							"Awaiting independent network calls sequentially instead of launching them together.",
					},
				],
				codeExample: {
					language: "typescript",
					content:
						"const [profileRes, notifRes] = await Promise.allSettled([\n  fetchProfile(),\n  fetchNotifications(),\n]);",
				},
				commonMisconceptions: [
					"Using `Promise.all` when optional widgets should degrade gracefully instead of aborting the page.",
				],
				recommendedResources: [
					{
						title: "MDN — Promise.allSettled()",
						url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Promise/allSettled",
					},
				],
			},
			challenges: [
				{
					id: "fe-m-promises-async-c1",
					challengeType: "comparison",
					responseMode: "text",
					prompt:
						"Compare `Promise.all` and `Promise.allSettled`. Which would you use for a dashboard where core learner progress is required, while an optional activity feed can fail softly?",
					placeholder:
						"Compare fail-fast vs settled outcomes and justify your choice...",
					minWords: 20,
					maxLength: 1600,
					referenceAnswer:
						"`Promise.all` is fail-fast: if any promise rejects, the combined promise rejects immediately. `Promise.allSettled` waits for all promises to finish and returns each fulfilled or rejected outcome, so it is better when optional panels should fail softly without blocking the rest of the dashboard.",
					requiredConcepts: [
						"Promise.all rejects immediately on any failure",
						"Promise.allSettled returns all outcomes regardless of failure",
						"Choose Promise.allSettled for partial/graceful rendering",
					],
					conceptCriteria: [
						{
							label: "Promise.all fail-fast",
							signals: [
								"fail-fast",
								"reject",
								"immediately",
								"single failure",
								"one fails",
							],
						},
						{
							label: "Promise.allSettled collects all statuses",
							signals: [
								"allsettled",
								"fulfilled",
								"status",
								"wait",
								"every",
								"all",
							],
						},
						{
							label: "Graceful partial UI choice",
							signals: [
								"graceful",
								"partial",
								"optional",
								"soft",
								"fallback",
								"still render",
							],
						},
					],
					commonMisconceptions: [
						"Thinking Promise.allSettled rejects if all promises reject.",
					],
					hint: "Think about what happens to the already-succeeded request when the second request rejects.",
					workedExample:
						"Use Promise.all when all results are strictly required together; use Promise.allSettled when you want to inspect each fulfilled/rejected result and show a fallback for optional panels.",
					retryVariant: {
						prompt:
							"How do you fix two independent sequential `await` calls (`const a = await getA(); const b = await getB();`) so they run in parallel?",
						referenceAnswer:
							"Launch both promises together with `const [a, b] = await Promise.all([getA(), getB()])` (or `Promise.allSettled`) so both requests execute concurrently rather than waiting for `getA()` to finish first.",
						requiredConcepts: [
							"Start both promises concurrently",
							"Promise.all or Promise.allSettled",
						],
						conceptCriteria: [
							{
								label: "Concurrent combinator",
								signals: [
									"promise.all",
									"allsettled",
									"concurrent",
									"parallel",
								],
							},
						],
					},
					followUpQuestions: [],
					maxPoints: 100,
				},
			],
		},
	},
	{
		id: "fe-cp-async-js",
		careerTrackSlug: "frontend-developer",
		packId: PACK_ID,
		packVersion: PACK_VERSION,
		skillId: "javascript",
		skillName: "JavaScript & TypeScript",
		chapterId: "fe-ch-async-js",
		chapterTitle: "Asynchronous JavaScript & Event Loop",
		conceptId: "fe-c-event-loop",
		conceptName: "Asynchronous JavaScript Checkpoint",
		missionType: "chapter_checkpoint",
		difficulty: "intermediate",
		title: "Chapter Checkpoint: Asynchronous JavaScript",
		contentVersion: "1.0.0",
		reviewStatus: "approved",
		estimatedMinutes: 8,
		order: 3,
		passThreshold: 70,
		maxPoints: 100,
		maxXp: 100,
		restrictsAssistanceDuringAttempt: true,
		content: {
			missionBrief:
				"Independent checkpoint testing event loop ordering, async/await suspension, and concurrent Promise error handling.",
			workplaceContext:
				"Required milestone for the JavaScript & TypeScript skill branch.",
			expectedOutcome:
				"Achieve 70%+ independently to pass the Asynchronous JavaScript checkpoint.",
			scoringGuideRef: GUIDE_REF,
			technicalVersion: "ECMAScript 2024",
			challenges: [
				{
					id: "fe-cp-async-c1",
					challengeType: "mcq",
					responseMode: "single_choice",
					prompt:
						"What does `await` do when an async function encounters a pending Promise?",
					options: [
						{
							id: "a",
							label: "Blocks the browser main thread until the Promise settles",
						},
						{
							id: "b",
							label:
								"Suspends only that async function and schedules its continuation as a microtask once settled",
						},
						{
							id: "c",
							label: "Moves the function onto a background OS thread",
						},
						{ id: "d", label: "Cancels all pending timers on the page" },
					],
					correctOptionId: "b",
					referenceAnswer:
						"`await` suspends only the current async function without blocking the main thread; once the Promise settles, execution resumes via the microtask queue.",
					requiredConcepts: [
						"non-blocking suspension",
						"microtask continuation",
					],
					conceptCriteria: [
						{
							label: "Suspends function & queues microtask",
							signals: ["microtask"],
						},
					],
					commonMisconceptions: [],
					retryVariant: {
						prompt:
							"Which Promise combinator fulfills with an array of outcome objects `{ status, value | reason }` even if some input promises reject?",
						options: [
							{ id: "a", label: "Promise.all" },
							{ id: "b", label: "Promise.allSettled" },
							{ id: "c", label: "Promise.race" },
							{ id: "d", label: "Promise.any" },
						],
						correctOptionId: "b",
						referenceAnswer:
							"`Promise.allSettled` never short-circuits on rejection and returns every promise's settled status.",
						requiredConcepts: ["Promise.allSettled"],
						conceptCriteria: [
							{ label: "Promise.allSettled", signals: ["allsettled"] },
						],
					},
					followUpQuestions: [],
					maxPoints: 50,
				},
				{
					id: "fe-cp-async-c2",
					challengeType: "reasoning",
					responseMode: "text",
					prompt:
						"Explain why `Promise.resolve().then(fnA)` executes before `setTimeout(fnB, 0)` even if `setTimeout` was called one line earlier.",
					placeholder:
						"Explain call stack, microtask queue, and macrotask queue...",
					minWords: 20,
					maxLength: 1500,
					referenceAnswer:
						"After the synchronous call stack empties, the event loop always drains the entire microtask queue (where Promise `.then` reactions wait) before dequeuing the next macrotask such as a `setTimeout` callback.",
					requiredConcepts: [
						"Call stack completes first",
						"Promise.then enters microtask queue",
						"Microtasks drain before setTimeout macrotask",
					],
					conceptCriteria: [
						{
							label: "Call stack clears",
							signals: ["call stack", "sync", "stack"],
						},
						{
							label: "Microtask priority over macrotask",
							signals: [
								"microtask",
								"macrotask",
								"before",
								"drain",
								"priority",
							],
						},
					],
					commonMisconceptions: [],
					retryVariant: {
						prompt:
							"Explain the difference between awaiting two independent fetches sequentially versus with `Promise.all`, including the error-handling implication.",
						referenceAnswer:
							"Sequential `await` waits for the first request to finish before starting the second (summing latencies). `Promise.all` runs both concurrently (latency equals the slowest request) and rejects immediately if either request fails.",
						requiredConcepts: [
							"Parallel latency reduction",
							"Promise.all fail-fast",
						],
						conceptCriteria: [
							{
								label: "Concurrency / latency",
								signals: [
									"parallel",
									"concurrent",
									"waterfall",
									"faster",
									"latency",
								],
							},
							{
								label: "Fail-fast rejection",
								signals: ["reject", "fail", "error", "allsettled"],
							},
						],
					},
					followUpQuestions: [],
					maxPoints: 50,
				},
			],
		},
	},

	// ── Skill 2 · Chapter 3: TypeScript ──
	{
		id: "fe-m-ts-unions",
		careerTrackSlug: "frontend-developer",
		packId: PACK_ID,
		packVersion: PACK_VERSION,
		skillId: "javascript",
		skillName: "JavaScript & TypeScript",
		chapterId: "fe-ch-typescript",
		chapterTitle: "TypeScript Type Modeling",
		conceptId: "fe-c-ts-unions",
		conceptName: "Discriminated Unions & Narrowing",
		missionType: "standard",
		difficulty: "intermediate",
		title: "Model Async UI State with Discriminated Unions",
		contentVersion: "1.0.0",
		reviewStatus: "approved",
		estimatedMinutes: 8,
		order: 1,
		passThreshold: 70,
		maxPoints: 100,
		maxXp: 55,
		restrictsAssistanceDuringAttempt: false,
		content: {
			missionBrief:
				"Eliminate impossible UI state combinations at compile time using TypeScript discriminated unions and exhaustive narrowing.",
			workplaceContext:
				"A component allows `isLoading: true` and `error: 'Network failed'` to be true simultaneously, rendering both a spinner and an error alert.",
			expectedOutcome:
				"Write a discriminated union keyed by a literal `status` field so TypeScript narrows payload fields automatically.",
			scoringGuideRef: GUIDE_REF,
			technicalVersion: "TypeScript 5.x",
			discoverStage: {
				definition:
					"A discriminated union combines object variants that share a common literal tag property (such as `status: 'loading' | 'success' | 'error'`), letting TypeScript narrow which fields exist in each branch.",
				keyPrinciples: [
					"Each variant carries only the properties that make sense in that state.",
					"Switching on `state.status` gives safe narrowing without `as` casts or non-null assertions.",
				],
				terminology: [
					{
						term: "Discriminant",
						meaning:
							"The shared literal property (e.g. `status` or `type`) TypeScript checks to narrow a union.",
					},
				],
				codeExample: {
					language: "typescript",
					content:
						"type AsyncState<T> =\n  | { status: 'idle' }\n  | { status: 'loading' }\n  | { status: 'success'; data: T }\n  | { status: 'error'; message: string };",
				},
				commonMisconceptions: [
					"Using one flat interface with `{ isLoading?: boolean; data?: T; error?: string }`.",
				],
				recommendedResources: [
					{
						title: "TypeScript Handbook — Narrowing",
						url: "https://www.typescriptlang.org/docs/handbook/2/narrowing.html",
					},
				],
			},
			challenges: [
				{
					id: "fe-m-ts-unions-c1",
					challengeType: "practical",
					responseMode: "code_response",
					codeLanguage: "typescript",
					prompt:
						"Define a TypeScript discriminated union `SubmissionState` with three variants: `idle`, `submitting`, `succeeded` (with `score: number`), and `failed` (with `error: string`).",
					codeStarter: "type SubmissionState =\n  // Add union variants here\n",
					placeholder: "Write the TypeScript discriminated union...",
					minWords: 8,
					maxLength: 1500,
					referenceAnswer:
						"type SubmissionState = | { status: 'idle' } | { status: 'submitting' } | { status: 'succeeded'; score: number } | { status: 'failed'; error: string };",
					requiredConcepts: [
						"Union of object types with literal discriminant",
						"succeeded carries score: number",
						"failed carries error: string",
					],
					conceptCriteria: [
						{
							label: "Literal discriminant union",
							signals: ["|", "status:", "type:", "kind:"],
						},
						{
							label: "succeeded variant with score",
							signals: ["succeeded", "score", "number"],
						},
						{
							label: "failed variant with error",
							signals: ["failed", "error", "string"],
						},
					],
					commonMisconceptions: [
						"Using optional properties in a single interface instead of a union.",
					],
					hint: "Use `|` to separate object types that each share a literal `status` property.",
					workedExample:
						"type FetchState<T> = | { status: 'loading' } | { status: 'ready'; data: T } | { status: 'error'; message: string };",
					retryVariant: {
						prompt:
							"Which TypeScript feature ensures every branch of a discriminated union is handled in a `switch` statement?",
						options: [
							{
								id: "a",
								label:
									"Assigning the default branch value to `never` (exhaustive check)",
							},
							{ id: "b", label: "Casting with `as any`" },
							{ id: "c", label: "Disabling strictNullChecks" },
						],
						correctOptionId: "a",
						referenceAnswer:
							"Assigning the fallback value to `never` causes a compile-time error whenever a new union variant is added without handling it.",
						requiredConcepts: ["never exhaustive check"],
						conceptCriteria: [
							{ label: "never exhaustive check", signals: ["never"] },
						],
					},
					followUpQuestions: [],
					maxPoints: 100,
				},
			],
		},
	},

	// ── Skill 3: React · Chapter 1: State, Immutability & Effects ──
	{
		id: "fe-m-immutable-state",
		careerTrackSlug: "frontend-developer",
		packId: PACK_ID,
		packVersion: PACK_VERSION,
		skillId: "react",
		skillName: "React",
		chapterId: "fe-ch-state-effects",
		chapterTitle: "State, Immutability & Effects",
		conceptId: "fe-c-immutable-state",
		conceptName: "Immutable State Updates",
		missionType: "standard",
		difficulty: "beginner",
		title: "Prevent Silent UI Bugs with Immutable State Updates",
		contentVersion: "1.0.0",
		reviewStatus: "approved",
		estimatedMinutes: 8,
		order: 1,
		passThreshold: 70,
		maxPoints: 100,
		maxXp: 50,
		restrictsAssistanceDuringAttempt: false,
		content: {
			missionBrief:
				"Diagnose why mutating arrays or objects in place fails to trigger React re-renders and apply functional immutable updates.",
			workplaceContext:
				"Learners click 'Add Goal' in a study checklist, the array mutates in memory, yet nothing renders on screen.",
			expectedOutcome:
				"Explain React's Object.is reference check and write clean immutable updates.",
			scoringGuideRef: GUIDE_REF,
			technicalVersion: "React 19",
			discoverStage: {
				definition:
					"React compares the previous and next state values with `Object.is`. Mutating an array with `.push()` keeps the exact same object reference, so React bails out and skips re-rendering.",
				keyPrinciples: [
					"Always return a new array or object reference (`[...prev, item]`, `prev.map(...)`, `{ ...prev, key: val }`).",
					"Use the functional updater `setItems(prev => [...prev, text])` when the next state depends on the previous state.",
				],
				terminology: [
					{
						term: "Reference equality (Object.is)",
						meaning:
							"Comparing whether two variables point to the same object in memory rather than deep-inspecting properties.",
					},
				],
				codeExample: {
					language: "tsx",
					content:
						"// Bug: mutates existing reference\nitems.push(text);\nsetItems(items);\n\n// Fix: new array reference via functional updater\nsetItems((prev) => [...prev, text]);",
				},
				commonMisconceptions: [
					"Assuming React deep-compares every nested property of state arrays on `setState`.",
				],
				recommendedResources: [
					{
						title: "React Docs — Updating Arrays in State",
						url: "https://react.dev/learn/updating-arrays-in-state",
					},
				],
			},
			challenges: [
				{
					id: "fe-m-immutable-state-c1",
					challengeType: "debugging",
					responseMode: "text",
					prompt:
						"Calling `add(text)` does not update the rendered list. Explain why React skips the re-render and show the fixed implementation.",
					code: {
						language: "tsx",
						content:
							"function GoalList() {\n  const [items, setItems] = useState<string[]>([]);\n  function add(text: string) {\n    items.push(text);\n    setItems(items);\n  }\n  return <ul>{items.map((item) => <li key={item}>{item}</li>)}</ul>;\n}",
					},
					placeholder:
						"Explain Object.is / reference identity and write the fix...",
					minWords: 18,
					maxLength: 1500,
					referenceAnswer:
						"`items.push(text)` mutates the existing array in place, so `setItems(items)` receives the exact same reference. React compares state with `Object.is` and skips re-rendering. Fix it by passing a new array: `setItems((prev) => [...prev, text])`.",
					requiredConcepts: [
						"push mutates the same array reference",
						"React compares state by reference (Object.is)",
						"Create new array with spread / functional updater",
					],
					conceptCriteria: [
						{
							label: "In-place mutation keeps same reference",
							signals: ["mutat", "same reference", "in place", "reference"],
						},
						{
							label: "React reference check skips render",
							signals: ["object.is", "re-render", "rerender", "detect", "bail"],
						},
						{
							label: "Immutable spread fix",
							signals: [
								"[...prev",
								"[...items",
								"concat",
								"new array",
								"spread",
							],
						},
					],
					commonMisconceptions: [
						"Calling `forceUpdate` instead of creating a new array reference.",
					],
					hint: "Think about what `Object.is(items, items)` evaluates to after `items.push(text)`.",
					workedExample:
						"Because `items` still points to the same memory address after `.push()`, React sees no change. Returning `[...prev, text]` gives React a new reference and triggers a render.",
					retryVariant: {
						prompt:
							"Why is `setCount((c) => c + 1)` safer than `setCount(count + 1)` when updating state multiple times in the same event handler?",
						referenceAnswer:
							"State updates are batched and `count` stays fixed for the current render snapshot. Multiple `setCount(count + 1)` calls overwrite each other with the same value, whereas the functional updater receives the latest queued state.",
						requiredConcepts: [
							"Current render snapshot stays stale across batched calls",
							"Functional updater receives latest queued state",
						],
						conceptCriteria: [
							{
								label: "Batching / render snapshot",
								signals: [
									"batch",
									"snapshot",
									"stale",
									"same value",
									"overwrite",
								],
							},
							{
								label: "Functional updater uses latest state",
								signals: ["prev", "latest", "queued", "functional"],
							},
						],
					},
					followUpQuestions: [],
					maxPoints: 100,
				},
			],
		},
	},
	{
		id: "fe-m-useeffect-cleanup",
		careerTrackSlug: "frontend-developer",
		packId: PACK_ID,
		packVersion: PACK_VERSION,
		skillId: "react",
		skillName: "React",
		chapterId: "fe-ch-state-effects",
		chapterTitle: "State, Immutability & Effects",
		conceptId: "fe-c-useeffect-cleanup",
		conceptName: "useEffect Dependencies & Cleanup",
		missionType: "standard",
		difficulty: "intermediate",
		title: "Write Race-Safe useEffect Hooks with Cleanup",
		contentVersion: "1.0.0",
		reviewStatus: "approved",
		estimatedMinutes: 10,
		order: 2,
		passThreshold: 70,
		maxPoints: 100,
		maxXp: 60,
		restrictsAssistanceDuringAttempt: false,
		content: {
			briefHeadline: "Why did the wrong user profile flash on screen?",
			missionBrief:
				"Eliminate stale data, leaked listeners, and out-of-order network races by managing `useEffect` dependencies and cleanup functions accurately.",
			workplaceContext:
				"Switching rapidly between two learner profiles flashes the previous learner's details after the slower first request resolves late.",
			expectedOutcome:
				"Explain dependency array rules and cancel or ignore outdated async effects during cleanup.",
			learningOutcomes: [
				"Keep reactive dependencies accurate so effects stay synchronized.",
				"Use cleanup with AbortController or an ignore guard to stop race conditions.",
			],
			scoringGuideRef: GUIDE_REF,
			technicalVersion: "React 19",
			discoverStage: {
				definition:
					"`useEffect` synchronizes a component with an external system (network, timers, subscriptions). React runs the returned cleanup function before re-running the effect for new dependencies and on unmount.",
				conceptCards: [
					{
						title: "Dependencies",
						summary:
							"Which reactive values tell React when an effect must re-synchronize?",
						formulaOrSyntax: "useEffect(setup, [userId])",
					},
					{
						title: "Cleanup",
						summary:
							"How do you cancel stale work before the next effect or unmount?",
						formulaOrSyntax: "return () => controller.abort()",
					},
				],
				workedExample: {
					scenario:
						"User clicks profile #1 (slow 800ms fetch) then immediately clicks profile #2 (fast 120ms fetch).",
					highlights: [
						"Cleanup aborts request #1",
						"Only request #2 updates state",
					],
				},
				keyPrinciples: [
					"Every reactive value (prop, state, derived value) read inside `useEffect` belongs in the dependency array.",
					"Use an `AbortController` or a local `let cancelled = false` guard in cleanup to ignore stale responses from earlier renders.",
					"Do not use `useEffect` for pure state derivation that can be computed directly during render.",
				],
				terminology: [
					{
						term: "Effect cleanup",
						meaning:
							"The function returned from `useEffect` that tears down subscriptions, timers, or in-flight fetches before the next effect runs.",
					},
				],
				codeExample: {
					language: "tsx",
					content:
						"useEffect(() => {\n  const controller = new AbortController();\n  fetchUser(userId, { signal: controller.signal })\n    .then(setUser)\n    .catch((err) => {\n      if (err.name !== 'AbortError') setError(err.message);\n    });\n  return () => controller.abort();\n}, [userId]);",
				},
				commonMisconceptions: [
					"Silencing exhaustive-deps with `[]` while still reading changing props inside the effect.",
				],
				interviewAngle:
					"Spotting a missing dependency AND a race-condition cleanup bug in a 4-line `useEffect` fetch is a classic React interview question.",
				recommendedResources: [
					{
						title: "React Docs — Synchronizing with Effects",
						url: "https://react.dev/learn/synchronizing-with-effects",
					},
				],
			},
			challenges: [
				{
					id: "fe-m-useeffect-cleanup-c1",
					challengeType: "debugging",
					responseMode: "text",
					prompt:
						"Identify two bugs in `useEffect(() => { fetchUser(userId).then(setUser); }, [])` and explain how to fix both.",
					placeholder:
						"Describe the dependency bug and the race/cleanup bug...",
					minWords: 22,
					maxLength: 1800,
					referenceAnswer:
						"First, `userId` is missing from the dependency array, so the effect never re-fetches when `userId` changes and shows stale data. Second, there is no cleanup (such as `AbortController` or an `ignore` boolean flag), allowing an older slow response to overwrite newer state or update after unmount.",
					requiredConcepts: [
						"Missing userId in dependency array",
						"Missing cleanup (AbortController or ignore flag)",
						"Prevents race condition / stale overwrite",
					],
					conceptCriteria: [
						{
							label: "Missing userId dependency",
							signals: ["userid", "dependency", "dependencies", "[userid]"],
						},
						{
							label: "Cleanup / cancellation",
							signals: [
								"cleanup",
								"abort",
								"cancel",
								"ignore",
								"unmount",
								"return () =>",
							],
						},
						{
							label: "Race condition / stale overwrite",
							signals: [
								"race",
								"stale",
								"out of order",
								"overwrite",
								"previous",
							],
						},
					],
					commonMisconceptions: ["Assuming `[]` automatically tracks props."],
					hint: "Check (1) what happens when `userId` changes from 1 to 2, and (2) what happens if request 1 finishes *after* request 2.",
					workedExample:
						"Bug 1: add `[userId]` so the effect re-runs on ID changes. Bug 2: return a cleanup function that aborts the fetch or sets `ignore = true` so late responses cannot call `setUser`.",
					retryVariant: {
						prompt:
							"When you attach `window.addEventListener('resize', onResize)` inside `useEffect`, why must you return a cleanup function calling `removeEventListener`?",
						referenceAnswer:
							"Without removing the listener in cleanup, every re-run or remount stacks duplicate listeners in memory, causing memory leaks and calling `onResize` multiple times on unmounted components.",
						requiredConcepts: [
							"Prevents memory leaks",
							"Avoids duplicate event listeners",
							"Cleans up on unmount / re-run",
						],
						conceptCriteria: [
							{
								label: "Memory leak / duplicate listeners",
								signals: ["leak", "duplicate", "multiple", "stack"],
							},
							{
								label: "Removes listener on unmount",
								signals: ["remove", "unmount", "cleanup"],
							},
						],
					},
					followUpQuestions: [],
					maxPoints: 60,
				},
				{
					id: "fe-m-useeffect-cleanup-c2",
					challengeType: "conceptual",
					responseMode: "multiple_choice",
					prompt:
						"Which of the following practices prevent stale responses and leaked subscriptions inside a React `useEffect`?",
					options: [
						{
							id: "a",
							label:
								"Include all reactive props and state read inside the effect in the dependency array",
						},
						{
							id: "b",
							label:
								"Return a cleanup function that aborts pending requests or removes event listeners",
						},
						{
							id: "c",
							label:
								"Mark the effect callback itself as `async () => {}` so React awaits it",
						},
						{
							id: "d",
							label:
								"Guard late state updates with an `ignore` boolean flipped in cleanup",
						},
					],
					correctOptionIds: ["a", "b", "d"],
					referenceAnswer:
						"Listing reactive dependencies keeps the effect synchronized, while returning a cleanup function (aborting requests, removing listeners, or setting an `ignore` flag) prevents leaks and out-of-order overwrites. Passing an `async` callback directly to `useEffect` returns a Promise instead of a cleanup function.",
					requiredConcepts: [
						"Accurate dependency array",
						"Cleanup function for aborting or unsubscribing",
						"Ignore flag for out-of-order responses",
					],
					conceptCriteria: [
						{
							label: "Accurate dependencies and cleanup",
							signals: ["dependency", "cleanup", "abort", "ignore"],
						},
					],
					commonMisconceptions: ["Passing `async` directly to `useEffect`."],
					hint: "React expects the return value of `useEffect` to be either `undefined` or a synchronous cleanup function—never a Promise.",
					workedExample:
						"Define an inner `async function run()` inside `useEffect`, call it, and return `() => { ignore = true; controller.abort(); }`.",
					retryVariant: {
						prompt:
							"Select every scenario where a `useEffect` cleanup function is required.",
						options: [
							{
								id: "a",
								label:
									"Subscribing to `window.addEventListener('keydown', ...)`",
							},
							{ id: "b", label: "Starting a `setInterval` polling timer" },
							{
								id: "c",
								label:
									"Computing a derived total from `items.length` during render",
							},
							{
								id: "d",
								label: "Opening a WebSocket connection for live notifications",
							},
						],
						correctOptionIds: ["a", "b", "d"],
						referenceAnswer:
							"Event listeners, timers, and WebSockets create external subscriptions that must be cleaned up. Pure derived values should be computed during render rather than inside `useEffect`.",
						requiredConcepts: ["Clean up listeners, timers, and sockets"],
						conceptCriteria: [
							{
								label: "External subscription cleanup",
								signals: ["listener", "interval", "websocket"],
							},
						],
					},
					followUpQuestions: [],
					maxPoints: 40,
				},
			],
		},
	},
	{
		id: "fe-cp-state-effects",
		careerTrackSlug: "frontend-developer",
		packId: PACK_ID,
		packVersion: PACK_VERSION,
		skillId: "react",
		skillName: "React",
		chapterId: "fe-ch-state-effects",
		chapterTitle: "State, Immutability & Effects",
		conceptId: "fe-c-useeffect-cleanup",
		conceptName: "React State & Effects Checkpoint",
		missionType: "chapter_checkpoint",
		difficulty: "intermediate",
		title: "Chapter Checkpoint: State, Immutability & Effects",
		contentVersion: "1.0.0",
		reviewStatus: "approved",
		estimatedMinutes: 8,
		order: 3,
		passThreshold: 70,
		maxPoints: 100,
		maxXp: 100,
		restrictsAssistanceDuringAttempt: true,
		content: {
			missionBrief:
				"Independent milestone checkpoint covering React state immutability, reconciliation keys, and useEffect cleanup.",
			workplaceContext:
				"Passing this checkpoint completes the core React milestone and unlocks the Resilient Data Fetching chapter.",
			expectedOutcome:
				"Demonstrate solid React state and effect reasoning independently.",
			scoringGuideRef: GUIDE_REF,
			technicalVersion: "React 19",
			challenges: [
				{
					id: "fe-cp-react-c1",
					challengeType: "mcq",
					responseMode: "single_choice",
					prompt:
						"When does the cleanup function returned by `useEffect(fn, [query])` run?",
					options: [
						{ id: "a", label: "Only when the entire browser tab closes" },
						{
							id: "b",
							label:
								"Before every re-run of the effect when `query` changes, and when the component unmounts",
						},
						{ id: "c", label: "Before the first render" },
						{ id: "d", label: "Never when a dependency array is provided" },
					],
					correctOptionId: "b",
					referenceAnswer:
						"React invokes the previous effect's cleanup before running the new effect for changed dependencies and once more when the component unmounts.",
					requiredConcepts: ["cleanup before re-run and on unmount"],
					conceptCriteria: [{ label: "Cleanup timing", signals: ["unmount"] }],
					commonMisconceptions: [],
					retryVariant: {
						prompt:
							"Why should array indexes generally be avoided as React `key` props on lists that can be reordered or have items inserted at the top?",
						options: [
							{
								id: "a",
								label:
									"Index keys tie component state to position instead of item identity, causing wrong DOM/state reuse",
							},
							{ id: "b", label: "Numbers are invalid key types in React" },
							{
								id: "c",
								label: "Index keys prevent the list from rendering at all",
							},
						],
						correctOptionId: "a",
						referenceAnswer:
							"Stable item IDs let React reconcile moved or deleted rows accurately without mixing internal input/component state across items.",
						requiredConcepts: ["stable identity keys"],
						conceptCriteria: [
							{ label: "Item identity", signals: ["identity"] },
						],
					},
					followUpQuestions: [],
					maxPoints: 50,
				},
				{
					id: "fe-cp-react-c2",
					challengeType: "code_analysis",
					responseMode: "text",
					prompt:
						"Why is storing `fullName` in `useState` and updating it inside `useEffect` whenever `firstName` or `lastName` changes an anti-pattern? What should you do instead?",
					placeholder: "Explain derived state vs redundant effect...",
					minWords: 18,
					maxLength: 1500,
					referenceAnswer:
						"Storing derived state with `useEffect` triggers an extra render pass after commit and risks brief stale output. Instead, compute `const fullName = `${firstName} ${lastName}`` directly during render.",
					requiredConcepts: [
						"Causes unnecessary extra render cycle",
						"Compute derived value directly during render",
					],
					conceptCriteria: [
						{
							label: "Extra render / stale intermediate state",
							signals: [
								"extra render",
								"second render",
								"unnecessary",
								"stale",
								"sync",
							],
						},
						{
							label: "Compute directly during render",
							signals: [
								"during render",
								"derive",
								"compute",
								"variable",
								"without useeffect",
							],
						},
					],
					commonMisconceptions: [],
					retryVariant: {
						prompt:
							"Explain why mutating a nested object inside React state (`user.name = 'A'; setUser(user)`) breaks rendering and how to update it cleanly.",
						referenceAnswer:
							"Mutating `user` keeps the same object reference so React's `Object.is` check skips re-rendering. Create a new object copy instead: `setUser((prev) => ({ ...prev, name: 'A' }))`.",
						requiredConcepts: [
							"Same object reference",
							"Immutable copy update",
						],
						conceptCriteria: [
							{
								label: "Reference equality",
								signals: ["reference", "object.is", "mutat"],
							},
							{
								label: "Spread copy",
								signals: ["...prev", "...user", "new object", "copy"],
							},
						],
					},
					followUpQuestions: [],
					maxPoints: 50,
				},
			],
		},
	},

	// ── Skill 3 · Chapter 2: Resilient Data Fetching (Legitimately gated on fe-ch-state-effects) ──
	{
		id: "fe-m-fetch-states",
		careerTrackSlug: "frontend-developer",
		packId: PACK_ID,
		packVersion: PACK_VERSION,
		skillId: "react",
		skillName: "React",
		chapterId: "fe-ch-data-fetching",
		chapterTitle: "Resilient Data Fetching & UI States",
		conceptId: "fe-c-ui-states",
		conceptName: "Loading, Empty & Error Resilience",
		missionType: "standard",
		difficulty: "advanced",
		title: "Design Resilient Loading, Empty & Error Flows",
		contentVersion: "1.0.0",
		reviewStatus: "approved",
		estimatedMinutes: 10,
		order: 1,
		passThreshold: 70,
		maxPoints: 100,
		maxXp: 65,
		restrictsAssistanceDuringAttempt: false,
		prerequisiteChapterId: "fe-ch-state-effects",
		content: {
			missionBrief:
				"Architect a data-driven UI view that handles slow networks, empty datasets, failures, and safe retries without losing user context.",
			workplaceContext:
				"A catalog screen shows 'No results found' while data is still loading and leaves users stranded when an API returns 503.",
			expectedOutcome:
				"Separate loading, empty, error, and success states cleanly with accessible recovery controls.",
			scoringGuideRef: GUIDE_REF,
			technicalVersion: "TanStack Query v5 / React 19",
			discoverStage: {
				definition:
					"Resilient remote-data interfaces treat loading, empty, error, and stale-refresh as distinct first-class states rather than conflating an empty array `[]` with 'not loaded yet'.",
				keyPrinciples: [
					"Show skeletons or loading indicators during initial fetch, never an empty state.",
					"Provide an actionable retry control on recoverable errors while preserving user filters or draft inputs.",
				],
				terminology: [
					{
						term: "Stale-while-revalidate",
						meaning:
							"Displaying cached data immediately while silently fetching fresh data in the background.",
					},
				],
				commonMisconceptions: [
					"Rendering 'No items' before the first API response settles.",
				],
				recommendedResources: [
					{
						title: "TanStack Query — Queries Overview",
						url: "https://tanstack.com/query/latest/docs/framework/react/guides/queries",
					},
				],
			},
			challenges: [
				{
					id: "fe-m-fetch-states-c1",
					challengeType: "scenario_based",
					responseMode: "text",
					scenario:
						"You are building a searchable catalog page backed by an API that is sometimes slow, occasionally returns 500, and returns an empty list for niche filters.",
					prompt:
						"Describe how you would structure the UI states and request lifecycle so the screen remains clear and usable in all three cases.",
					placeholder:
						"Explain initial loading, empty state, error recovery, and stale-request protection...",
					minWords: 25,
					maxLength: 2000,
					referenceAnswer:
						"Distinguish initial loading (skeleton/spinner) from a settled empty list (clear empty message + reset filters). On failure, render a readable error state with a Retry button while keeping current search filters intact. Guard rapid filter changes with query cancellation/AbortController or TanStack Query keys to prevent race conditions.",
					requiredConcepts: [
						"Distinct loading skeleton vs empty state",
						"Actionable error state with retry",
						"Race condition / cancellation handling",
					],
					conceptCriteria: [
						{
							label: "Loading vs empty separation",
							signals: ["loading", "skeleton", "spinner", "empty"],
						},
						{
							label: "Error recovery / retry",
							signals: ["error", "retry", "recover", "filter"],
						},
						{
							label: "Cancellation / race safety",
							signals: ["abort", "cancel", "race", "cache", "query"],
						},
					],
					commonMisconceptions: ["Swallowing errors silently."],
					hint: "Walk through each state separately: slow fetch, 500 error, empty list, and rapid filter switches.",
					workedExample:
						"Loading -> skeleton; Empty (after success) -> helpful reset CTA; Error -> concise alert + Retry button; Rapid changes -> AbortController or keyed query cache.",
					retryVariant: {
						prompt:
							"Why is it risky to initialize `data` to `[]` and check `if (data.length === 0)` without checking loading/error status first?",
						referenceAnswer:
							"Before the fetch finishes or if it fails, `data.length === 0` is true, falsely telling the user 'No items found' instead of showing a loading indicator or error recovery state.",
						requiredConcepts: [
							"False empty state during loading/error",
							"Check status explicitly",
						],
						conceptCriteria: [
							{
								label: "False empty state",
								signals: ["empty", "loading", "error", "false", "flash"],
							},
						],
					},
					followUpQuestions: [],
					maxPoints: 100,
				},
			],
		},
	},

	// ── Skill 4: Quality & delivery ──
	{
		id: "fe-m-memoization",
		careerTrackSlug: "frontend-developer",
		packId: PACK_ID,
		packVersion: PACK_VERSION,
		skillId: "quality",
		skillName: "Quality & delivery",
		chapterId: "fe-ch-quality-perf",
		chapterTitle: "Focus Management & Rendering Performance",
		conceptId: "fe-c-rendering-memo",
		conceptName: "Rendering Behavior & Memoization",
		missionType: "standard",
		difficulty: "intermediate",
		title: "Know When Memoization Actually Helps",
		contentVersion: "1.0.0",
		reviewStatus: "approved",
		estimatedMinutes: 7,
		order: 1,
		passThreshold: 70,
		maxPoints: 100,
		maxXp: 50,
		restrictsAssistanceDuringAttempt: false,
		content: {
			missionBrief:
				"Measure rendering bottlenecks before adding `useMemo`, `useCallback`, or `React.memo`, and prefer structural state placement first.",
			workplaceContext:
				"A PR wraps every tiny helper in `useCallback` even though none of the child components are memoized.",
			expectedOutcome:
				"Explain when memoization pays off versus when it adds complexity with zero runtime benefit.",
			scoringGuideRef: GUIDE_REF,
			technicalVersion: "React 19",
			discoverStage: {
				definition:
					"Memoization caches values (`useMemo`), function references (`useCallback`), or rendered subtrees (`React.memo`) across re-renders—but carries comparison and memory overhead.",
				keyPrinciples: [
					"`useCallback` alone does not stop a child from re-rendering unless the child is wrapped in `React.memo` or uses the callback as an effect dependency.",
					"Co-locating state closer to where it is used or passing `children` often eliminates wasted renders more cleanly than memoization.",
				],
				terminology: [
					{
						term: "Referential stability",
						meaning:
							"Keeping the same object/function identity across renders so shallow prop checks pass.",
					},
				],
				commonMisconceptions: [
					"Wrapping every calculation and function in `useMemo`/`useCallback` by default.",
				],
				recommendedResources: [
					{
						title: "React Docs — useMemo",
						url: "https://react.dev/reference/react/useMemo",
					},
				],
			},
			challenges: [
				{
					id: "fe-m-memoization-c1",
					challengeType: "conceptual",
					responseMode: "single_choice",
					prompt:
						"When does wrapping a handler in `useCallback` actually prevent a child component from re-rendering?",
					options: [
						{
							id: "a",
							label:
								"Always — React skips rendering any child receiving a useCallback prop",
						},
						{
							id: "b",
							label:
								"Only when the child is memoized (e.g., `React.memo`) and its other props are also referentially stable",
						},
						{ id: "c", label: "Only inside class components" },
						{
							id: "d",
							label: "Never — useCallback only works for network calls",
						},
					],
					correctOptionId: "b",
					referenceAnswer:
						"By default, React re-renders children whenever the parent renders. `useCallback` prevents child re-renders only when paired with `React.memo` (and stable sibling props).",
					requiredConcepts: [
						"useCallback requires React.memo for render skipping",
					],
					conceptCriteria: [
						{ label: "Paired with React.memo", signals: ["react.memo"] },
					],
					commonMisconceptions: [
						"Assuming useCallback prevents child renders on its own.",
					],
					hint: "Recall what React does to normal (non-memoized) child components when a parent re-renders.",
					workedExample:
						"Without `React.memo`, `<Child onClick={memoizedFn} />` still re-renders whenever the parent renders.",
					retryVariant: {
						prompt:
							"Which optimization usually simplifies rendering cost WITHOUT adding `useMemo` or `React.memo`?",
						options: [
							{
								id: "a",
								label:
									"Moving frequently changing local state down into the smaller component that uses it",
							},
							{
								id: "b",
								label:
									"Putting all state into a single top-level React context",
							},
							{ id: "c", label: "Mutating props directly" },
						],
						correctOptionId: "a",
						referenceAnswer:
							"State co-location limits re-renders to the small subtree that actually depends on the changing state.",
						requiredConcepts: ["state colocation"],
						conceptCriteria: [
							{ label: "State co-location", signals: ["smaller component"] },
						],
					},
					followUpQuestions: [],
					maxPoints: 100,
				},
			],
		},
	},
];

/** Batch-scoped Frontend Daily Quest pool (5-minute focused challenges). */
export const FRONTEND_DAILY_QUESTS: QuestMission[] = [
	{
		id: "fe-dq-microtask-order",
		careerTrackSlug: "frontend-developer",
		packId: PACK_ID,
		packVersion: PACK_VERSION,
		skillId: "javascript",
		skillName: "JavaScript & TypeScript",
		chapterId: "fe-ch-async-js",
		chapterTitle: "Asynchronous JavaScript & Event Loop",
		conceptId: "fe-c-event-loop",
		conceptName: "Call Stack, Microtasks & Macrotasks",
		missionType: "daily_quest",
		difficulty: "intermediate",
		title: "Daily Quest: Spot the Event Loop Execution Order",
		contentVersion: "1.0.0",
		reviewStatus: "approved",
		estimatedMinutes: 5,
		order: 1,
		passThreshold: 70,
		maxPoints: 100,
		maxXp: 50,
		restrictsAssistanceDuringAttempt: false,
		content: {
			missionBrief:
				"Five-minute Batch Daily Quest: trace a short JavaScript snippet mixing synchronous logs, Promises, and timers.",
			workplaceContext:
				"Quick daily recall shared across your Batch for today's Asia/Dhaka date.",
			expectedOutcome:
				"Reinforce microtask vs macrotask priority in under five minutes.",
			scoringGuideRef: GUIDE_REF,
			technicalVersion: "ECMAScript 2024",
			discoverStage: {
				definition:
					"Remember the golden rule: Call Stack -> Drain ALL Microtasks (Promises / `await`) -> Next Macrotask (`setTimeout`).",
				keyPrinciples: [
					"Code inside `new Promise((resolve) => { ... })` executor runs synchronously.",
					"Callbacks passed to `.then()` always run asynchronously in the microtask queue.",
				],
				terminology: [],
				commonMisconceptions: [
					"Thinking the Promise constructor executor body is deferred asynchronously.",
				],
				recommendedResources: [],
			},
			challenges: [
				{
					id: "fe-dq-1-c1",
					challengeType: "code_analysis",
					responseMode: "single_choice",
					prompt: "What does this snippet print?",
					code: {
						language: "javascript",
						content:
							"console.log('start');\nnew Promise((resolve) => {\n  console.log('executor');\n  resolve();\n}).then(() => console.log('then'));\nsetTimeout(() => console.log('timeout'), 0);\nconsole.log('end');",
					},
					options: [
						{ id: "a", label: "start, end, executor, then, timeout" },
						{ id: "b", label: "start, executor, end, then, timeout" },
						{ id: "c", label: "start, executor, end, timeout, then" },
						{ id: "d", label: "start, executor, then, end, timeout" },
					],
					correctOptionId: "b",
					referenceAnswer:
						"The Promise executor runs synchronously (`start`, `executor`, `end`), then the microtask `then` runs before the macrotask `timeout`.",
					requiredConcepts: [
						"Promise executor is synchronous",
						"microtask before macrotask",
					],
					conceptCriteria: [
						{
							label: "start, executor, end, then, timeout",
							signals: ["executor, end, then"],
						},
					],
					commonMisconceptions: [
						"Assuming `new Promise(...)` defers its executor function.",
					],
					hint: "Check whether the body of `new Promise(...)` executes immediately or later.",
					workedExample:
						"Sync: start -> executor -> end. Microtask: then. Macrotask: timeout.",
					retryVariant: {
						prompt:
							"Which part of a Promise runs synchronously when `new Promise(fn)` is constructed?",
						options: [
							{ id: "a", label: "The executor function `fn`" },
							{ id: "b", label: "The `.then()` callback" },
							{ id: "c", label: "The `.finally()` callback" },
						],
						correctOptionId: "a",
						referenceAnswer:
							"The executor runs immediately on the call stack; `.then`/`.finally` handlers run as microtasks.",
						requiredConcepts: ["executor runs synchronously"],
						conceptCriteria: [
							{ label: "Executor is sync", signals: ["executor"] },
						],
					},
					followUpQuestions: [],
					maxPoints: 100,
				},
			],
		},
	},
	{
		id: "fe-dq-react-keys",
		careerTrackSlug: "frontend-developer",
		packId: PACK_ID,
		packVersion: PACK_VERSION,
		skillId: "react",
		skillName: "React",
		chapterId: "fe-ch-state-effects",
		chapterTitle: "State, Immutability & Effects",
		conceptId: "fe-c-immutable-state",
		conceptName: "Immutable State Updates",
		missionType: "daily_quest",
		difficulty: "beginner",
		title: "Daily Quest: Fix a React Reconciliation Key Mistake",
		contentVersion: "1.0.0",
		reviewStatus: "approved",
		estimatedMinutes: 5,
		order: 2,
		passThreshold: 70,
		maxPoints: 100,
		maxXp: 50,
		restrictsAssistanceDuringAttempt: false,
		content: {
			missionBrief:
				"Five-minute Batch Daily Quest: identify why typing into one row leaks into another row after prepending an item.",
			workplaceContext:
				"Quick daily recall shared across your Batch for today's Asia/Dhaka date.",
			expectedOutcome:
				"Recognize stable key requirements in dynamic React lists.",
			scoringGuideRef: GUIDE_REF,
			technicalVersion: "React 19",
			discoverStage: {
				definition:
					"React uses `key` to match elements across renders. Using array index as a key on lists where items are inserted, deleted, or reordered shifts state onto the wrong item.",
				keyPrinciples: [
					"Always use a stable, unique domain ID as `key` for mutable lists.",
				],
				terminology: [],
				commonMisconceptions: [
					"Using `Math.random()` as a key (forces full remount every render).",
				],
				recommendedResources: [],
			},
			challenges: [
				{
					id: "fe-dq-2-c1",
					challengeType: "mcq",
					responseMode: "single_choice",
					prompt:
						"A task list lets learners prepend new tasks at index 0, and each row has a local note input. Which `key` prevents notes from shifting to the wrong task?",
					options: [
						{ id: "a", label: "key={index}" },
						{ id: "b", label: "key={task.id}" },
						{ id: "c", label: "key={Math.random()}" },
						{ id: "d", label: "Omit key completely" },
					],
					correctOptionId: "b",
					referenceAnswer:
						"`task.id` stays stable across prepends and reorders, keeping each row's local state attached to the same task.",
					requiredConcepts: ["stable domain id key"],
					conceptCriteria: [{ label: "task.id", signals: ["task.id"] }],
					commonMisconceptions: [],
					hint: "Avoid keys that change on every render or shift when index 0 changes.",
					workedExample:
						"Stable unique IDs (`task.id`) preserve row identity across reorders.",
					retryVariant: {
						prompt:
							"What happens if you use `key={Math.random()}` on a list item containing an `<input>`?",
						options: [
							{
								id: "a",
								label:
									"React unmounts and remounts the input on every render, losing focus and state",
							},
							{ id: "b", label: "React caches the input faster" },
						],
						correctOptionId: "a",
						referenceAnswer:
							"Changing keys force full unmount/remount, resetting DOM focus and local component state.",
						requiredConcepts: ["random key causes remount"],
						conceptCriteria: [
							{ label: "Remounts & loses focus", signals: ["remount"] },
						],
					},
					followUpQuestions: [],
					maxPoints: 100,
				},
			],
		},
	},
];
