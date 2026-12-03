# PHG photo identification

The GitHub Pages frontend uses a separate Cloudflare Worker. Set up the Worker on Workers Free and use a Pl@ntNet Free account. Keep the Pl@ntNet account on its free plan. Plant and disease scans share a single 500-request quota. The SQLite Durable Object counts attempts against one UTC day and rejects requests after the limit.

Deploy this directory with Wrangler and add the Pl@ntNet API key through the Cloudflare secret prompt or dashboard as `PLANTNET_API_KEY`. Set the `phg-plant-scan` meta tag in `tools/plant-identifier/index.html` to the deployed Worker’s HTTPS base URL. Keep the API key out of Git and out of the frontend. The Worker allows the PHG production domain and its www alias. On the build branch, the meta tag is empty, so the site shows the public Pl@ntNet and Garden Library links and still serves the fully local guided health check.

Before merging to the production branch, verify the configured Worker on a PHG origin with labeled outdoor plant photos. Confirm a species match, a supported disease match, a no-match case and a handled quota response. Then verify the mobile path on the live page.

The symptom check uses crop and visible clues to suggest possibilities. It also gives a direct Extension reference. Photo-based disease suggestions are limited to the selected crop’s matching codes and are presented as clues. Saved health reports contain observations and results but no photos. The page describes when a scan sends a photo to Pl@ntNet. Photos are resized in the browser and re-encoded as JPEG before sending.
