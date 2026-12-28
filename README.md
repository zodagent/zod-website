<div align="center">

# zod-website

**The source of [zodagent.com](https://www.zodagent.com): the landing page, the product pages, the docs, the download page and the changelog for Zod.**<br>
A fast, static site: plain HTML partials, Tailwind and Alpine, built with Vite, and published to GitHub Pages on every push to `main`.

[![zodagent.com](docs/badges/site.svg)](https://www.zodagent.com)
[![Vite + Tailwind](docs/badges/stack.svg)](#stack)
&nbsp;Part of the [zodagent](https://github.com/zodagent) family.

### [**Visit the site**](https://www.zodagent.com) &nbsp;·&nbsp; [Docs](https://www.zodagent.com/resources/docs) &nbsp;·&nbsp; [Download](https://www.zodagent.com/resources/download) &nbsp;·&nbsp; [Try the app](https://zodagent.github.io/zod-pwa/)

<a href="https://www.zodagent.com"><img src="docs/images/site-home.webp" alt="The Zod home page: 'Make it yours.', three headline numbers, and a screenshot of the app on a blue camper van wallpaper" width="860"></a>

</div>

Zod is a local-first AI agent workspace: a web app, a Chrome extension and a small daemon, all open source. This repository is the website that explains it and hands out the downloads. It has about **60 pages** and no application code: every page is HTML, assembled from shared partials at build time, so the whole site is readable, fast and cheap to host.

## The site

<table>
<tr>
<td width="50%"><a href="https://www.zodagent.com/product/features"><img src="docs/images/site-features.webp" alt="The Features page"></a><br><b>Features.</b> Every feature, with real screens of the app on different wallpapers and themes.</td>
<td width="50%"><a href="https://www.zodagent.com/product/extension"><img src="docs/images/site-extension.webp" alt="The Chrome extension page"></a><br><b>Chrome extension.</b> The chat panel, the Zod tab on every page, and an agent that uses your logged-in Chrome.</td>
</tr>
<tr>
<td><a href="https://www.zodagent.com/resources/docs"><img src="docs/images/site-docs.webp" alt="The documentation index"></a><br><b>Docs.</b> Getting started, model and provider, chat, agents, routines, tools and approvals, connectors, the extension, the daemon, backup, shortcuts, troubleshooting.</td>
<td><a href="https://www.zodagent.com/resources/download"><img src="docs/images/site-download.webp" alt="The download page: the app, the Chrome extension and the daemon"></a><br><b>Download.</b> The three parts, each in its own public repository, with the latest daemon version and one-line installers.</td>
</tr>
<tr>
<td><a href="https://www.zodagent.com/product/web"><img src="docs/images/site-web.webp" alt="The page about Zod in the browser"></a><br><b>Zod in your browser.</b> The static web app: no server and no account.</td>
<td><a href="https://www.zodagent.com/resources/changelog"><img src="docs/images/site-changelog.webp" alt="The changelog"></a><br><b>Changelog.</b> Releases of the app, the daemon and the extension.</td>
</tr>
</table>

Dark theme, too: the site follows your system, or the *System / Light / Dark* switch in the footer.

<p align="center"><img src="docs/images/site-home-dark.webp" alt="The Zod home page in the dark theme" width="860"></p>

### What is on it

| Section | Pages |
|---|---|
| **Home** | `/` |
| **Product** | `/product` (the workspace), `/product/features`, `/product/extension`, `/product/daemon` (including self-hosting), `/product/systems` (including Zod System 3 in depth), `/product/enterprise` |
| **Docs** | `/resources/docs` and 13 guides: getting started, model, chat, agents, routines, search, tools, connectors, extension, daemon, vaults, shortcuts, troubleshooting |
| **Resources** | download, changelog, blog, learn (docs, exercises and use cases), marketplace, prompts, research, community, help, status and roadmap |
| **Company** | brand, students, careers, investors (the pitch, one slide per page) |
| **Legal** | terms of service, privacy, cookie policy, data use, acceptable use, security, DMCA, disclaimer, imprint |
| **Machine-readable** | `sitemap.xml`, `robots.txt`, `llms.txt`, a web manifest, an Open Graph image |

## Stack

- **Vite** static build, with a small plugin that expands HTML partials written as `<!-- @import "./src/partials/head.html" -->`.
- **Tailwind v4** and **daisyUI v5** tokens, so the site matches the apps.
- **Lucide** icons and **Alpine.js**, for the few interactive bits.
- **No SPA router.** Every page is pre-rendered to a static HTML file, so it works without JavaScript and search engines read it as it is.
- Hosted on **GitHub Pages** at `www.zodagent.com`.

## Run it

You need Node 20.

```bash
npm ci
npm run dev        # Vite's dev server, with live reload
npm run build      # the production build into dist/
npm run serve      # serves dist/ on http://127.0.0.1:4173 the way the live host does
```

`npm run build` writes the sitemap from the pages in `src/pages`, runs Vite, and copies `dist/src/pages/*` to `dist/`, so a route like `/product/web` serves `product/web.html`. `npm run serve` maps `/product` and `/product/` to `product/index.html` and `/product/features` to `features.html`, the way the live host does (`vite preview` does not, so `/product` gave a 404 locally).

## How a page is made

A page is a thin file in `src/pages` that stitches together shared partials and one component:

```html
<!doctype html>
<html lang="en">
    <head>
        <!-- @import "./src/partials/head.html" -->
        <title>Chrome extension | Zod</title>
    </head>
    <body>
        <!-- @import "./src/partials/header.html" -->
        <!-- @import "./src/components/product/extension.html" -->
        <!-- @import "./src/partials/footer.html" -->
    </body>
</html>
```

**To add a page:**

1. Add `src/pages/<section>/<name>.html` like the one above, and its content in `src/components/<section>/<name>.html`.
2. Add it to the `pages` list in `vite.config.js` (Vite builds only the pages listed there), and its title and description to `src/seo.json`.
3. Link it from the header, the footer or a docs index. The sitemap picks it up by itself (redirects, the investor pitch and careers are left out on purpose).
4. `npm run build && npm run serve`, and click through.

Marketing pages use `src/partials/header.html`; docs pages use `src/partials/resource-header.html`.

## The prompts page

`/resources/prompts` holds copyable prompts: setting Zod up with an agent, using your browser, and building a website. Edit them in one plain file, `src/prompts.json`; `npm run build` (or `npm run prompts`) writes `src/components/resources/prompts.html` from it, with a Copy button on each.

## The marketplace

The Marketplace page reads `/marketplace/connectors.json` and `routines.json`, which are copies kept in `src/assets/marketplace/`, so it does not depend on another repository being public. Refresh them from a checkout of the marketplace with `npm run marketplace` (it expects `../zod-marketplace`, or pass a path), then commit.

## Old addresses

Pages that were merged still answer at their old address and send the visitor on, with a plain `<meta http-equiv="refresh">` page kept in `src/assets/` (for example `/product/web`, `/product/system-3`, `/resources/forum`, `/resources/future`, `/resources/workshops`, `/resources/usecases`). They are left out of the sitemap.

## Layout

```
src/
  pages/                  -- one thin HTML file per route (68 pages)
  components/             -- the content of each page, as HTML partials
    product/  resources/  resources/docs/  company/  legal/
  partials/               -- shared: head, header, footer, resource-header
  css/input.css           -- Tailwind v4 and the custom styles
  app.js                  -- main script: Alpine.js, Lucide icons, provider names
  logoMorph.js, favicon.js, pageNav.js
  seo.json                -- title and description for each route
  prompts.json            -- the copyable prompts
  assets/                 -- fonts, images, logos, llms.txt, manifest
scripts/
  sitemap.mjs             -- writes the sitemap from src/pages
  prompts.mjs             -- writes the prompts page from src/prompts.json
  sync-marketplace.mjs    -- copies the marketplace lists into src/assets/marketplace
  preview.mjs             -- serves dist/ like the live host
docs/                     -- the pictures in this README
.github/workflows/deploy.yml  -- build and publish to GitHub Pages on every push to main
```

## Deploy

Pushing to `main` runs [`deploy.yml`](.github/workflows/deploy.yml): it installs with `npm ci`, runs `npm run build`, writes `CNAME` (`www.zodagent.com`) and `.nojekyll`, and publishes `dist/` to GitHub Pages. Nothing else is needed. Run `workflow_dispatch` to redeploy without a commit.

## Screenshots of the app

The full-width screens (`src/assets/images/screens/v3/*.webp`, shown on `/product/features` under "The whole app") are real 1920x1080 captures of the app, each on a different wallpaper and colour theme, with the sidebar open. The originals are kept outside the repository in `~/Pictures/zod-screenshots/` (`<name>.png`, plus the untouched `raw-<name>.jpg`). Retake one by driving the app on a throwaway port, waiting until two frames 2.5 s apart are identical (a screen caught mid-animation looks like a fade), and cropping the browser frame off.

The screenshots in `src/assets/images/screens` and the slideshows in `src/assets/images/slides` are real captures of the app. The pictures in this README (`docs/images`) are captures of this site, built locally.

## Conventions

- Internal links must target allowed routes (`/product*`, `/resources/docs*`, `/company/*`, `/legal/*`, etc.). Check every link before committing.
- `/company/investors` is the pitch, one slide per page (`src/components/company/investors/`): cover, problem, solution, market, competition, product, advantages, features, traction, business model, forecast, raise, use of funds, team, advisors, thank you. Figures only the founders know (raised to date, the round, usage) are "shared on request" until they are filled in; the use-of-funds split and the plans on the business-model page are the plan, edit them as it changes.
- **Copy reflects the product, so check a claim against the live app and the three repositories before changing it** (what is open source, whether an account is needed, what is available, what is "coming soon"). Today the site says: local-first, any OpenAI-compatible model, no account and no sign-in for the web app, the app, the daemon and the extension each in their own public repository. Self-hosting and the CLI are marked "coming soon".
- `app-details.md` (at the repository root) is the internal description of the product, written from the app's own repository. It is not site copy and must not be quoted or linked from a page. When it and the app disagree, the app is right: fix the file.
- The hero's decision-model figures (cost per decision, speed, accuracy) are Vals AI's, with their catches, linked from the page. Keep the wording close to the source.

## Contribute

Typos, broken links, unclear sentences and accessibility fixes are welcome: open an issue or a pull request. For anything about what Zod does, the three product repositories are the source of truth: [zod-pwa](https://github.com/zodagent/zod-pwa), [zod-daemon](https://github.com/zodagent/zod-daemon), [zod-browser-extension](https://github.com/zodagent/zod-browser-extension).

## License

This repository has no license file yet, so by default all rights in the site's text and images are reserved. Ask before reusing the copy or the screenshots. The open source parts of Zod carry their own licenses in their own repositories.
