# SAHROUD SOLE DESIGNER — Unified Migration Register
Date: 2026-12-05
Repository: sahroud/steel
Working branch: unified/sole-designer-20261205
Baseline: feature/member-design-contract-20261204
Status: read-only audit and migration planning; no engineering source files deleted or rewritten.

## Objective
Converge the scattered shed-design implementations into one Persian RTL application, one canonical project model, one analysis/design pipeline, and one published entry point. Preserve source history and keep all legacy implementations until replacement and regression tests are demonstrated.

## Source inventory reviewed
### GitHub
- `steel2/v3/index.html`: current v3 UI entry; 373 lines at audit time. It contains project defaults (12 x 36 m, 6 m frame spacing, 6 m eaves, 20% roof slope), code selectors, explicit crane-input warnings, load inputs, and foundation/reaction workflows. Several controls explicitly warn that input capture does not mean the data reaches the solver.
- `steel2/v3/engine-core.js`: first-order linear elastic frame analysis; not a complete stability/design engine.
- `steel2/v3/load-generator.js` and `load-combinations.js`: load generation and combination path requiring clause-by-clause verification against primary code editions.
- `steel2/v3/member-demand-3d.js` and `member-design-readiness.js`: demand extraction/readiness, not proof of member resistance.
- `steel2/v3/foundation-screen.js`: guarded transfer/review workflow; user-defined combinations are not code-verified design combinations.
- Baseline branch tree: 181 files. Other branches include older and integration variants; they must not be merged wholesale.

### Dropbox engineering references
1. `/plan/م دوستی/خرپای قوسی دهانه 22 متر.docx`
   - Legacy educational example: 22 x 42 m curved trussed-arch, Shahrud, 6 m eaves, 8 m crown.
   - Mentions older SAP2000 V14, AISC-ASD89/93 and old Iranian code editions.
   - OCR/text extraction contains corrupted digits, units and equations (e.g. ambiguous pressure/force figures and malformed formulas).
   - Use only as a historical checklist for trussed-arch detailing topics; do not import numerical loads, capacities, weld lengths, bolt checks or code clauses into executable calculations.

2. `/soole/FRAME Span(24)x60x12.75m-Crane 30t-SHAHROOD(1396-8-11@12,58).xlsx`
   - Legacy 24 x 60 m, 12.75 m high, 30 t crane project, dated 1396.
   - Extracted worksheet text exposes load combinations, crane wheel reactions, runway beam, fatigue, base plate and uplift topics.
   - Units and formulas are mixed (kg/cm, kg.m, kN, ton, cm and m); extraction is flattened and loses cell formulas/layout.
   - It is not geometrically or operationally equivalent to the default 12 x 36 m no-crane project. Use only as a requirements checklist and possible manually verified benchmark source; never copy values/formulas directly.

3. `/soole/FRAME Span(24)x60x12.75m-Crane 30t-SHAHROOD(1396-8-11@12,58)-1(ALL).doc`
   - Legacy report identifies SOOLE PARDAZ SEPAHAN v6.1.0, 24 x 60 m, 30 t crane, Shahrud, ST37, AISC-ASD and Iranian loading code 1392.
   - It documents wind, snow, internal pressure, crane, combinations and design narrative.
   - The document contains historical code assumptions and cannot certify present code compliance. Retain as archived case study only.

4. `/plan/نمونه سوله/سوله خرپایی/KHOSRAVI LENGEH CAL.pdf`
   - Different project location (Bandar Lengeh) and trussed-arch system. Text references later code editions, Eurocodes/AISC/ACI and analysis method.
   - Useful as a checklist of design topics (direct analysis, drift/deflection, anchorage, connection design, wind exposure), not as a source of numerical values for Shahrud.
   - Extracted text contains OCR corruption; the original PDF must be visually checked before any clause/value is cited.

5. `/plan/گلخانه/مغان جدید151299/انتخاب فونداسیون.docx`
   - 11.24 MB; text extraction is unavailable because the Dropbox extraction service limit is 5 MiB.
   - Not reviewed; do not infer its contents. A local copy or split/compressed copy is required before review.

6. Legacy `Sahroud_Steel_Project.json` (previous Dropbox inventory)
   - Candidate historic model for 12 x 36 m with 7 frames, 207 nodes and 370 members.
   - Its units, code basis and load provenance were not established. Treat as a migration candidate only; validate topology, section properties, support restraints and every load before import.

## Migration rules
- One canonical project schema with explicit units on every physical field.
- Separate project input capture, analysis model, analysis results, design demands, verified capacities and drawing/BOM outputs.
- No silent unit conversion; use typed conversion functions and round-trip tests.
- Global/local axes, sign conventions, member end releases, offsets, load directions and reaction action/reaction signs must be documented and tested.
- Load cases and combinations must carry code edition, clause, source-document ID, page/equation and verification state.
- Distinguish USER_ATTESTED, DOCUMENT_REVIEWED, INDEPENDENTLY_VERIFIED and APPROVED_FOR_USE. User assertion must never elevate an equation or combination to executable/approved.
- A readiness result is not a capacity check. Do not label members/foundations safe or complete until all governing limit states and detailing checks are implemented and independently validated.
- Do not delete duplicate/legacy files until import compatibility, dependency scans, regression tests and replacement mapping are complete.

## Work sequence
1. Complete line-level inventory and dependency graph for all steel-related GitHub repositories and branches.
2. Build canonical units/coordinate/sign-convention contract and schema migration tests.
3. Validate load tributary widths, area-to-line conversion, wind directions/internal pressure, balanced/unbalanced snow and code combinations.
4. Validate solver supports, releases, singularity detection, equilibrium, reactions and independent reference models.
5. Implement and independently test steel member resistance/stability/serviceability and connection checks.
6. Implement and validate foundation soil-contact, bearing, sliding, overturning/uplift, flexure, one-way shear, punching, anchorage, tie beams and settlement.
7. Generate traceable calculation reports, drawings and quantities from the same verified model.
8. Consolidate UI and publish one canonical URL only after CI, numerical benchmarks and engineering review pass.

## Current limitations / release gate
- The current v3 application is not yet a complete code-compliant design package.
- The old Dropbox examples are not normative sources and must not be treated as validated calculation references.
- The current analysis engine is first-order linear elastic; geometric nonlinearity/stability requirements remain a release blocker where applicable.
- No production URL is declared by this register. Publish only after the release gate above is satisfied.

## Safety and change-control
This commit adds documentation only. No calculation source, project data, or legacy file was deleted or altered. All existing backup branches remain the recovery points.
