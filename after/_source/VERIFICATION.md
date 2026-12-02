# Migration verification — 2 December 2026

## Scope and baseline

- Repository: `ctrldecision-glitch/diag-case-studies`.
- Base: remote `main`, `4175182187488da63780693eebc91f1690fb8da9`.
- Local preparation branch: `after/github-pages-migration`.
- Existing Pages API configuration verified read-only: legacy build, `main`, `/`,
  CNAME `cases.ctrlseq.com`.
- Reference: the fully rendered `https://polite-condor-901989.framer.app/` and
  the approved three component sources in the existing workspace.
- Changes are confined to the new `after/` directory. All 159 existing tracked
  files, including Before HTML/CSS/JS, original assets and CNAME, were compared
  byte for byte with the base commit and are unchanged. No CTRLSEQ homepage or
  payment files or settings were modified.

## Performed checks

Headless Chromium was used at these exact viewport sizes:

| Width | Height |
| --- | --- |
| 1440 | 1000 |
| 1024 | 1000 |
| 768 | 1024 |
| 390 | 844 |
| 320 | 740 |

At all five sizes:

- Compared the complete narrative/footer copy with the live After page: exact
  normalized-text match, including all six steps.
- Compared selected nav/hero/section positions, dimensions, font families,
  weights, sizes, letter spacing, line height, colors, padding, margins,
  alignment and borders: no differences above 0.5px in geometry, no computed
  typography/style differences.
- Verified all local images decode and font faces load. Every runtime image/font
  payload matches the original embedded SHA256; five images reuse existing
  Before asset files, and four font payloads are externalized unchanged.
- Tested fresh loads and cache-disabled hard reloads. Visible text always uses
  its loaded custom font, without the former fallback-font flash. No measured
  cumulative layout shift in these load/reload checks.
- Confirmed hero and navigation entrance transforms occur and Maya's original
  entrance behavior is retained.
- Checked responsive desktop dropdowns, mobile menu/submenu/back/Escape, body
  scroll-lock cleanup, and the six-step SVG routes and scroll-driven drawing.
- Confirmed mobile connector stroke is 1.3px and desktop/tablet is 1.6px, as in
  the approved source.
- Clicked all four booking CTAs: exactly one original disabled-booking message
  appears, using the existing DIAG Geist font. No active `a[href]`, form or input
  exists in the demo. Contact, service, blog/about and footer links stay inert.
- Reloaded at scroll position 3500: reading position preserved, no exposed
  return to the hero, no leaked restoration overlay/reserve.
- Used footer logo scroll-to-top and reloaded: position remains at the hero.
- Confirmed no horizontal overflow, failed resource responses, page/console
  errors or external runtime requests. External requests were blocked during
  the static-page functional checks.

Additional checks:

- Touch-enabled Chromium at 390px and 320px: actual touch-event swipe scrolling,
  mobile menu/submenu/back taps, and keyboard activation of a booking CTA.
- Reduced-motion preferences: hero, Maya and nav entrance transitions disabled
  as in the original components.
- Routing under `/after/`, `/after`, `/after/index.html`,
  `/diag-case-studies/after/` and `/diag-case-studies/after`: correct document,
  directory redirects and successful local asset requests.
- Direct encoded section-hash navigation and reload locate the correct section
  at both custom-domain-root and GitHub project-prefix forms.
- Rebuilt twice: generated HTML, JS, fonts and manifest are byte-identical.
  Bundled React MIT notices remain in the generated script.

## Rendered visual review

Actual desktop (1440px) and mobile (390px) screenshots were inspected for the
hero, outcomes, connected steps, proof, coach-support section, primary pricing
and footer. All 14 corresponding section screenshot pairs are pixel-identical
to the live reference in the same Chromium environment.

Only the reference's Framer editor button and “Made in Framer” hosting badge
were hidden during those comparisons. No case-study text, asset or component
was masked. Those hosting overlays are not included in this static deployment.

Screenshots and machine-readable parity/functional results are retained at
`/workspace/after-pages-review/` in the review workspace.

## Limitations and approval gate

- Chromium desktop/mobile/touch emulation was tested; native Safari and Firefox
  were not tested.
- The new production `/after/` URL cannot be verified on GitHub Pages until a
  deployment is authorized and completed. Routing was verified on local static
  servers with both relevant path layouts.
- No implementation blockers remain. No commit, push, merge, Pages configuration
  change or deployment has been performed. The prepared changes await approval.
