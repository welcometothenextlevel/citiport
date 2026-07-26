# Citiport website

Static site for Citiport, a Sydney airport, cruise and NDIS shuttle service.
Pure HTML, CSS and vanilla JavaScript — no framework, no build step, no npm.
Deployed on GitHub Pages from `main` / root, so every internal path is
relative (`./css/style.css`, `./assets/img/logo.jpg`, `./about.html`).

## File structure

```
index.html          Homepage
services.html        All 7 services, alternating full-width sections
book.html             3-step booking flow
fares.html            Fixed one-way prices for common routes
about.html            Company story, accreditation, drivers, fleet
contact.html          Phone, email, enquiry form, embedded map
robots.txt / sitemap.xml
.nojekyll             Empty file — tells GitHub Pages not to run Jekyll

css/
  style.css           Shared design system: palette, type scale, spacing
                      scale and every component, as CSS custom properties
                      at the top of the file.

js/
  main.js             Shared behaviour for every page: mobile nav drawer,
                      active nav link, scroll-reveal animation.
  book.js             book.html only — step navigation, validation, the
                      fare estimate, and the pay/request-booking flows.

assets/img/
  logo.jpg            Supplied logo, cropped to remove the black
                      letterboxing baked into the original file.
  1.jpg, 2.jpg          Supplied promotional flyers, used AS SUPPLIED only
                      in the "From our socials" gallery strip on the
                      homepage (natural portrait ratio, clearly framed as
                      social content).
  hero-van1.jpg        Pre-cropped still taken from 1.jpg, showing only
                      clean van photography — the flyer's overlaid text
                      and graphics have been cropped out. Used for the
                      homepage hero and as the airport/fleet section image.
  ndis-van2.jpg         Pre-cropped still taken from 2.jpg, same treatment,
                      used for the NDIS & accessible transport sections.
  favicon.svg           Vector favicon (map-pin mark, brand colours).
  apple-touch-icon.png  180x180 PNG version of the same mark, for iOS.
```

Both `hero-van1.jpg` and `ndis-van2.jpg` were produced with macOS `sips`
(`--cropOffset`), not invented or stock imagery — they're crops of the two
supplied photos, isolating the clean vehicle shot from the flyer artwork
built around it.

## Placeholders to replace before going fully live

Search the codebase for these exact tokens:

| Placeholder | Found in | Replace with |
|---|---|---|
| `[EMAIL]` | every page footer, `contact.html` | Real Citiport contact email |
| `[ABN]` | every page footer | Real ABN |
| `[FORM_ENDPOINT]` | `contact.html` (form `action`), `js/book.js` (top of file) | A real Formspree endpoint, e.g. `https://formspree.io/f/xxxxxxxx` |
| `[STRIPE_PAYMENT_LINK]` | `js/book.js` (top of file) | A real Stripe Payment Link URL, e.g. `https://buy.stripe.com/xxxxxxxx` |

Until `[FORM_ENDPOINT]` and `[STRIPE_PAYMENT_LINK]` are replaced:
- The "Request booking" button on `book.html` and the enquiry form on
  `contact.html` skip the network request and show their confirmation
  state directly — a working demo, not a broken one.
- The "Pay now" button on `book.html` shows an explanatory message
  instead of opening a payment page. No fake card form is ever shown.

## The fare estimate

`book.html`'s step 3 estimate comes from a small zone-to-zone lookup table
in `js/book.js` (`FARE_OVERRIDES` for the named routes that match
`fares.html` exactly, a distance-band formula for everything else). It is
explicitly labelled as an estimate, confirmed by a driver before travel —
not a live distance/traffic API.

## Known content gaps

- **Testimonials** on the homepage are placeholder slots (marked with
  HTML comments in `index.html`) — no fabricated quotes were added.
  Replace the three `quote-block` entries with real passenger feedback.
- **Canonical/OG URLs** assume the site is served at
  `https://welcometothenextlevel.github.io/citiport/`. Update the
  `<link rel="canonical">`, `og:url` and JSON-LD `url` values across all
  pages if a custom domain is added later.

## Local preview

No build step — just serve the folder with any static file server, e.g.:

```
python3 -m http.server 8000
```

then open `http://localhost:8000/`.
