# Fading West Construction website

Static site for Fading West Construction (FWC): Home, Team, Portfolio and four project pages. The business-card QR code points to the Home page.

Plain HTML, CSS and a small JavaScript file. There is no build step and nothing to install.

## Pages

| File | Page |
|---|---|
| `index.html` | Home |
| `team.html` | Team |
| `portfolio.html` | Portfolio, with filter buttons |
| `the-farm.html` | The Farm, Buena Vista |
| `the-midland.html` | The Midland Apartments, Buena Vista |
| `quartz-at-poncha-meadows.html` | Quartz at Poncha Meadows, Poncha Springs |
| `sawtooth.html` | Sawtooth, Gunnison |

## Folders

- `css/fwc.css`: all shared styles. Page-specific layout sits inline on each element.
- `js/site.js`: contact form steps, the Home "Who we build for" slideshow, parallax on every full-width photo, the project photo lightbox and the Portfolio filters.
- `images/`: every photo and logo, already sized for the web.
- The Portfolio map is the live Google My Maps embed, so edits to that map show on the site automatically.

## Run it locally

Open `index.html` in a browser. To test it the way it will run online, serve the folder:

```
python3 -m http.server 8000
```

Then visit http://localhost:8000.

## Publish with GitHub Pages

1. Push this folder to the root of a GitHub repository.
2. In the repository, go to **Settings › Pages**.
3. Set the source to **Deploy from a branch**, choose `main` and `/ (root)`, and save.
4. To use a custom domain such as `fwc.fadingwest.com`, enter it on the same page and add the DNS record GitHub shows you.

## Before launch

- **Contact form.** The form walks through its two steps and shows a thank-you, but it doesn't send anything yet. Create a form endpoint (Formspree, Basin or similar), then paste its URL into `FORM_ENDPOINT` at the top of `js/site.js`. The form sends `first_name`, `last_name`, `phone`, `email`, `location` and `project`.
- **Placeholders to fill in** (search the HTML for `[`):
  - `[FWC phone]` and `[FWC email]` in the footer of every page, plus the `tel:` and `mailto:` links next to them.
  - Social links in the footer, which point to `#contact` for now.
  - Team page: headshots, bios, years, credentials, the Director of Construction's name, and titles for Max Munyan and Matt.
  - Home "Who we build for" copy, which is still placeholder text.
  - Project facts marked `[confirm …]` on The Midland, Quartz and Sawtooth pages.
  - Portfolio placeholder cards: Fading West Building Systems, Single-family homes, Garages & ADUs.
- **Fonts.** Saira and Montserrat load from Google Fonts.
