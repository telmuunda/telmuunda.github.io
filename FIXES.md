# Site fix plan

Instructions for Claude Opus. The site is a static GitHub Pages portfolio at https://telmuunda.github.io (plain HTML, one stylesheet, no build step). The goal is a **polish**: keep the current layout and look, and fix what is broken, private, inaccessible or generic. This is not a redesign.

Findings come from a UI review and a Hallmark audit on 2026-12-07. Line numbers refer to the code on that date (commit `8e76d13`); match on content if they have moved.

## Rules

- Do the phases in order. Run the check under each task before moving on.
- Keep the owner's wording unless a task says to change it. Invent no facts, links or numbers.
- Keep Inter, the green accent, the white and near-black backgrounds, and the uppercase wordmark.
- Do not commit, push, delete files or rewrite git history without the owner's approval.
- Do not run `/hallmark redesign`.
- Tests must stay green: `python3 -m unittest discover -s tests -p '*_test.py'` (7 pass today).
- Preview with `python3 -m http.server 8000` and check 375px, 768px and 1440px, in light and dark.

## Ask the owner first

Ask all of these in one message, then start. If there is no answer, use the fallback.

| # | Question | Fallback |
|---|---|---|
| Q1 | Where is your CV PDF? | Remove the "A full CV is available here." sentence and report it |
| Q2 | Is `github.com/telmuunda` the GitHub profile to link? | Yes, use it |
| Q3 | Which email addresses should be public? | Keep each `mailto:` target and make the visible text match it exactly |
| Q4 | Delete the unused `files/lightroom copy/` folder and, after task 3.1, the full-size originals? | Keep them (task 0.1 still cleans them) |
| Q5 | Rewrite git history to remove old photos that contain location data? This needs a force push. | Do not |
| Q6 | Is there a link for Axiom Interactive? | Leave the card as it is |

---

## Phase 0: Privacy (do first)

### 0.1 Remove GPS location from public photos

Photos 3, 4, 5, 6 and 7 in both `files/lightroom/` and `files/lightroom copy/` contain GPS coordinates, and they are downloadable from the live site. Do not print the coordinates.

Save this as `scripts/strip_photo_metadata.py`. It is lossless for the main image, keeps orientation and the colour profile, and drops EXIF, XMP, IPTC and any appended motion-photo video. On photo 9 it also drops the HDR gain map, so that photo shows in standard range.

```python
#!/usr/bin/env python3
"""Losslessly remove EXIF/XMP/IPTC (including GPS) from JPEGs, keeping orientation and colour profile."""
import struct
import sys


def orientation(segment):
    if not segment.startswith(b"Exif\0\0"):
        return None
    tiff = segment[6:]
    end = "<" if tiff[:2] == b"II" else ">"
    offset = struct.unpack(end + "I", tiff[4:8])[0]
    for i in range(struct.unpack(end + "H", tiff[offset:offset + 2])[0]):
        entry = tiff[offset + 2 + 12 * i:offset + 14 + 12 * i]
        if struct.unpack(end + "H", entry[:2])[0] == 0x0112:
            return struct.unpack(end + "H", entry[8:10])[0]
    return None


def strip(data):
    assert data[:2] == b"\xff\xd8", "not a JPEG"
    kept, turn, i = [], None, 2
    while i < len(data):
        assert data[i] == 0xFF, "unexpected byte in JPEG"
        marker = data[i + 1]
        if marker == 0xFF:
            i += 1
            continue
        if marker == 0xD9:  # end of image; anything after it (motion-photo video) is dropped
            kept.append(b"\xff\xd9")
            break
        size = struct.unpack(">H", data[i + 2:i + 4])[0]
        segment = data[i + 4:i + 2 + size]
        end = i + 2 + size
        if marker == 0xDA:  # copy the compressed scan that follows
            while not (data[end] == 0xFF and data[end + 1] != 0 and not 0xD0 <= data[end + 1] <= 0xD7):
                end += 1
        if marker == 0xE1:
            turn = orientation(segment) or turn
        private = marker in (0xE1, 0xED, 0xFE) or (marker == 0xE2 and not segment.startswith(b"ICC_PROFILE"))
        if not private:
            kept.append(data[i:end])
        i = end
    if turn and turn != 1:
        tiff = b"II*\0" + struct.pack("<IHHHIHHI", 8, 1, 0x0112, 3, 1, turn, 0, 0)
        body = b"Exif\0\0" + tiff
        kept.insert(0, b"\xff\xe1" + struct.pack(">H", len(body) + 2) + body)
    return b"\xff\xd8" + b"".join(kept)


if __name__ == "__main__":
    for path in sys.argv[1:]:
        with open(path, "rb") as source:
            clean = strip(source.read())
        with open(path, "wb") as target:
            target.write(clean)
        print("cleaned", path)
```

```bash
python3 scripts/strip_photo_metadata.py files/lightroom/*.jpg "files/lightroom copy"/*.jpg files/telmuun01.jpg
```

