# EML Christmas Studio

A static, mobile-first Christmas and New Year creative studio from EML Tech Studio, promoted from the official studio website and App Suite.

## Run locally

```bash
python3 -m http.server 3000 --bind 0.0.0.0
```

Open `http://localhost:3000`.

## Current release

The studio includes a premium product homepage, five independent video templates, five card templates, three poster templates and a coming-soon festive asset shelf. Users can filter the catalogue by All festive, Christmas or New Year, personalize names and messages, add a local logo where supported, preview the result on canvas and export a video or PNG without an account.

Video export depends on the browser's MediaRecorder implementation. The UI reports the actual format instead of promising MP4 universally. User images remain local to the browser, and the app has no required backend or analytics dependency.

The public route is `https://apps.emltechstudio.space/christmas/`. Its page declares that canonical URL and uses `assets/christmas-studio-social-og.jpg` for Open Graph and Twitter previews. The same preview image is used in the December promotion on the official studio website.

## Template contract

Each template is represented in `templates.js` by a manifest and renderer function. A new template declares its metadata, editable fields, duration and `render(ctx, time, values, width, height)` function without changing the export engine. The controller owns catalogue filtering, personalization, preview timing and download/share fallbacks.
