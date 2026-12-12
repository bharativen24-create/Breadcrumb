# Bharati Venkatesan · Portfolio

Plain HTML, CSS and vanilla JavaScript. No framework and no build step. Open `index.html` in a browser to preview, or drag the folder into Netlify to deploy.

## Files

| Path | What it is |
| --- | --- |
| `index.html` | Home: hero scene, selected work, about, outside work |
| `uprio.html`, `apollo-baby-steps.html`, `nestabl.html` | Case studies |
| `styles.css` | All styles (day theme by default, night via `html[data-theme="night"]`) |
| `script.js` | Theme, headroom header, lo-fi audio, cursor, reveals, paper + stickers, scroll spy |
| `assets/vendor/` | GSAP 3.15 core, ScrollTrigger, SplitText (served locally, no CDN) |
| `assets/stickers/` | Die cut sticker PNGs generated from `for stickers/` |
| `for stickers/` | Original sticker source images |

## Things to add

- `assets/resume.pdf` is linked from the header and footer. Drop your resume in at that path.
- The Instagram link in the footer points to `instagram.com`. Add your handle in each HTML file.
- Project thumbnails are CSS mockups. Each one has a comment showing where to swap in a real screenshot (`assets/work/*.png`).

## Editing sticker captions

Captions, positions and alt text all live in the `STICKERS` array in `script.js`. Each entry looks like `[slug, caption, desktop position, mobile position, alt]`, and a position is `[x%, y%, width%, rotation]`.