**Check:** this prints `[]` (no file still holds an EXIF or XMP block). Then open the photos to confirm they are the right way up.

```bash
python3 -c 'import glob; print([f for f in glob.glob("files/lightroom*/*.jpg") + ["files/telmuun01.jpg"] if any(m in open(f,"rb").read() for m in (b"Exif\0\0", b"ns.adobe.com/xap"))])'
```

Tell the owner: the live site stays exposed until this is pushed, and the old versions remain in git history (Q5). New photos need this script run before they are added.

---

## Phase 1: Broken things

### 1.1 CV link (`index.html:45-46`)
`files/cv.pdf` returns 404. Add the owner's PDF there (Q1) and replace the "here" link with a clear button labelled **Download my CV**, placed after the biography text. This is the page's one main action: filled with `--accent`, text in `--bg`, pill shape, at least 44px tall. It must be visible at 1280×800 without scrolling.

### 1.2 GitHub link (`index.html:121`)
`https://github.com/Tlmun` returns 404. Use `https://github.com/telmuunda` (Q2).

### 1.3 Email text (`index.html:51-53`)
The visible addresses differ from their `mailto:` targets. Make text and target identical (Q3).

### 1.4 Post headers and the post template
- `scripts/blog_editor.py:111-121` and all three files in `posts/` show both "Blogs" and "Blog" in the menu, or a dead "Notes" link.
- Use the same menu as `blog.html`: About, Work, Blogs (active), Projects, Contact, with `../` paths.
- The template and the multiple-choice post use an emoji theme button. Replace it with the two SVG icons from `index.html:25-31`.
- Keep `<a class="nav-link` links to `../blog.html` with the text `Blogs`. Update the assertion at `tests/blog_editor_test.py:49` only if the class list changes.

### 1.5 Missing GitHub icon in light mode (`assets/css/portfolio.css:494-500`)
Show `.github-logo-dark` in light mode too, with `filter: invert(1)`.

**Check for phase 1:** every `href` and `src` in all pages resolves (200 for web links), the three posts have no dead anchors, tests pass.

---

## Phase 2: Accessibility and behaviour

### 2.1 Light-mode header (`portfolio.css:68-82, 146-161`)
The active link is `#0d5a42` on a dark header (1.7:1). Make the header follow the theme: add tokens `--header-bg`, `--header-text`, `--header-active`. Light: near-white, `#111111`, `#0f6c4e`. Dark: current values. Remove the hard-coded `#f5f3ee` and `#d8f7eb` header colours, including the theme button's hover colours.

### 2.2 Allow zoom
Remove `, user-scalable=no` from `index.html:6`, `blog.html:6`, `photography.html:6`.

### 2.3 Focus rings
Add one rule so every link and button has an instant ring:
```css
a:focus-visible, button:focus-visible, summary:focus-visible { outline: 2px solid var(--accent); outline-offset: 3px; }
```
Do not transition `outline`.

### 2.4 Reduced motion
```css
@media (prefers-reduced-motion: reduce) {
  html { scroll-behavior: auto; }
  *, *::before, *::after { transition: none !important; animation: none !important; }
}
```

### 2.5 Remember the theme
Move the duplicated theme script into `assets/js/theme.js`: use the saved `localStorage` value if present, else the system setting; save on toggle; wrap storage calls in `try/catch`. Include it on every page and in the post template. Remove the inline copies, keeping the other page scripts.

### 2.6 Phone header (below 600px)
Row 1: wordmark and theme button. Row 2: the menu in one line, scrolling sideways if needed. Links at least 44px tall, theme button 44×44 with `flex-shrink: 0`. The page itself must not scroll sideways.

### 2.7 Active menu item (`index.html`, script at the bottom)
"Work" is highlighted while the page is at the top on desktop. Replace the `IntersectionObserver` with: the active section is the last one whose top is above 35% of the window height; at the very bottom it is Contact. Run on load and on scroll.

**Check for phase 2:** at the top of the home page "About" is active; the theme survives moving between pages; Tab shows a visible ring everywhere; the active link is readable (4.5:1 or better) in both themes.

---

## Phase 3: Photography page

### 3.1 Smaller images
The gallery downloads about 15 MB. Make 2000px copies (about 4 MB total) and strip them again:
```bash
mkdir -p files/gallery
```
```bash
sips -Z 2000 -s format jpeg -s formatOptions 78 files/lightroom/*.jpg --out files/gallery
```
```bash
python3 scripts/strip_photo_metadata.py files/gallery/*.jpg
```
Point `photography.html` and the preview at `index.html:96` to `files/gallery/`. Add `width` and `height` to each image, and `loading="lazy"` to all but the first three in the gallery.

### 3.2 Layout (`portfolio.css:519-600`)
Photos are letterboxed on phone and tablet, and the desktop grid has holes. Show every photo uncropped at its own shape using CSS columns: 1 column below 600px, 2 below 1000px, 3 above, with `break-inside: avoid`. Remove the `landscape` spans, fixed row heights, `object-fit: contain` overrides and the empty `.gallery-caption` blocks (markup and CSS). Keep the current photo order.

