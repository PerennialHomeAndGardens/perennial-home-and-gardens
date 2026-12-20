# Seasonal garden school and seed life

Four original teaching articles: winter-garden-reset, spring-garden-reset, summer-garden-reset, fall-garden-reset. Existing raised-bed, cucumber and herb-harvest lessons remain intact with new seasonal next-step links.

The homepage promotion follows Northern Hemisphere calendar seasons. Its default is winter without JavaScript. Four matching SVG illustrations use one short animation, honor reduced motion and have pause controls when inline. Existing reader, quiz and journal tools remain in use.

## Shared data and state

- `data/garden-tools/plant-lifecycle.json`: researched guidance and source URLs for 28 plant groups. Do not invent storage years for unsupported species or confuse a clove, runner or division with dry seed.
- `app-assets/plant-lifecycle.js`: plant guidance plus seed review and user-dated propagation reminders.
- Seed lot metadata remains in `phgSeedSystemV1.seeds`: harvestedOn, storage, reviewOn, testDate, tested, sprouted. Existing IDs, trays, successions and unknown fields are preserved.
- `phgPlantLifecycleV1.tasks`: dated check-ins with completion state. `phgSeasonChecklistV1`: four article checklists. Both travel in the existing Garden Backup.
- Default seed reviews are annual check-ins, not expiry dates. Explicit dates override defaults. Recent germination tests are shown as sample results, not field-performance guarantees.
- My Garden reads plant names from the current Garden Map, Home Garden Studio and seed inventory. Unknown plants show an honest fallback rather than fabricated propagation or seed-life advice.
- My Garden and the planting calendar read the same reminders, plus existing tray transplant dates and sown succession harvest estimates. Food-harvest estimates never become seed-maturity dates automatically.
- Contextual guides appear in articles, recipe readers, harvest checks and plant-library profiles through the shared loader.

## Delivery and limits

These are browser-local records. No geolocation, account, email or push subscription is created. Calendar exports use all-day dates and can be imported by the user. A calendar import does not create server-side reminders or live syncing. Use Garden Backup when moving devices.

Research sources appear in the public articles and plant profiles. Crop-specific seed harvest and isolation details should be expanded from primary horticultural references, not inferred from edible maturity or a USDA hardiness zone.

## Verification

Run from repository root: `node tools/tests/test-plant-lifecycle.cjs`.

Checks cover crop matching and exclusion of ornamental sweet peas, date validation, leap-year arithmetic, annual review precedence, germination arithmetic, preserving existing seed data, reminder types and UTF-8-safe calendar export. UI integration was also exercised against the existing seed inventory, seed reviews, reminder completion and Garden Backup with a DOM test harness. Verify the live homepage, all four articles, crop context, seed forms and dashboard after publication.
