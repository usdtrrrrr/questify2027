# Questify UI/UX Design System & Style Specification

This document establishes the official design system, token guidelines, component hierarchy, and architectural patterns for **Questify**. All current and future views (Results, Quests Catalog, Active Quest, Educator Studio, Admin Desk) must adhere strictly to these principles.

---

## 1. Core Philosophy: Bento & Modern Elevated

1. **Refined Surfaces over Heavy Outlines**:
   - **Banned**: Heavy cartoonish borders (`border-4`, `border-slate-900`), thick dark progress tracks, and exaggerated arbitrary corner radiuses (`rounded-[2rem]`).
   - **Mandated**: Crisp hairline borders (`border border-slate-200/90` or `border-slate-100`), structured card radii (`rounded-2xl` or `rounded-3xl`), and subtle elevation (`shadow-xs` / `shadow-2xs`).
2. **High Information Density with Generous Negative Space**:
   - Bento-grid composition: Group related metrics, charts, and controls into cohesive cards with 16px–32px inner padding.
   - Distinct zones: Hero scorecard on the left/top; analytical bento tiles on the right/secondary.
3. **Harmonious Status Colors & Dynamic Scales**:
   - Emerald for Mastery / Success (`≥ 70%` benchmark).
   - Indigo for Interactive / Primary focus.
   - Amber for Developing / Attention (`40% - 69%`).
   - Rose for Needs Practice / Incorrect (`< 40%`).
   - Neutral Slate for tracks, backgrounds, and structural borders.

---

## 2. Design Tokens & Color Palette

### 2.1 Surfaces & Neutrals
| Role | Tailwind Token | Hex / Value | Usage |
| :--- | :--- | :--- | :--- |
| **Page Background** | `bg-slate-50` / `bg-[#F8FAFC]` | `#F8FAFC` | Global viewport canvas |
| **Surface Card** | `bg-white` | `#FFFFFF` | Bento cards, containers, panels |
| **Subsurface / Inset** | `bg-slate-50/70` | `#F8FAFC` (70%) | Category rows, nested cards, inner wells |
| **Hairline Border** | `border-slate-200/90` | `#E2E8F0` | Default container & card borders |
| **Subtle Divider** | `border-slate-100` | `#F1F5F9` | Internal card dividers, table rows |
| **Unfilled Track** | `bg-slate-200/60` | `#E2E8F0` | Progress bar tracks (never dark black) |

### 2.2 Semantic Status Accents
| Status | Accent Color | Light Tint (Bg) | Border Color | Text Color |
| :--- | :--- | :--- | :--- | :--- |
| **Mastery / Correct** | `emerald-500` / `emerald-600` | `bg-emerald-50` | `border-emerald-200` | `text-emerald-700` |
| **Primary / Action** | `indigo-600` / `indigo-700` | `bg-indigo-50` | `border-indigo-200` | `text-indigo-600` |
| **Developing / Warning** | `amber-500` / `amber-600` | `bg-amber-50` | `border-amber-200` | `text-amber-700` |
| **Needs Review / Error** | `rose-500` / `rose-600` | `bg-rose-50` | `border-rose-200` | `text-rose-700` |
| **Muted / Unattempted** | `slate-400` / `slate-500` | `bg-slate-100` | `border-slate-200` | `text-slate-500` |

---

## 3. Typography & Mathematical Scale

- **Heading Display**: `font-black text-slate-900 tracking-tight`
  - H1 / Hero: `text-2xl sm:text-3xl font-black`
  - H2 / Section Title: `text-xl sm:text-2xl font-black`
  - H3 / Card Title: `text-lg sm:text-xl font-bold text-slate-900`
  - Subtitle / Meta: `text-xs sm:text-sm font-semibold text-slate-500`
- **Body & Options**: `text-sm sm:text-base font-medium text-slate-700 leading-relaxed`
- **Labels & Micro-copy**: `text-[11px] font-bold uppercase tracking-wider text-slate-400`
- **Data Values & Stats**: `text-2xl sm:text-3xl font-black text-slate-900 leading-none`

---

## 4. Component Patterns

### 4.1 Bento Cards
```tsx
// Standard Bento Card Container
<div className="bg-white rounded-3xl border border-slate-200/90 p-6 sm:p-8 shadow-xs relative overflow-hidden flex flex-col justify-between">
  {/* Header */}
  <div className="flex items-center justify-between gap-3 mb-4">
    <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
      Section Label
    </span>
  </div>
  {/* Content */}
  ...
</div>
```

### 4.2 Status Pills & Badges
All status badges must be single-line with 1px border and light tint background:
```tsx
// Success / Passed
<span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black tracking-wide uppercase border bg-emerald-50 text-emerald-700 border-emerald-200">
  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
  <span>Passed</span>
</span>

// Needs Practice / Incorrect
<span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black tracking-wide uppercase border bg-rose-50 text-rose-700 border-rose-200">
  <XCircle className="w-3.5 h-3.5 text-rose-600 shrink-0" />
  <span>Needs Practice</span>
</span>
```

