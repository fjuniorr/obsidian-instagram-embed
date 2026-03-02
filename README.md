# Obsidian Instagram Embed

Embed Instagram posts in your Obsidian notes using the same external-image Markdown syntax that Obsidian uses for YouTube and Twitter embeds.

## Usage

In any note, write:

```md
![](https://www.instagram.com/p/CxOWiQNP2MO/)
```

The plugin will automatically replace the image placeholder with a rich Instagram embed, powered by Instagram's official `embed.js`.

### Supported URL formats

| Format | Example |
|---|---|
| Post | `![](https://www.instagram.com/p/CxOWiQNP2MO/)` |
| Reel | `![](https://www.instagram.com/reel/CxOWiQNP2MO/)` |
| Without www | `![](https://instagram.com/p/CxOWiQNP2MO/)` |
| With query params | `![](https://www.instagram.com/p/CxOWiQNP2MO/?utm_source=ig_web_copy_link)` |

You can also add alt text which will be ignored by the embed:

```md
![My vacation photo](https://www.instagram.com/p/CxOWiQNP2MO/)
```

## How it works

The plugin registers a Markdown post-processor that:

1. Finds `<img>` elements whose `src` matches an Instagram post/reel URL
2. Replaces them with a direct iframe pointing to Instagram's `/embed/captioned/` endpoint
3. Auto-resizes the iframe to fit the content

## Installation

### Manual

1. Download `main.js` and `manifest.json` from the latest release
2. Create a folder `instagram-embed` in your vault's `.obsidian/plugins/` directory
3. Copy both files into that folder
4. Enable the plugin in Obsidian Settings → Community plugins

### Build from source

```bash
npm install
npm run build
```

Then copy `main.js` and `manifest.json` to your vault's `.obsidian/plugins/instagram-embed/` directory.

## Development

```bash
npm install
npm run dev   # builds with sourcemaps
```

## License

MIT
