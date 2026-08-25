# GitHub Copilot Evidence

Use this record with the capstone presentation. Keep entries factual and update the blank fields after each development session.

## Prompts Used

- Generated the Vite React and TypeScript project scaffold.
- Defined typed interfaces for stations, assembly lines, scenarios, results, KPIs, and recommendations.
- Implemented pure simulation formulas and requested edge-case tests.
- Built the configuration dashboard and responsive results visualizations.
- Added scenario comparison, KPI deltas, and deterministic recommendations.

## Review Decisions

- Accepted generated TypeScript structure after checking it against the domain model.
- Modified validation and calculation behavior to match the manufacturing requirements.
- Added tests for downtime, availability, tied bottlenecks, batch rounding, and invalid input.
- Rejected unrelated starter UI and kept the implementation focused on the assembly-line workflow.

## Validation Evidence

- `npm test`: all simulation and Step 5 tests pass.
- `npm run lint`: passes.
- `npm run build`: passes without TypeScript errors.
- Manual fixtures are documented in `MANUAL_VALIDATION.md`.

## Presentation Notes

- Time saved: _record estimate_
- Main challenge: aligning deterministic formulas with realistic manufacturing assumptions.
- Learning takeaway: Copilot accelerates scaffolding and test generation, but domain formulas and expected values still require human review.