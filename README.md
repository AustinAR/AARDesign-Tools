# AARDesigns Tools

Cloudflare Workers Builds deploys main with `node build.mjs` then `npx wrangler deploy`. Only dist is published at https://tools.aardesigns.co.uk/. GitHub Pages is disabled. Preview with `python -m http.server 8080 -d dist` after building.

## Adding a tool

Add a page entry to templates/pages.json. Its path points to an HTML fragment containing the main content only. Use a unique key with matching assets/KEY.css and brand/KEY.png (1200 × 630). Specify an optional script and version. Use trusted, HTML-escaped page metadata. Add a directory card in index.html. The shared template supplies navigation, SEO, consent and footer. The build generates sitemap.xml, robots.txt and versioned asset URLs for double-quoted /assets/ references. All files in brand and assets are public.

Keep the aov4-register key and record format stable. Test with fictional records, including print, graph, all hinge types and CSV. Check dark and light modes, keyboard navigation, narrow phones and desktop. All tools share the same origin and browser storage.
