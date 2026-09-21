# Questify — Autonomous Refactor Checklist

When told to run this file, scan the ENTIRE codebase for the patterns
below. Fix everything found, in the priority order listed. Do not ask
for confirmation or pause for input — pick the most reasonable option
yourself for any ambiguous case and proceed. Follow RULES.md for all
conventions while fixing.

## Priority 1 — Safety (fix first, most caution)
- Any hardcoded secret/token/API key fallback in code (e.g. `secret || "..."`).
- Any client-side-only access/permission check with no matching server-side check.
- Any place raw `correct_answer`/answer-key data could reach a client response before grading.

## Priority 2 — Dead code & duplication
- Unused functions, unused imports, unreachable branches.
- Two blocks of code doing the same fetch/logic (e.g. a useCallback AND a
  separate useEffect both re-implementing the same request) — merge into one.
- Commented-out old code blocks — delete them.

## Priority 3 — Naming & data consistency
- `levelId` appearing outside `lib/repository/*.ts` (props, API bodies, UI) —
  rename to `testId` at that layer, don't touch the Mongo field itself.

## Priority 4 — i18n completeness
- Any `t('namespace.key')` call whose key is missing from either
  `lib/i18n/locales/en/<namespace>.ts` or `vi/<namespace>.ts` — add the
  missing key with a reasonable translation.

## Priority 5 — File size & structure
- Any component/hook file over ~400 lines, or any file containing more
  than one modal — split per RULES.md.

## Priority 6 — UI consistency
- Any raw unstyled native `<select>` — apply `appearance-none` + custom
  chevron icon per existing pattern (see CohortFieldsSection.tsx).
- Any `alert()`/`window.confirm()` for user-facing errors (excluding
  internal admin confirm dialogs) — replace with the app's existing
  styled error/toast pattern.

## Reporting (mandatory, do not skip)
After finishing, report as a list: file path → what was found → what was
changed. End with literal `npm run build` and lint output (not a summary
claiming success). Flag anything you were unsure how to fix instead of
guessing silently.
