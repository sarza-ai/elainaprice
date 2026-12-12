# Current Task

Home page redesign is on branch `cursor/editorial-home-redesign-a02c`, opened as a pull request for a Vercel preview. Do not merge to `main` until Jared and Elaina approve the preview. `main` is unchanged.

# Summary of Work Completed

The home page (the `.landing` block in `index.html`) was restyled to follow the editorial layout of the Nabela Noor Home about page, using Elaina's own words, photo, and navigation.

Top to bottom:

* Transparent header with a centered, widely spaced "ELAINA PRICE" wordmark (Cormorant Garamond).
* Full-width hero using the existing `20210703_112800.jpg`, warmed slightly, with an original "Established 2014" seal. The year comes from the bio (Ethos Properties, founded 2014).
* Centered heading: tracked caps "ABOUT" plus the name in a high-contrast italic (Bodoni Moda), then the exact tagline "Redefining Expertise in Real Estate".
* The three bio paragraphs, unchanged, in a narrow centered column (Questrial).
* Taupe rules (`#bba491`) on the warm paper background (`#f4f2ec`).
* Explore row linking to Expertise, Testimonials, Portfolio, Blog, and Connect.
* A Subscribe block that posts to the existing `/api/subscribe` function. The blog page form uses the same `subscribeEmail` handler, now scoped to whichever form was submitted.
* Footer with a large faint wordmark, the five links again, and "© Elaina Price 2026".

Subpages, blog hash links (`#blog-14`), `/cv`, `rss.xml`, and the sign-up API were not restructured. The house mark in the corner is hidden on the home page and still returns home from a subpage.

# Current State

* Working branch: `cursor/editorial-home-redesign-a02c`.
* `main` was not pushed and was not merged.
* Only `index.html` and this handoff changed.

# Decisions Made

* Kept the split-screen subpages (white panels, Cormorant and Jost) as they were. The new palette and type are scoped to `.landing`.
* Used free Google fonts that echo the reference roles: Cormorant Garamond for thin caps, Bodoni Moda italic for the name, Great Vibes for the Subscribe heading, Questrial for body and UI.
* The newsletter asks for email only, because `/api/subscribe` stores an email and a honeypot field. It does not collect a first name.
* The seal is original type in a circle, not a copy of the reference badge.

# Files Modified

* `index.html` — home page markup, home page CSS, and the shared subscribe handler.
* `HANDOFF.md` — this note.

# Remaining Work

Review the Vercel preview on a phone and on a desktop. If the hero crop or the wordmark over the photo should change, that is a small CSS tweak (`object-position` on `.hero img`, and `.wordmark`).
