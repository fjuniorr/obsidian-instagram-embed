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
	/^https?:\/\/(?:www\.)?instagram\.com\/(p|reel)\/([A-Za-z0-9_-]+)\/?(?:\?.*)?$/;

export default class InstagramEmbedPlugin extends Plugin {
	async onload() {
		this.registerMarkdownPostProcessor(this.postProcessor.bind(this));
	}

	/**
	 * Walks the rendered HTML looking for <img> elements that Obsidian
	 * created from `![](https://instagram.com/p/...)` syntax.
	 * When found, replaces the <img> with an Instagram embed iframe.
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

			const type = match[1]; // "p" or "reel"
			const postId = match[2];
			const embedUrl = `https://www.instagram.com/${type}/${postId}/embed/captioned/`;

			// Build the container
			const wrapper = createDiv({ cls: "instagram-embed-container" });
			wrapper.setCssStyles({
				display: "flex",
				justifyContent: "center",
				margin: "16px 0",
			});

			const iframe = wrapper.createEl("iframe", {
				attr: {
					src: embedUrl,
					allowtransparency: "true",
					frameborder: "0",
					scrolling: "no",
					allowfullscreen: "true",
				},
			});

			iframe.setCssStyles({
				border: "1px solid #dbdbdb",
				borderRadius: "3px",
				boxShadow: "none",
				width: "540px",
				maxWidth: "100%",
				minHeight: "500px",
				background: "#fff",
			});

			// Auto-resize the iframe once content loads
			iframe.addEventListener("load", () => {
				// Listen for postMessage from Instagram's embed to get the real height
				const resizeHandler = (event: MessageEvent) => {
					if (!event.origin.includes("instagram.com")) return;
					try {
						const data = typeof event.data === "string" ? JSON.parse(event.data) : event.data;
						if (data.type === "MEASURE" && data.details?.height) {
							iframe.style.height = data.details.height + "px";
						}
					} catch {
						// Ignore non-JSON messages
					}
				};
				window.addEventListener("message", resizeHandler);

				// Also try a simple fallback resize after a delay
				setTimeout(() => {
					try {
						const body = iframe.contentDocument?.body;
						if (body) {
							iframe.style.height = body.scrollHeight + "px";
						}
					} catch {
						// Cross-origin, ignore
					}
				}, 1500);
			});

			// Replace the <img> (or its wrapping <span>/<p>) with our embed
			const parent = img.parentElement;
			if (parent && parent !== el) {
				parent.replaceWith(wrapper);
			} else {
				img.replaceWith(wrapper);
			}
		}
	}
}
