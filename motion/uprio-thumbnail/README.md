# UPRIO motion thumbnail (parked)

A motion version of the UPRIO case study thumbnail for the home page, in the spirit of the short feature loops on Rachel Chen's portfolio. It is parked for now and the home page uses the still image again. Nothing in this folder is deployed (build_deploy.py only copies files the pages link to).

## Versions

**v3-full-story** (`videos/v3-full-story.mp4`, about 15 s)
The whole storyboard: the phone glides up and out, the Michelangelo hands and orbit (keyed off the white background of the exam revision app preview video) come in on black, the flashcard deck rises, Energy flips, is swiped away, Diffusion is answered by voice, then the background melts to grey into the MCQ, the feedback appears and zooms in.

**v4-quiz-to-flashcard** (`videos/v4-quiz-to-flashcard.mp4`, 7 s, 60 fps) — the latest
Starts on the MCQ, an option is picked and checked, the Incorrect feedback zooms in and back out, then the card turns into the Energy flashcard on black and is swiped left (motion copied from the reference swipe recording: a tiny lift, then a quick fling left with a slight tilt and rise, the next card settling underneath). It loops back into the MCQ. No pulsing or push ins.

## Feedback so far
- Keep every component at the exact size and colour of the Figma storyboard (frames in `storyboard/`, cut out in `components/`).
- No cursor in the thumbnail.
- Smooth, not jumpy; no pulsing cards.
- Pace like Rachel's loops: quick but readable. Quiz and flashcards should both be visible within about 5 s.
- For the hands, use the motion from the preview video rather than the Figma SVG (`components/hands.svg` has a flawed finger).

## Files
- `storyboard/` the 12 Figma frames at 2x (1300 x 880)
- `components/` cards, buttons and states cut from those frames; `phone_final.png` is the full phone (source `phone-source.svg`, opened to its full height, fourth row filled from the app screen)
- `hands-frames/` 75 keyed frames of the hands and orbit (60 fps source)
- `v3-full-story/motion.html`, `v4-quiz-to-flashcard/motion.html` the timelines; each exposes `render(t)`
- `render.js` renders a version to frames (instructions inside)

## Putting it back on the home page
In `index.html`, replace the UPRIO `<img>` inside `.thumb` with
`<video src="assets/uprio/uprio-thumb.mp4" poster="assets/uprio/uprio-thumb-poster.jpg" width="1950" height="1320" autoplay loop muted playsinline preload="auto"></video>`
and copy the chosen video and poster into `assets/uprio/`. The CSS for `.thumb video` and the reduced motion pause in `script.js` are already in place.
