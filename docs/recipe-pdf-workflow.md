# Perennial Recipes: Garden to Table Forever Collection

Wayne's standing requirement, confirmed December 18, 2026:

- Forever means the collection stays active and grows as recipes are added. Do not invent a fixed update schedule or guarantee a number of future additions.
- Every new recipe needs an individual illustrated, printable PDF in the approved style. A recipe update is incomplete until its PDF is created and a downloadable copy is given to Wayne so he can upload it to the existing Google Drive collection.
- Treat Wayne's cooking instructions as authored source content. Preserve ingredients, amounts, temperatures, times and all steps when formatting; do not silently rewrite them or claim kitchen testing.
- Add new or changed recipe PDFs to `recipes/pdfs/<recipe-id>.pdf`. Keep the recipe download link working and bump cache keys when a PDF or its images change.
- Use a white US Letter page, the dark-letter logo on a light background, a thin botanical divider, and Garden to Table branding. Keep body text readable. Prefer one page; use a second page instead of clipping or shrinking excessively.
- Show the finished dish prominently, the ingredient photo above the ingredient list, and a matching image for every numbered Start Cooking step. Keep photographs proportional. Photos are illustrations, not measurement references.
- Link the top logo to https://perennialhomeandgardens.com/ and the footer to https://perennialhomeandgardens.com/recipes/.
- File each recipe once: use its named site collection when present, otherwise its site recipe category. Do not inflate the recipe count by duplicating recipes into multiple sections.
- Include all corresponding main, ingredient and step images in the customer's recipe image folders. Retain attribution notes from the source catalog.
- Update the individual PDFs, master cookbook, recipe index, counts, and release ZIP together when preparing a collection release. Deliver new PDFs to Wayne; he handles Google Drive uploading unless he explicitly requests otherwise.

## Rebuild individual PDFs

Install Python dependencies: reportlab, Pillow, PyMuPDF.

From the repository root:

```sh
python tools/recipes/build_recipe_pdfs.py
python tools/recipes/build_recipe_pdfs.py --recipe jalapeno-mac
```

The builder reads the existing authored catalog and existing images; it does not generate recipe instructions. It requires the main, ingredient and every step image to be present. It raises an error on overflow. `--output` can direct a review build into an isolated directory.

The browser PDF generator (`app-assets/recipe-pdf.js`) handles selected serving sizes with the same light header and step-photo structure. Preserve the existing serving-specific cooking instructions in `recipes.js`.

## Release review

Confirm one PDF per unique recipe ID; retain every ingredient and step; render and inspect pages; verify hyperlink destinations; verify image counts; inspect both pages of any longer recipe. In the master PDF, verify every contents link and bookmark. Verify deployed downloads before reporting site completion.

Google Drive customer collection:
https://drive.google.com/drive/folders/144UmZ8QCxqbGW563uZqboxb5wVhkDTBv?usp=sharing

The Etsy delivery file is a small PDF with a button linking to that folder. It is not the customer ZIP. Keep seller listing materials out of the public customer folder.
