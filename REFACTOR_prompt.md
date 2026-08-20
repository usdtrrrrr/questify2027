Run a codebase health check. For every file in app/, lib/, components/, and scripts/:

1. Flag any file over ~250 lines and propose a split (extract sub-components, hooks, or helper modules) — don't execute the split yet, just list filename, line count, and the proposed breakdown.
2. Flag components mixing concerns (data-fetching + rendering + business logic in one file) and suggest separation.
3. Flag duplicated logic across files (repeated switch/if patterns, repeated styling classes) that could become a shared util or component.
4. Check for architecture drift from the existing repository pattern (any direct JSON/DB access outside lib/repository).

Output as a table: file | lines | issue | suggested action. Do not modify any files yet — this is a report only. I will approve which items to act on.