# SAHROUD STEEL V3 — Member Capacity Engine Contract

Status: `DESIGN_CONTRACT_ONLY`  
Code-basis status: `UNVERIFIED`  
Scope: contract and integration boundary; no resistance equations are defined here.

## 1. Purpose and non-goals

This document defines the interface between recovered member actions, resolved section properties, stability evidence, a future code-specific resistance engine, and the member report.

It does **not** implement or authorize a capacity check. The current `member-demand-3d.js` recovers elastic internal actions; `member-design-readiness.js` audits coverage and input completeness. Neither module calculates code resistance.

## 2. Required source identity

Every calculation request must carry:

- `codeId`: stable identifier, e.g. `IR-NBR10-1401-V5`.
- `codeEdition`, `publicationYear`, `amendmentRevision`.
- `sourceDocumentId`: identity/hash of the reviewed source copy.
- `clauseId`, `equationId`, `page`, `symbolDefinitions`.
- `verificationStatus`: one of `UNVERIFIED`, `REVIEWED`, `TESTED`, `APPROVED_FOR_IMPLEMENTATION`.
- `reviewRecord`: reviewer, review date, and review notes.

A code equation must not be executable unless its source record is `APPROVED_FOR_IMPLEMENTATION`. Secondary summaries and table-of-contents pages are not sufficient evidence for equation implementation.

## 3. Input contract

All internal calculation quantities use SI units. Unit-bearing field names are mandatory; unlabelled numeric values are rejected.

### Member identity and geometry

- `memberId`: unique stable member identifier.
- `memberLength_m`: positive physical member length.
- `memberType`: explicit supported category; unsupported types return `NOT_ASSESSABLE`.
- `localAxes`: right-handed orthonormal local axes, with verification evidence.
- `sectionOrientation`: roll/orientation plus drawing or source evidence.
- `sectionPropertyFingerprint`: exact resolved-property equality token from the section catalog.

### Actions and combinations

- `demandSourceId`, `analysisModelId`, `solverVersion`.
- `combinationId`, `combinationLabel`, `combinationClass`.
- Six action components: `N_N`, `Vy_N`, `Vz_N`, `T_Nm`, `My_Nm`, `Mz_Nm`.
- Each action extremum retains its station and source combination. Component-wise envelope values from different combinations must never be treated as simultaneous actions.
- Action sign convention and member local-axis convention must be identified by versioned metadata.

### Material

- `materialGrade`, `productStandard`, `thickness_mm`.
- `fy_Pa`, `fu_Pa`, `E_Pa`, `G_Pa` only with traceable material/product evidence.
- Certificate or source document identity and verification status.
- A grade label such as ST37 alone is not proof of a particular design strength for every thickness or product.

### Section properties

- Area: `A_m2`.
- Second moments: `Iy_m4`, `Iz_m4`.
- Torsion/warping properties where required: `J_m4`, `Iw_m6`.
- Elastic/plastic moduli by axis and sign where required: `Wel_y_m3`, `Wel_z_m3`, `Wpl_y_m3`, `Wpl_z_m3`.
- Shear areas and geometric plate-element dimensions where required by the selected method.
- Each property must carry source, revision, and section identity. Missing required properties are not inferred from a profile name.

### Stability and restraints

Use the versioned schema in `member-stability-input.js`. Physical member length is not an unbraced length. Effective lengths, end conditions, restraint segments, restraint stiffness, load application position, warping requirements, and connection evidence must remain explicit and source-backed.

## 4. Output contract

A result is returned per member, per combination, and per limit-state check. It must include:

- `memberId`, `combinationId`, `checkId`, `limitState`.
- `demand` and `resistance`, each with explicit units and source lineage.
- `utilizationRatio` only when both values and the governing equation are valid.
- `governingStation_m`, `governingAxis`, and `governingClauseId` where applicable.
- `codeSourceRecordId`, equation version, engine version, and input fingerprint.
- `warnings[]`, `blockingIssues[]`, and calculation trace sufficient for independent reproduction.

No scalar utilization may be emitted when the required resistance, demand, unit, source, or applicability evidence is missing.

## 5. Status model — fail closed

Allowed top-level statuses:

- `INPUT_INCOMPLETE`: required input or evidence is missing/invalid.
- `ANALYSIS_INSUFFICIENT`: analysis method cannot support the requested check.
- `NOT_ASSESSABLE`: check is outside the verified implementation scope.
- `FAIL`: a verified check exceeds its acceptance criterion.
- `PASS_WITH_LIMITATIONS`: all implemented checks pass but explicitly listed limitations remain.
- `PASS`: every required check for the declared scope is implemented, source-approved, assessed, and passed.

The aggregate member status is the most restrictive status among required checks. A missing check can never be converted into PASS. An unverified code equation can never produce PASS.

## 6. Initial implementation boundary

The first implementation increment may target only explicitly supported rolled sections and a narrowly declared member/check scope. Built-up sections, plate girders, cold-formed sections, seismic detailing, connection resistance, foundation design, and checks requiring unavailable second-order analysis remain unsupported until separately specified and validated.

The intended initial order is:

1. Source-verified code registry and unit-safe calculation primitives.
2. Tension member checks.
3. Compression member checks, including verified buckling inputs.
4. Flexure and shear.
5. Combined actions and torsion/LTB.
6. Serviceability and global stability integration.

This is a work sequence, not a claim that the current application implements any item in the list.

## 7. Verification gates

Before a check is enabled:

1. Review the primary code text and all referenced clauses/equations.
2. Record symbol definitions, units, scope restrictions, exceptions, and cross-references.
3. Independently transcribe and review the equation.
4. Add dimensional-consistency tests and boundary/invalid-input tests.
5. Add at least one independently reproducible numerical reference case per equation branch.
6. Compare outputs against an independent calculation or validated reference implementation.
7. Verify end-to-end traceability from UI input through model, analysis demand, resistance, and report.
8. Keep the check disabled until all gates pass.

Synthetic CI fixtures verify software plumbing only; they are not structural design examples or code validation.

## 8. Current repository boundary

- `member-demand-3d.js`: action recovery only.
- `section-catalog.js`: section data resolution and unit conversion; source quality must still be reviewed for each profile.
- `member-stability-input.js`: stability evidence schema and completeness checks; not a restraint-capacity calculation.
- `member-design-readiness.js`: readiness audit; not a resistance calculation.

Until the primary text of the selected Iranian National Building Regulation, Part 10, fifth edition (1401), is available and reviewed, its equation registry remains `UNVERIFIED`. Do not add code resistance formulas or numerical factors based on memory or secondary sources.
