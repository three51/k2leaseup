# k2leaseup.com: K2 × MTS · FieldSync, 2026 recap and 2027 plan

Static site, no build step. Cloudflare Workers (static assets) deploys this folder.

## Password gate (set this up first)
The whole site sits behind a password. `worker.js` runs before every request; without a valid sign-in,
visitors only see the login page (`login.html`, served at `/login`).

1. Cloudflare dashboard → Workers & Pages → k2leaseup → Settings → Variables and Secrets → Add.
2. Type: **Secret**. Name: `SITE_PASSWORD`. Value: the password you'll give K2. Save.
3. Deploy (below). Until the secret exists, the site answers "password is not set up yet".

To change the password, edit the secret: everyone who signed in with the old one is signed out automatically.
Sign out by visiting `/__logout`. A sign-in lasts 30 days on that browser.

## Deploy
Cloudflare builds from the GitHub repo with Root directory `/k2leaseup` and Worker `k2leaseup`.
Replace the contents of `k2leaseup/` in the repo with this folder and commit to main. Cloudflare rebuilds automatically.
By hand instead: `cd k2leaseup && npx wrangler deploy`.

## What's on the page (top to bottom)
Photo gallery · 2026 recap (map, numbers, top states) · 2027 pivot (Inspect / Maintain / Lease up) ·
bundled offer (SpaceX pop-out, carriers, Find with search rings, Verify walkthrough) · lifecycle ring ·
K2 site locator with TowerFit (live map, search, Polk City twin flow) · request-access banner · contact.

## Files
- index.html: the page
- login.html, worker.js: the password gate (worker.js is never served to visitors)
- k2-map.js, k2-sites.json: live map and K2's site list (Nov 2025)
- support.js, _ds/: page runtime and base styles
- assets/: logos, gallery photos, maps, twin screenshots, TowerFit icon

## Common edits (search index.html)
- Request-access link: app.fieldsync.io/sites/collections
- Live twin link: app.fieldsync.io/twin/share
- Gallery captions: `gallery = [`
- 2026 numbers: 592 / 44 / ~700 in the "year in numbers" tiles
- The "Mockup" bar with steps 1–5 at the very top is a demo control (hidden on phones). Delete the `pp-toolbar` block to remove it.

Loads React, Leaflet and markercluster from unpkg.com, and map tiles from Esri.
