# muusie.com

Static website for Muusie, the AI lab building Ruums. Plain HTML, CSS and JS, no build step.

- Every page carries `noindex, nofollow`: search engines do not list the site. It is reachable only by its link.
- Do not add a robots.txt that blocks crawling: crawlers must be able to read the noindex tag.

## Structure
- `index.html`: the landing (opening walk, three panels on Ruums, Muusie and questions, campfire). It uses `css/`, `js/`, `img/`, `fonts/` and `video/`, first made for ruums.app (branch `site-ruums-app` of ruums-prototype).
- `about.html`, `legal.html`, `contact.html`
- `email/launch/`: images used by the launch email, keep them
- `media/`: clips (540 x 810, H.264), posters, icons
- `assets/js/`: GSAP 3.12.5, ScrollTrigger, Lenis 1.1.13
- Fonts (Fraunces, Nunito, SIL OFL) are embedded in each page.

## Links
App Store, Google Play and web links are in `js/config.js`. While one is empty, its button says the link will be ready soon. `ios: null` means Ruums is not on the App Store yet: its buttons are hidden and iPhones get the web version. Once it is out, also update "Where can I get it?" in `index.html` (page and JSON-LD) and the Ruums line in `about.html`.
