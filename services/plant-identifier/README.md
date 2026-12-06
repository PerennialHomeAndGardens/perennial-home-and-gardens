# PHG photo identification

The GitHub Pages frontend uses a separate Cloudflare Worker. Set up the Worker on Workers Free and use a Pl@ntNet Free account. Keep the Pl@ntNet account on its free plan. Plant and disease scans share a single 500-request quota. The SQLite Durable Object counts attempts against one UTC day and rejects requests after the limit.

Deploy this directory with Wrangler and add the Pl@ntNet API key through the Cloudflare secret prompt or dashboard as `PLANTNET_API_KEY`. Set the `phg-plant-scan` meta tag in `tools/plant-identifier/index.html` to the deployed Worker’s HTTPS base URL. Keep the API key out of Git and out of the frontend. The Worker allows the PHG production domain and its www alias. The public page uses the deployed Worker for plant identification. The public health check stays guided while the photo disease trial is being evaluated.

## Disease photo trial

Set the `phg-disease-scan` meta tag to `enabled` in a local preview to exercise the trial. Leave it absent in production during evaluation. The trial accepts one close-up of an apple or tomato leaf and one observed feature. With **None of these or unsure**, the user can proceed to the guided health check without spending a scan.

The trial uses the same shared daily quota as plant photo ID. It only names a possible cause if the strongest provider result agrees with the observed feature and leads competing causes. These provisional cutoffs are not diagnostic probabilities. An empty result gives no assurance that a plant is healthy.

The Extension references and supported features live in `app-assets/plant-disease-evidence.json`. Validate the Worker logic with `node --test disease-evidence.test.mjs` from this directory. When assessing field accuracy, record the older photo-only result and the trial result on the same images. Include healthy controls, wrong crops and similar diseases. Distinguish source-labeled observations from clues entered by a gardener who does not know the diagnosis. Avoid using previously inspected examples to establish out-of-sample accuracy.

Saved health reports contain observations and results. The browser only sends a photo when the user requests an external scan.

### Trial results

The first comparison used seven previously untested, labeled leaf photographs from University of Maryland Extension, University of Minnesota Extension, and a Creative Commons apple scab observation by James Lindsey. The photo-only route returned the labeled condition on two. The photo-and-clue route returned the labeled condition on five, with no competing conditions shown. Both methods withheld a finding on four controls, including two healthy tomato photos, hawthorn rust submitted as apple, and a tomato leaf submitted as apple.

The field-reference runner supplied the clue described for the known condition. The result tests whether the two signals can agree when the clue is correctly supplied. It does not measure how often a gardener will select that clue without knowing the diagnosis. The trial missed a Septoria example and a cedar-apple rust example. Keep it off on the public page pending blinded tests with more field photos and look-alikes.

### Automatic photo preview

Set the `phg-disease-scan` meta tag to `automatic` in a local preview connected to a Worker built from this branch. Enter Apple or Tomato and add one close-up of an affected leaf. The preview sends one request to `/disease-photo` with the crop and image. It asks for no symptom selection and uses the same free scan quota. Only a provider-leading result supported for the crop can appear. The result includes an Extension reference. If the image is blurry or the match is unclear, the page asks for a sharper photo.

On 23 previously reviewed PlantDoc photos, the production photo route matched 3 of 15 target cases and showed no false matches on eight controls. Explicitly marking the photo as a leaf and using the preview ranking rule matched 7 of 15 target cases. It also mislabeled one tomato bacterial spot control as early blight. The live comparison used the existing clue route to query each candidate for a crop. The clue filters the provider response and is never sent to the provider, so this measures the proposed photo-only ranking without deploying `/disease-photo`. Requiring the same answer from the original and a center crop dropped correct matches to 6 and retained the false match. The preview sends the original image. The public page keeps the preview disabled.

A second PlantDoc set excluded the previous source paths and exact image hashes. After removing one image with its diagnosis printed on it, the preview rule matched 4 of 11 target cases, returned a different disease on two, and withheld a match on five. It also mislabeled one of eight controls as early blight. Both incorrect target matches were Septoria leaf spot presented as early blight. Keep automatic matching in preview until it can distinguish these tomato look-alikes and reproduce that improvement on a separate test set.

### Tomato leaf spot comparison

When either supported tomato condition passes the existing photo rule, `/disease-photo` returns a tomato leaf spot comparison instead of naming one disease. The preview shows what to look for and links to Extension photos for early blight, Septoria leaf spot, and bacterial spot. A usable tomato photo that yields no clear match has an optional collapsed comparison and no suggested identification. Apple recommendations and the clue-assisted trial use their existing paths.

Replaying the two PlantDoc trials, the comparison appeared for 9 of 17 tomato photos labeled with one of the three conditions and none of eight other tomato photos. Four of those nine had previously been given a wrong disease name. The same provider rule was checked on 13 separately sourced University of Minnesota Extension tomato reference photos. It triggered on one of nine photos of the three comparison conditions and none of four controls (late blight, flea beetles, and bacterial speck). The group result reduces false specificity. Coverage and disease-level differentiation still need work before public release.
