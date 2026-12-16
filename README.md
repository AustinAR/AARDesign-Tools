# AARDesigns Tools

## Cloudflare Workers Builds

Connect this repository to aar-designs-tools, production branch main, root /. Build with `node build.mjs` and deploy with `npx wrangler deploy`. Only dist is uploaded. Keep shared public files in assets/ and only public files in each tool directory.

Check / and /aov/ on the Worker preview before attaching tools.aardesigns.co.uk as a custom domain. Replace the GitHub Pages CNAME at cutover. Keep GitHub Pages available for rollback until HTTPS and both routes are verified.

## Updating the calculator

Replace `aov/index.html` and preserve the `aov4-register` storage key and record format. Test all five hinge types, the drawings, graph, local register, CSV and print preview with fictional data before release.

## Adding tools

Create `tool-name/index.html`, link back with `../`, and add a card linking to `tool-name/` in the root `index.html`. Use relative links and a separate storage key for each tool. Keep all code on this origin trusted because tools share browser storage.

