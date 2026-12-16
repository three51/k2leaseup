# k2leaseup.com — K2 Site Locator with Tower Fit

Static site, no build step. Replaces the old single-file bundle.

## Deploy (Cloudflare, same Worker as before: k2-twin-mockup)
    cd k2leaseup
    npx wrangler deploy

Any static host works too (Netlify, GitHub Pages, S3): upload the folder contents to the site root.
It must be served over http(s); opening index.html from disk won't load the site list.

## Files
- index.html ............ the page (map, popup, email/password gate, twin view, Tower Fit banner)
- k2-map.js ............. live map: Leaflet + clustering, pins, search fly-to
- k2-sites.json ......... 1,259 K2 sites from K2's Nov 2025 list; "data": true = Tower Fit pin, "twin": true = Polk City
- support.js, _ds/ ...... page runtime and design-system styles
- assets/ ............... K2 logo, twin renders, FieldSync logo

## Common edits
- Tower Fit / request-access link: search index.html for app.fieldsync.io/sites/collections
- Live twin link: search index.html for app.fieldsync.io/twin/share
- Which sites show the "+" pin: set "data" on sites in k2-sites.json
- Banner numbers (1,259 / 422 / 50) are typed into index.html; update them if the JSON changes

Loads React, Leaflet and markercluster from unpkg.com and map tiles from Esri, so the host needs normal internet access.
