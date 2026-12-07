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

### Offline tomato model benchmark

The candidate in `qa/evaluate-tomato-model.py` fits a tomato-specific classifier over frozen MobileNetV2 image features. It distinguishes early blight, Septoria leaf spot, bacterial spot, and other conditions. It uses no API or paid inference. A result is named only if the top class is one of the three diseases, its score is at least 0.80, and it leads the next class by at least 0.40. These scores are model outputs, with no demonstrated calibration for garden photos.

The training set contained 648 PlantDoc tomato images after filtering undersized files and near-duplicates. Training examples were screened against both evaluation sets with perceptual hashes. The 68-image PlantDoc test set returned 11 correct named results and one wrong disease name among 29 target photos. It also returned one false bacterial spot result among 39 controls. The separate 13-image University of Minnesota Extension set returned two correct Septoria matches among nine target photos. It withheld results on the other seven target photos and four controls. On the same Extension set, the previous Pl@ntNet rule triggered the general comparison on one early blight photo. The candidate stays offline because field coverage is low and two PlantDoc photos received the wrong disease name.

To reproduce, install `numpy`, `scipy`, `pillow`, `onnx`, `onnxruntime`, and `scikit-learn`. Supply the [PlantDoc archive](https://codeload.github.com/pratikkayal/PlantDoc-Dataset/tar.gz/5467f6012d78d1c446145d5f582da6096f852ae8), [MobileNetV2 ONNX weights](https://media.githubusercontent.com/media/onnx/models/main/validated/vision/classification/mobilenet/model/mobilenetv2-12.onnx), and a directory with the full-size photos from the early blight, Septoria leaf spot, bacterial spot, late blight, flea beetles, and bacterial speck sections of the [Extension photo guide](https://apps.extension.umn.edu/garden/diagnose/plant/vegetable/tomato/leavesspots.html). Keep the original filenames. For the flea beetle control, use `fleabeetles2_600px.jpg` only. The weight file used here has SHA-256 `c0c3f76d93fa3fd6580652a45618618a220fced18babf65774ed169de0432ad5`.

```sh
python qa/evaluate-tomato-model.py plantdoc.tar.gz mobilenetv2-12.onnx extension-images
```

### Whole-photo and close-up benchmark

The benchmark reports the original center crop and a second method that averages the same model's scores for five views. The second method uses the whole photo and four overlapping crops, generated from the same image. Both methods use the same training images and naming thresholds. There are no service calls or additional uploads.

Use `--field-images cornell-images` to evaluate an additional set. Download the photos listed in [`qa/tomato-cornell-sources.tsv`](qa/tomato-cornell-sources.tsv) into `cornell-images/<label>/` using each URL's filename. These Cornell reference photos are used only for evaluation. The script screens for near-duplicates before fitting, including overlaps with existing holdouts.

The run used 641 training photos and evaluated 99 photos. Both methods were evaluated on the same images within each set.

| Test set | Photos with target diseases | Other photos | Correct names, center / five views | Incorrect names, center / five views |
| --- | ---: | ---: | ---: | ---: |
| PlantDoc | 29 | 39 | 9 / 4 | 2 / 0 |
| University of Minnesota Extension | 9 | 4 | 2 / 2 | 0 / 0 |
| Cornell Extension | 13 | 5 | 2 / 1 | 0 / 0 |

The five-view method removed two wrong names in this run and lost six correct names. Neither method reliably distinguished the three conditions on the Extension sets. The Cornell set contains one bacterial spot example, limiting conclusions for that condition. The comparison remains offline.

### Retaking an unclear disease photo

In the automatic preview, a blurry photo or a scan with no clear match offers **Retake photo** and **Upload another photo** next to the result. The prompt asks for one affected leaf in bright shade. It suggests keeping some nearby green tissue in the frame for tomato or showing the underside of an apple leaf when the spots are clearer there. The tomato reference comparison is available under the prompt. The advice follows the [University of Maryland Extension photo guide](https://www.extension.umd.edu/resource/tips-submitting-photos-ask-extension).

The new photo replaces the previous upload. A response for the older photo is discarded if it arrives during the retake. Taking or uploading the replacement does not spend a scan until the next **Check photo for disease**. The preview continues to use the existing shared allowance and shows the daily limit message when it is reached.
