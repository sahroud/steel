# V3 Engineering Core Audit — 2026-12-05
Repository: sahroud/steel
Branch: unified/sole-designer-20261205
Reviewed baseline files are from this branch after the unified migration register commit.
Scope in this pass: complete source read of the six modules listed below, their focused tests, the browser/self-tests, and the relevant Actions workflow. This is a static source audit; tests were inspected, not executed in this environment.

## Files read and line counts
- `steel2/v3/engine-core.js` — 237 lines, all lines read in two chunks.
- `steel2/v3/load-generator.js` — 232 lines, all lines read in three chunks.
- `steel2/v3/load-combinations.js` — 169 lines, all lines read.
- `steel2/v3/member-demand-3d.js` — 163 lines, all lines read.
- `steel2/v3/member-design-readiness.js` — 223 lines, all lines read.
- `steel2/v3/index.html` — 373 lines, entry point and visible project/load/foundation controls reviewed; its inline application logic still requires a separate complete chunk-by-chunk audit.
- Focused tests inspected: `engine-core.test.cjs` (32 lines), `load-generator.test.cjs` (58), `load-combinations.test.cjs` (95), `member-demand-3d.test.cjs` (87), `member-design-readiness.test.cjs` (256), `engine-self-test.js` (29), `load-generator-self-test.js` (54), and `steel2/tests/README.md` (32).
- Relevant workflow `.github/workflows/steel-v3-foundation-tests.yml` inspected.

## Confirmed architecture and safeguards
1. Solver is a 3D, 6-DOF/node, 12-DOF/member, first-order linear elastic direct-stiffness solver in SI units. The source explicitly excludes P-Delta, warping, shear deformation, buckling and code resistance/connection checks.
2. Solver rejects duplicate node IDs, missing member nodes, missing/invalid positive section stiffness properties, invalid member length, malformed uniform local loads, missing support nodes, invalid support DOF indices, and singular/near-singular reduced stiffness matrices. It reports a force/moment equilibrium residual.
3. Roof gravity loads are distributed to longitudinal purlins using tributary widths based on horizontal plan projection. Balanced and explicitly user-factored asymmetric snow cases are generated separately. The module requires user-supplied ground snow, Ce, importance factor and net wind pressures rather than inferring regional wind pressure.
4. Wind cases cover transverse pressure on main-frame columns/rafters and longitudinal pressure on end-wall girts/end-wall rafters. The module explicitly says longitudinal roof wind, dynamic effects, global torsion, secondary components and code combinations are not covered.
5. Combination engine uses only explicit user factors and checks node/member connectivity signatures across cases. It does not derive code coefficients.
6. Member-demand module recovers six elastic internal actions and preserves local axes, section roll/orientation and section-property fingerprint. It expressly does not calculate capacity.
7. Readiness audit verifies member/demand coverage, section metadata, analysis-time fingerprints, orientation, local axes and stability inputs. It deliberately returns `designComplete:false`, `designAssessableCount:0`, and `NOT_ASSESSABLE`; this is an input-readiness gate, not a design engine.

## Findings requiring correction or independent verification
### A. Solver input validation (priority: high)
- Node coordinates are not explicitly validated as finite numeric primitives before transformation. Malformed strings, booleans or null-like values should be rejected at the model boundary with field-specific errors.
- Nodal load components are checked using `Number(value)`; booleans and null can coerce to numeric values. Require actual finite numbers or non-empty numeric strings and reject booleans/null/empty strings consistently.
- Member identifiers are not checked for uniqueness in `engine-core.js`; duplicate member IDs can yield ambiguous result mapping. Add unique/non-empty member-ID validation before assembly.
- Support definitions are not checked for duplicate node records or duplicate DOF entries; normalize and validate them before assembling the fixed set, and retain a support audit record.
- Add explicit validation for finite node coordinates and member endpoint geometry before building the global stiffness matrix.
These are validation-hardening tasks; no source change is made in this audit commit.

### B. Load generator — code traceability and coverage (priority: critical for release)
- Roof snow slope factor `Cs` is calculated from hard-coded angle breakpoints (5/10/15/30/45/70 degrees) and a linear interpolation expression. The module does not attach a primary-source document, clause, page, equation ID or approved equation-registry record to this calculation. It must remain non-approved until checked against the exact governing edition and roof-surface/thermal cases.
- Wind pressures are imported as net values. The code does not compute exposure, height, external/internal pressure coefficients, topographic effects, enclosure classification or code-derived pressure. The UI must keep these inputs clearly marked as externally calculated and source-traceable.
- The module explicitly omits longitudinal roof wind, dynamic effects, global torsion and secondary components. These are release blockers wherever applicable to the building/system.
- Frame tributary-width logic uses the given `geometry.frames` order; validate strict monotonicity and positive spacing rather than assuming order and uniqueness.
- Purlin rows are sorted by X, but row identity and coordinate consistency across all members of a row should be validated; current grouping takes the first member's start-node X only.
- Pressure input validation should reject null and booleans explicitly; `Number(null)` is zero and can otherwise pass a finite-number test after the current empty-string/undefined check.
- Add independent tests for irregular frame spacing, missing/duplicate frame coordinates, reversed member orientation, pressure sign conventions, load resultant/equilibrium, and all roof slope factor boundaries.

