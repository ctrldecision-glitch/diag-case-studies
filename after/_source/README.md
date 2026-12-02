# Worth The Journey — After case study

Prepared on branch `after/github-pages-migration`, based on remote `main` commit
`4175182187488da63780693eebc91f1690fb8da9`.

## Hosting and routing

This uses the existing repository's GitHub Pages architecture: legacy Pages,
`main`, repository root, custom domain `cases.ctrlseq.com`. The separate After
route is `/after/` (planned canonical URL `https://cases.ctrlseq.com/after/`).
Neither the existing root Before document, its scripts/styles/assets, nor CNAME
is changed. No workflow, domain, homepage or payment configuration is required.
The route also works under the GitHub project prefix `/diag-case-studies/after/`.
Relative asset URLs support both forms, and normal directory redirects handle
`/after` without a trailing slash. No SPA fallback or root routing rewrite is used.

## Static files served by Pages

- `after/index.html`: pre-rendered document, original component styles, local font
  preloads, and a deferred script reference.
- `after/assets/app-<hash>.js`: original component interactions and bundled React
  18.3.1 / ReactDOM 18.3.1. No Framer runtime, analytics, CDN or remote service is
  needed to run the After page.
- `after/assets/*.woff2`: four deduplicated, unmodified embedded font files.
- The five illustrations/logos/portraits use byte-identical existing files from
  the Before site's `assets/` via `../assets/`. Do not publish `after/` by itself
  into an empty repository without those assets.

`assets-manifest.json` records every original font/image SHA256, reused path,
component source SHA256 and generated runtime hash. No image or font is
regenerated, recompressed or substituted.

## Source and rebuilding

The three `WorthTheJourney*.tsx` files are verbatim copies of the approved After
Framer components, including the latest remaining-page font-ready fix. The
build externalizes their embedded assets without changing their bytes or copy.
It emits raw style contents for React 18 SSR, preventing the escaped-font-CSS
flash previously observed on Framer. The host document retains Framer's 12px
base font size; component typography remains unchanged.

From this `_source` directory, with Node.js 18 or newer:

```sh
npm ci
npm run build
```

The source and build tools are isolated in `_source`, which legacy Jekyll Pages
excludes from its generated site. `node_modules/` and `.build/` are gitignored.
GitHub Pages serves the generated static files and does not need to run Node.
The reproducible build never writes an existing Before file.

## Preserved behavior

Hero/nav entrance timing, reduced-motion support, the six-step scroll-driven
connectors, responsive menus, logo scroll-to-top and reload reading-position
preservation are carried over from the approved components. All booking CTAs
still display “Booking is disabled in this demonstration.” Navigation, contact
and footer destinations remain inert; no booking, form, payment or submission
functionality is activated.

The Framer editor button and “Made in Framer” hosting badge are not case-study
components and are not included in this independent static deployment. They
were excluded only from reference screenshots during content parity checks.

## Review status

The migration was prepared and verified locally, without committing, pushing,
merging, changing Pages settings or deploying. Approval is required before
committing or publishing it. See `VERIFICATION.md` for performed checks.
