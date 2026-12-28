# muusie.com

Static website for Muusie, the AI lab building Ruums. Plain HTML, CSS and JS, no build step.

- Every page carries `noindex, nofollow`: search engines do not list the site. It is reachable only by its link.
- Do not add a robots.txt that blocks crawling: crawlers must be able to read the noindex tag.

## Structure
- `index.html`: Ruums home (hero, three feature panels, Muusie presentation, footer parade)
- `about.html`, `legal.html`, `contact.html`
- `media/ruums/`: app captures, stickers and wordmark used on the home
- `assets/js/`: GSAP 3.12.5, ScrollTrigger, Lenis 1.1.13
- Fonts (Fraunces, Nunito, SIL OFL) are embedded in each page.

## Get Ruums button
Store and web links live in `assets/js/get-ruums.js` (`LINKS`), shared by every page.