### C. Combination engine — model identity and status semantics (priority: critical)
- `geometrySignature` compares node IDs/coordinates and member IDs/endpoints/sectionKey/axis/type, but omits section assignment details such as section roll, release state, member continuity identity, offsets, section-property fingerprint and other analysis-relevant properties. Cases that differ in these omitted fields may pass the geometry check and the combined model is based on the first case. Expand the signature to cover all structural/analysis properties that must remain identical while allowing only loads to vary.
- `normalizeCombination` maps a user-supplied `review.status === "verified"` plus reviewer/date/reference fields to `combinationStatus:"verified"`, while `verificationBasis` is only `user-attested-documentary-review`. This status name can be misread by downstream consumers as independent code verification. Rename it to an explicit state such as `USER_ATTESTED` and reserve `INDEPENDENTLY_VERIFIED` / `APPROVED_FOR_USE` for the registry's evidence-gated process. Do not let a user-entered status authorize design transfer.
- `analyzeBatch` sets top-level `success` based on solver success and equilibrium only; an incomplete support reaction ledger can coexist with top-level success. Make the top-level result distinguish `analysisSolved`, `equilibriumPassed`, `reactionLedgerComplete`, and `designTransferEligible`; downstream transfer must require all relevant gates.
- Add tests proving that section-roll/release/offset/fingerprint mismatches are rejected and that incomplete reaction ledgers cannot be represented as complete analysis packages.

### D. Member demand/readiness boundaries
- Demand recovery samples stations and adds zero-shear locations for uniform local loads. This is useful for elastic demand screening, but it does not cover point loads, varying loads, member discontinuities, second-order effects, code-specific interaction equations or capacity checks.
- Readiness uses section and stability metadata, but remains explicitly non-assessable. Preserve this distinction in all UI/report exports; never convert `INPUTS_PRESENT` to member pass/fail.
- Add tests for nonuniform/point load refusal or support, multiple distributed-load segments, discontinuity/end-release cases and envelope provenance.

### E. CI workflow observation
- The v3 test workflow is path-filtered. Push triggers are restricted to `main`; pull requests can trigger the suite only when one of the enumerated v3 paths changes. A documentation-only commit on this working branch does not run that workflow. Therefore no green CI result is claimed by this audit.
- Existing focused tests provide useful unit-level coverage, but they do not establish full-scale shed accuracy, code compliance or construction readiness. Tests must be run through an actual PR after engineering changes.

## Recommended next implementation order
1. Add strict model-boundary validators and negative tests in `engine-core.js`.
2. Expand combination model signatures and replace ambiguous user-attested `verified` status with explicit evidence states.
3. Separate solver convergence, equilibrium, reaction-ledger completeness and transfer eligibility.
4. Bind the snow slope calculation to a verified primary-code equation record or disable it pending source verification.
5. Extend load-case coverage and independent load-resultant checks.
6. Only then proceed to member resistance/stability engines and full foundation design validation.

## Validation update — 2026-12-05
- Solver input-hardening changes were committed on the working branch: strict scalar validation for node coordinates, nodal loads and member uniform-local loads; unique non-empty member IDs; duplicate support-record and duplicate restrained-DOF rejection.
- Regression tests were added for null, booleans, empty strings, non-finite coordinates, duplicate IDs and duplicate support definitions.
- Draft PR: https://github.com/sahroud/steel/pull/19
- GitHub Actions run 47541330401 completed with conclusion `success`. All listed workflow steps completed successfully, including JavaScript syntax checks, inline script syntax, browser E2E tests, load generator, combination, member-demand/readiness, code-equation registry, and foundation component test suites.
- This CI run validates the repository's configured automated suite for this commit. It does not independently establish engineering accuracy, full-scale shed correctness or code compliance.

## Change-control
The audit document is documentation; the solver and its regression test were changed only on the working branch and in the draft PR. No engineering formula, model input, historical reference or legacy file was changed or deleted. No merge to the base branch or production release has occurred.
