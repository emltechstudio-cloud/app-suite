# EML App Suite

This repository contains the App Suite homepage and seven app source folders at the repository root. The homepage lists the seven bundled apps plus a MyShub card linking to its existing live app and install page. There is no extra `/apps/` directory.

## Repository layout

```text
index.html
CNAME
assets/
searchwithsem/
audiolite/
calcpro/
codeqr/
quotes/
youniversity/
christmas/
```

| Bundled app | Folder | Source |
| --- | --- | --- |
| Search with SEM | `searchwithsem/` | [searchwithsem](https://github.com/emltechstudio-cloud/searchwithsem) |
| Audiolite | `audiolite/` | [Audiolite](https://github.com/emltechstudio-cloud/Audiolite) |
| CalcPro | `calcpro/` | [Caculator](https://github.com/emltechstudio-cloud/Caculator) |
| CodeQR | `codeqr/` | [codeqr](https://github.com/emltechstudio-cloud/codeqr) |
| Quotes | `quotes/` | [quotes](https://github.com/emltechstudio-cloud/quotes) |
| EML Youniversity | `youniversity/` | [`officialwebsite.com/youniversity`](https://github.com/emltechstudio-cloud/officialwebsite.com/tree/main/youniversity) |
| EML Christmas Studio | `christmas/` | [Christmas Studio](https://github.com/emltechstudio-cloud/app-suite/tree/main/christmas) |

## Copy and change policy

The six app folders were copied from their existing repositories without rewriting their app code. `youniversity/install.html` is the only new app-specific page; the copied Youniversity source did not have a dedicated install page. The suite's root homepage is a separate catalogue page; it retains the existing catalogue API lookup and analytics calls, with static app-card content if the API is unavailable.

**EML Christmas Studio** is a first-party seasonal app in `christmas/`. Its public entry is a curated 12-design gallery; each choice opens a separate, installable-style editor for local personalization, preview and export. Its distinct artwork, service-worker cache and install flow are documented in [`christmas/README.md`](christmas/README.md).

**MyShub** remains listed in the App Suite but its source folder is not copied into this repository. The card opens the existing app at [myshub.site](https://myshub.site) and links to its existing install page at [myshub.site/install.html](https://myshub.site/install.html). Its original repository and live app are untouched.

**My Shop** (`myshop`) is not included here and remains untouched as a separate project.

## Youniversity and the main site

The existing Youniversity app files are copied into `youniversity/`, with the new install page at `youniversity/install.html`. The original Youniversity folder on `officialwebsite.com` remains in place because the main site was not changed. This is a copy, not a move, so it does not reduce the original repository's size.

## Domain and deployment

The root `CNAME` contains `apps.emltechstudio.space`. GitHub Pages is enabled from the `main` branch and the custom domain is live at [apps.emltechstudio.space](https://apps.emltechstudio.space/). The root `CNAME` preserves the custom-domain mapping.

All original app repositories and the existing main website remain untouched. The official website links to this canonical App Suite domain, features EML Christmas Studio in its December promotion, and links directly to the canonical `/christmas/` route. The legacy `/app-suite.html` route remains as a compatibility bridge.

## Local preview

From the repository root, run:

```bash
python3 -m http.server 8000
```

Then open `http://localhost:8000`.
