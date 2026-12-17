#!/usr/bin/env bash
# Builds the public website into a clean directory: only the files a visitor's browser needs.
#   scripts/build-release.sh                         -> release/site            (Vercel, served at the domain root)
#   SITE_URL=https://example.vercel.app scripts/build-release.sh
#                                                    -> also writes og:url/og:image/canonical, robots.txt sitemap line, sitemap.xml
#   BASE_PATH=/stack-trace/ OUT=release/site-pages scripts/build-release.sh
#                                                    -> a GitHub Pages build served from a repository sub-path
# Nothing here is a runtime build step: the source pages are copied as they are.
set -euo pipefail
cd "$(dirname "$0")/.."
OUT="${OUT:-release/site}"
# on Vercel, the production address comes from the build environment unless SITE_URL is given
SITE_URL="${SITE_URL:-${VERCEL_PROJECT_PRODUCTION_URL:+https://$VERCEL_PROJECT_PRODUCTION_URL}}"
SITE_URL="${SITE_URL%/}"
BASE_PATH="${BASE_PATH:-/}"
# in-place sed that works with both macOS (BSD) and Linux (GNU) sed
sedi() { sed -i.bak "$@"; rm -f "${@: -1}.bak"; }

PAGES=(index.html roadmap.html bughunt.html guide.html manifesto.html 404.html)
FILES=(favicon.svg apple-touch-icon.png og-image.png CREDITS.md THIRD_PARTY_NOTICES.md LICENSING.md)
DIRS=(css js fonts)

rm -rf "$OUT"; mkdir -p "$OUT"
cp "${PAGES[@]}" "${FILES[@]}" "$OUT/"
for d in "${DIRS[@]}"; do cp -R "$d" "$OUT/"; done
cp vercel.json "$OUT/" 2>/dev/null || true

# 404 page: its <base> must point at wherever the site is served from
sedi "s|<base href=\"/\">|<base href=\"${BASE_PATH}\">|" "$OUT/404.html"

# GitHub Pages cannot send response headers, so a sub-path build carries the policy as a meta tag
# (frame-ancestors and the other header-only protections are not available there)
if [[ "$BASE_PATH" != "/" ]]; then
  CSP=$(python3 -c "import json;h=json.load(open('vercel.json'))['headers'][0]['headers'];print(next(x['value'] for x in h if x['key']=='Content-Security-Policy'))" | sed "s/; frame-ancestors 'none'//")
  for p in "${PAGES[@]}"; do sedi "s|<meta charset=\"utf-8\">|<meta charset=\"utf-8\">\\
<meta http-equiv=\"Content-Security-Policy\" content=\"$CSP\">|" "$OUT/$p"; done
  rm -f "$OUT/vercel.json"
fi

# absolute URLs for link previews, once the public address is known
if [[ -n "$SITE_URL" ]]; then
  for p in "${PAGES[@]}"; do
    [[ "$p" == 404.html ]] && continue
    url="$SITE_URL/$p"; [[ "$p" == index.html ]] && url="$SITE_URL/"
    sedi "s|<meta name=\"twitter:card\" content=\"summary_large_image\">|<meta name=\"twitter:card\" content=\"summary_large_image\">\\
<meta property=\"og:url\" content=\"$url\">\\
<meta property=\"og:image\" content=\"$SITE_URL/og-image.png\">\\
<meta property=\"og:image:width\" content=\"1280\">\\
<meta property=\"og:image:height\" content=\"640\">\\
<link rel=\"canonical\" href=\"$url\">|" "$OUT/$p"
  done
  { echo '<?xml version="1.0" encoding="UTF-8"?>'; echo '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'
    for p in "${PAGES[@]}"; do [[ "$p" == 404.html ]] && continue; u="$SITE_URL/$p"; [[ "$p" == index.html ]] && u="$SITE_URL/"; echo "  <url><loc>$u</loc></url>"; done
    echo '</urlset>'; } > "$OUT/sitemap.xml"
  printf 'User-agent: *\nAllow: /\nSitemap: %s/sitemap.xml\n' "$SITE_URL" > "$OUT/robots.txt"
else
  printf 'User-agent: *\nAllow: /\n' > "$OUT/robots.txt"
fi

# guard: nothing private or development-only may reach the public directory
if grep -rIl -e '/Users/' -e '/private/tmp' -e 'localhost:8810' "$OUT" --exclude-dir=vendor; then echo 'build-release: local path found' >&2; exit 1; fi
for bad in dev tests scripts docs renders studies node_modules .git .taste-skill package.json; do [[ -e "$OUT/$bad" ]] && { echo "build-release: $bad leaked" >&2; exit 1; }; done
find "$OUT" -name '.DS_Store' -delete
echo "built $OUT ($(find "$OUT" -type f | wc -l | tr -d ' ') files, $(du -sh "$OUT" | cut -f1))"
