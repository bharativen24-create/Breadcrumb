"""Fill the About page photo grid from the files in assets/about/.

Every image in assets/about/ (jpg, jpeg, png, webp, avif) becomes one frame in
the grid, sorted by file name. Alt text comes from the file name, so name the
files the way you would describe them, e.g. "mumbai-design-meetup.jpg".
With no photos the section stays hidden. build_deploy.py runs this first.
Run from the project root:  python3 build_about.py
"""
import html
import os
import re
from urllib.parse import quote

ROOT = os.path.dirname(os.path.abspath(__file__))
PAGE = os.path.join(ROOT, 'about.html')
DIR = os.path.join(ROOT, 'assets', 'about')
EXTS = ('.jpg', '.jpeg', '.png', '.webp', '.avif')
START = '<!-- about-photos:start (filled from assets/about/ by build_about.py) -->'
END = '<!-- about-photos:end -->'


def size(path):
    try:
        from PIL import Image
        with Image.open(path) as im:
            return im.size
    except Exception:
        return None


def alt_from(name):
    stem = os.path.splitext(name)[0]
    words = re.sub(r'[_\-]+', ' ', stem).strip()
    return words[:1].upper() + words[1:] if words else 'Photo'


def main():
    photos = sorted(f for f in os.listdir(DIR) if f.lower().endswith(EXTS)) if os.path.isdir(DIR) else []
    figs = []
    for f in photos:
        dims = size(os.path.join(DIR, f))
        wh = f' width="{dims[0]}" height="{dims[1]}"' if dims else ''
        src = 'assets/about/' + quote(f)
        figs.append(f'        <figure class="about-photo"><img src="{src}" alt="{html.escape(alt_from(f))}"{wh} loading="lazy" decoding="async"></figure>\n')

    page = open(PAGE, encoding='utf-8').read()
    a = page.index(START) + len(START)
    b = page.index(END)
    page = page[:a] + '\n' + ''.join(figs) + '        ' + page[b:]
    section = '<section class="about-photos" aria-label="Community and life"'
    page = re.sub(re.escape(section) + r'(?: hidden)?>', section + ('>' if figs else ' hidden>'), page, count=1)
    open(PAGE, 'w', encoding='utf-8').write(page)
    print(f'about.html: {len(figs)} photo(s) from assets/about/')


if __name__ == '__main__':
    main()
