# Third-Party Notices

STACK TRACE includes or uses the third-party components listed below. Original
project code and content are covered separately (see `CREDITS.md`). This file
covers third-party components only.

"Shipped" means the component is part of the files a visitor's browser
downloads in production.

## Summary

| Component | Version | Shipped | License |
|---|---|---|---|
| GSAP (core) | 3.15.1 | Yes, `js/vendor/gsap.min.js` | GSAP Standard "No Charge" License |
| ScrollTrigger (GSAP plugin) | 3.15.1 | Yes, `js/vendor/ScrollTrigger.min.js` | GSAP Standard "No Charge" License |
| Bricolage Grotesque (variable font) | Google Fonts woff2 subsets (latin, latin-ext) | Yes. Self-hosted in `fonts/` | SIL OFL 1.1 |
| JetBrains Mono (font) | Google Fonts woff2 subsets (latin, latin-ext) | Yes. Self-hosted in `fonts/` | SIL OFL 1.1 |
| Playwright | 1.66.0 (npx cache) | No, dev and render tool only | Apache-2.0 |
| Google Chrome | local install | No, driven by Playwright for renders | Google Chrome Terms of Service |
| FFmpeg | 9.1 (local build) | No, render tool only | LGPL-2.1-or-later; this build is configured `--enable-gpl` (GPL-2.0-or-later) |
| Node.js (test runner) | local install | No, dev tool only | MIT |

`package.json` declares no dependencies or devDependencies.

---

## GSAP and ScrollTrigger

- **Name:** GSAP (GreenSock Animation Platform) core and ScrollTrigger plugin
- **Version:** 3.15.1
- **Files:** `js/vendor/gsap.min.js`, `js/vendor/ScrollTrigger.min.js`
- **Source:** https://gsap.com (npm package `gsap`)
- **License:** GSAP Standard "No Charge" License, granted by Webflow, Inc.
- **License URL:** https://gsap.com/standard-license
- **Copyright:** Copyright 2026, GreenSock. All rights reserved.
- **Shipped in production:** Yes.

### Required notice

Keep the header comment at the top of both vendored files exactly as
distributed. Do not strip it during minification or bundling. The header in
each file reads (with the matching product name):

```
/*!
 * GSAP 3.15.1
 * https://gsap.com
 *
 * @license Copyright 2026, GreenSock. All rights reserved.
 * Subject to the terms at https://gsap.com/standard-license.
 * @author: Jack Doyle, jack@greensock.com
 */
```

### Summary of terms

This summary was read from https://gsap.com/standard-license on 2026-12-17
(page states: effective 30 April 2025, last modified 30 May 2025). It is not
legal advice. The license page is the binding text, and it is not reproduced
here.

- **No charge.** GSAP, including formerly paid plugins, may be used at no
  charge, including on commercial websites.
- **Grant.** Non-exclusive, worldwide right to use, reproduce, display and
  implement GSAP on any website, web application or digital interface.