### 3.3 Alt text and links (`photography.html`)
Link each photo to its own file in `files/gallery/` (not `#`).

| File starts with | Alt text |
|---|---|
| `4-` | A person with a bicycle by a lake, facing palm trees and city towers |
| `2-` | A small green succulent growing among dark stones |
| `6-` | City towers lit at night and reflected on water |
| `7-` | A glass footbridge draped with dry vines |
| `8-` | A small grey and white bird on a wooden roof |
| `9-` | A glass skylight against a blue sky, casting grid shadows |
| `3-` | Flames of a wood fire in the dark |
| `10-` | Close-up of pink carnation petals |
| `1-` | The Milky Way above dark hills |

Look at each image to confirm the description matches. Also delete the empty `<p class="gallery-intro">` and the commented-out template cards.

**Check for phase 3:** no black boxes or holes at 375, 768 or 1440px; tabbing through the gallery announces each photo.

---

## Phase 4: Visual polish

### 4.1 Headings instead of eyebrow labels
- Home: remove the "About" label (the `h1` stays). Turn "Work", "Projects" and "Contact" into `<h2>` headings, sentence case, no letter spacing, about 2rem. Card titles become `<h3>`.
- Photography: remove the "Photography" label.
- Blog: add `<h1>Blog</h1>`; make "News" and "Blogs" `<h2>`.
- Delete the `.eyebrow` rules once unused.

### 4.2 Labels without tracked capitals
For `.top-nav a`, `.portrait-name`, `.featured-badge` and `.blog-meta`: remove `text-transform: uppercase` and `letter-spacing`. The wordmark `.brand` stays as it is.

### 4.3 Decoration
- Remove the two radial gradients on `body` (`portfolio.css:31-40`).
- Remove `backdrop-filter` from the header and make its background solid.

### 4.4 Contact box (`portfolio.css:224-231, 331-335`)
Pills sit inside a bordered box. Remove the border, background and padding from `.contact-box` so only the pills are bordered.

### 4.5 Photography card spacing
The title and text on the photography card sit further apart than on the blog card. Make both cards use the same spacing.

### 4.6 Unused stylesheet
No page uses Font Awesome. Remove its `<link>` from all pages and the post template. Keep the files.

### 4.7 Tokens and small code fixes
- Move colour and font literals in `portfolio.css` into tokens, defined for both themes. The look must not change.
- Use `minmax(0, 1fr)` for grid columns that hold images.

**Check for phase 4:** screenshots before and after differ only as described above.

---

## Phase 5: Reading and details

### 5.1 Post typography
- `.blog-post p, .blog-post li { max-width: 70ch; }`
- In the posts, remove the typed spaces (probably non-breaking spaces) at the start of paragraphs. Change nothing else in the text.
- In the quantum post, make the loose line "Quantum Physics Is Literally in Your Pocket" an `<h2>`.

### 5.2 Blog page
- Put "Read the original report" on its own line.
- Show the news date in words (for example "December 1, 2026"), parsed as a local date so it does not shift a day.
- Replace the middle dots in the news badge and source line with separate lines or commas.
- Style the ScienceDaily link with `--accent`, and drop the arrow from "Read article →".
- `tests/blog_editor_test.py` checks several exact strings in the `blog.html` script. Keep them.

### 5.3 Quantum summary (`assets/data/blog-posts.json`)
It stops mid-sentence. End it after "...even the sunlight that keeps us alive."

### 5.4 Favicon and description
Save as `assets/favicon.svg` and link it from every page and the post template (correct relative paths):
```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96">
  <rect width="96" height="96" rx="20" fill="#0a0a0a"/>
  <ellipse cx="48" cy="48" rx="42" ry="18" fill="none" stroke="#9de2cb" stroke-width="3" transform="rotate(-24 48 48)"/>
  <circle cx="48" cy="48" r="27" fill="#0a0a0a"/>
  <text x="48" y="59" text-anchor="middle" font-family="Arial,sans-serif" font-weight="800" font-size="30" fill="#f5f3ee">TD</text>
</svg>
```
Add a `<meta name="description">` to the home, blog and photography pages, written only from facts already on each page. For posts, use the post summary, and add it to the template.

---

## Not part of this plan

Report these to the owner at the end instead of changing them:

- **Opening text** is long (two dense paragraphs). Suggest a shorter version for approval.
- **Repetition:** contact links appear three times, and the blog has two cards.
- **"Biweekly" posts:** the latest post is November 6, 2026.
- **Typos in posts**, for example "need remove" and "solving humanities problems" in the multiple-choice post.
- **Template feel** (section order, same card style) needs a full redesign.
- **Hallmark rules deliberately skipped:** replacing Inter, tinting pure white, adding `overflow-x: clip`, and its CSS stamp.

## Final report

List what changed per task, which fallbacks you used, what you could not verify, and the items above. Then ask whether to commit and push. Do not include `FIXES.md` in the commit unless asked, because GitHub Pages would publish it.
