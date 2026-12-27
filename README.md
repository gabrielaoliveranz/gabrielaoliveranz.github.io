# Gabriela Olivera, Data Analyst: website

![Website home page with Dot, the chat assistant, open in the corner](assets/preview/home-with-dot.png)

[![Checks](https://github.com/gabrielaoliveranz/gabrielaoliveranz.github.io/actions/workflows/checks.yml/badge.svg)](https://github.com/gabrielaoliveranz/gabrielaoliveranz.github.io/actions/workflows/checks.yml)

Website for Gabriela Olivera, Data Analyst: a data analysis consultancy for
New Zealand small businesses, based in Mount Maunganui. No build step:
hand-written semantic HTML, shared styles and CI checks, the same approach as
the [Terroir case study](https://github.com/gabrielaoliveranz/terroir-case-study).

## Pages

| Page | Status |
| --- | --- |
| `index.html` (`/`) | Live, consultancy home: services, how it works, case studies, privacy, FAQs, newsletter, contact |
| `work/index.html` (`/work/`) | Live, data projects (Terroir, Apophenia, CATCHMENT and more) |
| `small-business/index.html` (`/small-business/`) | Redirect stub to `/` (noindex), kept so old links still work |
| `case-studies/litchfields-grain/index.html` (`/case-studies/litchfields-grain/`) | Live, linked from the home page |
| `privacy/index.html` (`/privacy/`) | Live, linked from every page's footer |
| `newsletter/index.html` (`/newsletter/`) | Live, all Plain Numbers issues as a carousel, plus the sign-up form |
| `newsletter/best-customers/index.html` (`/newsletter/best-customers/`) | Ready, web version of Plain Numbers issue 6 (goes out 26 Jan 2027), who actually pays your bills; not linked or in `sitemap.xml` until it goes out |
| `newsletter/hour-worth/index.html` (`/newsletter/hour-worth/`) | Ready, web version of Plain Numbers issue 5 (goes out 12 Jan 2027), what your hour is really worth; not linked or in `sitemap.xml` until it goes out |
| `newsletter/margin-vs-markup/index.html` (`/newsletter/margin-vs-markup/`) | Live, web version of Plain Numbers issue 4 (15 Dec 2026), margin versus markup; linked as the latest issue from the newsletter section |
| `newsletter/predict-your-income/index.html` (`/newsletter/predict-your-income/`) | Live, web version of Plain Numbers issue 3 (1 Dec 2026), forecasting next month's income |
| `newsletter/ai-and-customer-data/index.html` (`/newsletter/ai-and-customer-data/`) | Live, web version of Plain Numbers issue 2 (17 Nov 2026), AI and customer data |
| `newsletter/costs-went-up/index.html` (`/newsletter/costs-went-up/`) | Live, web version of Plain Numbers issue 1 (27 Oct 2026) |
| `terms/index.html` (`/terms/`) | Live, linked from every page's footer |
| `404.html` | Live, deliberately not in `sitemap.xml` (`noindex`) |

Every indexable page that is live is listed in `sitemap.xml`.

## Dot, the chat assistant

Every page has Dot in the bottom corner: a small assistant that answers
visitors' questions about Gabriela's services. It is one script,
`assets/dot.js` (it loads `assets/dot.css` itself), added after `menu.js`
on each page.

- Suggested questions are answered from the script itself, with no AI call.
- Typed questions go to a Cloudflare Worker (repo `microapps`, folder
  `dot-assistant`), which answers with Claude using only the facts and
  rules Gabriela wrote. The API key lives in Cloudflare, never in this repo.
- If Dot can't answer a question about Gabriela's work, it says so and the
  question is emailed to her (emails and phone numbers removed) so she can
  add the answer to the Worker.
- Dot gives the starting ("from") prices, asks interested visitors up to four
  short questions with tap-to-answer replies, and recommends one plan.
- "Send my details to Gabriela" opens a small form inside the chat. Nothing
  is sent unless the visitor ticks the consent box; the details go by email
  to Gabriela's inbox, never to the AI.
- "Book a 20-minute call" opens Gabriela's Cal.com page in a new tab (name and
  email filled in only after the form was sent with consent). Without a
  booking page it opens the site's contact form.
- Nothing typed in the chat is stored. Only anonymous counts are kept
  (GoatCounter events `dot-open`, `dot-question`, `dot-contact`, `dot-lead`,
  `dot-book`, plus totals on the Worker, shown on Gabriela's private numbers
  page). The privacy policy describes it (section 02, "When you chat with
  Dot", "When you send your details through Dot", "When you book a call", and
  sections 06 and 07). Dot's rules on prices and results are in the terms
  (section 05).
- "Get in touch with Gabriela" opens the site's own contact form.
- After changing `dot.js` or `dot.css`, bump `?v=` on the script tag in
  every page so browsers load the new version.

## Structure

```
gabrielaoliveranz.github.io/
├── index.html
├── 404.html
├── work/index.html
├── small-business/index.html          # redirect to / so old links still work
├── case-studies/litchfields-grain/index.html
├── privacy/index.html
├── terms/index.html
├── newsletter/<issue>/index.html       # web versions of Plain Numbers issues
├── favicon.ico                        # root icon for search engines (the pages link assets/favicon.png)
├── CNAME                              # custom domain: gabrielaolivera.nz
├── google081f77d423ca3a8e.html        # Google Search Console verification, keep as is
├── pinterest-41646.html               # Pinterest domain verification, keep as is
├── sitemap.xml
├── robots.txt
├── assets/
│   ├── chrome.css                     # shared header, footer, contact form, fonts and mobile menu (every page)
│   ├── v3.css / v3.js                 # styles and scripts for the home and case study pages (October 2026 redesign)
│   ├── menu.js                        # mobile menu behaviour (every page)
│   ├── dot.js / dot.css               # Dot, the chat assistant in the corner (every page)
│   ├── site.css / site.js             # base styles and scripts for the work, privacy, terms, newsletter and 404 pages
│   ├── pro.css                        # editorial layer on top of site.css for those pages
│   ├── case-study-v2.css              # previous case study styles (no longer loaded)
│   ├── newsletter.css                 # extra styles for newsletter issue pages
│   ├── styles.css                     # previous design's stylesheet: no page loads it, but check:og-card
│   │                                  # still reads --accent from it (see NEXT-STEPS.md)
│   ├── favicon.png
│   ├── email/                         # images used by the newsletter emails
│   ├── fonts/                         # self-hosted Archivo, Source Sans 3, Source Serif 4, IBM Plex Mono
│   │                                  # and Bricolage Grotesque (no Google Fonts requests)
│   ├── images/                        # headshot, project screenshots, logos, OG cards
│   │   └── case-studies/              # client logo and dashboard images for the case study
│   └── preview/home-with-dot.png      # this README's cover image
├── scripts/                           # html, link, a11y, overflow, contrast, asset,
│                                      # canonical, footer and OG card checks, plus the OG card generator
├── .github/workflows/checks.yml       # runs the checks on every push
├── package.json / package-lock.json
├── .htmlvalidate.json / .htmlvalidateignore
├── .gitattributes / .gitignore
├── LICENSE.md
└── NEXT-STEPS.md                      # what's pending
```

Working notes for editing the site (`CLAUDE.md`) and the Litchfields Grain
case study PDF are kept locally and are not part of this repository.

## Replacing content later

- `assets/images/headshot.jpg`: 800×800px, square crop
- Project screenshots in `assets/images/`: 1600×900px (16:9) or 1600×1000px
- The CV is not published on the site (removed 30 Oct 2026). It is sent
  directly on request.

## Local preview

```bash
npm install
npm run serve   # http://localhost:8080 (no caching, so edits show on refresh)
```

## Checks

```bash
npm run check   # html-validate, linkinator, axe-core, overflow, contrast states, asset paths,
                # untracked files, OG cards, canonical URLs, footer (CI runs all of these
                # except the small-business OG card check)
```

## Regenerating the OG cards

`assets/images/og-card.png` and `assets/images/og-card-small-business.png`
are rendered from templates in `scripts/`, not hand-edited. The case study
card (`assets/images/og-card-litchfields-grain.png`) is a static image with
no generator.

```bash
npm run generate:og-card                  # work page card (og-card.png)
npm run generate:og-card:small-business   # home page card (og-card-small-business.png)
```

## Live

https://gabrielaolivera.nz/

## Licence

CC BY 4.0, see [LICENSE.md](LICENSE.md).
