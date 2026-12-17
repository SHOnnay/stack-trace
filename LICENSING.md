# Licensing

STACK TRACE uses two licences for its original work. Third-party material keeps its
own licence.

| What | Licence | File |
|---|---|---|
| Original source code | MIT | `LICENSE` |
| Original creative content | CC BY-NC-ND 4.0 | `LICENSE-CONTENT` |
| GSAP and ScrollTrigger (`js/vendor/`) | GSAP Standard "No Charge" License | `THIRD_PARTY_NOTICES.md` |
| Bricolage Grotesque, JetBrains Mono (`fonts/`) | SIL Open Font License 1.1 | `fonts/OFL-*.txt`, `THIRD_PARTY_NOTICES.md` |

Nothing here relicenses third-party material. GSAP is not open source and is not
covered by MIT. The fonts stay under the OFL.

## Source code: MIT

The MIT licence covers the program: what makes the site work, and the tools around it.

- the logic in the JavaScript modules: `js/story/`, `js/lib/`, `js/pages/`, `js/site.js`, `js/diff.js`
- the CSS as code: layout, tokens, animation and state rules in `css/`
- the HTML as markup: page structure, elements, attributes and scripts
- `scripts/`, `tests/`, `package.json`, `vercel.json` and `.github/workflows/`

You may reuse a technique, a function or a whole module under MIT, with the
copyright notice.

## Creative content: CC BY-NC-ND 4.0

CC BY-NC-ND 4.0 covers the work as a creative piece:

- **Writing:** the story copy, headlines and captions; the Manifesto, the Field Guide,
  the Roadmap levels and exercises, the Bug Hunt cases and their explanations; and the
  text of the 404 page.
- **Content inside code files:** the text, data and example code shown to visitors,
  including `js/data/bugs.js`, `js/data/roadmap.js`, the strings in `scripts/pages.py`
  and in the story modules, and the code samples the story displays.
- **Branding:** the name and wordmark treatment "STACK TRACE", the amber cursor
  as the story's protagonist, `favicon.svg`, `apple-touch-icon.png` and `og-image.png`.
- **Visual and motion design:** the art direction, the composition of each chapter,
  and the designed scenes. These include the Hero B+ opening shot and cursor portal,
  the transit map the trace becomes, the incident board and the climb. This covers
  the design as expressed, not the code techniques that draw it.
- **Showcase videos**, their end card, thumbnails and sound design, and the README
  images in `.github/readme/`.

You may share this content unchanged, with credit, for non-commercial purposes. You
may not publish modified versions of it, and you may not use it commercially, without
permission.

### Where code and content share a file

Many files hold both, such as an HTML page with its copy, a JavaScript module with its
lines of story text, or an SVG drawn as a brand mark. The rule is the same everywhere.
The code is MIT. The words, the data shown to visitors, the images and the designed
look are CC BY-NC-ND 4.0.

- **Allowed:** take the scroll-pinning logic of a chapter and use it in your own
  project under MIT.
- **Not allowed:** republish the chapter itself, with its text, design and story,
  in a modified or commercial form.

### Scope

The creative licence applies to the extent the author holds rights in that content.
STACK TRACE was developed with AI assistance (Claude, by Anthropic). No rights are
claimed beyond what the author holds.

## Credit

When you credit the work, use:

> STACK TRACE by Sakibul Huda Onnay, https://stack-trace-story.vercel.app, CC BY-NC-ND 4.0

See `CREDITS.md` for everyone and everything that went into it.
