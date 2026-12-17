<p align="center">
  <a href="https://stack-trace-story.vercel.app"><img src=".github/readme/header.png" alt="STACK TRACE: learning to code when the machine already can. stack-trace-story.vercel.app" width="100%"></a>
</p>

<p align="center">
  <a href="https://stack-trace-story.vercel.app"><b>Open the story</b></a>
  &nbsp;·&nbsp; <a href="https://stack-trace-story.vercel.app/roadmap.html">Roadmap</a>
  &nbsp;·&nbsp; <a href="https://stack-trace-story.vercel.app/bughunt.html">Bug Hunt</a>
  &nbsp;·&nbsp; <a href="https://stack-trace-story.vercel.app/guide.html">Field Guide</a>
  &nbsp;·&nbsp; <a href="https://stack-trace-story.vercel.app/manifesto.html">Manifesto</a>
  &nbsp;·&nbsp; <a href="https://github.com/SHOnnay/stack-trace/releases/tag/v1.0.0">Trailer</a>
</p>

---

**STACK TRACE** is a scroll story about learning to code when the machine can already
write it. You follow one amber cursor from a first `print("hello, world")` to a 3:07 AM
outage. When the error finally comes, you read it line by line, and it turns out to be a
map of the whole system.

It answers one question for people starting out now: *why learn this, if the machine
types faster than you?* Because typing was never the job. Reading the error, finding
the boundary and drawing the system are the job, and the story then gives you a place
to practise each one.

## The story

<img src=".github/readme/hero-portal.gif" alt="Hero B+: the amber poster opens through the cursor into a corridor of code" width="100%">

**Hero B+ and the cursor portal.** The site opens on an amber poster. The cursor at
the end of "trace" becomes a window, you fall through it into a corridor of code, and
the glyphs rebuild into your first line. The cursor you just passed through is the same
one that carries you through every chapter after it.

<img src=".github/readme/incident.gif" alt="3:07 AM: checkouts failing across a strip of services" width="100%">

**The incident.** Generated code ships fast, until a checkout outage at 3:07 AM. The
fix the machine suggests makes the crash go away and leaves the payments wrong.

<img src=".github/readme/trace-to-map.gif" alt="The stack trace becomes a transit map of the system" width="100%">

**From trace to transit map.** The stack trace unrolls into a route through the
system. Each kind of evidence is drawn differently:

- the payments worker's own frames are a solid line, because they are in the stack trace
- the services upstream are dotted, because they come from distributed-trace spans that share one trace ID
- the provider and the database are dashed, because they are inferred from logs, docs and knowledge of the system
- the place where it broke is marked in red

The legend says which is which, because confusing those four is how real debugging
goes wrong.

After the map, the camera climbs from a character to a line, a function, a module, a
service, a system and a region. You review one last AI-written change yourself, and
the close hands the cursor back to you.

## Practise it

<table>
<tr>
<td width="33%"><a href="https://stack-trace-story.vercel.app/roadmap.html"><img src=".github/readme/page-roadmap.jpg" alt="Roadmap"></a></td>
<td width="33%"><a href="https://stack-trace-story.vercel.app/bughunt.html"><img src=".github/readme/page-bughunt.jpg" alt="Bug Hunt"></a></td>
<td width="33%"><a href="https://stack-trace-story.vercel.app/guide.html"><img src=".github/readme/page-guide.jpg" alt="Field Guide"></a></td>
</tr>
<tr>
<td valign="top"><b>Roadmap</b><br>Eight levels from your first line to architecture, with real exercises. Tick them off; progress stays in your browser.</td>
<td valign="top"><b>Bug Hunt</b><br>AI-written changes waiting for review. Each has one line that would break production. Find it, then read why.</td>
<td valign="top"><b>Field Guide</b><br>Short rules for reading errors, prompting, reviewing and testing when a machine writes much of the code.</td>
</tr>
</table>

<table>
<tr>
<td width="50%"><img src=".github/readme/story-trace-map.jpg" alt="The error was a map"></td>
<td width="50%"><img src=".github/readme/story-climb.jpg" alt="The climb from function to system"></td>
</tr>
</table>

## How it is built

Plain HTML, CSS and JavaScript modules. There is no framework, no backend, no build
step at runtime and no tracking.

- **Chapters are pure functions of scroll.** Each module in `js/story/` exposes
  `progress(p)` for `p` from 0 to 1 and draws its state from that alone. You can jump to
  any frame (`?at=trace:0.6`), and the browser tests compare pixels after a fast fling.
- **One cursor, handed between chapters.** `js/story/main.js` blends the active and
  next chapters' cursor positions, so the protagonist travels between them without
  jumping.
- **GSAP ScrollTrigger** pins the sections. Canvas draws the transit map, and the
  incident strip is measured from the live DOM so the hand-off to the map lines up
  to the pixel.
- **Reduced motion** keeps the same story with sequential stages and no overlaps.
- **Secondary pages** are generated by `scripts/pages.py`. The Roadmap levels and Bug
  Hunt cases live in `js/data/`.
- **Privacy:** fonts are self-hosted and no request leaves the site's origin. The only
  stored value is the Roadmap progress in `localStorage`.
- **Production:** `scripts/build-release.sh` copies only what a browser needs into
  `release/site` (55 files, under 800 KB). `vercel.json` adds a strict
  Content-Security-Policy and other security headers.

## Run it

```sh
python3 -m http.server 8810         # then open http://localhost:8810
npm test                            # 43 unit tests (Node's built-in runner)
npm run test:browser                # hero and transition checks in Chrome (needs Playwright)
npm run build                       # writes release/site
npm run test:production             # 23 checks against a served build (BASE=<url> for a live site)
```

Deployment, the GitHub Pages fallback and the header policy are covered in
[`docs/DEPLOY.md`](docs/DEPLOY.md).

## Showcase

The teaser, trailer and walkthrough are rendered frame by frame from the real site
(`scripts/showcase/`), with sound synthesised in the same script and no music. The
trailer and its vertical cut are attached to the
[v1.0.0 release](https://github.com/SHOnnay/stack-trace/releases/tag/v1.0.0).

## Credits and licence

Created by **Sakibul Huda Onnay**. Developed with assistance from Claude (Anthropic).

- **Code** is under the [MIT License](LICENSE).
- **Writing, branding, visual and motion design, images and videos** are under
  [CC BY-NC-ND 4.0](LICENSE-CONTENT).
- **Where a file mixes the two,** the code is MIT and the content shown to visitors is
  CC BY-NC-ND. [`LICENSING.md`](LICENSING.md) draws the line.
- **Third-party:** GSAP and ScrollTrigger are under the GSAP Standard "No Charge"
  License. Bricolage Grotesque and JetBrains Mono are under the SIL Open Font
  License 1.1. They keep their own licences; see
  [`THIRD_PARTY_NOTICES.md`](THIRD_PARTY_NOTICES.md) and [`CREDITS.md`](CREDITS.md).
