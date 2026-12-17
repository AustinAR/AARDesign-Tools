# AARDesigns Tools

Build practical browser tools for architects, surveyors and construction professionals. Use UK English, clear labels, explicit units and concise guidance. The owner is Austin Reynolds. The live directory is https://tools.aardesigns.co.uk/. The main portfolio lives in a separate repository.

## Start here

- Read README.md, templates/pages.json, templates/layout.html and build.mjs. Inspect current source and any local changes before editing. Follow the user's current brief and keep changes scoped.
- Use aov/index.html, assets/aov.css and assets/aov.js as a working example. Reuse the design conventions while choosing interactions appropriate to the new tool.
- Prefer static HTML, CSS and vanilla JavaScript. Keep calculations in the browser. Explain any new runtime dependency, external service or data collection before introducing it.

## Add a tool

1. Choose a short lowercase URL slug and matching unique page key. Create SLUG/index.html as a main-content fragment. The layout already supplies the document, header, main wrapper, footer, analytics consent and shared scripts.
2. Register the key in templates/pages.json following the AOV entry. Include path, heading, intro, label, unique title and description. Add version and script when relevant. The template inserts trusted markup directly, so escape metadata and keep user input out of templates.
3. Create assets/KEY.css and, if needed, assets/KEY.js. Use double-quoted absolute /assets/ URLs so the build can fingerprint references. Add a 1200 × 630 social preview at brand/KEY.png. Everything in assets/ and brand/ is public.
4. Add a linked card in the root index.html with a meaningful illustration, short description and clear action. Use a trailing slash for the public route. Check the generated breadcrumb, canonical URL, social tags and sitemap.
5. Keep reusable layout and styles in templates/layout.html and assets/core.css. Keep shared behaviour in assets/site.js and consent handling in assets/consent.js. Scope page-specific rules to avoid changing shared controls.

## Design and accessibility

- Preserve the navy and teal palette, shared typography, spacing, cards, breadcrumb hierarchy, compact coffee button, theme selector and printable light output.
- Let layouts respond to available space. Stack panels before controls become cramped. Avoid page-wide horizontal scrolling. Contain wide tables within a scrollable region.
- Provide visible labels, keyboard operation, visible focus, adequate contrast, meaningful error messages and comfortable touch targets. Show important graph results as text too.
- Keep Device, Light and Dark themes working, including diagrams, dialogs, validation states and printed reports.

## Calculation quality and privacy

- Document assumptions, units, limits and rounding. Validate empty, invalid, zero and boundary inputs. Check results against independent examples. Preserve precision until display.
- For regulatory or safety-related content, verify current primary sources and identify jurisdiction, edition and relevant sections. Distinguish indicative estimates from compliance decisions. Never imply professional sign-off or invent review dates.
- Use fictional test data. Keep project details out of analytics, logs and URLs. Preserve opt-in analytics and withdrawal.
- Each tool needs its own storage keys. All tools share an origin. Preserve the AOV key aov4-register and existing record format. Never replace unreadable stored data with an empty register. The existing AOV load path has a known overwrite risk. Address it explicitly when working on persistence.
- Project import/export, offline caching, accounts, search and recent tools are deferred unless requested. Preserve existing CSV and print features.

## Release review

Before each deployment, assess whether the affected tool needs a version change. Flag changes to calculations, regulatory assumptions, saved data compatibility or substantial features for Austin’s review. Keep routine visual refinements on the current version. Leave “What’s changed” off the shared pages until requested.

## Build, test and deploy

- Run `node build.mjs` from the repository root. It recreates dist, generates pages and search metadata, and fingerprints static assets. Edit source files only. Preview with `python -m http.server 8080 -d dist`.
- Test the directory, new tool and affected existing tools. Check narrow phones from 320px, landscape, tablet, desktop, keyboard navigation and theme switching. Check links, browser errors, assets and print where applicable.
- When AOV behaviour changes, test all five hinge types, drawings, graph interaction and rotation, register, CSV and print with fictional records.
- Cloudflare Workers Builds deploys main automatically to aar-designs-tools using `node build.mjs` then `npx wrangler deploy`. GitHub Pages is disabled. A push to main is a production release. Respect whether the user requested a proposal, implementation or publication.
- Preserve unrelated work. Avoid changing DNS, the portfolio, email or hosting configuration during tool development. Never commit secrets or real project data.
- After publication, verify the affected live URLs and assets. Report what changed, tests run and any unresolved issues. Distinguish local checks from verified live results.
