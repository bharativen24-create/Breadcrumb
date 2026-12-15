"""Build deploy/: only the files the live site needs.

Fills the About photo grid from assets/about/ (build_about.py), copies the
seven site files, then every asset they actually reference
(HTML src/href, CSS url(), and the collage images script.js builds at
runtime). Anything else (source PNGs, sticker raws, README, this script)
stays out. Run from the project root:  python3 build_deploy.py
"""
import os
import re
import shutil
import sys
from urllib.parse import unquote

ROOT = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(ROOT, 'deploy')
PAGES = ['index.html', 'about.html', 'uprio.html', 'apollo-baby-steps.html', 'nestabl.html']
SITE_FILES = PAGES + ['styles.css', 'script.js']

REF = re.compile(r'''(?:src|href|poster)\s*=\s*["']([^"']+)["']|url\(\s*["']?([^"')]+)["']?\s*\)''')


def read(name):
    with open(os.path.join(ROOT, name), encoding='utf-8') as f:
        return f.read()


def local_refs(text):
    """Relative references that point at files (skip URLs, anchors, data URIs)."""
    out = set()
    for m in REF.finditer(text):
        ref = (m.group(1) or m.group(2)).strip()
        if re.match(r'^(?:[a-z]+:|//|#)', ref, re.I):
            continue
        ref = unquote(ref.split('#')[0].split('?')[0])
        if ref:
            out.add(ref)
    return out


def collage_images(js):
    """script.js builds collage paths from the COLLAGE table's image numbers."""
    m = re.search(r'var COLLAGE = \[(.*?)\n  \];', js, re.S)
    nums = re.findall(r'^\s*\[(\d+),', m.group(1), re.M) if m else []
    base = re.search(r"'(assets/Images%20for%20life%20lately%20section/image%20)'", js)
    return {unquote(base.group(1)) + n + '.png' for n in nums} if base else set()


def main():
    import build_about
    build_about.main()
    refs = set()
    for name in SITE_FILES:
        refs |= local_refs(read(name))
    js = read('script.js')
    refs |= collage_images(js)
    # drop the collage path prefix itself (script.js appends the image number)
    refs = {r for r in refs if not r.endswith('image ')}

    files = sorted(set(SITE_FILES) | {r for r in refs if r.startswith('assets/')})
    pages_linked = {r for r in refs if r.endswith('.html')}
    missing = [f for f in files if not os.path.isfile(os.path.join(ROOT, f))]
    unknown_pages = sorted(pages_linked - set(PAGES))

    if os.path.isdir(OUT):
        shutil.rmtree(OUT)
    copied = 0
    for f in files:
        src = os.path.join(ROOT, f)
        if not os.path.isfile(src):
            continue
        dst = os.path.join(OUT, f)
        os.makedirs(os.path.dirname(dst), exist_ok=True)
        shutil.copy2(src, dst)
        copied += 1

    print(f'copied {copied} files into deploy/')
    for f in missing:
        print('MISSING (referenced but not in the project):', f)
    for p in unknown_pages:
        print('LINKED PAGE NOT IN SITE LIST:', p)
    return 1 if unknown_pages else 0


if __name__ == '__main__':
    sys.exit(main())
