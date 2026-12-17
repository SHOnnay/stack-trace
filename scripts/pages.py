# Authoring helper: writes the secondary pages with the shared head, nav and footer.
# Run: python3 scripts/pages.py   (output is plain static HTML; no build step at runtime)
import html

HEAD = '''<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{title} — STACK TRACE</title>
<meta name="description" content="{desc}">
<meta name="theme-color" content="#0c0c0d">
<meta property="og:type" content="website">
<meta property="og:site_name" content="STACK TRACE">
<meta property="og:title" content="{title} — STACK TRACE">
<meta property="og:description" content="{desc}">
<meta name="twitter:card" content="summary_large_image">
<link rel="apple-touch-icon" href="apple-touch-icon.png">
<script>document.documentElement.classList.add('js')</script>
<link rel="icon" href="favicon.svg" type="image/svg+xml">
<link rel="preload" href="fonts/bricolage-grotesque-latin.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="fonts/jetbrains-mono-latin.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="css/fonts.css">
<link rel="stylesheet" href="css/tokens.css">
<link rel="stylesheet" href="css/site.css">
<link rel="stylesheet" href="css/diff.css">
<link rel="stylesheet" href="css/pages.css">
</head>
<body class="page" data-nav="paper">
'''
LINKS = [('index.html', 'Story'), ('roadmap.html', 'Roadmap'), ('bughunt.html', 'Bug Hunt'), ('guide.html', 'Field Guide'), ('manifesto.html', 'Manifesto')]
def nav(cur):
    links = '\n    '.join(f'<a href="{h}"{" aria-current=\"page\"" if h == cur else ""}>{t}</a>' for h, t in LINKS)
    return f'''<header class="nav" id="nav">
  <a class="nav__mark" href="index.html">stack trace<span class="cur" aria-hidden="true"></span></a>
  <nav class="nav__links" aria-label="Main">
    {links}
    <a class="btn" href="roadmap.html" data-continue>Start at L0</a>
  </nav>
  <button class="nav__menu" type="button" aria-expanded="false">Menu</button>
</header>
'''
FOOT = '''<footer class="foot">
  <div class="foot__name">stack trace<span class="cur" aria-hidden="true"></span></div>
  <div class="foot__row">
    <nav class="foot__pages" aria-label="Footer">
      <a href="index.html">Story</a><a href="roadmap.html">Roadmap</a><a href="bughunt.html">Bug Hunt</a><a href="guide.html">Field Guide</a><a href="manifesto.html">Manifesto</a>
    </nav>
    <p class="foot__note">A free, independent field guide. The levels are a way to see where you are, not a certificate. Your progress stays in this browser.</p>
  </div>
  <div class="foot__legal"><span>Made with a blinking cursor, 2026.</span><a href="#nav">Back to top</a></div>
</footer>
<script type="module" src="js/site.js"></script>
{scripts}
</body>
</html>
'''
def band(href, say, word):
    return f'''<a class="page-band" href="{href}"><span>{say}</span>
  <svg class="band__arrow" viewBox="0 0 48 48" aria-hidden="true"><path d="M12 36 36 12M16 12h20v20" fill="none" stroke="currentColor" stroke-width="4"/></svg>
  <span class="band__word">{word}</span></a>
'''
def page(fn, title, desc, cur, body, scripts=''):
    open(fn, 'w').write(HEAD.format(title=title, desc=desc) + nav(cur) + '<main>\n' + body + '</main>\n' + FOOT.format(scripts=scripts))

def code(s):  # `x` -> <code>x</code>
    out, parts = '', html.escape(s).split('`')
    for i, p in enumerate(parts): out += f'<code>{p}</code>' if i % 2 else p
    return out

# ROADMAP — levels render from js/data/roadmap.js (js/pages/roadmap.js)
page('roadmap.html', 'Roadmap', 'Eight levels from your first line to architecture, with exercises, readiness checks and an honest AI workflow for each.', 'roadmap.html', '''
<section class="page-head page-head--compact">
  <h1>Roadmap<span class="cur" aria-hidden="true"></span></h1>
  <p class="page-head__lede">Eight levels, from your first line to architecture. Pick yours.</p>
  <p class="page-head__aside"><strong>Not a certification.</strong> A way to see where you are and what to try next. Progress stays in this browser.</p>
</section>
<nav class="map" aria-label="Levels"></nav>
<div class="levels"></div>
''' + band('bughunt.html', 'Three AI-written bugs. Find the line before it ships.', 'Hunt'),
     '<script type="module" src="js/pages/roadmap.js"></script>\n<script type="module" src="js/pages/reveal.js"></script>')

