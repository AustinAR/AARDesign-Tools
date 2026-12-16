# AARDesigns Tools

## Cloudflare Workers Builds

Connect this repository to aar-designs-tools, production branch main, root /. Build with `node build.mjs` and deploy with `npx wrangler deploy`. Only dist is uploaded. Keep shared public files in assets/ and only public files in each tool directory.

GitHub Pages is disabled. Check / and /aov/ on tools.aardesigns.co.uk after deployment.

## Updating the calculator

Replace `aov/index.html` and preserve the `aov4-register` storage key and record format. Test all five hinge types, the drawings, graph, local register, CSV and print preview with fictional data before release.

## Adding tools

Create `tool-name/index.html`, link back with `../`, and add a card linking to `tool-name/` in the root `index.html`. Use relative links and a separate storage key for each tool. Keep all code on this origin trusted because tools share browser storage.


## Shared styles and caching

Use the page stylesheet followed by /assets/core.css for shared colours, header, navigation, footer and consent UI. Load /assets/consent.js once with defer. Keep calculator logic and styles local to the relevant tool. Use double-quoted absolute /assets/ URLs in HTML. The build fingerprints top-level CSS, JS and PNG files and generates immutable cache headers. Preview dist over HTTP after running node build.mjs.
