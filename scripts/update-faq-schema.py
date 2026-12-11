#!/usr/bin/env python3
# ============================================================
# Rebuild the FAQPage structured data (JSON-LD) on every page
# from the visible FAQ questions, so the two never drift apart.
# Run after adding, removing or editing any FAQ:
#   python3 scripts/update-faq-schema.py
# ============================================================
import html, json, pathlib, re

ROOT = pathlib.Path(__file__).resolve().parent.parent
BLOCK = re.compile(r'  <!-- FAQ schema -->\n.*?<!-- End FAQ schema -->\n', re.S)
ITEM = re.compile(r'<summary class="faq__question">(.*?)</summary>\s*<div class="faq__answer">(.*?)</div>', re.S)


def text(fragment):
    return re.sub(r'\s+', ' ', html.unescape(re.sub(r'<[^>]+>', ' ', fragment))).strip()


for page in sorted(ROOT.rglob('index.html')):
    if 'scripts' in page.parts:
        continue
    s = page.read_text()
    items = ITEM.findall(s)
    s = BLOCK.sub('', s)
    if items:
        url = 'https://www.bloomchiro.co.za/' + (page.parent.relative_to(ROOT).as_posix() + '/' if page.parent != ROOT else '')
        data = {
            '@context': 'https://schema.org',
            '@type': 'FAQPage',
            '@id': url + '#faq',
            'url': url,
            'mainEntity': [
                {'@type': 'Question', 'name': text(q), 'acceptedAnswer': {'@type': 'Answer', 'text': text(a)}}
                for q, a in items
            ],
        }
        block = ('  <!-- FAQ schema -->\n  <script type="application/ld+json">\n  '
                 + json.dumps(data, indent=2, ensure_ascii=False).replace('\n', '\n  ')
                 + '\n  </script>\n  <!-- End FAQ schema -->\n')
        # Insert after the last existing JSON-LD block in <head>
        last_ld = s.rfind('application/ld+json', 0, s.index('</head>'))
        if last_ld == -1:
            raise SystemExit(f'{page.relative_to(ROOT)}: no JSON-LD in <head> to place the FAQ schema after')
        cut = s.index('\n', s.index('</script>', last_ld)) + 1
        s = s[:cut] + block + s[cut:]
    if s != page.read_text():
        page.write_text(s)
        print(f'  {page.relative_to(ROOT)}: {len(items)} questions')
