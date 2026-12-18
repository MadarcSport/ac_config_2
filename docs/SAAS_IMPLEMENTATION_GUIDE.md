# Ac-Saas implementation guide

Ac-Saas helps an installer prepare a reversible air-conditioning quote during a sales visit. The first release covers one room, one wall-mounted monosplit, and one quote. A seller can enter the building details, estimate cooling demand, shortlist equipment, place the unit in the 3D scene, and export the quote.

## Existing project

Use the existing Next.js App Router, TypeScript, React Three Fiber, and Zustand setup. Start from `src/app/page.tsx` and inspect the scene, sidebar, and configurator store before changing their interfaces. Extend the existing Info, Configuration, and Export tabs.

## 1. Collect building and room inputs

- In **Info**, add construction year, postal code, and known renovations to walls, roof, and windows.
- For each room, record a stable ID, name, geometry, exposed wall and roof areas, glazing, shading, outdoor airflow, and internal heat gains. Capture indoor and outdoor design temperatures and optional humidity ratios with their provenance.
- Derive physical areas from scene geometry only when the model uses a known scale and surfaces are classified. Use net opaque wall area after excluding openings. Allow manual entry and correction. Represent unknown measurements explicitly.
- Use the existing nine French construction periods as defaults for thermal properties. Show the selected period and let documented U-values or glazing properties override each default individually. Treat provisional coefficients as requiring calibration before commercial use.

## 2. Estimate and display cooling demand

- Add `POST /api/cooling-estimate` under `src/app/api/cooling-estimate/route.ts`. Keep validation and calculation logic in `src/lib/coolingEstimate.ts`. Adapt the existing estimator's input shape and map each response back to its room ID.
- Calculate room-level transmission, window solar gains, outdoor-air gains, and internal gains at the supplied design conditions. Return sensible load, latent load when available, total cooling load when available, and the breakdown and assumptions. Use kW of delivered cooling for the summary and W for the breakdown.
- Return HTTP 400 for invalid input and identify the affected field. Handle unknown humidity explicitly and keep the total unknown when the latent load is incomplete. Use postcode-based design conditions only after adding a verified source. Until then, expose design conditions as editable inputs.
- Show a selectable label such as **« Salon · Besoin de refroidissement estimé 2,8 kW »** in the 3D view and mirror it in the sidebar. Indicate when a value covers sensible cooling only. Show missing inputs, pending calculation, and errors. If inputs change, invalidate the old result and ignore stale responses.
- Keep winter heating sizing as a separate milestone. Display manufacturer heating ratings as equipment specifications.

## 3. Add the manufacturer catalog

- Add `GET /api/climate-products` under `src/app/api/climate-products/route.ts`. Start from the existing 34-pair TypeScript catalog in `src/lib/climateCatalog.ts`. Cover Daikin, Mitsubishi Electric, Atlantic, Toshiba, Panasonic, LG, and Samsung.
- Store stable product IDs, brand, range, indoor and outdoor references, nominal cooling and heating, cooling modulation range, SEER, average-climate SCOP, refrigerant, and source URL. Store EU design load (`Pdesignc`) separately. Use null for unpublished or unverified values.
- Support brand, product ID, and nominal cooling bounds through `brand`, `id`, `minCoolingKw`, and `maxCoolingKw`. Keep products with unverified nominal capacity browsable. Capacity-filtered results require a documented nominal value.
- Use calculated room demand to prefill a shortlist when total cooling demand is known. Show the rated output and an explanation of the nominal comparison. A shortlist is preliminary. Verify performance at site design conditions, including any capacity derating and installation constraints, before final equipment selection.

## 4. Configure the equipment in 3D

- In **Configuration**, show room demand and selected unit rating side by side. Link the product's technical sheet.
- Use the scene's placement controls to attach the indoor unit to a selected wall. Store room ID, wall ID, product ID, and transform. Enable undo or removal and keep the sidebar and scene selection synchronized.
- Use documented unit dimensions where available. Clearly identify generic representations. Retain the selected pairing and placement when switching tabs.

## 5. Prepare and export a quote

- In **Export**, generate a quote with customer and site details, the room and its estimated demand, selected indoor and outdoor references, equipment and labour lines, totals, and an optional 3D screenshot.
- Snapshot the selected product specifications, prices, estimate inputs and result, and calculation version. A quote already issued should display its saved values after catalog or price updates.
- For the MVP, save a browser-local draft and support a print-ready quote or PDF export. Add server-backed quote history after company accounts and seller permissions are in place.

## Acceptance criteria

1. A seller can enter a construction year, see the default insulation profile, and override individual properties after renovation.
2. A room with complete inputs shows its load and assumptions in both the 3D view and sidebar. Edited inputs never leave a stale estimate appearing current.
3. Catalog browsing covers all seven brands. Filters use nominal kW and preserve the distinction from EU design load.
4. A seller can select a documented monosplit pairing, place the unit on the room wall, and switch tabs with placement intact.
5. The exported quote shows the same room, equipment pairing, and prices as the saved draft.
6. Verify malformed API inputs, missing humidity, the no-match catalog state, the full seller workflow, and the repository's lint and production build.

## After the MVP

Add verified French summer design conditions by location, validate construction defaults against installer case studies, and add separate winter heating sizing. Then add multiple rooms and manufacturer-approved multisplit combinations with shared outdoor capacity. For company rollout, add administrator and seller accounts, company-specific pricing, and quote history scoped to the company and seller.