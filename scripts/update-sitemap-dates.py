#!/usr/bin/env python3
# ============================================================
# Set each sitemap.xml <lastmod> to the date that page last
# changed in git, so search engines see truthful dates.
# Run after committing page changes, then commit sitemap.xml:
#   python3 scripts/update-sitemap-dates.py
# ============================================================
import pathlib, re, subprocess, sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
SITE = 'https://www.bloomchiro.co.za/'


def page_file(url):
    path = url[len(SITE):]
    if path == '':
        return ROOT / 'index.html'
    if path.endswith('/'):
        return ROOT / path / 'index.html'
    return ROOT / (path + '.html')


def last_changed(f):
    out = subprocess.run(['git', '-C', str(ROOT), 'log', '-1', '--format=%cs', '--', str(f)],
                         capture_output=True, text=True, check=True).stdout.strip()
    return out or None


def expected_dates():
    s = (ROOT / 'sitemap.xml').read_text()
    for url in re.findall(r'<loc>(.*?)</loc>', s):
        f = page_file(url)
        yield url, (last_changed(f) if f.exists() else None)


if __name__ == '__main__':
    p = ROOT / 'sitemap.xml'
    s = p.read_text()
    for url, date in expected_dates():
        if not page_file(url).exists():
            sys.exit(f'sitemap.xml lists {url}, but that page does not exist')
        if not date:
            continue  # not committed yet; date it on the next run
        s, n = re.subn(r'(<loc>' + re.escape(url) + r'</loc>\s*<lastmod>)[^<]*(</lastmod>)',
                       lambda m: m[1] + date + m[2], s)
        if n != 1:
            sys.exit(f'{url}: expected one <lastmod> entry')
    if s != p.read_text():
        p.write_text(s)
        print('sitemap.xml dates updated')
    else:
        print('sitemap.xml dates already current')
