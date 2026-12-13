# Bharati Venkatesan · Portfolio

Plain HTML, CSS and vanilla JavaScript. No framework and no build step. Open `index.html` in a browser to preview, or drag the folder into Netlify to deploy.

## Files

| Path | What it is |
| --- | --- |
| `index.html` | Home: day and night hero scene, selected work, about, life lately collage |
| `uprio.html`, `apollo-baby-steps.html`, `nestabl.html` | Case studies |
| `styles.css` | All styles (day theme by default, night via `html[data-theme="night"]`) |
| `script.js` | Theme, headroom header, ambient music and UI sounds, cursor, reveals, sky and birds, collage, scroll spy |
| `assets/vendor/` | GSAP 3.15 core, ScrollTrigger, SplitText (served locally, no CDN) |
| `assets/SVGs for the page/` | Hero illustrations (girl, lamp, plant, rug) in day and night versions |
| `assets/Banners/` | Day and night skies. The original PNGs are the source; the site uses the `sky-*` WebP layers split from them (static base, drifting clouds, and the moon) |
| `assets/Case study thumbnails/` | Work thumbnails |
| `assets/Images for life lately section/` | Collage tiles |

## Things to add

- `assets/resume.pdf` is linked from the header and footer. Drop your resume in at that path.
- The Instagram link in the footer points to `instagram.com`. Add your handle in each HTML file.

## Editing the life lately collage

Tiles live in the `COLLAGE` array in `script.js`. Each entry is `[image number, x, y, width, height, caption, alt]`, with positions in pixels of the 1096 by 932 Figma frame. The script turns them into percentages, so the mosaic scales with the page.

## Deploying

`python3 build_deploy.py` rebuilds `deploy/` with only what the live site needs: the four pages, `styles.css`, `script.js`, and the assets they reference (including the collage images `script.js` loads). Source files such as the original banner PNGs, `for stickers/` and this README stay out. Drag `deploy/` into Netlify, or set it as the publish directory. Run the script again after any change, because `deploy/` is a copy.
