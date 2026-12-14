# Randy Aryee — personal website

A portfolio built with plain HTML, CSS and JavaScript. No build step, no
dependencies, no framework — open `index.html` and it runs.

It is laid out as nine full-screen **scenes** that snap into place as you
scroll, in the style of apple.com. Each scene's content fades and rises as the
scene arrives, and replays if you scroll back to it. Scenes with more content
than fits (research, experience, publications, skills) simply grow and scroll
through normally before the next one snaps on — nothing is cut off.

## Files

| Path                          | What it is                                                                |
| ----------------------------- | ------------------------------------------------------------------------- |
| `index.html`                | The whole page: every section's content lives here                        |
| `css/style.css`             | Design tokens (colours, fonts, spacing), light + dark themes, layout      |
| `js/main.js`                | Scene engine, theme toggle, mobile menu, nav + dot highlighting, hero canvas |
| `assets/Randy_Aryee_CV.pdf`  | Academic CV |
| `assets/Randy_Aryee_Industry_Resume.pdf` | Industry R&D résumé |
| `assets/headshot.svg`       | Placeholder portrait — replace with a real photo                         |
| `assets/structure.webm/.mp4`| Rotating protein shown in the Structure scene                             |
| `assets/structure-poster.jpg`| First frame, shown before the video plays                                |
| `assets/favicon.svg`        | Tab icon                                                                  |
| `assets/og-image.svg`       | Preview card shown when the link is shared                                |

## Your details

All placeholders are filled in. For reference, these are the spots that carry
personal links, in case any of them ever change:

- **Google Scholar** — the publications intro and the contact section.
- **LinkedIn** — the contact section.
- Both also appear in the `sameAs` list of the JSON-LD block in `<head>`, which
  tells search engines those profiles are the same person. Update all four
  together.
- **Email** — the `mailto:` in the contact section.
- **Two documents** — the Academic CV and the Industry R&D résumé are both offered,
  in the hero and in the contact scene. The small **CV button in the top nav
  points at the academic CV**; if you would rather it serve the résumé, change
  that one `href` in `index.html`. When you update either PDF, overwrite the file
  in `assets/` — the filenames have no spaces on purpose.
- **Headshot** — `assets/headshot.jpg` (800×1000). To swap it, overwrite that file
  with another portrait at roughly 4:5. `assets/headshot.svg` is the old
  placeholder and can be deleted.

## The Structure scene

Shows your rotating cartoon structure, converted from
`~/Downloads/Ratullab image.gif` with ffmpeg.

**Why it is video, not the GIF.** The original is 1558×1198, 200 frames,
**15.3 MB** — slow to load and painful on mobile data. The same 20-second
rotation as H.264/VP9 is **~540 KB**, about 3% of the size, and unlike a GIF it
can be paused.

Conversion used (square crop removes the white margin so the structure fills the
disc; 10 fps and 20 s match the original exactly):

```bash
FILT="crop=1198:1198:180:0,scale=640:640:flags=lanczos"
ffmpeg -i "Ratullab image.gif" -vf "$FILT" -c:v libx264 -pix_fmt yuv420p \
       -crf 28 -movflags +faststart -an assets/structure.mp4
ffmpeg -i "Ratullab image.gif" -vf "$FILT" -c:v libvpx-vp9 -crf 38 -b:v 0 \
       -an assets/structure.webm
```

To swap in a different structure, re-run those two commands on the new file and
regenerate the poster:

```bash
ffmpeg -i new.gif -vf "$FILT,select=eq(n\,0)" -frames:v 1 -q:v 4 \
       assets/structure-poster.jpg
```

Notes:

- The video plays **only while the scene is on screen**, and does not play at all
  under `prefers-reduced-motion` — it holds on the poster frame instead. Both are
  handled in `js/main.js`.
- It is drawn on a **white disc**. Molecular renders export with an opaque white
  background, which would show as a white box on the dark theme; the disc makes
  that deliberate.
- The CSS sets `height: auto` on the media. That is required: the `width`/`height`
  attributes on `<img>`/`<video>` are presentational hints that would otherwise
  fix the height and stretch the stage into an ellipse.

## How the scenes work

- Any `<section class="scene">` is a scene. To add one, give it an `id`, the
  `scene` class, and a matching `<a href="#id">` in the `.scene-dots` nav.
- A scene with no link in the top nav (Structure, Talks) carries a `data-nav`
  attribute naming the nav item it sits under, so the nav never blanks out.
- Scene backgrounds alternate plain / `alt`. Keep that rhythm if you add one.
- Anything inside a scene with `class="reveal"` animates in, in document order.
- Snapping is `scroll-snap-type: y proximity` on `html` (in `css/style.css`).
  Change `proximity` to `mandatory` for a harder snap — but that traps the tall
  scenes, so it is deliberately not the default. Set it to `none` to turn
  snapping off entirely and go back to a plain scrolling page.
- Scroll position drives one `requestAnimationFrame` loop in `js/main.js`, which
  sets the active scene, the nav and dot highlight, the progress bar, the
  heading parallax and the hero helix's spin.
- Arrow and Page keys step between scenes, except inside a scene taller than the
  screen, where they scroll its content as usual.
- All of this motion is disabled under `prefers-reduced-motion`.

## Editing content

Everything is in `index.html`, in plain scenes you can read top to bottom:
hero → about → research → structure → experience → publications → talks → skills →
contact.
To change colours, edit the variables at the top of `css/style.css` (`:root` for
light mode, `[data-theme="dark"]` for dark).

When you update the CV, overwrite `assets/Randy_Aryee_CV.pdf` — the filename has no
spaces on purpose, so the link works on every host.

## Preview locally

```bash
cd "/Users/randyaryee/Desktop/My_personal_webstite"
python3 -m http.server 8000
```

Then open [http://localhost:8000](http://localhost:8000).

## Deploy to GitHub Pages

A repo named `<your-username>.github.io` publishes at that address with no extra config.

```bash
git init
git add .
git commit -m "Personal website"
git branch -M main
git remote add origin https://github.com/<your-username>/<your-username>.github.io.git
git push -u origin main
```

Then on GitHub: **Settings → Pages → Source: Deploy from a branch → `main` / `(root)`**.
The site goes live at `https://<your-username>.github.io` within a minute or two.

To use your own domain later, add it under Settings → Pages → Custom domain, and point
a CNAME record at `<your-username>.github.io` with your registrar.