### 4.3 Progress Bars
Never use dark/black backgrounds for empty tracks. Always pair a soft gray background with an animated colored bar:
```tsx
<div className="w-full h-2.5 bg-slate-200/60 rounded-full overflow-hidden">
  <div 
    className="h-full rounded-full transition-all duration-700 bg-indigo-600" 
    style={{ width: `${percent}%` }} 
  />
</div>
```

### 4.4 Form Controls & Interactive Options
```tsx
// Default unselected state
"w-full text-left p-4 rounded-2xl border-2 border-slate-200/90 bg-white hover:border-slate-300 hover:bg-slate-50/70 shadow-2xs cursor-pointer transition-all flex items-center justify-between gap-3"

// Selected state
"w-full text-left p-4 rounded-2xl border-2 border-indigo-600 bg-indigo-50/60 shadow-xs cursor-pointer ring-1 ring-indigo-600/30 transition-all flex items-center justify-between gap-3"

// Evaluated Correct state
"w-full text-left p-4 rounded-2xl border-2 border-emerald-500 bg-emerald-50 text-emerald-800 ring-2 ring-emerald-500/20 shadow-xs flex items-center justify-between gap-3"

// Evaluated Incorrect state
"w-full text-left p-4 rounded-2xl border-2 border-rose-500 bg-rose-50 text-rose-800 ring-2 ring-rose-500/20 shadow-xs flex items-center justify-between gap-3"
```

### 4.5 Filter Chips (Segmented Controls)
```tsx
<div className="inline-flex p-1 bg-slate-100 rounded-xl text-xs font-bold">
  <button 
    className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
      isActive ? 'bg-white text-slate-900 shadow-2xs font-bold' : 'text-slate-600 hover:text-slate-900'
    }`}
  >
    Label (Count)
  </button>
</div>
```

### 4.6 Primary Action Buttons
```tsx
// Primary CTA
<button className="px-6 py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-2xl transition-all shadow-sm shadow-indigo-500/20 flex items-center justify-center gap-2 cursor-pointer">
  <span>Action</span>
  <ArrowRight className="w-4 h-4" />
</button>

// Secondary / Ghost CTA
<button className="px-5 py-3 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200/90 font-bold text-xs rounded-2xl transition-colors shadow-2xs flex items-center justify-center gap-2 cursor-pointer">
  <span>Cancel / Back</span>
</button>
```

---

## 5. View-Specific Implementation Guidelines

### 5.1 Results View (`/app/results/page.tsx`)
- **Hero Card**: 7-column primary scorecard with circular gauge + 5-column analytical metrics bento (Accuracy, Grade Band, Correct, Missed).
- **Category Mastery**: Unified 2-column card with soft progress bars (`bg-slate-200/60`) and dynamic score-tier colors.
- **Detailed Review**: Filter tabs (`All`, `Incorrect`, `Correct`) with clean accordion questions and answer comparison boxes.

### 5.2 Active Quest Runner (`/app/quest/[levelId]/page.tsx`)
- **Progress Track**: Smooth horizontal bar at the top of the card (`h-2 bg-slate-100 rounded-full`).
- **Question Container**: `rounded-3xl border border-slate-200/90 bg-white p-6 sm:p-8 shadow-xs`.
- **Navigation Controls**: Clean floating or docked footer with question counter and submit modal confirmation.

### 5.3 Catalog & Card Grids (`/app/quests/page.tsx`)
- **Grid Layout**: Responsive 1 / 2 / 3 column layout (`grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6`).
- **Card**: `rounded-3xl border border-slate-200/90 bg-white p-7 hover:border-indigo-300 hover:shadow-md transition-all shadow-xs`.
- **Tags & Metadata**: Discrete pills for category, difficulty, and question count.

### 5.4 Educator & Admin Management
- **Data Tables**: Rounded card wrap, clean header row with `text-[11px] font-bold uppercase text-slate-400`, subtle divider lines (`border-slate-100`), and interactive row hovers (`hover:bg-slate-50/50`).
- **Tab Bars**: Segmented pill bars (`bg-slate-100 p-1 rounded-xl`).

---

## 6. Anti-Patterns & Checklist for New Pages

Before releasing any page or component, verify:
- [ ] No `border-4` or thick black outlines on normal content cards.
- [ ] No solid black or high-contrast dark fills for 0% / empty progress bars.
- [ ] All card corners are standardized to `rounded-2xl` or `rounded-3xl`.
- [ ] All borders use subtle tones (`border-slate-200/90` or `border-slate-100`).
- [ ] Interactive options (radio/checkbox) use `border-2` with distinct unselected, selected, and evaluated states.
- [ ] Meaningful HTML elements have unique `id` attributes.
- [ ] Color contrast passes WCAG AA (minimum 4.5:1 for body text).