# BUG HUNT
page('bughunt.html', 'Bug Hunt', 'Three AI-written changes, each with one line that would break production. Find it before it ships.', 'bughunt.html', '''
<section class="hunt" aria-label="Bug hunt">
  <header class="hunt__head">
    <h1>Bug Hunt<span class="cur" aria-hidden="true"></span></h1>
    <p>One line in each change would break production. Find it.</p>
    <p class="hunt__score" aria-live="polite">0 / 3</p>
  </header>
  <div class="hunt__rounds" role="list"></div>
  <h2 class="hunt__title"></h2>
  <div class="diff diff--big" data-ui></div>
  <div class="hunt__result" aria-live="polite"></div>
</section>
''' + band('guide.html', 'The habits that would have caught all three.', 'Guide'),
     '<script type="module" src="js/pages/bughunt.js"></script>')

# FIELD GUIDE
RULES = [
  ('Read the error first.', ['Paste error', 'Accept fix', 'Ship'], ['Read to the last frame', 'Guess the cause', 'Ask AI to check the guess'],
   'The message says what went wrong; the frames say where. (JavaScript and Java print the message first, Python prints it last.) Most errors explain themselves to anyone who reads the whole trace.', 'Before asking an assistant, write one sentence: what you think broke, and where. Then ask it to check your guess.'),
  ('Ship only what you can explain.', ['Generate', 'Tests pass', 'Merge'], ['Generate', 'Explain each block', 'Merge'],
   'You are responsible for every line you submit, whoever typed it. A line you can\'t explain is a line you can\'t debug at 3 AM.', 'Before opening a pull request, explain each AI-written block in the description in your own words. If you can\'t, rewrite it or remove it.'),
  ('Type it once by hand.', ['New API', 'Autocomplete', 'Forget it'], ['New API', 'Type it yourself', 'Then autocomplete'],
   'Recognising code is easier than recalling it, so reading a completion feels like knowing it. The first time you meet an API, typing it is how it sticks.', 'For any new library or language feature, write the first use without completion. Turn completion back on for the second.'),
  ('Test first, then generate.', ['Prompt', 'Code', 'Hope'], ['Failing test', 'Prompt with the test', 'Keep what passes'],
   'A failing test is a precise spec. It also tells you, without trusting anyone, whether the generated code works.', 'Give the assistant your failing tests as the prompt. Keep only code that passes them, and read it before you keep it.'),
  ('Ask for options.', ['One answer', 'Use it'], ['Two approaches', 'Compare trade-offs', 'Choose and note why'],
   'One answer hides the trade-offs. Choosing between two approaches is where judgment gets built.', 'Prompt for "two approaches and the trade-offs of each", then pick one and write down why in a comment or the PR.'),
  ('Keep diffs small.', ['One giant diff', 'Skim', 'Approve'], ['One change per prompt', 'Ten-minute review', 'Merge'],
   'Review quality drops as a diff grows. Big generated diffs get approved, not reviewed.', 'One change per prompt. Aim for pull requests a reviewer can read in ten minutes, and split anything bigger.'),
  ('Know your boundaries.', ['Code', 'Deploy', 'Surprise'], ['Draw the system', 'Mark the boundaries', 'Test where parts meet'],
   'Most production bugs live where two parts meet: your code and a database, a queue, a provider. Those are the places AI knows least about your system.', 'Keep a hand-drawn system diagram in the repo (for example `docs/architecture.md`) and update it whenever a new service, queue or provider appears.'),
  ('Measure, don\'t trust.', ['AI says it\'s fast', 'Believe it'], ['AI says it\'s fast', 'Benchmark', 'Believe the number'],
   'Assistants state guesses in the same confident tone as facts. Performance and behaviour claims are cheap to test.', 'For any claim about speed or behaviour, run it: a benchmark, `EXPLAIN ANALYZE`, a `curl`, a failing test. Believe the measurement.'),
]
def flow(steps, cls):
    return f'<ol class="flow flow--{cls}">' + ''.join(f'<li>{html.escape(x)}</li>' for x in steps) + '</ol>'
