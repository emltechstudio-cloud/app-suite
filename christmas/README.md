# EML Christmas Studio

A static, mobile-first Christmas and New Year greeting app from EML Tech Studio.

## Run locally

```bash
python3 -m http.server 3000 --bind 0.0.0.0
```

Open `http://localhost:3000`.

## Product flow

The gallery at `index.html` is the discoverable, shareable entry point. It presents 24 distinct designs: eight animated vertical greetings, eleven cards and five portrait posters. Visitors can filter by format or occasion; category totals are derived from the catalogue, and campaign links can open the Christmas or New Year subset directly. Gallery thumbnails use each design's actual renderer instead of repeating the same background/title treatment.

Choosing a design opens `create.html?template=<id>`, a dedicated, installable-app-style editor. It has a live local preview and two simple steps: personalize a recipient and sender name, a message, and an optional local logo, then review, download or share the result. Uploaded logo images are fitted without cropping and shown on a light badge across every design category. PNG and video export wait for the chosen background artwork to load rather than silently capturing the temporary fallback. The native share sheet can pass the saved local file, a personal greeting caption and the Studio link to compatible apps; the YouTube upload shortcut opens its upload page and copies the caption. Video exports are adjustable from 8 to 60 seconds (15 seconds by default), as MP4 or WebM clips where supported. They are rendered on-device from the visible finished preview canvas, with visible progress and a timed stop safeguard for mobile browsers that throttle animation frames. Android uses a conservative portrait capture size and VP8-first codec selection to avoid Chromium's documented large-canvas capture failure; the editor checks the resulting media duration and blocks clearly truncated files. Videos are silent so users can add music in their social app. Cards and posters export as 4:5 PNGs. Nothing is uploaded and no account is required. If video recording is unavailable, the editor offers a PNG preview fallback.

Four compressed, text-free seasonal scenes in `assets/` are complemented by hand-drawn Canvas compositions: a snow globe, botanical branches, wreath, winter window, ribbon, sunrise, skyline, fireworks and more. Greetings remain editable and use distinct layouts, not merely the same scene with a different title. The EML signature is retained in exports.

## PWA and deployment

The app has no required backend or analytics dependency. `sw.js` caches the gallery, dedicated editor, artwork and styles in `eml-christmas-studio-v10`; the manifest starts the PWA at the gallery. The install page is `install.html`.

The public gallery route is `https://apps.emltechstudio.space/christmas/`. It declares that canonical URL and uses `assets/christmas-studio-social-og.jpg` for Open Graph and Twitter previews. The official site campaign links to the gallery and directly to the card filters.

## Template contract

Each entry in `templates.js` declares its id, name, format category, description, occasion, art background, format/duration, suggested message and `render(ctx, time, values, width, height)` function. Add a new design by adding a manifest entry and renderer; the editor handles dimensions, live preview and export.
