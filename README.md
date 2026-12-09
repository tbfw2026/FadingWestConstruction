# Fading West Construction website

Static site for Fading West Construction (FWC): Home, Services, Team, Portfolio and five project pages. The business-card QR code points to the Home page.

Exported from the FWC design canvas. Plain HTML, CSS and JavaScript, with no build step and nothing to install.

## Pages

| File | Page |
|---|---|
| `index.html` | Home |
| `services.html` | Services |
| `team.html` | Team |
| `portfolio.html` | Portfolio, with filter buttons and the project map |
| `the-farm.html` | The Farm, Buena Vista |
| `the-midland.html` | The Midland Apartments, Buena Vista |
| `quartz-at-poncha-meadows.html` | Quartz at Poncha Meadows, Poncha Springs |
| `sawtooth.html` | Sawtooth, Gunnison |
| `anvil-townhomes.html` | Anvil Townhomes, Silverton |

## Folders

- `css/tokens.css`: Fading West colors, type and spacing.
- `css/fwc.css`: all shared site styles.
- `js/dc-lite.js`: a small runtime that renders each page's template and runs its interactions (tabs, hover panels, galleries, filters, the contact form steps, scroll reveals). Each page's own logic sits in a `<script>` at the bottom of that page, and its markup sits in `<template id="page">`.
- `assets/`: every photo, illustration, logo and video. Files are named by ID; the pages reference them directly.
- The Home and Portfolio maps are the live Google My Maps embed, so edits to that map show on the site automatically.

## Run it locally

Serve the folder (opening the files straight from disk can block some features):

```
python3 -m http.server 8000
```

Then visit http://localhost:8000.

## Publish with GitHub Pages

1. In the repository, go to **Settings › Pages**.
2. Set the source to **Deploy from a branch**, choose `main` and `/ (root)`, and save.
3. To use a custom domain such as `fwc.fadingwest.com`, enter it on the same page and add the DNS record GitHub shows you.

## Before launch

- **Contact form.** The form walks through both steps and shows a thank-you, but it doesn't send anything yet. Connect a form service (Formspree, Basin or similar) in the `formSend` function in each page's script. Step 1 collects name, phone, email and project ZIP; step 2 collects `service` and `project`.
- **Placeholders to fill in** (search the HTML for `[`):
  - `[FWC phone]` and `[FWC email]` in the footer, plus the `tel:` and `mailto:` links next to them.
  - Social links marked `[add link]` in every footer.
  - Team page: remaining last names, titles, licenses and certifications, project names.
  - The Midland: `[confirm current status]`.
  - Portfolio placeholder cards (`[Location]`, `[Stat label]`).
- **Fonts.** Saira and Montserrat load from Google Fonts.
