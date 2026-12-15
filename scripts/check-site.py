#!/usr/bin/env python3
# ============================================================
# Pre-deploy checks. scripts/deploy-staging.sh runs this and stops
# on any ERROR; WARNINGs are printed but don't block.
#   python3 scripts/check-site.py
# ============================================================
import datetime, html, importlib.util, json, pathlib, re, sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
errors, warnings = [], []


def rel(p):
    return p.relative_to(ROOT).as_posix()


pages = sorted(p for p in ROOT.rglob('*.html') if 'scripts' not in p.parts and '.git' not in p.parts)
redirects = {p for p in pages if 'http-equiv="refresh"' in p.read_text()}
live_pages = [p for p in pages if p not in redirects]
ids = {p: set(re.findall(r'\bid="([^"]+)"', p.read_text())) for p in pages}


def target_file(page, url):
    """Map an internal href/src to the file it serves, or None if external."""
    if re.match(r'^(https?:|mailto:|tel:|data:|//)', url):
        if url.startswith('https://www.bloomchiro.co.za/'):
            url = '/' + url[len('https://www.bloomchiro.co.za/'):]
        else:
            return None, None
    path, _, frag = url.partition('#')
    path = path.split('?')[0]
    if path == '':
        return page, frag
    base = ROOT if path.startswith('/') else page.parent
    f = (base / path.lstrip('/')).resolve()
    if f.is_dir() or path.endswith('/'):
        f = f / 'index.html'
    elif not f.exists() and f.with_suffix('.html').exists():
        f = f.with_suffix('.html')  # /privacy -> privacy.html
    return f, frag


# 1. Links and images resolve; in-page anchors exist
for page in live_pages:
    s = page.read_text()
    for attr, url in re.findall(r'\b(href|src)="([^"]+)"', s):
        if url.startswith('#'):
            if url[1:] and url[1:] not in ids[page]:
                errors.append(f'{rel(page)}: link to missing section {url}')
            continue
        f, frag = target_file(page, html.unescape(url))
        if f is None:
            continue
        if not f.exists():
            errors.append(f'{rel(page)}: {attr}="{url}" points to a missing file')
        elif frag and f.suffix == '.html' and frag not in ids.get(f, set()):
            errors.append(f'{rel(page)}: {url} points to a missing section')

# 2. Images have alt text
for page in live_pages:
    for tag in re.findall(r'<img\b[^>]*>', page.read_text()):
        if not re.search(r'\balt="[^"]+"', tag):
            errors.append(f'{rel(page)}: image without alt text: {tag[:80]}')

# 3. Structured data parses, and FAQ schema matches the visible FAQs
for page in live_pages:
    s = page.read_text()
    blocks = re.findall(r'<script type="application/ld\+json">(.*?)</script>', s, re.S)
    for b in blocks:
        try:
            json.loads(b)
        except ValueError as e:
            errors.append(f'{rel(page)}: invalid JSON-LD ({e})')
    visible = [(re.sub(r'\s+', ' ', html.unescape(re.sub(r'<[^>]+>', ' ', q))).strip(),
                re.sub(r'\s+', ' ', html.unescape(re.sub(r'<[^>]+>', ' ', a))).strip())
               for q, a in re.findall(r'<summary class="faq__question">(.*?)</summary>\s*<div class="faq__answer">(.*?)</div>', s, re.S)]
    schema = []
    for b in blocks:
        try:
            d = json.loads(b)
        except ValueError:
            continue
        if d.get('@type') == 'FAQPage':
            schema = [(q['name'], q['acceptedAnswer']['text']) for q in d['mainEntity']]
    if visible != schema:
        errors.append(f'{rel(page)}: FAQ schema out of date; run python3 scripts/update-faq-schema.py')

# 4. Every page asks for the same stylesheet and script versions
for asset in ['css/style.css', 'js/main.js']:
    versions = {}
    for page in live_pages:
        for v in re.findall(re.escape(asset) + r'(\?v=\d+)?"', page.read_text()):
            versions.setdefault(v or '(none)', []).append(rel(page))
    if len(versions) > 1:
        errors.append(f'{asset}: pages use different versions: ' + '; '.join(f'{v} on {len(p)} page(s)' for v, p in versions.items()))

# 5. Sitemap lists real pages, includes every condition page, dates are current
sm = (ROOT / 'sitemap.xml').read_text()
locs = re.findall(r'<loc>https://www\.bloomchiro\.co\.za/(.*?)</loc>', sm)
for loc in locs:
    f, _ = target_file(ROOT / 'index.html', '/' + loc)
    if not f.exists():
        errors.append(f'sitemap.xml: /{loc} does not exist')
for page in live_pages:
    if page.name == 'index.html' and page.parent != ROOT and rel(page.parent) + '/' not in locs:
        errors.append(f'sitemap.xml: missing /{rel(page.parent)}/')
spec2 = importlib.util.spec_from_file_location('dates', ROOT / 'scripts/update-sitemap-dates.py')
dates = importlib.util.module_from_spec(spec2); spec2.loader.exec_module(dates)
for url, date in dates.expected_dates():
    if date and f'<loc>{url}</loc>\n    <lastmod>{date}</lastmod>' not in sm:
        warnings.append(f'sitemap.xml: {url} date is stale; run python3 scripts/update-sitemap-dates.py')

# 6. security.txt hasn't expired
st = (ROOT / '.well-known/security.txt').read_text()
exp = datetime.date.fromisoformat(re.search(r'^Expires: (\d{4}-\d{2}-\d{2})', st, re.M)[1])
days = (exp - datetime.date.today()).days
if days < 0:
    errors.append('.well-known/security.txt has expired; set Expires a year ahead')
elif days < 60:
    warnings.append(f'.well-known/security.txt expires in {days} days; set Expires a year ahead')

for w in warnings:
    print('WARNING:', w)
for e in errors:
    print('ERROR:', e)
print(f'Site check: {len(live_pages)} pages, {len(errors)} errors, {len(warnings)} warnings')
sys.exit(1 if errors else 0)
