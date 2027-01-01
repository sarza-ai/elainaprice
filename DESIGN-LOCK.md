# Design lock

The approved design for [elainaprice.com](https://www.elainaprice.com) is the site as it exists on `main` at commit:

`d34ec50b6f61f67e6eafa6a0a7a9988329558075`

That commit is the approved design. Baseline screenshots of every locked view live in `design-lock/baseline/`.

## Rule

Once a page is approved, it is locked.

No agent changes its layout, design, CSS, components, section order, spacing, or copy structure unless Jared asks for that specific change, or explicitly allows judgment calls on named parts.

Routine updates change data and content only. Each routine update gets a 390px and 1280px screenshot check against the baseline before it is called done.

## Locked views

Capture and compare these views at **390px** and **1280px** wide:

| View | URL |
| --- | --- |
| Home | `/` |
| Expertise | `/#page-overview` |
| Testimonials | `/#page-testimonials` |
| Portfolio | `/#page-portfolio` |
| Blog | `/#page-blog` |
| Connect | `/#page-connect` |
| Blog post | `/#blog-24` |
| CV | `/cv/` |

## Visual check

From the repo root, one command:

```bash
./design-lock/check.sh
```

The check serves the local site, takes screenshots at 390px and 1280px, and diffs them against `design-lock/baseline/`. GitHub Actions runs the same check on pull requests. It does not change the Vercel deploy.

## Approved layout changes

When Jared asks for a specific layout or design change:

1. Make only the named change.
2. Refresh the baseline screenshots.
3. Log the change in the table below.

Refresh baselines from the repo root after the approved change is in place:

```bash
npm --prefix design-lock ci
npx --prefix design-lock playwright install chromium
npm --prefix design-lock run baseline
```

Then update the approved commit SHA at the top of this file to the new `main` HEAD after that change lands.

## Change log

| Date | Commit | Change |
| --- | --- | --- |
| 2027-01-01 | `d34ec50b6f61f67e6eafa6a0a7a9988329558075` | Initial lock. Current `main` is the approved design. |
