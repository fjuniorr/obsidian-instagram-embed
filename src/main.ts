import { Plugin, MarkdownPostProcessorContext } from "obsidian";

/**
 * Regex to match Instagram post/reel URLs and extract the shortcode.
 *
 * Supported URL formats:
 *   https://www.instagram.com/p/CxOWiQNP2MO/
 *   https://instagram.com/p/CxOWiQNP2MO
 *   https://www.instagram.com/reel/CxOWiQNP2MO/
 *   https://www.instagram.com/p/CxOWiQNP2MO/?utm_source=...
 */
const INSTAGRAM_URL_RE =
	/^https?:\/\/(?:www\.)?instagram\.com\/(?:p|reel)\/([A-Za-z0-9_-]+)\/?(?:\?.*)?$/;

export default class InstagramEmbedPlugin extends Plugin {
	async onload() {
		// Register a markdown post-processor that transforms external image
		// nodes whose src is an Instagram URL into rich embeds.
		this.registerMarkdownPostProcessor(this.postProcessor.bind(this));
	}

	/**
	 * Walks the rendered HTML looking for <img> elements that Obsidian
	 * created from `![](https://instagram.com/p/...)` syntax.
	 * When found, replaces the <img> with an Instagram embed blockquote
	 * identical to Hugo's instagram shortcode output, then loads the
	 * official Instagram embed.js to hydrate it.
	 */
	private postProcessor(
		el: HTMLElement,
		_ctx: MarkdownPostProcessorContext
	): void {
		const images = el.querySelectorAll("img");

		for (const img of Array.from(images)) {
			const src = img.getAttribute("src") ?? "";
			const match = src.match(INSTAGRAM_URL_RE);
			if (!match) continue;

			const postId = match[1];
			const permalink = `https://www.instagram.com/p/${postId}/`;

			// Build the container that replaces the <img>
			const wrapper = createDiv({ cls: "instagram-embed-container" });

			// Create the blockquote exactly as Instagram's oEmbed / Hugo outputs
			const blockquote = wrapper.createEl("blockquote", {
				cls: "instagram-media",
				attr: {
					"data-instgrm-captioned": "",
					"data-instgrm-permalink": permalink,
					"data-instgrm-version": "14",
				},
			});

			blockquote.setCssStyles({
				background: "#fff",
				border: "0",
				borderRadius: "3px",
				boxShadow:
					"0 0 1px 0 rgba(0,0,0,0.5), 0 1px 10px 0 rgba(0,0,0,0.15)",
				margin: "1px",
				maxWidth: "540px",
				minWidth: "326px",
				padding: "0",
				width: "calc(100% - 2px)",
			});

			// Placeholder content inside the blockquote
			const innerDiv = blockquote.createDiv();
			innerDiv.style.padding = "16px";

			const link = innerDiv.createEl("a", {
				href: permalink,
				attr: { target: "_blank", rel: "noopener noreferrer" },
			});
			link.setCssStyles({
				background: "#ffffff",
				lineHeight: "0",
				padding: "0",
				textAlign: "center",
				textDecoration: "none",
				width: "100%",
				display: "block",
			});

			// Profile placeholder row
			const profileRow = link.createDiv();
			profileRow.setCssStyles({
				display: "flex",
				flexDirection: "row",
				alignItems: "center",
			});

			const avatar = profileRow.createDiv();
			avatar.setCssStyles({
				backgroundColor: "#f4f4f4",
				borderRadius: "50%",
				height: "40px",
				width: "40px",
				marginRight: "14px",
			});

			const nameCol = profileRow.createDiv();
			nameCol.setCssStyles({
				display: "flex",
				flexDirection: "column",
				flexGrow: "1",
				justifyContent: "center",
			});

			const nameLine1 = nameCol.createDiv();
			nameLine1.setCssStyles({
				backgroundColor: "#f4f4f4",
				borderRadius: "4px",
				height: "14px",
				marginBottom: "6px",
				width: "100px",
			});

			const nameLine2 = nameCol.createDiv();
			nameLine2.setCssStyles({
				backgroundColor: "#f4f4f4",
				borderRadius: "4px",
				height: "14px",
				width: "60px",
			});

			// Spacer
			const spacer = link.createDiv();
			spacer.style.padding = "19% 0";

			// "View this post on Instagram" CTA
			const ctaContainer = link.createDiv();
			ctaContainer.style.paddingTop = "8px";

			const ctaText = ctaContainer.createDiv();
			ctaText.setText("View this post on Instagram");
			ctaText.setCssStyles({
				color: "#3897f0",
				fontFamily: "Arial, sans-serif",
				fontSize: "14px",
				fontStyle: "normal",
				fontWeight: "550",
				lineHeight: "18px",
			});

			// Bottom spacer
			const bottomSpacer = link.createDiv();
			bottomSpacer.style.padding = "12.5% 0";

			// Replace the <img> (or its wrapping <span>/<p>) with our embed
			const parent = img.parentElement;
			if (parent && parent !== el) {
				parent.replaceWith(wrapper);
			} else {
				img.replaceWith(wrapper);
			}

			// Load Instagram embed.js to hydrate the blockquote into a
			// full interactive embed. If the script is already present on
			// the page (from a previous embed), just re-process.
			this.loadInstagramEmbed(wrapper);
		}
	}

	/**
	 * Loads the Instagram embed.js script if it hasn't been loaded yet,
	 * then calls `instgrm.Embeds.process()` to hydrate any blockquotes.
	 */
	private loadInstagramEmbed(container: HTMLElement): void {
		const win = window as any;

		if (win.instgrm?.Embeds?.process) {
			// Script already loaded – just process new embeds
			win.instgrm.Embeds.process();
			return;
		}

		// Check if we're already loading the script
		if (document.querySelector('script[src*="instagram.com/embed.js"]')) {
			// Script tag exists but hasn't finished loading; poll until ready
			const interval = setInterval(() => {
				if (win.instgrm?.Embeds?.process) {
					clearInterval(interval);
					win.instgrm.Embeds.process();
				}
			}, 200);
			// Safety: stop polling after 15 s
			setTimeout(() => clearInterval(interval), 15000);
			return;
		}

		// First time: inject the script
		const script = document.createElement("script");
		script.async = true;
		script.src = "https://www.instagram.com/embed.js";
		script.onload = () => {
			if (win.instgrm?.Embeds?.process) {
				win.instgrm.Embeds.process();
			}
		};
		document.head.appendChild(script);
	}

	onunload() {
		// Clean up the injected Instagram script on plugin unload
		const script = document.querySelector(
			'script[src*="instagram.com/embed.js"]'
		);
		if (script) script.remove();
	}
}