- **Prohibited Uses** (need Webflow's prior written consent): using GSAP in
  tools that let users build visual animations without code, or in anything
  that "encourages, induces, or materially assists in creating a solution that
  competes with Webflow's visual animation building capabilities."
- **No reverse engineering** of GSAP to build competitive products.
- **Notices.** Proprietary notices and branding must not be removed or altered.
- **Ownership.** Webflow keeps all intellectual property. No ownership
  transfers.
- **Termination.** Webflow may terminate the license if its terms are broken.
  You must then stop using GSAP and destroy all copies.
- **Changes.** Webflow may revise the terms. Newer GSAP versions come under the
  revised terms. Versions released before a change may still be used under
  the earlier terms.

STACK TRACE is a story website. It is not a no-code or visual animation
builder, so it does not appear to fall under the Prohibited Uses.

---

## Bricolage Grotesque

- **Name:** Bricolage Grotesque (variable; axes `opsz`, `wdth`, `wght`)
- **Designer:** Mathieu Triay (per Google Fonts metadata)
- **Source:** https://github.com/ateliertriay/bricolage
  (Google Fonts: https://fonts.google.com/specimen/Bricolage+Grotesque)
- **License:** SIL Open Font License, Version 1.1
- **License URL:** https://openfontlicense.org
- **Copyright:** Copyright 2022 The Bricolage Grotesque Project Authors (https://github.com/ateliertriay/bricolage)
- **Reserved Font Name:** none declared
- **Shipped in production:** Yes. Self-hosted as woff2 under `fonts/`, with the
  licence file next to the font files.

## JetBrains Mono

- **Name:** JetBrains Mono (weights 400 and 600 used)
- **Designer:** JetBrains, Philipp Nurullin, Konstantin Bulenkov (per Google
  Fonts metadata)
- **Source:** https://github.com/JetBrains/JetBrainsMono
  (Google Fonts: https://fonts.google.com/specimen/JetBrains+Mono)
- **License:** SIL Open Font License, Version 1.1
- **License URL:** https://openfontlicense.org
- **Copyright:** Copyright 2020 The JetBrains Mono Project Authors (https://github.com/JetBrains/JetBrainsMono)
- **Reserved Font Name:** none declared
- **Shipped in production:** Yes. Self-hosted as woff2 under `fonts/`, with the
  licence file next to the font files.

### Required notice for self-hosted fonts

When the font files are redistributed from this site (self-hosted woff2):

1. Ship the copyright line and the OFL 1.1 text with the fonts. For example,
   put `fonts/OFL-BricolageGrotesque.txt` and `fonts/OFL-JetBrainsMono.txt` next
   to the woff2 files, each with its copyright line followed by the license
   text below. This file also carries both copyright lines and the full text.
2. Keep the copyright and license metadata inside the font files when
   subsetting or converting to woff2.
3. Converting to woff2 or subsetting makes a Modified Version under the OFL.
   Neither family declares a Reserved Font Name, so the family names may be
   kept.
4. Do not sell the fonts by themselves. Bundling them with the website is
   permitted.

---

## Development and render tools (not shipped)

These are not part of the website. They were run locally to test the site and
to produce renders. Nothing from them is redistributed with the site.

### Playwright

- **Version:** 1.66.0, loaded from the local npx cache by `scripts/pw.mjs`
- **Source:** https://github.com/microsoft/playwright
- **License:** Apache License 2.0, https://www.apache.org/licenses/LICENSE-2.0
- **Copyright:** Copyright (c) Microsoft Corporation
- **Shipped:** No.

### Google Chrome

- **Use:** browser launched by Playwright (`channel: 'chrome'`) for tests and
  captures.
- **Terms:** Google Chrome Terms of Service, https://www.google.com/chrome/terms/
- **Shipped:** No.

### FFmpeg

- **Version:** 9.1, local build (configured with `--enable-gpl` and
  `--enable-libx264`)
- **Source:** https://ffmpeg.org
- **License:** LGPL-2.1-or-later, or GPL-2.0-or-later for GPL-enabled builds
  such as this one. See https://ffmpeg.org/legal.html
- **Copyright:** Copyright (c) 2000-2026 the FFmpeg developers
- **Shipped:** No. Only its output (videos and contact sheets in `renders/`)
  is produced. Output files are not covered by FFmpeg's license.

### Node.js

- **Use:** built-in test runner (`node --test`) and script runtime.
- **Source:** https://nodejs.org
- **License:** MIT, https://github.com/nodejs/node/blob/main/LICENSE
- **Shipped:** No.

---

## SIL Open Font License 1.1 (full text)

This license applies to Bricolage Grotesque and JetBrains Mono.

Copyright 2022 The Bricolage Grotesque Project Authors (https://github.com/ateliertriay/bricolage)

Copyright 2020 The JetBrains Mono Project Authors (https://github.com/JetBrains/JetBrainsMono)

This Font Software is licensed under the SIL Open Font License, Version 1.1.
This license is copied below, and is also available with a FAQ at:
https://openfontlicense.org

```
-----------------------------------------------------------
SIL OPEN FONT LICENSE Version 1.1 - 26 February 2007
-----------------------------------------------------------

PREAMBLE
The goals of the Open Font License (OFL) are to stimulate worldwide
development of collaborative font projects, to support the font creation
efforts of academic and linguistic communities, and to provide a free and
open framework in which fonts may be shared and improved in partnership
with others.

The OFL allows the licensed fonts to be used, studied, modified and
redistributed freely as long as they are not sold by themselves. The
fonts, including any derivative works, can be bundled, embedded, 
redistributed and/or sold with any software provided that any reserved
names are not used by derivative works. The fonts and derivatives,
however, cannot be released under any other type of license. The
requirement for fonts to remain under this license does not apply
to any document created using the fonts or their derivatives.

DEFINITIONS
"Font Software" refers to the set of files released by the Copyright
Holder(s) under this license and clearly marked as such. This may
include source files, build scripts and documentation.

"Reserved Font Name" refers to any names specified as such after the
copyright statement(s).

"Original Version" refers to the collection of Font Software components as
distributed by the Copyright Holder(s).

"Modified Version" refers to any derivative made by adding to, deleting,
or substituting -- in part or in whole -- any of the components of the
Original Version, by changing formats or by porting the Font Software to a
new environment.

"Author" refers to any designer, engineer, programmer, technical
writer or other person who contributed to the Font Software.

PERMISSION & CONDITIONS
Permission is hereby granted, free of charge, to any person obtaining
a copy of the Font Software, to use, study, copy, merge, embed, modify,
redistribute, and sell modified and unmodified copies of the Font
Software, subject to the following conditions:

1) Neither the Font Software nor any of its individual components,
in Original or Modified Versions, may be sold by itself.

2) Original or Modified Versions of the Font Software may be bundled,
redistributed and/or sold with any software, provided that each copy
contains the above copyright notice and this license. These can be
included either as stand-alone text files, human-readable headers or
in the appropriate machine-readable metadata fields within text or
binary files as long as those fields can be easily viewed by the user.

3) No Modified Version of the Font Software may use the Reserved Font
Name(s) unless explicit written permission is granted by the corresponding
Copyright Holder. This restriction only applies to the primary font name as
presented to the users.

4) The name(s) of the Copyright Holder(s) or the Author(s) of the Font
Software shall not be used to promote, endorse or advertise any
Modified Version, except to acknowledge the contribution(s) of the
Copyright Holder(s) and the Author(s) or with their explicit written
permission.

5) The Font Software, modified or unmodified, in part or in whole,
must be distributed entirely under this license, and must not be
distributed under any other license. The requirement for fonts to
remain under this license does not apply to any document created
using the Font Software.

TERMINATION
This license becomes null and void if any of the above conditions are
not met.

DISCLAIMER
THE FONT SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND,
EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO ANY WARRANTIES OF
MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT
OF COPYRIGHT, PATENT, TRADEMARK, OR OTHER RIGHT. IN NO EVENT SHALL THE
COPYRIGHT HOLDER BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY,
INCLUDING ANY GENERAL, SPECIAL, INDIRECT, INCIDENTAL, OR CONSEQUENTIAL
DAMAGES, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING
FROM, OUT OF THE USE OR INABILITY TO USE THE FONT SOFTWARE OR FROM
OTHER DEALINGS IN THE FONT SOFTWARE.
```