rules = '\n'.join(f'''  <li class="rule rv-once">
    <h2>{html.escape(t)}</h2>
    <div class="rule__flows">
      <div><p class="rule__tag rule__tag--bad">Instead of</p>{flow(bad, 'bad')}</div>
      <div><p class="rule__tag">Try</p>{flow(good, 'good')}</div>
    </div>
    <details class="rule__more"><summary>Why, and one habit</summary><p>{code(w)}</p><p class="rule__habit"><b>Habit</b> {code(h)}</p></details>
  </li>''' for t, bad, good, w, h in RULES)
page('guide.html', 'Field Guide', 'Eight habits for learning and working with AI without losing the skill.', 'guide.html', f'''
<section class="page-head page-head--compact">
  <h1>Field guide<span class="cur" aria-hidden="true"></span></h1>
  <p class="page-head__lede">Eight habits for working with AI and still getting better.</p>
</section>
<ul class="rules">
{rules}
</ul>
''' + band('manifesto.html', 'The short version.', 'Read'),
     '<script type="module" src="js/pages/reveal.js"></script>')

# MANIFESTO — an editorial poster sequence: each line owns a field, a scale and a position
LINES = [
  ('ink', 'xl', 'left', 'The machine writes the code.<br><span class="hl">You decide what it\'s for.</span><span class="cur" aria-hidden="true"></span>'),
  ('paper', 'l', 'right', 'Typing was never the job.<br><span class="blue">Understanding was.</span>'),
  ('blue', 'm', 'left', 'An error is the system talking. <span class="amber">Read it to the end.</span>'),
  ('amber', 'xl', 'center', 'Use every tool.<br>Own every line.'),
  ('paper', 'm', 'right', 'AI is not the opponent. <span class="blue">Not knowing your system is.</span>'),
  ('ink', 'l', 'left', 'Speed without understanding is a faster way to break things.'),
  ('paper', 'm', 'left', 'Learn the boring parts. They\'re the ones that wake you at <span class="red">3 AM</span>.'),
  ('blue', 'xl', 'right', 'Start with your first line. <span class="amber">Keep going.</span>'),
]
blocks = '\n'.join(f'  <section class="mfl mfl--{bg} mfl--{sz} mfl--{al}" aria-label="Line {i+1}"><p class="rv-once">{t}</p></section>' for i, (bg, sz, al, t) in enumerate(LINES))
page('manifesto.html', 'Manifesto', 'Eight lines about learning to code in the age of AI.', 'manifesto.html', f'''
<h1 class="sr-only">Manifesto</h1>
<div class="mf">
{blocks}
</div>
''' + band('roadmap.html', 'Find your level. Pick one exercise for this week.', 'Begin'),
     '<script type="module" src="js/pages/reveal.js"></script>')
# NOT FOUND — served by the host for any unknown path. `<base href="/">` keeps its assets working at any depth;
# scripts/build-release.sh rewrites it for a sub-path host (GitHub Pages).
page('404.html', 'Not found', 'This page is not part of STACK TRACE.', '', '''
<section class="page-head page-head--compact">
  <h1>404<span class="cur" aria-hidden="true"></span></h1>
  <p class="page-head__lede">This frame isn't in the trace.</p>
  <p class="page-head__aside">The page you asked for doesn't exist. <a href="index.html">Start the story</a> or open the <a href="roadmap.html">Roadmap</a>.</p>
</section>
''' + band('index.html', 'Back to the first line.', 'Story'))
nf = open('404.html').read().replace('<meta charset="utf-8">', '<meta charset="utf-8">\n<base href="/">', 1).replace('<meta name="description"', '<meta name="robots" content="noindex">\n<meta name="description"', 1).replace('<a href="#nav">Back to top</a>', '', 1)
open('404.html', 'w').write(nf)
print('ok')
