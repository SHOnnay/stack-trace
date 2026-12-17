# STACK TRACE v1.0.0

First public release: https://stack-trace-story.vercel.app

 STACK TRACE is a scroll-driven story about learning to code when
the machine already can, with four companion pages: a roadmap, a bug hunt, a field guide
and a manifesto. It is a static site with no backend, no tracking and no third-party
requests.

## What is in it

- **The story** (`index.html`): the opening shot, a first program, the flood of
  generated code, false confidence, a 3:07 AM incident, the stack trace read as a map,
  the climb from a line to a whole system, a code review you can try, and the close.
- **Roadmap**: levels you can tick off. Progress stays in your browser.
- **Bug Hunt**: short diffs with one wrong line each. Pick the line and see why.
- **Field Guide**: rules for reading errors, prompting, reviewing and testing.
- **Manifesto**.

## Changes since the approved design (commit 97376e1)

No redesign and no new chapters. These are accuracy, credit and release changes.

### Technical accuracy

- **The trace now tells its parts apart.** The printed stack trace holds only the
  payments worker's own frames. The order service, checkout API and gateway appear as
  distributed-trace spans that share one trace ID. The payment provider is found in the
  logs by request ID. The map draws each kind differently and names them in the legend:
  in the stack trace, in the distributed trace, inferred from logs, docs and system
  knowledge, and broken here.
- **A payment timeout means "unknown".** It does not mean "failed" or "not charged". The
  incident, the story's explanation and the Bug Hunt fix now say to keep the order
  pending, retry with the same idempotency key, and reconcile with the provider before
  marking it paid or failed.
- **The Bug Hunt export streams.** The paginated export writes each page to a CSV writer
  instead of holding every row in memory. Its query names its columns. The wrong line is
  still the offset.
- **Field Guide wording.** Where the error message appears in a trace depends on the
  language (Python prints it last). "Recognition is easier than recall" replaces a claim
  about different kinds of memory. "Review quality drops as a diff grows" replaces an
  overstated claim about reviewers.

### Privacy and security

- Fonts are self-hosted, so the site makes no requests to other origins.
- Response headers on Vercel: a same-origin Content-Security-Policy, nosniff, referrer
  and permissions policies, frame denial and COOP.
- HTML escaping covers quotes and is applied to the bug titles and the skip link.

### Licensing

- Original code: MIT (`LICENSE`).
- Original writing, branding, visual and motion design, images and videos: CC BY-NC-ND 4.0
  (`LICENSE-CONTENT`). `LICENSING.md` explains which parts fall under which, including
  files that hold both.
- Third-party components keep their own licences.

### Release

- `CREDITS.md` and `THIRD_PARTY_NOTICES.md` (GSAP Standard "No Charge" licence; SIL OFL
  1.1 for Bricolage Grotesque and JetBrains Mono).
- A clean public build (`scripts/build-release.sh`), a styled 404 that works at any depth,
  link-preview metadata, a 1280×640 social card and an Apple touch icon.
- Vercel configuration, plus a GitHub Pages fallback workflow. See `docs/DEPLOY.md`.
- Showcase videos, rendered from the real site frame by frame
  (`scripts/showcase/render.mjs`): a teaser, a trailer and a full walkthrough at
  1920×1080, and vertical 1080×1920 cuts of the teaser and trailer. The sound is
  synthesised by the render script; no music or samples are used.

## Tests

- 43 unit tests (`npm test`), including one for each accuracy correction.
- 23 production checks against the built site with its headers (`npm run test:production`):
  all pages on desktop, phone and reduced motion, no console errors or CSP violations,
  no failed or third-party requests, fonts loaded, 404 at depth, shared progress,
  back/forward and hash, phone menu taps.
- 11 hero checks and 24 transition checks in Chromium (`npm run test:browser`).

Tested in Chromium (desktop, phone emulation, reduced motion). Safari was checked by eye
on macOS. Firefox was not tested.

## Known limits

- On GitHub Pages the site cannot send response headers, so it can be framed by other
  sites there. Vercel does not have this limit.
- The story is built for scrolling. With reduced motion on, the chapters still play in
  order, without overlaps, and the close fades instead of growing.
