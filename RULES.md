# Questify — Coding Rules

## File & Module Organization
- One exported component/hook per file. If a component grows past ~250 lines or contains more than 1 modal, extract each modal into its own file in the same folder.
- Never duplicate the same fetch/logic in two places (e.g. a useCallback AND a separate useEffect doing the same fetch) — write it once, call it from both.

## Naming
- `testId` is the only identifier allowed in props, API request/response bodies, and UI-facing code. `levelId` may only exist inside repository files (`lib/repository/*.ts`) as an internal Mongo field alias.

## i18n
- Any new `t('namespace.key')` call MUST have its key added to both `lib/i18n/locales/en/<namespace>.ts` and `vi/<namespace>.ts` in the SAME prompt. Never rely on `t()`'s fallback behavior in production UI.

## Access Control
- Any field that affects who can access a test/resource must be checked server-side in `checkTestAccessAsync` (or equivalent). Never trust a client-only check.

## UI Consistency
- Never leave a raw native `<select>` unstyled. Always use `appearance-none` + a custom chevron icon, matching existing patterns (see `CohortFieldsSection.tsx`).

## Reporting
- Every report back must include literal evidence: real `npm run build`/lint output (not "build succeeded"), or real pasted JSON/network response — never a paraphrased summary claiming success.
- State what's done, what's next, and flag anything uncertain instead of guessing.
