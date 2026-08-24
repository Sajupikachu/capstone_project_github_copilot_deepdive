---
description: Bosch coding guidelines for implementing safety-critical code with MISRA compliance and SOLID design principles
applyTo: '**/*.{c,h,cpp,hpp}'
---

<!-- Tip: Use /create-instructions in chat to generate content with agent assistance -->

## Bosch implementation guidelines

Follow these rules when generating, modifying, or reviewing code:

### MISRA and safety

- Target the project-approved MISRA C/C++ edition and compiler; do not assume deviations are acceptable.
- Produce deterministic, analyzable, portable code suitable for safety-critical embedded systems.
- Use fixed-width integer types, explicit signedness, scoped enumerations, and `const`/`constexpr` wherever applicable.
- Avoid dynamic memory allocation, recursion, unrestricted pointers, pointer arithmetic, implicit conversions, hidden control flow, global mutable state, and unbounded loops.
- Initialize every object before use, validate all inputs and array bounds, check return values, and handle every error path explicitly.
- Keep functions small with one clear purpose; use a single exit policy consistent with the project standard.
- Use braces for all control statements, require exhaustive `switch` handling, and ensure every `case` terminates intentionally.
- Do not suppress compiler or static-analysis diagnostics. Document each justified MISRA deviation with its rationale, risk assessment, scope, and review approval.
- Preserve traceability to requirements and tests. Add or update unit, integration, boundary, and failure-path tests for behavioral changes.

### SOLID and architecture

- Apply single responsibility: each module, class, and function should have one cohesive reason to change.
- Depend on abstractions rather than concrete implementations; inject hardware, OS, and service dependencies through narrow interfaces.
- Keep interfaces minimal and client-specific; avoid forcing consumers to depend on unused methods.
- Extend behavior through composable strategies or implementations instead of modifying stable code unnecessarily.
- Ensure substitutable implementations preserve the documented contract, including ownership, timing, error, and resource guarantees.
- Prefer composition over inheritance. Keep hardware access at clear boundary layers and business logic independent of platform details.

### Review expectations

- Match existing Bosch/project naming, formatting, layering, and API conventions.
- Explain ownership, lifetime, concurrency, timing, and failure behavior in comments or documentation where they are not obvious.
- Keep changes focused and backward compatible unless an approved requirement says otherwise.
- Before proposing code, run formatting, compiler warnings-as-errors, MISRA static analysis, and relevant tests; report any unavailable checks.