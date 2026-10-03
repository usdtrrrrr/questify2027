# Implementation Plan: Fix Matching Question Drag-and-Drop & Click-to-Match Conflicts

Resolve state conflicts between `selectedDef` (click-to-match) and `draggedDef` (drag-and-drop) in matching questions, ensure definition items disappear from the "Unallocated" pool immediately upon pairing, eliminate stuck orange borders, and prevent `onClick` events during drag operations.

## User Review & Critical Decisions

> [!IMPORTANT]
> The fixes strictly isolate the click-to-match state (`selectedDef`) from drag-and-drop actions (`draggedDef`). No UI schema or data format changes are required.

- **Confirmed Decision 1**: Click-to-Match and Drag-and-Drop operate as mutually exclusive modes. Starting a drag operation automatically clears any active `selectedDef` click selection.
- **Confirmed Decision 2**: Any successful pairing action (`pairMatch` via drop or term click) automatically clears `selectedDef`, `draggedDef`, and `dragOverTerm`, immediately removing the paired definition from the unallocated pool and clearing all orange accent styles from drop zones.
- **Confirmed Decision 3**: Drag operations on `MatchingDefinitionCard` will prevent trailing `onClick` selection events from firing, eliminating ghost orange borders in the pool.

---

## 1. Overview & Core Concept

### What It Delivers
- **Clean Event Separation**: Eliminates event bubbling / trailing `onClick` firing during HTML5 drag-and-drop on `MatchingDefinitionCard`.
- **Immediate Pool Removal & State Synchronization**: Correctly maps paired definitions in `defToTerm` so allocated items disappear from the pool instantly without orphan borders or lingering orange rings.
- **Auto-Reset Selection State**: Automatically resets `selectedDef` whenever a drag starts, a pair is formed, an item is unpaired, or when `selectedDef` refers to a definition that was just allocated.
- **Dual Flow Support**: Guarantees both Click-to-Match (tap definition -> tap term) and Drag-and-Drop work seamlessly and independently.

---

## 2. User Experience & Visual Design

### User Interaction Flows

```
[ Click-to-Match Flow ]
  1. User clicks "Definition A" in Pool
     └─► `selectedDef` = "Definition A" (Orange border on card + pulse on empty Drop Zones)
  2. User clicks "Term 1" Drop Zone
     └─► `pairMatch("Term 1", "Definition A")`
     └─► `selectedDef` = null (Resets selection immediately)
     └─► "Definition A" moves into "Term 1" slot; disappears from Unallocated Pool

[ Drag-and-Drop Flow ]
  1. User drags "Definition B" from Pool
     └─► `onDragStart` sets `draggedDef` = "Definition B"
     └─► Clears `selectedDef` = null
     └─► Prevents trailing `onClick` event on drag release
  2. User drops on "Term 2" Drop Zone
     └─► `onDrop` calls `pairMatch("Term 2", "Definition B")`
     └─► Resets `draggedDef`, `dragOverTerm`, and `selectedDef` to null
     └─► "Definition B" moves into "Term 2" slot; disappears from Unallocated Pool
```

---

## 3. Key Product Decisions & Trade-Offs

### Decision 1: Drag-Click Suppression via Ref Flag
- **Chosen Approach**: Use a `dragOccurredRef` in `MatchingDefinitionCard` that marks true when `onDragStart` / `onDragEnd` occurs, preventing `onClick` from executing if the gesture was a drag.
- **Why**: Native HTML5 drag-and-drop often triggers a synthetic `click` event on mouseup in web browsers. Suppressing click during drag prevents ghost orange selections.

### Decision 2: Centralized State Reset in `useMatching`
- **Chosen Approach**: Centralize `setSelectedDef(null)` in `pairMatch`, `handleUnpairTerm`, `onDrop`, and automatically clear `selectedDef` if `defToTerm.has(selectedDef)`.
- **Why**: Guarantees single-source-of-truth state cleanup regardless of whether pairing was triggered by click or drag.

---

## 4. Technical Architecture & Data Strategy

```
┌────────────────────────────────────────────────────────────────────────┐
│                        MatchingInput Component                         │
│                                                                        │
│   ┌───────────────────────────┐         ┌──────────────────────────┐   │
│   │   MatchingDropZone List   │         │ MatchingDefinitionCard   │   │
│   │     (Term + Drop Zone)    │         │     Unallocated Pool     │   │
│   └─────────────┬─────────────┘         └────────────┬─────────────┘   │
│                 │                                    │                 │
│                 │  onDrop / onClick                  │ onSelect /      │
│                 │                                    │ onDragStart     │
│                 ▼                                    ▼                 │
│   ┌────────────────────────────────────────────────────────────────┐   │
│   │                       useMatching Hook                         │   │
│   │                                                                │   │
│   │   • selectedDef (Click State)                                  │   │
│   │   • draggedDef / dragOverTerm (DnD State)                      │   │
│   │   • pairMatch() -> Clears selectedDef & updates answers        │   │
│   │   • defToTerm -> Filters unallocatedDefs out of Pool           │   │
│   └────────────────────────────────────────────────────────────────┘   │
└────────────────────────────────────────────────────────────────────────┘
```

### Affected Files
1. `hooks/useMatching.ts`: Reset `selectedDef` in `pairMatch`, `handleUnpairTerm`, `setDraggedDef`, and clear `selectedDef` if already present in `defToTerm`.
2. `components/renderers/MatchingDefinitionCard.tsx`: Suppress `onClick` when a drag operation takes place (`dragOccurredRef`).
3. `components/renderers/MatchingDropZone.tsx`: Ensure `onDrop` and `handleCardClick` cleanly pair and clear selection states.
4. `components/renderers/MatchingInput.tsx`: Pass reset-aware handlers to child components.

---

## 5. Verification Plan

1. **TypeScript & Lint Verification**:
   - Run `npx tsc --noEmit` (0 errors).
   - Run `npm run lint` (0 errors).
2. **RULES.md Compliance**:
   - Verify every file remains under 250 lines.
   - Verify `testId` naming and i18n keys match rules.
3. **Functional Verification**:
   - Test Click-to-Match: Click definition -> click term. Confirm item moves to term, disappears from pool, and orange border disappears.
   - Test Drag-and-Drop: Drag definition -> drop onto term. Confirm item pairs cleanly and no ghost orange selection remains in the pool or drop zones.
