# Deploying STACK TRACE

The site is static: HTML, CSS, JavaScript, fonts and icons. It has no runtime build step,
no backend and no database. `scripts/build-release.sh` copies only the files a visitor's
browser needs into a clean directory. Deploy that directory, never the project root.

## What goes public

`release/site/` (built from the source) holds 55 files, under 800 KB:

- the pages: `index.html`, `roadmap.html`, `bughunt.html`, `guide.html`, `manifesto.html`, `404.html`
- `css/`, `js/` (including `js/vendor/` GSAP), `fonts/` (woff2 files and their OFL licences)
- `favicon.svg`, `apple-touch-icon.png`, `og-image.png`
- `CREDITS.md`, `THIRD_PARTY_NOTICES.md`, `LICENSING.md`, `robots.txt`, and `sitemap.xml` (only when `SITE_URL` is set)

The build fails if a local path or any of these leaks into the output: `dev/`, `tests/`,
`scripts/`, `docs/`, `renders/`, `studies/`, `node_modules/` or `.git/`.

## Primary host: Vercel (Hobby, free)

The Hobby plan is free for personal, non-commercial use. Vercel pauses a Hobby project
that goes over the plan's usage limits; it does not bill for overage.

The live site is https://stack-trace-story.vercel.app.

`vercel.json` tells Vercel how to build: no framework, no install step, the build
command `bash scripts/build-release.sh`, and the output directory `release/site`. On
Vercel the build takes the production address from `VERCEL_PROJECT_PRODUCTION_URL`
for the link-preview tags and the sitemap.

- **From GitHub:** connect the Vercel project to this repository (Vercel dashboard >
  stack-trace-story > Settings > Git, which asks to grant the Vercel GitHub app access
  to the repository; or `vercel git connect` once access is granted). After that, a
  push to `main` deploys to production and other branches get preview URLs.
- **From the command line**, at the repository root:

  ```sh
  vercel deploy --prod
  ```

Check the live site after a deploy:

```sh
BASE=https://stack-trace-story.vercel.app/ npm run test:production
```

`vercel.json` sends these headers on every response:

- a Content-Security-Policy that allows only the site's own origin; the one inline script
  (the one-line boot script that adds the `js` class) is allowed by its SHA-256 hash
- `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`,
  `X-Frame-Options: DENY`, `Cross-Origin-Opener-Policy`
- a one-year immutable cache on `/fonts/`

Vercel serves `404.html` for unknown paths. `cleanUrls` is off, so every link keeps its
`.html` and the same links work on any static host.

**If you edit the inline boot script in any page,** its hash changes. Recompute it and
update `vercel.json`, or the page will run without its first script:

```sh
python3 -c "import re,hashlib,base64;s=re.search(r'<script>(.*?)</script>',open('index.html').read(),re.S).group(1);print(base64.b64encode(hashlib.sha256(s.encode()).digest()).decode())"
```

The production test fails on any CSP violation, so it catches a stale hash.

## Fallback host: GitHub Pages (free for public repositories)

GitHub Pages serves a project site from a sub-path, `https://<user>.github.io/<repo>/`.
All links in the site are relative, so they work there. The 404 page uses `<base>`,
which the build sets from `BASE_PATH`.

Pages cannot send response headers. A sub-path build therefore puts the same policy
in a `<meta http-equiv="Content-Security-Policy">` tag. Meta tags cannot carry
`frame-ancestors`, so on Pages the site can be framed by other sites. The other
header-only protections are also missing there.

To deploy:

1. In the repository, open Settings > Pages and set Source to "GitHub Actions".
2. Open Actions > "Deploy to GitHub Pages" > Run workflow
   (`.github/workflows/pages.yml`; it runs only when started by hand).

To build the same thing locally:

```sh
BASE_PATH=/stack-trace/ OUT=release/site-pages bash scripts/build-release.sh
```

## Render (not recommended here)

Render's free static sites work too, with headers set in the dashboard or in a
`render.yaml` blueprint. The free plan's bandwidth allowance is lower than the
other two, and nothing here needs what Render adds.

## Local checks before any deploy

```sh
npm test                                   # 43 unit tests
npm run build                              # writes release/site
# serve release/site with its headers on :8820, then:
npm run test:production                    # 23 checks: pages, phone, reduced motion, CSP, 404, storage, history
npm run test:browser                       # hero and transition checks (dev server on :8810)
```

## Privacy

The site loads nothing from other origins: no analytics, no trackers, no web fonts from a
CDN, no external AI calls. It sets no cookies, so it needs no cookie banner. It keeps one
`localStorage` key, `st-progress`: the roadmap boxes a visitor ticks. That value stays in
the visitor's browser and is never sent anywhere.
